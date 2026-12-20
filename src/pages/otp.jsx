// Developer page for testing the OTP endpoints.
import { useState } from 'react';
import '../styles/otp.page.css';

import { render } from '../lib/render';
import { postJson } from '../lib/api';

function OtpTester() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState({ text: '', type: '' });
  const show = (text, type) => setStatus({ text, type });

  const send = async () => {
    if (!email) return alert('Enter email.');
    show('Generating & sending OTP via Resend...', 'loading');
    try {
      const data = await (await postJson('/otp/generate', { email })).json();
      if (data.status === 'SUCCESS') {
        show('✅ OTP sent straight to your Inbox! (Expires in 5 minutes)', 'success');
        setStep(2);
      } else if (data.status === 'COOLDOWN') {
        show('⏳ ' + data.message, 'error');
      } else {
        show(data.message || 'Failed to send OTP.', 'error');
      }
    } catch (error) {
      show('Execution failed. Check backend connection.', 'error');
    }
    return undefined;
  };

  const verify = async () => {
    show('Verifying...', 'loading');
    try {
      const data = await (await postJson('/otp/verify', { email, otp: code })).json();
      if (data.status === 'SUCCESS') {
        show('🎉 Success! Email verified.', 'success');
        setStep(3);
      } else {
        show(data.message || 'Invalid or expired OTP.', 'error');
      }
    } catch (error) {
      show('Verification failed.', 'error');
    }
  };

  return (
    <div className="card">
      <h2>Verify Email (EmailJS)</h2>
      {step === 1 && (
        <div id="step1">
          <input type="email" id="emailInput" placeholder="Enter your email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <button onClick={send}>Send OTP</button>
        </div>
      )}
      {step === 2 && (
        <div id="step2">
          <p style={{ fontSize: 14, color: '#666' }}>Check your inbox for the code.</p>
          <input type="text" id="otpInput" placeholder="6-digit code" maxLength="6" required value={code} onChange={(e) => setCode(e.target.value)} />
          <button onClick={verify}>Verify Code</button>
        </div>
      )}
      <p id="status" className={status.type}>{status.text}</p>
    </div>
  );
}

render(<OtpTester />);
