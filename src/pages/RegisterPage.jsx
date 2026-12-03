import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, Link } from 'react-router-dom';
import { PulseLogo, IconEye, IconEyeOff, IconSun, IconMoon, IconShieldCheck } from '../components/Icons';

export default function RegisterPage() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowNotice(false);
      return;
    }
    const timer = setTimeout(() => setSlowNotice(true), 4000);
    return () => clearTimeout(timer);
  }, [loading]);

  const validate = () => {
    const e = {};
    if (!userName.trim()) e.userName = 'Username is required';
    else if (userName.trim().length < 5 || userName.trim().length > 30)
      e.userName = 'Must be 5–30 characters';
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      e.email = 'Please enter a valid email address';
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
      setGeneralError('Could not reach the server. If it just woke up, please try again in a few seconds.');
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
            <h1>Claim your handle and start chatting in seconds.</h1>
            <p>
              Set up your profile, discover teammates or friends by username, and exchange instant
              real-time messages across desktop and mobile.
            </p>
          </div>

          <div className="cp-feature-pills">
            <div className="cp-feature-pill">
              <span className="cp-feature-dot" />
              <span>Instant User Search</span>
            </div>
            <div className="cp-feature-pill">
              <span className="cp-feature-dot" />
              <span>Custom Profile & Bio</span>
            </div>
            <div className="cp-feature-pill">
              <span className="cp-feature-dot" />
              <span>Live Online Indicators</span>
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
            <h2>Create your account</h2>
            <p>Choose a unique username to join Pro-Chat</p>
          </div>

          {generalError && <div className="cp-alert cp-alert--error">{generalError}</div>}
          {slowNotice && !generalError && (
            <div className="cp-alert cp-alert--success">
              Waking up the backend server — first request may take up to a minute…
            </div>
          )}

          <form className="cp-form" onSubmit={handleSubmit}>
            <div className="cp-field">
              <label htmlFor="reg-name">Username</label>
              <input
                id="reg-name"
                type="text"
                placeholder="5–30 characters"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                autoFocus
                autoComplete="username"
                maxLength={30}
                className={fieldErrors.userName || fieldErrors.username ? 'is-error' : ''}
              />
              {(fieldErrors.userName || fieldErrors.username) && (
                <span className="cp-field-error">{fieldErrors.userName || fieldErrors.username}</span>
              )}
            </div>

            <div className="cp-field">
              <label htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className={fieldErrors.email ? 'is-error' : ''}
              />
              {fieldErrors.email && <span className="cp-field-error">{fieldErrors.email}</span>}
            </div>

            <div className="cp-field">
              <label htmlFor="reg-pw">Password</label>
              <div className="cp-input-wrap">
                <input
                  id="reg-pw"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="8–20 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  maxLength={20}
                  className={fieldErrors.password ? 'is-error' : ''}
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
              {fieldErrors.password && <span className="cp-field-error">{fieldErrors.password}</span>}
            </div>

            <button className="cp-btn cp-btn--primary cp-btn--lg" type="submit" disabled={loading}>
              {loading ? (
                <span className="cp-btn__loading">
                  <span className="cp-spinner" />
                  Creating account…
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="cp-auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
