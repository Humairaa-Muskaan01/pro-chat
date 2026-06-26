import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const result = await login(identifier.trim(), password);
      if (result.success) {
        navigate('/chat', { replace: true });
      } else {
        setError(result.message || 'Login failed');
      }
    } catch {
      setError('Network error — is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <svg className="auth-card__logo" viewBox="0 0 39 39" width="39" height="39">
            <path fill="#00a884" d="M10.7 32.8l.6.3c2.5 1.5 5.3 2.2 8.1 2.2 8.8 0 16-7.2 16-16 0-4.2-1.7-8.3-4.7-11.3s-7-4.7-11.3-4.7c-8.8 0-16 7.2-15.9 16.1 0 3 .9 5.9 2.4 8.4l.4.6-1.5 5.7 5.9-1.3z"/>
            <path fill="#fff" d="M32.4 6.4C29 2.9 24.3 1 19.5 1 9.3 1 1.1 9.3 1.2 19.4c0 3.2.9 6.3 2.4 9.1L1 38l9.7-2.5c2.7 1.5 5.7 2.2 8.7 2.2 10.1 0 18.3-8.3 18.3-18.4 0-4.9-1.9-9.5-5.3-12.9zM19.5 34.6c-2.7 0-5.4-.7-7.7-2.1l-.6-.3-5.8 1.5 1.5-5.7-.4-.6c-1.6-2.5-2.4-5.4-2.4-8.3C4.2 11 11.3 4 19.5 4c4 0 7.7 1.5 10.5 4.3s4.3 6.5 4.3 10.5c0 8.2-7.1 15.8-14.8 15.8z"/>
            <path fill="#00a884" d="M28.2 23.1l-2.6-1.3c-.3-.2-.7-.2-1 .1l-1.2 1.3c-.2.2-.5.3-.8.2-1.7-.7-5-3.2-6.4-5.6-.1-.3-.1-.6.1-.8l1-1.2c.2-.3.3-.6.2-.9l-1.2-2.8c-.2-.4-.6-.6-1-.5-1.4.3-2.7 1.4-2.9 2.8-.3 2.4.8 5.3 3.9 8.3 3.7 3.6 7.2 4.5 9.5 3.8 1.4-.4 2.4-1.8 2.6-3.2.1-.4-.1-.8-.5-1z"/>
          </svg>
          <h1 className="auth-card__title">ChatPulse</h1>
        </div>
        <p className="auth-card__subtitle">Sign in with your username or email</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="login-id">Username or Email</label>
            <input
              id="login-id"
              type="text"
              placeholder="Enter username or email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoFocus
              autoComplete="username"
            />
          </div>
          <div className="auth-field">
            <label htmlFor="login-pw">Password</label>
            <input
              id="login-pw"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
