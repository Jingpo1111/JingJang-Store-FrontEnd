import { useState } from 'react';
import { useBackClose } from '../lib/backstack';
import { postJson } from '../lib/api';
import { useCooldown, cooldownStyle, useMessage } from '../lib/hooks';

// Change password via email OTP (same flow as "Forgot Password").
export default function ChangePassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);

  const [pending, setPending] = useState(null); // non-null while the OTP modal is open
  useBackClose(Boolean(pending), () => setPending(null));
  const [otp, setOtp] = useState('');
  const [otpMessage, showOtpMessage] = useMessage();
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useCooldown();

  const closeOtp = () => {
    setPending(null);
    setOtp('');
    showOtpMessage('');
    setCooldown(0);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newPassword || !confirm) return setError('❌ Please enter and confirm your new password.');
    if (newPassword !== confirm) return setError('❌ Passwords do not match!');
    if (newPassword.length < 4) return setError('❌ New password must be at least 4 characters.');

    const userId = localStorage.getItem('jj_userId');
    let email = localStorage.getItem('jj_email');
    setSending(true);
    try {
      // If email is not in localStorage, fetch from database
      if (!email && userId) {
        const info = await (await postJson('/user/get-info', { userId })).json();
        if (info.status === 'success' && info.email) {
          email = info.email;
          localStorage.setItem('jj_email', email);
        }
      }
      if (!email) return setError('❌ Registered email not found. Please log in again.');

      const data = await (await postJson('/otp/generate', { email })).json();
      if (data.status === 'SUCCESS') {
        setOtp('');
        showOtpMessage('');
        setPending({ newPassword, email, userId });
        setCooldown(60);
      } else if (data.status === 'COOLDOWN') {
        setError('⏳ ' + data.message);
      } else {
        setError('❌ Failed to generate OTP: ' + (data.message || 'Please try again.'));
      }
    } catch (err) {
      console.error('Change password error:', err);
      setError('❌ Error connecting to server. Please try again.');
    } finally {
      setSending(false);
    }
    return undefined;
  };

  const verify = async () => {
    const code = otp.trim();
    if (code.length !== 6) return showOtpMessage('Please enter the 6-digit verification code.');

    setVerifying(true);
    try {
      const data = await (await postJson('/otp/verify', { email: pending.email, otp: code })).json();
      if (data.status !== 'SUCCESS') {
        return showOtpMessage(data.message || 'Invalid or expired code. Please try again.');
      }
      const result = await (await postJson('/user/reset-password', {
        email: pending.email,
        newPassword: pending.newPassword,
        userId: pending.userId,
        resetToken: data.resetToken,
      })).json();

      closeOtp();
      if (result.status === 'success') {
        setSuccess('✅ ' + (result.message || 'Password updated successfully!'));
        setNewPassword('');
        setConfirm('');
      } else {
        setError('❌ ' + (result.message || 'Failed to update password.'));
      }
    } catch (err) {
      console.error('Verify OTP error:', err);
      showOtpMessage('Verification error. Please try again.');
    } finally {
      setVerifying(false);
    }
    return undefined;
  };

  const resend = async () => {
    setResending(true);
    showOtpMessage('');
    try {
      const data = await (await postJson('/otp/generate', { email: pending.email })).json();
      if (data.status === 'SUCCESS') {
        showOtpMessage('✅ New code sent! Valid for 5 minutes.', { color: '#2ecc71', clearAfter: 3500 });
        setCooldown(60);
      } else if (data.status === 'COOLDOWN') {
        showOtpMessage(data.message, { color: '#e67e22' });
        setCooldown(data.cooldownSeconds || 60);
      } else {
        showOtpMessage(data.message || 'Failed to resend OTP code.');
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      showOtpMessage('Connection error. Please try again.');
    } finally {
      setResending(false);
    }
  };

  let resendLabel = "Didn't receive it? Resend OTP";
  if (resending) resendLabel = 'Sending...';
  else if (cooldown > 0) resendLabel = `⏳ Resend code in ${cooldown}s`;

  return (
    <>
      <div className="settings-card">
        <h3>🔒 Change Password via Email OTP</h3>
        <p style={{ fontSize: 13, color: '#7f8c8d', marginBottom: 14, lineHeight: 1.4 }}>
          Just like Forgot Password, verify your registered email with a 6-digit code to securely set a new password.
        </p>
        <form id="change-password-form" onSubmit={submit}>
          <div className="settings-input-group">
            <label>New Password</label>
            <input type="password" id="new-password" required placeholder="Enter new password (min 4 chars)"
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="settings-input-group">
            <label>Confirm New Password</label>
            <input type="password" id="confirm-new-password" required placeholder="Confirm new password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <div id="password-error" className="password-msg error">{error}</div>
          <div id="password-success" className="password-msg success">{success}</div>
          <button type="submit" className="change-pw-btn" id="change-pw-btn" disabled={sending}>
            {sending
              ? <span className="btn-loader">⏳ Sending OTP...</span>
              : <span className="btn-text">📨 Send OTP &amp; Change Password</span>}
          </button>
        </form>
      </div>

      {pending && (
        <div id="profile-otp-modal" className="timeline-modal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
          <div className="timeline-content" style={{ maxWidth: 400, textAlign: 'center', padding: 30 }}>
            <h3 className="timeline-title" style={{ marginBottom: 10 }}>Verify Your Email</h3>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>
              We sent a 6-digit code to <br /><b id="profile-otp-email" style={{ color: '#2c3e50' }}>{pending.email}</b>
            </p>
            <input type="text" id="profile-otp-input" maxLength="6" placeholder="Enter 6-digit code"
              value={otp} onChange={(e) => setOtp(e.target.value)}
              style={{ width: '100%', padding: 12, marginBottom: 15, border: '1px solid #ccc', borderRadius: 8, textAlign: 'center', fontSize: 18, letterSpacing: 5 }} />
            <div id="profile-otp-error" style={{ color: otpMessage.color || '#e74c3c', fontSize: 13, minHeight: 20, marginBottom: 15 }}>
              {otpMessage.text}
            </div>
            <button onClick={verify} id="profile-otp-verify-btn" disabled={verifying}
              style={{ width: '100%', padding: 12, background: '#3b665b', color: 'white', border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer', transition: 'background 0.3s', marginBottom: 10 }}>
              {verifying ? '⏳ Verifying...' : 'Verify & Change Password'}
            </button>
            <button onClick={resend} id="profile-otp-resend-btn" disabled={resending || cooldown > 0}
              style={{ background: 'none', border: 'none', color: '#3b665b', cursor: 'pointer', fontSize: 14, textDecoration: 'underline', ...cooldownStyle(cooldown) }}>
              {resendLabel}
            </button>
            <button onClick={closeOtp}
              style={{ marginTop: 20, background: 'none', border: 'none', color: '#999', cursor: 'pointer', fontSize: 14 }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
