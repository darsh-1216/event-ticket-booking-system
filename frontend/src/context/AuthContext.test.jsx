import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider, useAuth } from './AuthContext.jsx';

vi.mock('../api/client.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      ...actual.default,
      post: vi.fn(),
    },
  };
});

function AuthProbe() {
  const { user, token, isAuthenticated, isAdmin, login, register, logout } = useAuth();

  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="admin-status">{isAdmin ? 'admin' : 'user'}</span>
      <span data-testid="user-email">{user?.email || 'none'}</span>
      <span data-testid="token-val">{token || 'none'}</span>
      <button onClick={() => login({ email: 'a@b.com', password: 'Password123!' })}>
        Login
      </button>
      <button
        onClick={() =>
          register({ name: 'Alice', email: 'alice@b.com', password: 'Password123!' })
        }
      >
        Register
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('hydrates state from localStorage and detects admin role', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'persisted-token',
        user: { id: 'u1', name: 'Admin', email: 'admin@test.com', role: 'admin' },
      })
    );

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('yes');
    expect(screen.getByTestId('admin-status')).toHaveTextContent('admin');
    expect(screen.getByTestId('user-email')).toHaveTextContent('admin@test.com');
  });

  it('persists session on login and clears it on logout', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'fresh-token',
          user: { id: 'u2', name: 'A', email: 'a@b.com', role: 'user' },
        },
      },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await user.click(screen.getByText('Login'));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('yes');
    });
    expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)).token).toBe('fresh-token');

    await user.click(screen.getByText('Logout'));
    expect(screen.getByTestId('auth-status')).toHaveTextContent('no');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('ignores corrupted JSON in localStorage safely', () => {
    localStorage.setItem(AUTH_STORAGE_KEY, '{bad-json');

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('no');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});

