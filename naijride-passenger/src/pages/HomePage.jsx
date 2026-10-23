// src/pages/HomePage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { routeAPI } from '../services/api';

export default function HomePage() {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [passengers, setPassengers] = useState(1);

  useEffect(() => {
    routeAPI.getCities().then(r => setCities(r.data.data || []));
  }, []);

  const handleSwap = () => { const t = from; setFrom(to); setTo(t); };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!from || !to) return;
    navigate(`/search?fromCityId=${from}&toCityId=${to}&date=${date}&passengers=${passengers}`);
  };

  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = new Date().toISOString().split('T')[0];

  return (
    <>
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="container hero-content">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
            <div className="fade-in">
              <div className="hero-eyebrow">
                <span>🇳🇬</span> Nigeria's Premier Travel Platform
              </div>
              <h1 className="hero-title text-display">
                Travel Across<br />
                Nigeria with <span className="gold">Confidence</span>
              </h1>
              <p className="hero-subtitle">
                Book verified inter-city buses in seconds. Real-time tracking, secure payments, and guaranteed seats on every journey.
              </p>
              <div className="hero-actions">
                <button onClick={() => document.getElementById('search-widget')?.scrollIntoView({ behavior: 'smooth' })} className="btn btn-gold btn-lg">
                  Book a Trip Now
                </button>
                <a href="/how-it-works" className="btn btn-lg" style={{ color: 'rgba(255,255,255,.8)', border: '1px solid rgba(255,255,255,.2)' }}>
                  How It Works →
                </a>
              </div>
              <div className="hero-stats">
                {[['50,000+', 'Happy Travellers'], ['200+', 'Routes Covered'], ['98%', 'On-Time Rate'], ['24/7', 'Support']].map(([v, l]) => (
                  <div key={l}>
                    <div className="hero-stat__value">{v}</div>
                    <div className="hero-stat__label">{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Search widget on desktop hero */}
            <div className="fade-in fade-in-delay-2" id="search-widget">
              <div className="search-widget">
                <p className="search-widget__title">🔍 Find Your Trip</p>
                <form onSubmit={handleSearch}>
                  <div className="search-grid">
                    <div className="form-group">
                      <label className="form-label">From</label>
                      <select className="form-input form-select" value={from} onChange={e => setFrom(e.target.value)} required>
                        <option value="">Departure city</option>
                        {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                      </select>
                    </div>
                    <button type="button" className="search-swap" onClick={handleSwap} title="Swap cities">⇄</button>
                    <div className="form-group">
                      <label className="form-label">To</label>
                      <select className="form-input form-select" value={to} onChange={e => setTo(e.target.value)} required>
                        <option value="">Destination city</option>
                        {cities.filter(c => c.id !== from).map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="search-bottom">
                    <div className="form-group">
                      <label className="form-label">Travel Date</label>
                      <input type="date" className="form-input" value={date} min={minDate} onChange={e => setDate(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Passengers</label>
                      <select className="form-input form-select" value={passengers} onChange={e => setPassengers(Number(e.target.value))}>
                        {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} Passenger{n > 1 ? 's' : ''}</option>)}
                      </select>
                    </div>
                    <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                      <label className="form-label" style={{ opacity: 0 }}>Search</label>
                      <button type="submit" className="btn btn-primary btn-full">Search Trips</button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Popular routes ──────────────────────────────────────────────── */}
      <section className="section" style={{ background: '#fff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <p style={{ color: 'var(--green-700)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.8125rem', marginBottom: '0.75rem' }}>Most Booked</p>
            <h2>Popular Routes</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {POPULAR_ROUTES.map(r => (
              <button key={r.from + r.to} onClick={() => navigate(`/search?from=${r.from}&to=${r.to}`)}
                style={{
                  background: 'linear-gradient(135deg, var(--green-900) 0%, var(--green-800) 100%)',
                  borderRadius: 'var(--r-xl)', padding: '1.25rem 1.5rem',
                  display: 'flex', flexDirection: 'column', gap: '0.5rem',
                  cursor: 'pointer', transition: 'all 0.2s', border: 'none',
                  textAlign: 'left',
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'none'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ color: '#fff', fontWeight: 800, fontSize: '1rem' }}>{r.from}</span>
                  <span style={{ color: 'var(--gold-400)', fontSize: '0.75rem' }}>→</span>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600, fontSize: '0.875rem' }}>{r.to}</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                  <span style={{ color: 'var(--gold-400)', fontWeight: 800, fontSize: '0.9375rem' }}>from {r.price}</span>
                  <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '999px' }}>{r.duration}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <p style={{ color: 'var(--green-700)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.8125rem', marginBottom: '0.75rem' }}>Why Choose Us</p>
            <h2>Everything you need for a great journey</h2>
          </div>
          <div className="features-grid">
            {FEATURES.map(f => (
              <div key={f.title} className="feature-card">
                <div className="feature-card__icon">{f.icon}</div>
                <h4 className="feature-card__title">{f.title}</h4>
                <p className="feature-card__desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <section className="section" style={{ background: 'var(--green-950)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ color: '#fff' }}>Book in 3 simple steps</h2>
            <p style={{ color: 'rgba(255,255,255,0.5)', marginTop: '0.5rem' }}>From search to seat in under 2 minutes</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '2rem' }}>
            {HOW_STEPS.map((s, i) => (
              <div key={s.title} style={{ textAlign: 'center' }}>
                <div style={{
                  width: '4rem', height: '4rem', borderRadius: '50%',
                  background: 'rgba(212,160,23,0.15)', border: '2px solid rgba(212,160,23,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 1.25rem', fontSize: '1.5rem',
                }}>{s.icon}</div>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--gold-500)', color: 'var(--green-950)', fontWeight: 800, fontSize: '0.8125rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '-2.5rem auto 1rem', position: 'relative', zIndex: 1 }}>{i + 1}</div>
                <h4 style={{ color: '#fff', marginBottom: '0.5rem' }}>{s.title}</h4>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────────── */}
      <section className="section" style={{ background: 'var(--green-900)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ color: '#fff' }}>Loved by Nigerian Travellers</h2>
          </div>
          <div className="testimonial-grid">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="testimonial-card">
                <div className="testimonial-card__stars">★★★★★</div>
                <p className="testimonial-card__text">"{t.text}"</p>
                <div className="testimonial-card__author">
                  <div className="testimonial-card__avatar">{t.name[0]}</div>
                  <div>
                    <div className="testimonial-card__name">{t.name}</div>
                    <div className="testimonial-card__meta">{t.meta}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ──────────────────────────────────────────────────── */}
      <section style={{ background: 'linear-gradient(135deg, var(--gold-600) 0%, var(--gold-400) 100%)', padding: '4rem 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ color: 'var(--green-950)', marginBottom: '0.75rem' }}>Ready to travel smarter?</h2>
          <p style={{ color: 'rgba(10,31,20,0.7)', marginBottom: '2rem', fontSize: '1.0625rem' }}>Join 50,000+ Nigerians who trust NaijaRide for every journey</p>
          <button onClick={() => document.getElementById('search-widget')?.scrollIntoView({ behavior: 'smooth' })} className="btn btn-primary btn-lg">
            Book Your Trip →
          </button>
        </div>
      </section>

      <Footer />
    </>
  );
}

const POPULAR_ROUTES = [
  { from: 'Lagos', to: 'Abuja', price: '₦12,000', duration: '11h' },
  { from: 'Lagos', to: 'Port Harcourt', price: '₦9,500', duration: '10h' },
  { from: 'Abuja', to: 'Kano', price: '₦6,500', duration: '5h' },
  { from: 'Lagos', to: 'Ibadan', price: '₦2,000', duration: '2h' },
  { from: 'Port Harcourt', to: 'Calabar', price: '₦4,000', duration: '4h' },
  { from: 'Enugu', to: 'Lagos', price: '₦8,000', duration: '11h' },
];

const FEATURES = [
  { icon: '🔒', title: 'Verified Operators', desc: 'Every bus company is vetted and licensed. Your safety is our top priority.' },
  { icon: '📍', title: 'Live Bus Tracking', desc: 'Track your bus in real time. Know exactly where your driver is at all times.' },
  { icon: '💳', title: 'Secure Payments', desc: 'Pay safely via card, bank transfer, or USSD. Powered by Paystack.' },
  { icon: '🎫', title: 'Guaranteed Seats', desc: 'Your seat is reserved the moment you pay. No double-bookings, ever.' },
  { icon: '↩️', title: 'Easy Cancellations', desc: 'Plans changed? Cancel up to 4 hours before departure for a full refund.' },
  { icon: '📱', title: 'Instant E-Ticket', desc: 'Receive your ticket via SMS instantly. No printing needed.' },
];

const HOW_STEPS = [
  { icon: '🔍', title: 'Search Your Route', desc: 'Enter your departure city, destination, date and number of passengers.' },
  { icon: '💺', title: 'Choose Your Seat', desc: 'Browse available trips, pick your preferred seat from the bus layout.' },
  { icon: '✅', title: 'Pay & Travel', desc: 'Pay securely and receive your e-ticket instantly via SMS and email.' },
];

const TESTIMONIALS = [
  { name: 'Chioma Okafor', meta: 'Frequent traveller, Enugu–Lagos', text: 'I travel Lagos to Enugu every month. NaijaRide has made this so seamless. I book from my phone, choose my seat and just show up. No more stress at the park.' },
  { name: 'Taiwo Adeyemi', meta: 'Business traveller, Ibadan', text: 'The live tracking feature is a game changer. My wife can see exactly where I am on the road. The buses are always clean and on time.' },
  { name: 'Emeka Nwachukwu', meta: 'Student, Abuja–Kano', text: 'The prices are fair and the refund process actually works. Got my money back within 24 hours when my trip was cancelled. Highly recommend!' },
];
