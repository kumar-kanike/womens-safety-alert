import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from '../AuthContext';

vi.mock('../../services/api', () => ({
  getCurrentUser: vi.fn(() =>
    Promise.resolve({ data: { _id: '1234567890', name: 'Test User', email: 'test@test.com' } })
  ),
}));

describe('AuthContext', () => {
  const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlRlc3QgVXNlciIsImlhdCI6MTUxNjIzOTAyMn0.mock';

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.spyOn(global.window, 'dispatchEvent').mockImplementation(() => {});
  });

  afterEach(() => {
    localStorage.clear();
  });

  const renderWithProvider = (children) => {
    return render(
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    );
  };

  it('provides initial state with loading true', () => {
    const TestComponent = () => {
      const { loading } = useAuth();
      return <div data-testid="loading">{loading ? 'loading' : 'not loading'}</div>;
    };

    renderWithProvider(<TestComponent />);
    expect(screen.getByTestId('loading')).toHaveTextContent('loading');
  });

  it('sets user from localStorage token on mount', () => {
    const payload = { userId: '1234567890', name: 'Test User', email: 'test@test.com' };
    localStorage.setItem('token', 'x.' + btoa(JSON.stringify(payload)) + '.sig');

    const TestComponent = () => {
      const { user, loading } = useAuth();
      return (
        <div>
          <span data-testid="loading">{loading ? 'loading' : 'not loading'}</span>
          <span data-testid="user">{user?.name || 'no user'}</span>
        </div>
      );
    };

    renderWithProvider(<TestComponent />);

    return waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not loading');
      expect(screen.getByTestId('user')).toHaveTextContent('Test User');
    });
  });

  it('removes invalid token from localStorage', () => {
    localStorage.setItem('token', 'invalid.token.here');

    const TestComponent = () => {
      const { user, loading } = useAuth();
      return (
        <div>
          <span data-testid="loading">{loading ? 'loading' : 'not loading'}</span>
          <span data-testid="user">{user?.name || 'no user'}</span>
        </div>
      );
    };

    renderWithProvider(<TestComponent />);

    return waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not loading');
      expect(screen.getByTestId('user')).toHaveTextContent('no user');
      expect(localStorage.getItem('token')).toBeNull();
    });
  });

  it('login stores token and sets user', () => {
    const TestComponent = () => {
      const { login, user, loading } = useAuth();
      return (
        <div>
          <button data-testid="login-btn" onClick={() => login({ token: mockToken, user: { id: '123', name: 'Logged In User', email: 'login@test.com' } })}>
            Login
          </button>
          <span data-testid="loading">{loading ? 'loading' : 'not loading'}</span>
          <span data-testid="user">{user?.name || 'no user'}</span>
        </div>
      );
    };

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('login-btn'));

    expect(localStorage.getItem('token')).toBe(mockToken);
    expect(screen.getByTestId('user')).toHaveTextContent('Logged In User');
  });

  it('logout clears token and user', () => {
    localStorage.setItem('token', mockToken);

    const TestComponent = () => {
      const { logout, user, loading } = useAuth();
      return (
        <div>
          <button data-testid="logout-btn" onClick={logout}>Logout</button>
          <span data-testid="loading">{loading ? 'loading' : 'not loading'}</span>
          <span data-testid="user">{user?.name || 'no user'}</span>
        </div>
      );
    };

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('logout-btn'));

    expect(localStorage.getItem('token')).toBeNull();
    expect(screen.getByTestId('user')).toHaveTextContent('no user');
  });

  it('register stores token and sets user', () => {
    const TestComponent = () => {
      const { register, user, loading } = useAuth();
      return (
        <div>
          <button data-testid="register-btn" onClick={() => register({ token: mockToken, user: { id: '456', name: 'Registered User', email: 'register@test.com' } })}>
            Register
          </button>
          <span data-testid="loading">{loading ? 'loading' : 'not loading'}</span>
          <span data-testid="user">{user?.name || 'no user'}</span>
        </div>
      );
    };

    renderWithProvider(<TestComponent />);

    fireEvent.click(screen.getByTestId('register-btn'));

    expect(localStorage.getItem('token')).toBe(mockToken);
    expect(screen.getByTestId('user')).toHaveTextContent('Registered User');
  });

  it('isAuthenticated returns true when user exists', () => {
    const payload = { userId: '1234567890', name: 'Test User', email: 'test@test.com' };
    localStorage.setItem('token', 'x.' + btoa(JSON.stringify(payload)) + '.sig');

    const TestComponent = () => {
      const { isAuthenticated } = useAuth();
      return <div data-testid="auth">{isAuthenticated ? 'authenticated' : 'not authenticated'}</div>;
    };

    renderWithProvider(<TestComponent />);

    return waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('authenticated');
    });
  });

  it('isAuthenticated returns false when no user', () => {
    const TestComponent = () => {
      const { isAuthenticated } = useAuth();
      return <div data-testid="auth">{isAuthenticated ? 'authenticated' : 'not authenticated'}</div>;
    };

    renderWithProvider(<TestComponent />);

    return waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('not authenticated');
    });
  });
});