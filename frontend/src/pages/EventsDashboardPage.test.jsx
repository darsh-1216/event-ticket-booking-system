import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import EventsDashboardPage from './EventsDashboardPage.jsx';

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

describe('EventsDashboardPage', () => {
  beforeEach(() => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'user' },
      })
    );
    vi.clearAllMocks();
  });

  it('displays loading skeletons while events are fetching', () => {
    apiClient.get.mockReturnValueOnce(new Promise(() => {}));

    renderDashboard();

    expect(screen.getAllByTestId('event-skeleton').length).toBeGreaterThanOrEqual(1);
  });

  it('renders formatted event cards when upcoming events load', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'evt-1',
            eventCode: 'CON-2026',
            name: 'Midnight Synthwave Live',
            venue: 'Skyline Hall',
            category: 'concert',
            date: '2026-08-20T19:00:00.000Z',
            ticketPrice: 75,
            seatsAvailable: 42,
          },
          {
            _id: 'evt-2',
            eventCode: 'FREE-CONF',
            name: 'Open Source Summit',
            venue: 'Tech Commons',
            category: 'conference',
            date: '2026-09-01T10:00:00.000Z',
            ticketPrice: 0,
            seatsAvailable: 100,
          },
        ],
        pagination: { page: 1, limit: 12, total: 2, totalPages: 1 },
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Midnight Synthwave Live')).toBeInTheDocument();
    });

    expect(screen.getByText('Skyline Hall')).toBeInTheDocument();
    expect(screen.getByText('CON-2026')).toBeInTheDocument();
    expect(screen.getByText('$75.00')).toBeInTheDocument();
    expect(screen.getByText(/42 seats left/i)).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('shows empty state when no upcoming events match', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [],
        pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events found/i)).toBeInTheDocument();
    });
  });

  it('shows error banner and allows retrying on API failure', async () => {
    const user = userEvent.setup();
    apiClient.get.mockRejectedValueOnce({
      response: { data: { message: 'Failed to load events' } },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load events');
    });

    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [],
        pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
      },
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events found/i)).toBeInTheDocument();
    });
  });
});

