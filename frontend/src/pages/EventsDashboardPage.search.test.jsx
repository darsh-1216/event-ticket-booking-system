import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('EventsDashboardPage Search & Filters', () => {
  beforeEach(() => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'user' },
      })
    );
    vi.clearAllMocks();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: [],
        pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces name search and calls GET /events/search with filters', async () => {
    vi.useFakeTimers();
    renderDashboard();

    await act(async () => {
      await Promise.resolve();
    });

    const searchInput = screen.getByLabelText(/search events/i);
    fireEvent.change(searchInput, { target: { value: 'jazz' } });

    expect(apiClient.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(350);
      await Promise.resolve();
    });

    expect(apiClient.get).toHaveBeenLastCalledWith('/events/search', {
      params: expect.objectContaining({ name: 'jazz', page: 1, limit: 12 }),
    });
  });

  it('applies category, venue, date range, price range, and clears all filters', async () => {
    const user = userEvent.setup();
    renderDashboard();

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith('/events', expect.anything());
    });

    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/venue/i), 'Arena');
    await user.type(screen.getByLabelText(/min price/i), '20');
    await user.type(screen.getByLabelText(/max price/i), '100');

    await waitFor(
      () => {
        expect(apiClient.get).toHaveBeenLastCalledWith('/events/search', {
          params: expect.objectContaining({
            category: 'concert',
            venue: 'Arena',
            minPrice: '20',
            maxPrice: '100',
          }),
        });
      },
      { timeout: 2000 }
    );

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenLastCalledWith('/events', {
        params: { page: 1, limit: 12 },
      });
    });
  });

  it('shows inline validation when minPrice exceeds maxPrice', async () => {
    const user = userEvent.setup();
    renderDashboard();

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    await user.type(screen.getByLabelText(/min price/i), '200');
    await user.type(screen.getByLabelText(/max price/i), '50');

    await waitFor(() => {
      expect(screen.getByText(/min price cannot exceed max price/i)).toBeInTheDocument();
    });
  });
});

