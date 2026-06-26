import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!userName.trim()) e.userName = 'Name is required';
    else if (userName.trim().length < 5 || userName.trim().length > 30)
      e.userName = 'Must be 5–30 characters';
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      e.email = 'Invalid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 8 || password.length > 20)
      e.password = 'Must be 8–20 characters';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }
    setLoading(true);
    try {
      const result = await register(userName.trim(), email.trim(), password);
      if (result.success) {
        navigate('/login', { state: { registered: true } });
      } else {
        if (result.errors && Object.keys(result.errors).length > 0) setFieldErrors(result.errors);
        if (result.message) setGeneralError(result.message);
        if (!result.message && (!result.errors || !Object.keys(result.errors).length))
          setGeneralError('Registration failed');
      }
    } catch {
      setGeneralError('Network error — is the server running?');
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
        <p className="auth-card__subtitle">Create your account</p>

        {generalError && <div className="auth-error">{generalError}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="reg-name">Username</label>
            <input
              id="reg-name" type="text" placeholder="Choose a username"
              value={userName} onChange={(e) => setUserName(e.target.value)}
              autoFocus autoComplete="username" maxLength={30}
              className={fieldErrors.userName || fieldErrors.username ? 'error' : ''}
            />
            {(fieldErrors.userName || fieldErrors.username) && (
              <span className="field-error">{fieldErrors.userName || fieldErrors.username}</span>
            )}
          </div>
          <div className="auth-field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email" type="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className={fieldErrors.email ? 'error' : ''}
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>
          <div className="auth-field">
            <label htmlFor="reg-pw">Password</label>
            <input
              id="reg-pw" type="password" placeholder="8–20 characters"
              value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password" maxLength={20}
              className={fieldErrors.password ? 'error' : ''}
            />
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
