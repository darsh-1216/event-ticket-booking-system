import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import MyBookingsPage from './MyBookingsPage.jsx';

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

const renderMyBookings = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <MyBookingsPage />
      </AuthProvider>
    </MemoryRouter>
  );

describe('MyBookingsPage', () => {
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

  it('shows empty state when user has no bookings', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { success: true, data: [] },
    });

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText(/no bookings yet/i)).toBeInTheDocument();
    });
  });

  it('renders Cancel button ONLY for confirmed bookings of future events', async () => {
    const futureIso = new Date(Date.now() + 5 * 86400 * 1000).toISOString();
    const pastIso = new Date(Date.now() - 86400 * 1000).toISOString();

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'b-future',
            tickets: 2,
            totalPrice: 120,
            bookingDate: '2026-06-01T10:00:00.000Z',
            status: 'confirmed',
            event: {
              _id: 'e1',
              eventCode: 'FUT-1',
              name: 'Future Rock Show',
              venue: 'Grand Hall',
              category: 'concert',
              date: futureIso,
            },
          },
          {
            _id: 'b-past',
            tickets: 1,
            totalPrice: 50,
            bookingDate: '2026-05-01T10:00:00.000Z',
            status: 'confirmed',
            event: {
              _id: 'e2',
              eventCode: 'PAST-1',
              name: 'Past Tech Conf',
              venue: 'Convention Center',
              category: 'conference',
              date: pastIso,
            },
          },
          {
            _id: 'b-cancelled',
            tickets: 3,
            totalPrice: 90,
            bookingDate: '2026-05-15T10:00:00.000Z',
            status: 'cancelled',
            event: {
              _id: 'e3',
              eventCode: 'CANC-1',
              name: 'Cancelled Theatre Play',
              venue: 'Old Playhouse',
              category: 'theatre',
              date: futureIso,
            },
          },
        ],
      },
    });

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText('Future Rock Show')).toBeInTheDocument();
    });

    expect(screen.getByText('Past Tech Conf')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Theatre Play')).toBeInTheDocument();
    expect(screen.getByText('$120.00')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('opens confirm dialog and updates booking status to cancelled after confirmation', async () => {
    const user = userEvent.setup();
    const futureIso = new Date(Date.now() + 5 * 86400 * 1000).toISOString();

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'b-1',
            tickets: 2,
            totalPrice: 100,
            bookingDate: '2026-06-01T10:00:00.000Z',
            status: 'confirmed',
            event: {
              _id: 'e1',
              eventCode: 'FUT-1',
              name: 'Future Rock Show',
              venue: 'Grand Hall',
              category: 'concert',
              date: futureIso,
            },
          },
        ],
      },
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { _id: 'b-1', status: 'cancelled' },
      },
    });

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText('Future Rock Show')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/bookings/b-1/cancel');
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/booking cancelled/i);
  });
});

