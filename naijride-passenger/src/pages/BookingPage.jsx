// src/pages/BookingPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { tripAPI, bookingAPI, paymentAPI } from '../services/api';
import { useSelector } from 'react-redux';

const STEPS = ['Select Seats', 'Review', 'Payment'];

export default function BookingPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const [step, setStep] = useState(0);
  const [trip, setTrip] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { navigate('/login?redirect=/book/' + tripId); return; }
    tripAPI.getById(tripId).then(r => setTrip(r.data.data)).finally(() => setLoading(false));
  }, [tripId]);

  const toggleSeat = (num) => {
    setSelectedSeats(prev =>
      prev.includes(num) ? prev.filter(s => s !== num) : [...prev, num]
    );
  };

  const handleBooking = async () => {
    if (!selectedSeats.length) return;
    setSubmitting(true); setError('');
    try {
      const res = await bookingAPI.create(tripId, selectedSeats);
      setBooking(res.data.data);
      setStep(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch(e) {
      setError(e.response?.data?.message || 'Failed to hold seats. Please try again.');
    } finally { setSubmitting(false); }
  };

  const handlePayment = async () => {
    if (!booking) return;
    setSubmitting(true); setError('');
    try {
      const res = await paymentAPI.initiate(booking.id);
      window.location.href = res.data.data.authorizationUrl;
    } catch(e) {
      setError(e.response?.data?.message || 'Payment failed. Please try again.');
    } finally { setSubmitting(false); }
  };

  const fmtTime = iso => new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  const fmtDate = iso => new Date(iso).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtDur  = m => `${Math.floor(m/60)}h ${m%60 ? m%60 + 'm' : ''}`;
  const total   = selectedSeats.length * (trip?.priceNaira || 0);

  if (loading) return <><Navbar /><div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div></>;
  if (!trip) return <><Navbar /><div className="container" style={{ paddingTop: 120, textAlign: 'center' }}><h2>Trip not found</h2></div></>;

  return (
    <>
      <Navbar />
      <div style={{ background: 'var(--green-900)', padding: 'calc(72px + 2rem) 0 2rem' }}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ color: '#fff', fontSize: 'clamp(1.375rem,3vw,2rem)', marginBottom: '0.5rem' }}>
                {trip.route.fromCity.name} → {trip.route.toCity.name}
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.9375rem' }}>
                {fmtDate(trip.departureTime)} · {fmtTime(trip.departureTime)} · {trip.operator.companyName}
              </p>
            </div>
            <div style={{ background: 'rgba(212,160,23,0.2)', border: '1px solid rgba(212,160,23,0.3)', borderRadius: 'var(--r-lg)', padding: '0.75rem 1.25rem', textAlign: 'right' }}>
              <div style={{ color: 'var(--gold-300)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', marginBottom: 2 }}>PRICE PER SEAT</div>
              <div style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>₦{trip.priceNaira?.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding: '2.5rem 1.5rem 4rem' }}>
        {/* Steps */}
        <div className="steps" style={{ maxWidth: 480, margin: '0 auto 2.5rem' }}>
          {STEPS.map((s, i) => (
            <div key={s} className={`step ${i < step ? 'done' : i === step ? 'active' : ''}`}>
              <div className="step__circle">{i < step ? '✓' : i + 1}</div>
              <div className="step__label">{s}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '1.5rem', alignItems: 'start' }}>
          {/* Main panel */}
          <div>
            {step === 0 && (
              <div className="card fade-in">
                <div style={{ padding: '1.5rem 1.5rem 0' }}>
                  <h3 style={{ marginBottom: '0.5rem' }}>Choose Your Seats</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                    {trip.seatsAvailable} seats available · Select up to 6 seats
                  </p>
                </div>
                <SeatMap totalSeats={trip.seatsTotal} selectedSeats={selectedSeats} onToggle={toggleSeat} />
                {error && <div style={{ margin: '0 1.5rem 1.5rem', padding: '0.875rem 1rem', background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 'var(--r-md)', color: 'var(--error)', fontSize: '0.875rem', fontWeight: 600 }}>{error}</div>}
                <div style={{ padding: '0 1.5rem 1.5rem' }}>
                  <button className="btn btn-primary btn-full btn-lg" onClick={handleBooking}
                    disabled={!selectedSeats.length || submitting}>
                    {submitting ? <><span className="spinner spinner-sm" style={{ borderColor: 'rgba(255,255,255,.3)', borderTopColor: '#fff' }} /> Holding seats…</> : `Hold ${selectedSeats.length} Seat${selectedSeats.length !== 1 ? 's' : ''} →`}
                  </button>
                  <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '0.75rem' }}>
                    Seats held for 10 minutes while you complete payment
                  </p>
                </div>
              </div>
            )}

            {step === 1 && booking && (
              <div className="card fade-in" style={{ padding: '2rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Review Your Booking</h3>
                <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
                  {[
                    ['Route', `${trip.route.fromCity.name} → ${trip.route.toCity.name}`],
                    ['Date', fmtDate(trip.departureTime)],
                    ['Departure', fmtTime(trip.departureTime)],
                    ['Arrival', fmtTime(trip.arrivalTime)],
                    ['Duration', fmtDur(trip.route.durationMins)],
                    ['Operator', trip.operator.companyName],
                    ['Bus', `${trip.bus?.model} · ${trip.bus?.plateNumber}`],
                    ['Seats', selectedSeats.sort((a,b)=>a-b).join(', ')],
                  ].map(([l, v]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid var(--gray-100)' }}>
                      <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)', fontWeight: 600 }}>{l}</span>
                      <span style={{ fontSize: '0.9375rem', color: 'var(--gray-900)', fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background: 'var(--green-50)', border: '1px solid var(--green-100)', borderRadius: 'var(--r-lg)', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--gray-800)' }}>Booking Ref</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--green-800)', letterSpacing: '0.08em', fontSize: '1rem' }}>
                    {booking.reference?.split('-')[0].toUpperCase()}
                  </span>
                </div>
                {error && <div style={{ padding: '0.875rem 1rem', background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 'var(--r-md)', color: 'var(--error)', fontSize: '0.875rem', marginBottom: '1rem', fontWeight: 600 }}>{error}</div>}
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button className="btn btn-ghost" onClick={() => setStep(0)} style={{ color: 'var(--gray-600)' }}>← Back</button>
                  <button className="btn btn-gold btn-lg" style={{ flex: 1 }} onClick={handlePayment} disabled={submitting}>
                    {submitting ? 'Redirecting to payment…' : `Pay ₦${total.toLocaleString()} Securely`}
                  </button>
                </div>
                <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '0.75rem' }}>
                  🔒 Secured by Paystack · Card, Bank Transfer & USSD accepted
                </p>
              </div>
            )}
          </div>

          {/* Order summary sidebar */}
          <div style={{ position: 'sticky', top: 90 }}>
            <div className="card" style={{ padding: '1.5rem' }}>
              <h4 style={{ marginBottom: '1.25rem', color: 'var(--gray-900)' }}>Order Summary</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', paddingBottom: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>{trip.route.fromCity.name} → {trip.route.toCity.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Fare × {selectedSeats.length || 0}</span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--gray-800)' }}>₦{((selectedSeats.length || 0) * trip.priceNaira).toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Booking fee</span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--success)' }}>Free</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>Total</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green-800)', fontFamily: 'var(--font-display)' }}>
                  ₦{total.toLocaleString()}
                </span>
              </div>
              <div style={{ marginTop: '1.25rem', padding: '0.875rem', background: 'var(--gray-50)', borderRadius: 'var(--r-md)', fontSize: '0.8125rem', color: 'var(--gray-600)', lineHeight: 1.6 }}>
                <p style={{ fontWeight: 700, color: 'var(--gray-800)', marginBottom: '0.25rem' }}>Free Cancellation</p>
                Cancel up to 4 hours before departure for a full refund.
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {['Verified operator', 'Live bus tracking', 'E-ticket via SMS'].map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
                    <span style={{ color: 'var(--success)', fontWeight: 700 }}>✓</span> {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function SeatMap({ totalSeats, selectedSeats, onToggle }) {
  const cols = ['A', 'B', '', 'C', 'D'];
  const rows = Math.ceil(totalSeats / 4);

  return (
    <div className="seat-map" style={{ margin: '0 1.5rem 1.5rem' }}>
      <div className="seat-map__bus">
        <span className="seat-map__bus-label">DRIVER</span>
        <span className="seat-map__bus-icon">🚌</span>
        <span className="seat-map__bus-label">{totalSeats} SEATS</span>
      </div>
      {/* Column headers */}
      <div className="seat-row" style={{ marginBottom: '0.5rem' }}>
        <div className="seat-row__num" />
        {cols.map((c, i) => (
          c === '' ? <div key={i} className="seat-aisle" /> :
          <div key={i} style={{ width: '2.5rem', textAlign: 'center', fontSize: '0.6875rem', fontWeight: 700, color: 'var(--gray-400)', letterSpacing: '0.05em' }}>{c}</div>
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div className="seat-row" key={row}>
          <div className="seat-row__num">{row + 1}</div>
          {cols.map((col, ci) => {
            if (col === '') return <div key={ci} className="seat-aisle" />;
            const seatNum = row * 4 + (ci > 2 ? ci - 1 : ci) + 1;
            if (seatNum > totalSeats) return <div key={ci} style={{ width: '2.5rem' }} />;
            const isSelected = selectedSeats.includes(seatNum);
            return (
              <button key={ci} className={`seat ${isSelected ? 'seat-selected' : 'seat-available'}`}
                onClick={() => onToggle(seatNum)} title={`Seat ${seatNum}`}>
                {seatNum}
              </button>
            );
          })}
        </div>
      ))}
      <div className="seat-legend">
        {[['seat-available', 'var(--gray-200)', 'Available'], ['seat-selected', 'var(--green-800)', 'Selected'], ['seat-taken', 'var(--gray-200)', 'Taken']].map(([, bg, l]) => (
          <div key={l} className="seat-legend__item">
            <div className="seat-legend__dot" style={{ background: bg, border: l === 'Available' ? '1.5px solid var(--gray-300)' : 'none' }} />
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
