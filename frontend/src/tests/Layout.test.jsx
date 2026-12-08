
import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Layout from '../components/Layout';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth()
}));

describe('Layout Component', () => {
  test('should display navigation links and user name', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User' },
      logout: vi.fn()
    });

    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<h1>Dashboard Page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Expense Manager')).toBeInTheDocument();
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Page')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Transactions' }))
      .toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Analytics' }))
      .toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Accounts' }))
      .toBeInTheDocument();
  });

  test('should logout and navigate to login page', () => {
    const logout = vi.fn();

    mockUseAuth.mockReturnValue({
      user: { name: 'Test User' },
      logout
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<h1>Dashboard Page</h1>} />
          </Route>

          <Route path="/login" element={<h1>Login Page</h1>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(logout).toHaveBeenCalled();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });
});
