import { useState } from 'react';
import '../styles/login.css';

import { render } from '../lib/render';
import { postJson } from '../lib/api';
import { API_BASE, FALLBACK_IMAGE } from '../config';
import { useCooldown, cooldownStyle, useMessage } from '../lib/hooks';
import { goBack } from '../lib/navigation';
import { isLoggedIn } from '../lib/session';
import GoogleIcon from '../components/GoogleIcon';

const SUBTITLES = {
  login: 'Welcome back! Please sign in to continue.',
  register: 'Create an account to start shopping!',
  otp: 'Almost there! Check your email for code (expires in 5 minutes).',
  forgot1: 'Reset your password.',
  forgot2: 'Check your email for the code (expires in 5 minutes).',
  forgot3: 'Create your new password.',
};
const RESEND = "Didn't receive it? Resend OTP";
const CONNECTION_ERROR = 'Connection error. Please try again.';
const shake = { shake: true };

const goToStore = () => { window.location.href = '/index.html'; };

function saveSession(user) {
  localStorage.setItem('jj_userId', user.userId);
  localStorage.setItem('jj_username', user.username);
  localStorage.setItem('jj_loggedIn', 'true');
  localStorage.setItem('jj_email', user.email || '');
  localStorage.setItem('jj_regDate', user.registerDate || '');
  localStorage.setItem('jj_authType', 'local');
  // Use this account's photo if it has one; never keep a previous Google user's avatar
  if (user.avatar) localStorage.setItem('jj_avatar', user.avatar);
  else localStorage.removeItem('jj_avatar');
}

function signInWithGoogle() {
  // Send the current frontend location so the backend redirects back to it (local or deployed)
  window.location.href = `${API_BASE}/auth/google?redirect=${encodeURIComponent(window.location.origin)}`;
}

// One busy flag per submit button.
function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (task) => {
    setBusy(true);
    try { await task(); } finally { setBusy(false); }
  };
  return [busy, run];
}

function ErrorText({ message, id }) {
  return (
    <div id={id} className={`error-message ${message.shake ? 'shake' : ''}`} style={{ color: message.color }}>
      {message.text}
    </div>
  );
}

function SubmitButton({ busy, label, className = 'auth-btn', ...props }) {
  return (
    <button type="button" className={className} disabled={busy} {...props}>
      {busy ? <span className="btn-loader">⏳</span> : <span className="btn-text">{label}</span>}
    </button>
  );
}

function Field({ icon, children }) {
  return (
    <div className="input-wrapper">
      <div className="input-icon">{icon}</div>
      {children}
    </div>
  );
}

const bind = (value, setValue) => ({ value, onChange: (e) => setValue(e.target.value) });

function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  return (
    <Field icon="🔒">
      <input type={visible ? 'text' : 'password'} required {...props} />
      <button type="button" className="toggle-password" onClick={() => setVisible((v) => !v)}>
        {visible ? '🙈' : '👁️'}
      </button>
    </Field>
  );
}

const codeStyle = { textAlign: 'center', letterSpacing: 8, fontSize: 22, fontWeight: 700 };

function CodeField({ id, value, setValue }) {
  return (
    <Field icon="🔑">
      <input type="text" id={id} placeholder="Enter 6-digit code" maxLength="6" required style={codeStyle} {...bind(value, setValue)} />
    </Field>
  );
}

function GoogleButton({ id, label }) {
  return (
    <>
      <div className="oauth-divider"><span>or</span></div>
      <button type="button" className="google-auth-btn" onClick={signInWithGoogle} id={id}>
        <GoogleIcon />
        <span>{label}</span>
      </button>
    </>
  );
}

// Resend button + its cooldown.
function useResend(showError, initialCooldown) {
  const [cooldown, setCooldown] = useCooldown(initialCooldown);
  const [sending, setSending] = useState(false);

  const resend = async (email, successText) => {
    setSending(true);
    showError('');
    try {
      const data = await (await postJson('/otp/generate', { email })).json();
      if (data.status === 'SUCCESS') {
        showError(successText, { color: '#2ecc71', clearAfter: 3000 });
        setCooldown(60);
      } else if (data.status === 'COOLDOWN') {
        showError(data.message, { color: '#e67e22' });
        setCooldown(data.cooldownSeconds || 60);
      } else {
        showError(data.message || 'Failed to resend OTP.');
      }
    } catch (error) {
      showError(CONNECTION_ERROR);
    } finally {
      setSending(false);
    }
  };

  const button = (id, onClick) => (
    <button type="button" className="otp-resend-btn" id={id} onClick={onClick}
      disabled={sending || cooldown > 0} style={cooldownStyle(cooldown)}>
      {sending ? 'Sending...' : cooldown > 0 ? `⏳ Resend OTP in ${cooldown}s` : RESEND}
    </button>
  );

  return { resend, button, start: setCooldown };
}

function LoginForm({ active, onForgot, initialError }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, showError] = useMessage();
  const [busy, run] = useBusy();

  const submit = (e) => {
    e.preventDefault();
    showError('');
    run(async () => {
      try {
        const result = await (await postJson('/user/login', { username: username.trim(), password })).json();
        if (result.status !== 'success') return showError(result.message, shake);
        saveSession(result);
        return goToStore();
      } catch (err) {
        return showError(CONNECTION_ERROR, shake);
      }
    });
  };

  return (
    <form id="login-form" className={`auth-form ${active ? 'active' : ''}`} onSubmit={submit}>
      <Field icon="👤">
        <input type="text" id="login-username" placeholder="Username or Email" required autoComplete="username" {...bind(username, setUsername)} />
      </Field>
      <PasswordField id="login-password" placeholder="Password" autoComplete="current-password" {...bind(password, setPassword)} />
      <ErrorText id="login-error" message={error.text || !initialError ? error : { text: initialError, shake: true }} />
      <SubmitButton busy={busy} type="submit" id="login-btn" label="Sign In" />
      <GoogleButton id="google-login-btn" label="Continue with Google" />
      <button type="button" className="forgot-password-link" onClick={onForgot}>🔑 Forgot Password?</button>
    </form>
  );
}

function RegisterForm({ active, email, setEmail, onOtpSent }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, showError] = useMessage();
  const [busy, run] = useBusy();

  const submit = (e) => {
    e.preventDefault();
    showError('');
    const data = { username: username.trim(), email: email.trim(), password };
    if (!data.email) return showError('Email is required for verification.', shake);
    if (password !== confirm) return showError('Passwords do not match!', shake);
    if (password.length < 4) return showError('Password must be at least 4 characters.', shake);

    // Check availability, then send the OTP. The account is only created once it is verified.
    return run(async () => {
      try {
        const check = await (await postJson('/user/check-register', { username: data.username, email: data.email })).json();
        if (check.status !== 'success') return showError(check.message, shake);

        const otp = await (await postJson('/otp/generate', { email: data.email })).json();
        if (otp.status === 'COOLDOWN') return showError(otp.message, shake);
        if (otp.status !== 'SUCCESS') return showError('Failed to send OTP: ' + (otp.message || 'Unknown error'), shake);

        setUsername('');
        setEmail('');
        setPassword('');
        setConfirm('');
        return onOtpSent(data);
      } catch (err) {
        return showError(CONNECTION_ERROR, shake);
      }
    });
  };

  return (
    <form id="register-form" className={`auth-form ${active ? 'active' : ''}`} onSubmit={submit}>
      <Field icon="👤">
        <input type="text" id="register-username" placeholder="Choose a Username" required {...bind(username, setUsername)} />
      </Field>
      <Field icon="📧">
        <input type="email" id="register-email" placeholder="Your Email (for OTP verification)" required {...bind(email, setEmail)} />
      </Field>
      <PasswordField id="register-password" placeholder="Create Password" autoComplete="new-password" {...bind(password, setPassword)} />
      <PasswordField id="register-confirm" placeholder="Confirm Password" autoComplete="new-password" {...bind(confirm, setConfirm)} />
      <ErrorText id="register-error" message={error} />
      <SubmitButton busy={busy} type="submit" id="register-btn" className="auth-btn register-btn" label="Create Account" />
      <GoogleButton id="google-register-btn" label="Sign up with Google" />
    </form>
  );
}

function OtpStep({ pending, onRegistered }) {
  const [code, setCode] = useState('');
  const [error, showError] = useMessage();
  const [busy, run] = useBusy();
  const resend = useResend(showError, 60); // the first code was just sent

  const verify = () => {
    showError('');
    if (code.trim().length !== 6) return showError('Please enter the 6-digit code.', shake);
    return run(async () => {
      try {
        const data = await (await postJson('/otp/verify', { email: pending.email, otp: code.trim() })).json();
        if (data.status !== 'SUCCESS') return showError(data.message || 'Invalid code. Please try again.', shake);

        const result = await (await postJson('/user/register', pending)).json();
        if (result.status !== 'success') return showError('Registration failed: ' + result.message, shake);
        saveSession(result); // auto-login
        return onRegistered(result.userId);
      } catch (err) {
        return showError('Verification failed. Please try again.', shake);
      }
    });
  };

  return (
    <div id="otp-step" className="auth-form otp-step" style={{ display: 'flex' }}>
      <div className="otp-header">
        <div className="otp-icon">📧</div>
        <h2 className="otp-title">Verify Your Email</h2>
        <p className="otp-subtitle">We sent a 6-digit code to <strong id="otp-email-display">{pending.email}</strong></p>
      </div>
      <CodeField id="otp-input" value={code} setValue={setCode} />
      <ErrorText id="otp-error" message={error} />
      <SubmitButton busy={busy} id="otp-verify-btn" onClick={verify} label="✅ Verify Code" />
      {resend.button('otp-resend-btn', () => resend.resend(pending.email, '✅ New OTP sent! Valid for 60s.'))}
    </div>
  );
}

function ForgotPassword({ onClose, onNotRegistered, setView, view }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [emailError, showEmailError] = useMessage();
  const [codeError, showCodeError] = useMessage();
  const [passwordError, showPasswordError] = useMessage();
  const [busy, run] = useBusy();
  const [done, setDone] = useState(false);
  const resend = useResend(showCodeError);

  const sendCode = () => {
    showEmailError('');
    const address = email.trim();
    if (!address) return showEmailError('Please enter your email.', shake);
    return run(async () => {
      try {
        const check = await (await postJson('/user/check-email', { email: address })).json();
        if (check.status === 'error' && check.message === 'Email not found.') {
          alert('This email is not registered. Please register first.');
          return onNotRegistered(address);
        }
        const otp = await (await postJson('/otp/generate', { email: address })).json();
        if (otp.status === 'SUCCESS') {
          setEmail(address);
          resend.start(60);
          return setView('forgot2');
        }
        if (otp.status === 'COOLDOWN') {
          resend.start(otp.cooldownSeconds || 60);
          return showEmailError(otp.message);
        }
        return showEmailError('Failed to send OTP: ' + (otp.message || 'Unknown error'));
      } catch (err) {
        return showEmailError(CONNECTION_ERROR);
      }
    });
  };

  const verify = () => {
    showCodeError('');
    if (code.trim().length !== 6) return showCodeError('Please enter the 6-digit code.', shake);
    return run(async () => {
      try {
        const data = await (await postJson('/otp/verify', { email, otp: code.trim() })).json();
        if (data.status !== 'SUCCESS') return showCodeError(data.message || 'Invalid code. Please try again.', shake);
        setToken(data.resetToken || '');
        return setView('forgot3');
      } catch (err) {
        return showCodeError('Verification failed. Please try again.');
      }
    });
  };

  const reset = () => {
    showPasswordError('');
    if (!password || !confirm) return showPasswordError('Please fill in both fields.', shake);
    if (password !== confirm) return showPasswordError('Passwords do not match!', shake);
    if (password.length < 4) return showPasswordError('Password must be at least 4 characters.', shake);
    if (!token) return showPasswordError('Verification session expired. Please verify OTP again.', shake);
    return run(async () => {
      try {
        const result = await (await postJson('/user/reset-password', { email, newPassword: password, resetToken: token })).json();
        if (result.status !== 'success') return showPasswordError(result.message, shake);
        return setDone(true);
      } catch (err) {
        return showPasswordError(CONNECTION_ERROR);
      }
    });
  };

  const step = (name) => ({ className: 'auth-form otp-step', style: { display: view === name && !done ? 'flex' : 'none' } });
  const header = (icon, title, text) => (
    <div className="otp-header">
      <div className="otp-icon">{icon}</div>
      <h2 className="otp-title">{title}</h2>
      <p className="otp-subtitle">{text}</p>
    </div>
  );

  return (
    <>
      <div id="forgot-step1" {...step('forgot1')}>
        {header('🔑', 'Forgot Password', 'Enter your registered email to receive a verification code.')}
        <Field icon="📧">
          <input type="email" id="forgot-email" placeholder="Your registered email" required {...bind(email, setEmail)} />
        </Field>
        <ErrorText id="forgot-error" message={emailError} />
        <SubmitButton busy={busy} id="forgot-send-btn" onClick={sendCode} label="📧 Send Verification Code" />
        <button type="button" className="forgot-password-link" onClick={onClose}>← Back to Login</button>
      </div>

      <div id="forgot-step2" {...step('forgot2')}>
        {header('📧', 'Verify Code', <>Enter the 6-digit code sent to <strong id="forgot-email-display">{email}</strong></>)}
        <CodeField id="forgot-otp-input" value={code} setValue={setCode} />
        <ErrorText id="forgot-otp-error" message={codeError} />
        <SubmitButton busy={busy} id="forgot-verify-btn" onClick={verify} label="✅ Verify Code" />
        {resend.button('forgot-otp-resend-btn', () => resend.resend(email, '✅ New code sent! Valid for 60s.'))}
      </div>

      <div id="forgot-step3" {...step('forgot3')}>
        {header('🔐', 'Set New Password', 'Create a new password for your account.')}
        <PasswordField id="forgot-new-password" placeholder="New Password" {...bind(password, setPassword)} />
        <PasswordField id="forgot-confirm-password" placeholder="Confirm New Password" {...bind(confirm, setConfirm)} />
        <ErrorText id="forgot-pw-error" message={passwordError} />
        <SubmitButton busy={busy} id="forgot-reset-btn" onClick={reset} label="🔐 Reset Password" />
      </div>

      {done && (
        <div id="forgot-success-modal" className="success-modal" style={{ display: 'flex' }}>
          <div className="success-content">
            <div className="success-icon">✅</div>
            <h2>Password Reset!</h2>
            <p>Your password has been changed successfully.</p>
            <p className="id-note">You can now login with your new password.</p>
            <button className="auth-btn" onClick={onClose}>🔓 Go to Login</button>
          </div>
        </div>
      )}
    </>
  );
}

function LoginPage() {
  const [view, setView] = useState('login');
  const [registerEmail, setRegisterEmail] = useState('');
  const [pending, setPending] = useState(null);
  const [newUserId, setNewUserId] = useState('');
  const [forgotKey, setForgotKey] = useState(0);
  const [oauthError, setOauthError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    return error ? '❌ Google Sign-In failed: ' + (params.get('msg') || error) : '';
  });

  const showTab = (tab) => {
    setOauthError('');
    setView(tab);
  };
  // Leaving the forgot-password flow discards what was typed into it
  const closeForgot = (next = 'login') => {
    setForgotKey((k) => k + 1);
    showTab(next);
  };
  const tabbed = view === 'login' || view === 'register';

  return (
    <>
      <div className="bg-circles">
        <div className="circle circle-1" />
        <div className="circle circle-2" />
        <div className="circle circle-3" />
      </div>

      <div className="login-container">
        <a href="/index.html" className="back-btn" onClick={(e) => { e.preventDefault(); goBack('/index.html'); }}>← Back to Store</a>

        <div className="logo-section" onClick={goToStore} style={{ cursor: 'pointer' }} title="Back to Store">
          <img src={FALLBACK_IMAGE} alt="JingJang Logo" className="login-logo" />
          <h1>JingJang Store</h1>
          <p className="subtitle">{SUBTITLES[view]}</p>
        </div>

        <div className="tab-switcher" id="tab-switcher" style={{ display: tabbed ? 'flex' : 'none' }}>
          <button className={`tab-btn ${view !== 'register' ? 'active' : ''}`} id="tab-login" onClick={() => showTab('login')}>Login</button>
          <button className={`tab-btn ${view === 'register' ? 'active' : ''}`} id="tab-register" onClick={() => showTab('register')}>Register</button>
          <div className={`tab-indicator ${view === 'register' ? 'right' : ''}`} id="tab-indicator" />
        </div>

        <LoginForm active={view === 'login'} initialError={oauthError} onForgot={() => showTab('forgot1')} />
        <RegisterForm active={view === 'register'} email={registerEmail} setEmail={setRegisterEmail}
          onOtpSent={(data) => { setPending(data); setView('otp'); }} />

        {view === 'otp' && !newUserId && <OtpStep pending={pending} onRegistered={setNewUserId} />}

        {newUserId && (
          <div id="success-modal" className="success-modal" style={{ display: 'flex' }}>
            <div className="success-content">
              <div className="success-icon">✅</div>
              <h2>Registration Successful!</h2>
              <p>Your User ID is:</p>
              <div className="user-id-display" id="new-user-id">{newUserId}</div>
              <p className="id-note">⚠️ Please save this ID! You need it to track your orders.</p>
              <button className="auth-btn" onClick={goToStore}>🎉 Go to Store</button>
            </div>
          </div>
        )}

        <ForgotPassword key={forgotKey} view={view} setView={setView} onClose={() => closeForgot('login')}
          onNotRegistered={(email) => { setRegisterEmail(email); closeForgot('register'); }} />
      </div>
    </>
  );
}

if (isLoggedIn()) window.location.href = '/index.html';
else render(<LoginPage />);
