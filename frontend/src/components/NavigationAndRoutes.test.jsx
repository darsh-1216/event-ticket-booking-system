import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AUTH_STORAGE_KEY } from '../api/client.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import AdminRoute from './AdminRoute.jsx';
import Navbar from './Navbar.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

const seedSession = (role = 'user') => {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      token: 'jwt-token',
      user: { id: 'u1', name: role === 'admin' ? 'Admin Boss' : 'Jane Doe', email: 'u@e.com', role },
    })
  );
};

const renderRoutes = (initialPath) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Navbar />
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Events Dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <div>My Bookings View</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <div>Admin Panel View</div>
              </AdminRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

describe('ProtectedRoute, AdminRoute, and Navbar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated users from protected and admin routes to /login', () => {
    renderRoutes('/');
    expect(screen.getByText('Login View')).toBeInTheDocument();
  });

  it('redirects non-admin users from /admin to / and hides Admin link in Navbar', () => {
    seedSession('user');
    renderRoutes('/admin');

    expect(screen.getByText('Events Dashboard')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('renders /admin and Admin link for admin users and supports logout', async () => {
    const user = userEvent.setup();
    seedSession('admin');
    renderRoutes('/admin');

    expect(screen.getByText('Admin Panel View')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /admin/i })).toBeInTheDocument();
    expect(screen.getByText(/Admin Boss/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));
    expect(screen.getByText('Login View')).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});

