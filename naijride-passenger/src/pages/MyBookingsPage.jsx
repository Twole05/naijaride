// src/pages/MyBookingsPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { userAPI, bookingAPI } from '../services/api';
import { useSelector } from 'react-redux';

const STATUS_STYLE = {
  CONFIRMED: { bg: '#DCFCE7', color: '#166534', dot: '#16A34A' },
  PENDING:   { bg: '#FEF9C3', color: '#854D0E', dot: '#D97706' },
  CANCELLED: { bg: '#FEE2E2', color: '#991B1B', dot: '#DC2626' },
  COMPLETED: { bg: '#DBEAFE', color: '#1E40AF', dot: '#2563EB' },
  EXPIRED:   { bg: '#F3F4F6', color: '#6B7280', dot: '#9CA3AF' },
};

export default function MyBookingsPage() {
  const { user } = useSelector(s => s.auth);
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [selected, setSelected] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    userAPI.myBookings().then(r => setBookings(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  const now = new Date();
  const tabs = {
    upcoming: bookings.filter(b => b.status === 'CONFIRMED' && new Date(b.trip?.departureTime) > now),
    past:     bookings.filter(b => b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && new Date(b.trip?.departureTime) <= now)),
    cancelled: bookings.filter(b => ['CANCELLED', 'EXPIRED'].includes(b.status)),
  };

  const handleCancel = async (bookingId) => {
    if (!confirm('Cancel this booking? A refund will be processed if you paid.')) return;
    setCancelling(true);
    try {
      await bookingAPI.cancel(bookingId);
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'CANCELLED' } : b));
      setSelected(null);
    } catch(e) {
      alert(e.response?.data?.message || 'Cancellation failed');
    } finally { setCancelling(false); }
  };

  const fmtDate = iso => new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fmtTime = iso => new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <Navbar />
      <div className="page-hero">
        <div className="container">
          <h1 className="page-hero__title">My Trips</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: '0.5rem' }}>
            {bookings.length} booking{bookings.length !== 1 ? 's' : ''} total
          </p>
        </div>
      </div>

      <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.25rem', background: 'var(--gray-100)', borderRadius: 'var(--r-lg)', padding: '0.25rem', marginBottom: '2rem', width: 'fit-content' }}>
          {Object.entries({ upcoming: 'Upcoming', past: 'Past', cancelled: 'Cancelled' }).map(([key, label]) => (
            <button key={key} onClick={() => setActiveTab(key)}
              style={{
                padding: '0.625rem 1.25rem', borderRadius: 'var(--r-md)',
                fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', border: 'none',
                background: activeTab === key ? '#fff' : 'transparent',
                color: activeTab === key ? 'var(--gray-900)' : 'var(--gray-500)',
                boxShadow: activeTab === key ? 'var(--shadow-sm)' : 'none',
                transition: 'all 0.15s',
              }}>
              {label} ({tabs[key].length})
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" />
          </div>
        ) : tabs[activeTab].length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon">🎫</span>
            <h3 className="empty-state__title">No {activeTab} trips</h3>
            <p className="empty-state__desc">{activeTab === 'upcoming' ? "You don't have any upcoming trips. Book one now!" : `No ${activeTab} trips to show.`}</p>
            {activeTab === 'upcoming' && <button className="btn btn-primary" onClick={() => navigate('/search')}>Book a Trip</button>}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {tabs[activeTab].map(b => {
              const st = STATUS_STYLE[b.status] || STATUS_STYLE.EXPIRED;
              const canTrack = b.status === 'CONFIRMED' && ['DEPARTED', 'BOARDING'].includes(b.trip?.status);
              return (
                <div key={b.id} className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => setSelected(b)}>
                  <div style={{ padding: '1.25rem 1.5rem', display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '1.25rem', alignItems: 'center' }}>
                    {/* Date block */}
                    <div style={{ background: 'var(--green-900)', borderRadius: 'var(--r-lg)', padding: '0.75rem 1rem', textAlign: 'center', minWidth: 60 }}>
                      <div style={{ color: 'var(--gold-400)', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1 }}>
                        {new Date(b.trip?.departureTime).getDate()}
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2 }}>
                        {new Date(b.trip?.departureTime).toLocaleDateString('en-NG', { month: 'short' })}
                      </div>
                    </div>
                    {/* Trip info */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.375rem' }}>
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--gray-900)' }}>
                          {b.trip?.route?.fromCity?.name}
                        </span>
                        <span style={{ color: 'var(--gray-300)', fontSize: '0.875rem' }}>→</span>
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--gray-900)' }}>
                          {b.trip?.route?.toCity?.name}
                        </span>
                        <span style={{ ...st, background: st.bg, borderRadius: 'var(--r-full)', padding: '2px 10px', fontSize: '0.6875rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ width: 5, height: 5, borderRadius: '50%', background: st.dot, display: 'inline-block' }} />
                          {b.status}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        {[
                          [fmtTime(b.trip?.departureTime), ''],
                          [b.trip?.operator?.companyName, ''],
                          [`Seats: ${b.seatNumbers?.join(', ')}`, ''],
                          [`₦${((b.totalKobo||0)/100).toLocaleString()}`, 'var(--green-700)'],
                        ].map(([v, c], i) => (
                          <span key={i} style={{ fontSize: '0.8125rem', color: c || 'var(--gray-500)', fontWeight: c ? 700 : 500 }}>{v}</span>
                        ))}
                      </div>
                    </div>
                    {/* Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
                      {canTrack && (
                        <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); navigate(`/track/${b.id}`); }}>
                          📍 Track
                        </button>
                      )}
                      <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)', fontFamily: 'monospace' }}>
                        {b.reference?.split('-')[0].toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ticket modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Booking Details</h3>
              <button onClick={() => setSelected(null)} style={{ background: 'var(--gray-100)', border: 'none', borderRadius: 'var(--r-full)', width: 32, height: 32, cursor: 'pointer', fontSize: '1rem', color: 'var(--gray-600)' }}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <div className="ticket">
                <div className="ticket__header">
                  <div className="ticket__logo">🚌 NaijaRide</div>
                  <div className="ticket__route">
                    <span className="ticket__city">{selected.trip?.route?.fromCity?.name}</span>
                    <span className="ticket__arrow">→</span>
                    <span className="ticket__city">{selected.trip?.route?.toCity?.name}</span>
                  </div>
                </div>
                <div className="ticket__body">
                  <div className="ticket__grid">
                    {[
                      ['Date', fmtDate(selected.trip?.departureTime)],
                      ['Departs', fmtTime(selected.trip?.departureTime)],
                      ['Arrives', fmtTime(selected.trip?.arrivalTime)],
                      ['Seats', selected.seatNumbers?.join(', ')],
                      ['Operator', selected.trip?.operator?.companyName],
                      ['Amount', `₦${((selected.totalKobo||0)/100).toLocaleString()}`],
                    ].map(([l, v]) => (
                      <div key={l}>
                        <div className="ticket__field__label">{l}</div>
                        <div className="ticket__field__value">{v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="ticket__divider" />
                  <div className="ticket__ref">{selected.reference?.toUpperCase()}</div>
                </div>
              </div>
              {selected.status === 'CONFIRMED' && new Date(selected.trip?.departureTime) > new Date() && (
                <button className="btn btn-full" style={{ marginTop: '1rem', background: '#FEE2E2', color: 'var(--error)', fontWeight: 700 }}
                  onClick={() => handleCancel(selected.id)} disabled={cancelling}>
                  {cancelling ? 'Cancelling…' : 'Cancel Booking'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <Footer />
    </>
  );
}
