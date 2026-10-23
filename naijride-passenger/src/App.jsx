import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import HomePage           from './pages/HomePage';
import SearchPage         from './pages/SearchPage';
import BookingPage        from './pages/BookingPage';
import MyBookingsPage     from './pages/MyBookingsPage';
import LoginPage          from './pages/LoginPage';
import PaymentConfirmPage from './pages/PaymentConfirmPage';

function ProtectedRoute({ children }) {
  const { user } = useSelector(s => s.auth);
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/"                element={<HomePage />} />
      <Route path="/search"          element={<SearchPage />} />
      <Route path="/book/:tripId"    element={<BookingPage />} />
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/payment/confirm" element={<PaymentConfirmPage />} />
      <Route path="/bookings"        element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
      <Route path="*"                element={<Navigate to="/" replace />} />
    </Routes>
  );
}
