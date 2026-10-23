// src/pages/LoginPage.jsx
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { sendOtp, verifyOtp, clearError } from '../store/authSlice';

export default function LoginPage() {
  const dispatch    = useDispatch();
  const navigate    = useNavigate();
  const [params]    = useSearchParams();
  const { loading, error, otpSent, otpPhone, user } = useSelector(s => s.auth);

  const [phone, setPhone] = useState('');
  const [otp,   setOtp]   = useState(['','','','','','']);
  const otpRefs = useRef([]);
  const redirect = params.get('redirect') || '/';

  useEffect(() => { if (user) navigate(redirect, { replace: true }); }, [user]);

  const handleSend = e => {
    e.preventDefault();
    if (phone.length < 10) return;
    dispatch(sendOtp(phone));
  };

  const handleOtpChange = (val, idx) => {
    const next = [...otp];
    next[idx] = val.replace(/\D/, '').slice(-1);
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (next.every(d => d !== '')) {
      dispatch(verifyOtp({ phone: otpPhone, code: next.join('') }));
    }
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = e => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const arr = pasted.split('');
      setOtp(arr);
      otpRefs.current[5]?.focus();
      dispatch(verifyOtp({ phone: otpPhone, code: pasted }));
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      {/* Left panel */}
      <div style={{
        background: 'linear-gradient(160deg, var(--green-950) 0%, var(--green-900) 60%, var(--green-800) 100%)',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: '3rem', position: 'relative', overflow: 'hidden',
      }}>
        {/* Decorative circles */}
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,160,23,.12) 0%, transparent 70%)', top: -100, right: -100 }} />
        <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(64,145,108,.15) 0%, transparent 70%)', bottom: 0, left: -50 }} />

        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', position: 'relative', zIndex: 1 }}>
          <span style={{ fontSize: '1.75rem' }}>🚌</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: '#fff', fontWeight: 700 }}>
            Naija<span style={{ color: 'var(--gold-400)' }}>Ride</span>
          </span>
        </Link>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <p style={{ color: 'var(--gold-400)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.75rem', marginBottom: '1rem' }}>
            Nigeria's #1 Travel Platform
          </p>
          <h2 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', lineHeight: 1.2, marginBottom: '1.5rem' }}>
            Your journey starts<br />with a single tap
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {['Book verified buses instantly', 'Track your bus in real time', 'Secure payments via Paystack', 'E-ticket delivered via SMS'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(212,160,23,0.2)', border: '1px solid rgba(212,160,23,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6875rem', color: 'var(--gold-400)', fontWeight: 800, flexShrink: 0 }}>✓</span>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9375rem' }}>{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8125rem', position: 'relative', zIndex: 1 }}>
          © {new Date().getFullYear()} NaijaRide Technologies Ltd.
        </p>
      </div>

      {/* Right panel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 2rem', background: '#fff' }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '0.5rem', color: 'var(--gray-900)' }}>
            {otpSent ? 'Enter OTP' : 'Welcome back'}
          </h1>
          <p style={{ color: 'var(--gray-500)', marginBottom: '2rem', fontSize: '0.9375rem' }}>
            {otpSent
              ? `We sent a 6-digit code to ${otpPhone}`
              : 'Sign in with your Nigerian phone number'}
          </p>

          {error && (
            <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 'var(--r-md)', padding: '0.875rem 1rem', marginBottom: '1.25rem', color: 'var(--error)', fontSize: '0.875rem', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {error}
              <button onClick={() => dispatch(clearError())} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--error)', fontWeight: 700, fontSize: '1rem' }}>✕</button>
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSend}>
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Phone Number</label>
                <div style={{ display: 'flex', border: '1.5px solid var(--gray-200)', borderRadius: 'var(--r-md)', overflow: 'hidden', transition: 'border-color 0.15s' }}
                  onFocusCapture={e => e.currentTarget.style.borderColor = 'var(--green-600)'}
                  onBlurCapture={e => e.currentTarget.style.borderColor = 'var(--gray-200)'}>
                  <div style={{ background: 'var(--gray-50)', padding: '0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRight: '1.5px solid var(--gray-200)', flexShrink: 0 }}>
                    <span>🇳🇬</span>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--gray-700)' }}>+234</span>
                  </div>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                    placeholder="0812 345 6789" maxLength={11}
                    style={{ flex: 1, height: '3.25rem', padding: '0 1rem', border: 'none', outline: 'none', fontSize: '1rem', color: 'var(--gray-900)', background: '#fff' }} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading || phone.length < 10}>
                {loading ? <><span className="spinner spinner-sm" style={{ borderColor: 'rgba(255,255,255,.3)', borderTopColor: '#fff' }} /> Sending OTP…</> : 'Send OTP →'}
              </button>
            </form>
          ) : (
            <div>
              <p className="form-label" style={{ marginBottom: '1rem' }}>Enter 6-digit code</p>
              <div style={{ display: 'flex', gap: '0.625rem', marginBottom: '1.5rem' }} onPaste={handlePaste}>
                {otp.map((digit, i) => (
                  <input key={i} ref={r => otpRefs.current[i] = r}
                    type="text" inputMode="numeric" maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(e.target.value, i)}
                    onKeyDown={e => handleKeyDown(e, i)}
                    style={{
                      flex: 1, height: '3.5rem', textAlign: 'center',
                      fontSize: '1.375rem', fontWeight: 800,
                      border: `2px solid ${digit ? 'var(--green-600)' : 'var(--gray-200)'}`,
                      borderRadius: 'var(--r-md)', outline: 'none',
                      background: digit ? 'var(--green-50)' : '#fff',
                      color: 'var(--gray-900)',
                      transition: 'all 0.15s',
                    }} />
                ))}
              </div>
              {loading && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                  <span className="spinner spinner-sm" /> Verifying…
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={() => dispatch(sendOtp(otpPhone))} style={{ background: 'none', border: 'none', color: 'var(--green-700)', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}>
                  Resend OTP
                </button>
                <button onClick={() => { dispatch(clearError()); window.location.reload(); }} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', fontSize: '0.875rem', cursor: 'pointer' }}>
                  Change number
                </button>
              </div>
            </div>
          )}

          <p style={{ textAlign: 'center', color: 'var(--gray-400)', fontSize: '0.8125rem', marginTop: '2rem', lineHeight: 1.6 }}>
            By continuing, you agree to our{' '}
            <Link to="/terms" style={{ color: 'var(--green-700)', fontWeight: 600 }}>Terms</Link> and{' '}
            <Link to="/privacy" style={{ color: 'var(--green-700)', fontWeight: 600 }}>Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
