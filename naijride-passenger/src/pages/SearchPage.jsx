// src/pages/SearchPage.jsx
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { tripAPI, routeAPI } from '../services/api';

const SORT_OPTIONS = [
  { value: 'departure', label: 'Earliest Departure' },
  { value: 'price_asc', label: 'Lowest Price' },
  { value: 'price_desc', label: 'Highest Price' },
  { value: 'duration', label: 'Shortest Duration' },
];

export default function SearchPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('departure');
  const [filters, setFilters] = useState({ ac: false, wifi: false, maxPrice: '' });

  const fromId = params.get('fromCityId');
  const toId   = params.get('toCityId');
  const date   = params.get('date') || new Date().toISOString().split('T')[0];
  const pax    = params.get('passengers') || 1;

  useEffect(() => {
    routeAPI.getCities().then(r => setCities(r.data.data || []));
  }, []);

  useEffect(() => {
    if (!fromId || !toId) return;
    setLoading(true);
    tripAPI.search({ fromCityId: fromId, toCityId: toId, date, passengers: pax })
      .then(r => setTrips(r.data.data || []))
      .catch(() => setTrips([]))
      .finally(() => setLoading(false));
  }, [fromId, toId, date, pax]);

  const fromCity = cities.find(c => c.id === fromId);
  const toCity   = cities.find(c => c.id === toId);

  const sorted = [...trips]
    .filter(t => {
      if (filters.ac && !t.bus?.amenities?.includes('AC')) return false;
      if (filters.wifi && !t.bus?.amenities?.includes('WiFi')) return false;
      if (filters.maxPrice && t.priceNaira > Number(filters.maxPrice)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'price_asc')  return a.priceNaira - b.priceNaira;
      if (sort === 'price_desc') return b.priceNaira - a.priceNaira;
      if (sort === 'duration')   return a.route.durationMins - b.route.durationMins;
      return new Date(a.departureTime) - new Date(b.departureTime);
    });

  const fmtTime = iso => new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  const fmtDur  = m => `${Math.floor(m/60)}h${m%60 ? ` ${m%60}m` : ''}`;

  /* date nav */
  const goDate = (delta) => {
    const d = new Date(date); d.setDate(d.getDate() + delta);
    const nd = d.toISOString().split('T')[0];
    navigate(`/search?fromCityId=${fromId}&toCityId=${toId}&date=${nd}&passengers=${pax}`);
  };

  return (
    <>
      <Navbar />

      {/* Route banner */}
      <div className="page-hero">
        <div className="container">
          <div className="page-hero__breadcrumb">
            <a href="/">Home</a> <span>/</span> <span>Search Results</span>
          </div>
          <h1 className="page-hero__title" style={{ fontSize: 'clamp(1.5rem,4vw,2.5rem)' }}>
            {fromCity?.name || '…'} → {toCity?.name || '…'}
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: '0.5rem', fontSize: '0.9375rem' }}>
            {new Date(date).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            {' · '}{pax} passenger{pax > 1 ? 's' : ''}
          </p>
          {/* Date navigation */}
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            {[-1, 0, 1, 2, 3].map(delta => {
              const d = new Date(date); d.setDate(d.getDate() + delta);
              const ds = d.toISOString().split('T')[0];
              const isActive = ds === date;
              return (
                <button key={delta}
                  onClick={() => navigate(`/search?fromCityId=${fromId}&toCityId=${toId}&date=${ds}&passengers=${pax}`)}
                  style={{
                    padding: '0.5rem 1rem', borderRadius: 'var(--r-md)',
                    fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', border: 'none',
                    background: isActive ? 'var(--gold-500)' : 'rgba(255,255,255,0.1)',
                    color: isActive ? 'var(--green-950)' : 'rgba(255,255,255,0.7)',
                    transition: 'all 0.15s',
                  }}>
                  {delta === 0 ? 'Today' : d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container" style={{ padding: '2rem 1.5rem 4rem', display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* ── Filters sidebar ── */}
        <aside style={{ position: 'sticky', top: '90px' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <h4 style={{ marginBottom: '1.25rem', color: 'var(--gray-900)' }}>Filter Results</h4>

            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--gray-500)', marginBottom: '0.75rem' }}>Amenities</p>
              {[['ac', '❄️ Air Conditioning'], ['wifi', '📶 WiFi']].map(([key, label]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: 'pointer', marginBottom: '0.625rem' }}>
                  <input type="checkbox" checked={filters[key]} onChange={e => setFilters(f => ({ ...f, [key]: e.target.checked }))}
                    style={{ width: 16, height: 16, accentColor: 'var(--green-700)', cursor: 'pointer' }} />
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>{label}</span>
                </label>
              ))}
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--gray-500)', marginBottom: '0.75rem' }}>Max Price (₦)</p>
              <input type="number" className="form-input" placeholder="e.g. 15000"
                value={filters.maxPrice} onChange={e => setFilters(f => ({ ...f, maxPrice: e.target.value }))} />
            </div>

            <button className="btn btn-ghost btn-full btn-sm" onClick={() => setFilters({ ac: false, wifi: false, maxPrice: '' })}
              style={{ color: 'var(--gray-500)', borderTop: '1px solid var(--gray-200)', paddingTop: '1rem', marginTop: '0.5rem', borderRadius: 0 }}>
              Clear Filters
            </button>
          </div>
        </aside>

        {/* ── Results ── */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p style={{ fontSize: '0.9375rem', color: 'var(--gray-600)' }}>
              {loading ? 'Searching…' : `${sorted.length} trip${sorted.length !== 1 ? 's' : ''} found`}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', fontWeight: 600 }}>Sort by:</label>
              <select className="form-input" style={{ height: '2.5rem', width: 'auto' }} value={sort} onChange={e => setSort(e.target.value)}>
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[1,2,3].map(i => <SkeletonCard key={i} />)}
            </div>
          ) : sorted.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <span className="empty-state__icon">🚌</span>
                <h3 className="empty-state__title">No trips found</h3>
                <p className="empty-state__desc">Try a different date or remove some filters.</p>
                <button className="btn btn-primary" onClick={() => goDate(1)}>Check Tomorrow</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {sorted.map(trip => (
                <div key={trip.id} className="trip-card"
                  onClick={() => navigate(`/book/${trip.id}`)}>
                  <div className="trip-card__header">
                    <div className="trip-card__route">
                      <div className="trip-card__city">
                        <div className="trip-card__time">{fmtTime(trip.departureTime)}</div>
                        <div className="trip-card__name">{trip.route.fromCity.name}</div>
                      </div>
                      <div className="trip-card__line">
                        <div className="trip-card__duration">{fmtDur(trip.route.durationMins)}</div>
                        <div className="trip-card__track">
                          <div className="trip-card__dot"></div>
                          <div className="trip-card__dash"></div>
                          <div className="trip-card__dot"></div>
                        </div>
                        <div style={{ fontSize: '0.6875rem', color: 'var(--success)', fontWeight: 600 }}>
                          {trip.seatsAvailable} seats left
                        </div>
                      </div>
                      <div className="trip-card__city" style={{ textAlign: 'right' }}>
                        <div className="trip-card__time">{fmtTime(trip.arrivalTime)}</div>
                        <div className="trip-card__name">{trip.route.toCity.name}</div>
                      </div>
                    </div>
                  </div>
                  <div className="trip-card__footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--green-800)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.6875rem' }}>
                        {trip.operator.companyName[0]}
                      </span>
                      <span className="trip-card__operator">{trip.operator.companyName}</span>
                    </div>
                    <div className="trip-card__amenities">
                      {trip.bus?.amenities?.map(a => <span key={a} className="trip-card__amenity">{a}</span>)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <span className="trip-card__price">₦{trip.priceNaira?.toLocaleString()}</span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--gray-400)' }}>per seat</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

function SkeletonCard() {
  return (
    <div className="card" style={{ padding: '1.25rem', animation: 'pulse 1.5s ease infinite' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {[80, 120, 80].map((w, i) => (
          <div key={i} style={{ width: w, height: 40, background: 'var(--gray-200)', borderRadius: 8 }} />
        ))}
      </div>
      <div style={{ height: 1, background: 'var(--gray-100)', margin: '1rem 0' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ width: 120, height: 16, background: 'var(--gray-100)', borderRadius: 4 }} />
        <div style={{ width: 80, height: 24, background: 'var(--gray-200)', borderRadius: 6 }} />
      </div>
    </div>
  );
}
