import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import apiClient, { AUTH_STORAGE_KEY } from './api/client.js';

vi.mock('./api/client.js', async (importOriginal) => {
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

describe('App routing & layout shell', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('redirects unauthenticated visitors to LoginPage', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('renders Navbar and EventsDashboardPage for authenticated users', async () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'user' },
      })
    );
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [],
        pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
      },
    });

    render(<App />);

    expect(screen.getByText('StagePass')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    });
  });
});

