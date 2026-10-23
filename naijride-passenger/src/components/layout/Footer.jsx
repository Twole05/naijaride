// src/components/layout/Footer.jsx
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand__logo">🚌 Naija<span>Ride</span></div>
            <p className="footer-brand__desc">Nigeria's most trusted inter-city travel booking platform. Safe, verified, and always on time.</p>
            <div className="footer-social" style={{ marginTop: '1.5rem' }}>
              {['𝕏', 'f', 'in', '▶'].map((s, i) => (
                <a key={i} href="#" className="footer-social__link">{s}</a>
              ))}
            </div>
          </div>
          <div>
            <p className="footer-col__title">Travel</p>
            {[['Book a Trip', '/search'], ['Popular Routes', '/routes'], ['How It Works', '/how-it-works'], ['Track My Bus', '/track']].map(([l, h]) => (
              <Link key={h} to={h} className="footer-col__link">{l}</Link>
            ))}
          </div>
          <div>
            <p className="footer-col__title">Company</p>
            {[['About Us', '/about'], ['Careers', '/careers'], ['Press', '/press'], ['Blog', '/blog']].map(([l, h]) => (
              <Link key={h} to={h} className="footer-col__link">{l}</Link>
            ))}
          </div>
          <div>
            <p className="footer-col__title">Support</p>
            {[['Help Centre', '/help'], ['Contact Us', '/contact'], ['Safety Policy', '/safety'], ['Privacy Policy', '/privacy'], ['Terms of Service', '/terms']].map(([l, h]) => (
              <Link key={h} to={h} className="footer-col__link">{l}</Link>
            ))}
            <div style={{ marginTop: '1.25rem', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--r-md)', fontSize: '0.8125rem' }}>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '0.25rem', fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>24/7 Support</p>
              <p style={{ color: '#fff', fontWeight: 700 }}>0800-NAIJRIDE</p>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p className="footer-bottom__copy">© {new Date().getFullYear()} NaijaRide Technologies Ltd. RC 1234567. All rights reserved.</p>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <Link to="/privacy" className="footer-col__link" style={{ fontSize: '0.8125rem' }}>Privacy</Link>
            <Link to="/terms" className="footer-col__link" style={{ fontSize: '0.8125rem' }}>Terms</Link>
            <Link to="/cookies" className="footer-col__link" style={{ fontSize: '0.8125rem' }}>Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
