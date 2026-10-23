// src/components/layout/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../store/authSlice';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => { dispatch(logout()); navigate('/'); };

  return (
    <>
      <nav className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="container nav-inner">
          <Link to="/" className="nav-logo">
            <span className="nav-logo__icon">🚌</span>
            <span className="nav-logo__text">Naija<span>Ride</span></span>
          </Link>

          <div className="nav-links">
            <Link to="/search" className="nav-link">Book Trip</Link>
            <Link to="/how-it-works" className="nav-link">How It Works</Link>
            <Link to="/routes" className="nav-link">Routes</Link>
            <Link to="/about" className="nav-link">About</Link>
          </div>

          <div className="nav-links nav-cta">
            {user ? (
              <>
                <Link to="/bookings" className="nav-link">My Trips</Link>
                <div style={{ position: 'relative' }}>
                  <button className="btn btn-gold btn-sm" onClick={handleLogout}>Sign Out</button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-link">Sign In</Link>
                <Link to="/login" className="btn btn-gold btn-sm">Get Started</Link>
              </>
            )}
          </div>

          <button className="btn-icon nav-mobile-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen
                ? <><line x1="4" y1="4" x2="18" y2="18"/><line x1="18" y1="4" x2="4" y2="18"/></>
                : <><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>
              }
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div style={{
          position: 'fixed', top: 72, left: 0, right: 0, bottom: 0,
          background: 'var(--green-950)', zIndex: 999, padding: '1.5rem',
          display: 'flex', flexDirection: 'column', gap: '0.5rem',
          animation: 'fadeIn 0.2s ease'
        }}>
          {[['Book Trip', '/search'], ['How It Works', '/how-it-works'], ['Routes', '/routes'], ['About', '/about']].map(([label, href]) => (
            <Link key={href} to={href} onClick={() => setMenuOpen(false)} style={{
              color: 'rgba(255,255,255,0.8)', fontSize: '1.125rem', fontWeight: 600,
              padding: '0.875rem 0', borderBottom: '1px solid rgba(255,255,255,0.07)'
            }}>{label}</Link>
          ))}
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {user
              ? <button className="btn btn-outline btn-full" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }} onClick={handleLogout}>Sign Out</button>
              : <>
                  <Link to="/login" className="btn btn-outline btn-full" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }} onClick={() => setMenuOpen(false)}>Sign In</Link>
                  <Link to="/login" className="btn btn-gold btn-full" onClick={() => setMenuOpen(false)}>Get Started Free</Link>
                </>
            }
          </div>
        </div>
      )}
    </>
  );
}
