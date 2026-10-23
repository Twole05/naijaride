// src/pages/PaymentConfirmPage.jsx
import { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { paymentAPI } from '../services/api';

export default function PaymentConfirmPage() {
  const [params]  = useSearchParams();
  const navigate  = useNavigate();
  const ref       = params.get('ref') || params.get('reference') || params.get('trxref');
  const [status,  setStatus]  = useState('loading'); // loading | success | failed
  const [payment, setPayment] = useState(null);

  useEffect(() => {
    if (!ref) { setStatus('failed'); return; }
    paymentAPI.verify(ref)
      .then(r => {
        const d = r.data.data;
        setPayment(d);
        setStatus(d.status === 'success' ? 'success' : 'failed');
      })
      .catch(() => setStatus('failed'));
  }, [ref]);

  if (status === 'loading') return (
    <><Navbar />
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
        <div className="spinner" style={{ width: '3rem', height: '3rem' }} />
        <p style={{ color: 'var(--gray-500)' }}>Confirming your payment…</p>
      </div>
    </>
  );

  return (
    <><Navbar />
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'calc(72px + 2rem) 1.5rem 2rem' }}>
        <div className="card" style={{ maxWidth: 480, width: '100%', padding: '3rem 2.5rem', textAlign: 'center' }}>
          {status === 'success' ? (
            <>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', fontSize: '2.25rem' }}>✅</div>
              <h2 style={{ marginBottom: '0.5rem', color: 'var(--gray-900)' }}>Booking Confirmed!</h2>
              <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>Your payment was successful. Your e-ticket has been sent via SMS.</p>
              <div style={{ background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r-lg)', padding: '1.25rem', marginBottom: '2rem', textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', fontWeight: 600 }}>Reference</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--green-800)', letterSpacing: '0.05em' }}>{ref?.toUpperCase()}</span>
                </div>
                {payment?.amount && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', fontWeight: 600 }}>Amount Paid</span>
                    <span style={{ fontWeight: 800, color: 'var(--green-800)' }}>₦{(payment.amount / 100).toLocaleString()}</span>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Link to="/bookings" className="btn btn-primary btn-full btn-lg">View My Bookings</Link>
                <Link to="/search" className="btn btn-outline btn-full">Book Another Trip</Link>
              </div>
            </>
          ) : (
            <>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', fontSize: '2.25rem' }}>❌</div>
              <h2 style={{ marginBottom: '0.5rem', color: 'var(--gray-900)' }}>Payment Failed</h2>
              <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>Your payment could not be confirmed. Your seats have been released. Please try again.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button className="btn btn-primary btn-full btn-lg" onClick={() => navigate(-1)}>Try Again</button>
                <Link to="/bookings" className="btn btn-ghost btn-full">My Bookings</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
