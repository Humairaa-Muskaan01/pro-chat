import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { PulseLogo, IconEye, IconEyeOff, IconSun, IconMoon, IconShieldCheck } from '../components/Icons';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = Boolean(location.state?.registered);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your username or email and password.');
      return;
    }
    setLoading(true);
    try {
      const result = await login(identifier.trim(), password);
      if (result.success) {
        navigate('/chat', { replace: true });
      } else {
        setError(result.message || 'Invalid credentials');
      }
    } catch {
      setError('Could not reach the server. If it just woke up, please try again in a few seconds.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-bg" aria-hidden="true">
        <div className="cp-auth-orb cp-auth-orb--one" />
        <div className="cp-auth-orb cp-auth-orb--two" />
      </div>

      <button
        type="button"
        className="cp-theme-fab"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {theme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
      </button>

      <div className="cp-auth-container">
        <section className="cp-auth-showcase">
          <div className="cp-brand">
            <PulseLogo size={38} />
            <div>
              <span className="cp-brand__name">Pro-Chat</span>
              <span className="cp-brand__tag">Real-Time Messaging</span>
            </div>
          </div>

          <div className="cp-showcase-copy">
            <h1>Conversations that move at the speed of thought.</h1>
            <p>
              Private 1-on-1 messaging powered by persistent STOMP WebSockets, live online presence,
              and instant message history sync.
            </p>
          </div>

          <div className="cp-showcase-preview" aria-hidden="true">
            <div className="cp-preview-msg cp-preview-msg--in">
              <span className="cp-preview-sender">@alex</span>
              <p>Just pushed the new release to production!</p>
            </div>
            <div className="cp-preview-msg cp-preview-msg--out">
              <p>Saw it go live — WebSocket latency is under 40ms.</p>
              <span className="cp-preview-meta">Delivered · Now</span>
            </div>
          </div>

          <div className="cp-showcase-footer">
            <IconShieldCheck size={16} />
            <span>Authenticated JWT sessions & encrypted transport</span>
          </div>
        </section>

        <section className="cp-auth-panel">
          <div className="cp-auth-panel__mobile-brand">
            <PulseLogo size={34} />
            <span className="cp-brand__name">Pro-Chat</span>
          </div>

          <div className="cp-auth-panel__head">
            <h2>Welcome back</h2>
            <p>Sign in with your username or email to continue</p>
          </div>

          {justRegistered && !error && (
            <div className="cp-alert cp-alert--success">
              Account created successfully. Sign in below to get started.
            </div>
          )}

          {error && <div className="cp-alert cp-alert--error">{error}</div>}

          <form className="cp-form" onSubmit={handleSubmit}>
            <div className="cp-field">
              <label htmlFor="login-id">Username or Email</label>
              <input
                id="login-id"
                type="text"
                placeholder="alex_dev or you@example.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoFocus
                autoComplete="username"
              />
            </div>

            <div className="cp-field">
              <label htmlFor="login-pw">Password</label>
              <div className="cp-input-wrap">
                <input
                  id="login-pw"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="cp-input-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
                </button>
              </div>
            </div>

            <button className="cp-btn cp-btn--primary cp-btn--lg" type="submit" disabled={loading}>
              {loading ? (
                <span className="cp-btn__loading">
                  <span className="cp-spinner" />
                  Signing in…
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="cp-auth-switch">
            New to Pro-Chat? <Link to="/register">Create an account</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
