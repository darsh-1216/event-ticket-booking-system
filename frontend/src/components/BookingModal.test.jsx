import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import EventsDashboardPage from '../pages/EventsDashboardPage.jsx';

vi.mock('../api/client.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <EventsDashboardPage />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Booking UI on EventsDashboardPage', () => {
  beforeEach(() => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'user' },
      })
    );
    vi.resetAllMocks();
  });

  it('disables Book button when event is sold out or already started with clear reason', async () => {
    const futureIso = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'e-sold',
            eventCode: 'SOLD-1',
            name: 'Sold Out Concert',
            venue: 'Hall A',
            category: 'concert',
            date: futureIso,
            ticketPrice: 50,
            seatsAvailable: 0,
          },
          {
            _id: 'e-past',
            eventCode: 'PAST-1',
            name: 'Started Conference',
            venue: 'Hall B',
            category: 'conference',
            date: pastIso,
            ticketPrice: 80,
            seatsAvailable: 10,
          },
        ],
        pagination: { page: 1, limit: 12, total: 2, totalPages: 1 },
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Sold Out Concert')).toBeInTheDocument();
    });

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    const startedBtn = screen.getByRole('button', { name: /event started/i });

    expect(soldOutBtn).toBeDisabled();
    expect(soldOutBtn).toHaveAttribute('title', expect.stringMatching(/sold out/i));
    expect(startedBtn).toBeDisabled();
    expect(startedBtn).toHaveAttribute('title', expect.stringMatching(/started/i));
  });

  it('books tickets via modal, enforces max seats, and updates seats in event list', async () => {
    const user = userEvent.setup();
    const futureIso = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'e-open',
            eventCode: 'OPEN-1',
            name: 'Live Jazz Festival',
            venue: 'City Stage',
            category: 'concert',
            date: futureIso,
            ticketPrice: 40,
            seatsAvailable: 3,
          },
        ],
        pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
      },
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { _id: 'b-1', tickets: 2, totalPrice: 80, status: 'confirmed' },
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Live Jazz Festival')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$40.00');

    const incrementBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incrementBtn); // 2 tickets
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$80.00');

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/events/e-open/book', { tickets: 2 });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/1 seats? left/i)).toBeInTheDocument();
  });

  it('shows API error inside booking modal if booking fails', async () => {
    const user = userEvent.setup();
    const futureIso = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'e-err',
            eventCode: 'ERR-1',
            name: 'Comedy Night',
            venue: 'Club X',
            category: 'theatre',
            date: futureIso,
            ticketPrice: 25,
            seatsAvailable: 5,
          },
        ],
        pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
      },
    });

    apiClient.post.mockRejectedValueOnce({
      response: { data: { message: 'Only 1 seat(s) available' } },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Comedy Night')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Only 1 seat(s) available');
    });
  });
});

