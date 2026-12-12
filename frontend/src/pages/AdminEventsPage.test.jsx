import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import AdminEventsPage from './AdminEventsPage.jsx';

vi.mock('../api/client.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

const renderAdminPage = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <AdminEventsPage />
      </AuthProvider>
    </MemoryRouter>
  );

describe('AdminEventsPage', () => {
  const futureIso = '2027-07-15T19:30:00.000Z';

  beforeEach(() => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'admin-jwt',
        user: { id: 'a1', name: 'Admin', email: 'admin@test.com', role: 'admin' },
      })
    );
    vi.resetAllMocks();
  });

  it('validates event creation form and submits POST /events', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: { success: true, data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } },
    });

    renderAdminPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(screen.getByText(/event code is required/i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          _id: 'evt-new',
          eventCode: 'CONF-99',
          name: 'React Summit',
          venue: 'Expo Center',
          category: 'conference',
          date: futureIso,
          ticketPrice: 150,
          seatsAvailable: 200,
        },
      },
    });

    await user.type(screen.getByLabelText(/event code/i), 'conf-99');
    await user.type(screen.getByLabelText(/event name/i), 'React Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Expo Center');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    fireEvent.change(screen.getByLabelText(/date & time/i), {
      target: { value: '2027-07-15T19:30' },
    });
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '150');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '200');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/events',
        expect.objectContaining({
          eventCode: 'CONF-99',
          name: 'React Summit',
          venue: 'Expo Center',
          category: 'conference',
          ticketPrice: 150,
          seatsAvailable: 200,
        })
      );
    });

    expect(screen.getByText('React Summit')).toBeInTheDocument();
  });

  it('supports editing, adding seats, and deleting an event with confirmation', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'evt-1',
            eventCode: 'CON-1',
            name: 'Indie Night',
            venue: 'Club Alpha',
            category: 'concert',
            date: futureIso,
            ticketPrice: 40,
            seatsAvailable: 25,
          },
        ],
        pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
      },
    });

    apiClient.put.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          _id: 'evt-1',
          eventCode: 'CON-1',
          name: 'Indie Night Deluxe',
          venue: 'Club Alpha',
          category: 'concert',
          date: futureIso,
          ticketPrice: 45,
          seatsAvailable: 25,
        },
      },
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          _id: 'evt-1',
          eventCode: 'CON-1',
          name: 'Indie Night Deluxe',
          venue: 'Club Alpha',
          category: 'concert',
          date: futureIso,
          ticketPrice: 45,
          seatsAvailable: 75,
        },
      },
    });

    apiClient.delete.mockResolvedValueOnce({ data: { success: true } });

    renderAdminPage();

    await waitFor(() => {
      expect(screen.getByText('Indie Night')).toBeInTheDocument();
    });

    // Edit
    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Night Deluxe');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/events/evt-1',
        expect.objectContaining({ name: 'Indie Night Deluxe' })
      );
    });
    expect(screen.getByText('Indie Night Deluxe')).toBeInTheDocument();

    // Add seats
    await user.click(screen.getByRole('button', { name: /add seats/i }));
    await user.type(screen.getByLabelText(/seats to add/i), '50');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/events/evt-1/add-seats', { seats: 50 });
    });
    expect(screen.getByText(/75 seats/i)).toBeInTheDocument();

    // Delete with confirm dialog
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith('/events/evt-1');
    });
    await waitFor(() => {
      expect(screen.queryByText('Indie Night Deluxe')).not.toBeInTheDocument();
    });
  });
});

