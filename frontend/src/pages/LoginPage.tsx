import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  Navigate,
  useNavigate,
} from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../services/api';

export function LoginPage() {
  const { accessToken, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) {
      return;
    }

    setError('');
    setLoading(true);

    try {
      await signIn({
        email: email.trim(),
        password,
      });

      navigate('/products', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 429) {
          setError(
            'Too many login attempts. Please try again later.',
          );
        } else if (error.status === 401) {
          setError('Invalid email or password.');
        } else if (error.status === 400) {
          setError('Please check your credentials.');
        } else {
          setError('Unable to sign in. Please try again.');
        }
      } else {
        setError(
          'Unable to connect to the server.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (accessToken) {
    return <Navigate to="/products" replace />;
  }

  return (
    <main className="login-layout">
      <section
        className="login-card"
        aria-labelledby="login-title"
      >
        <div className="brand-mark" aria-hidden="true">
          PC
        </div>

        <h1 id="login-title">Welcome back</h1>

        <p className="muted">
          Sign in to access the product catalog.
        </p>

        <form
          className="login-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="email">Email</label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            maxLength={254}
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            disabled={loading}
            required
          />

          <label htmlFor="password">Password</label>

          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            disabled={loading}
            required
          />

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}