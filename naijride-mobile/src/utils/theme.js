// src/utils/theme.js
export const theme = {
  colors: {
    primary: '#1B4332',       // Deep forest green (Nigeria flag)
    primaryLight: '#2D6A4F',
    accent: '#F4A261',        // Warm amber — Nigerian sunset
    accentDark: '#E76F51',
    background: '#F8F4EF',    // Warm off-white
    surface: '#FFFFFF',
    surfaceAlt: '#F0EBE3',
    text: '#1A1A2E',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    success: '#16A34A',
    error: '#DC2626',
    warning: '#D97706',
    border: '#E5E0D8',
    white: '#FFFFFF',
    black: '#000000',
    // Seat states
    seatAvailable: '#D1FAE5',
    seatSelected: '#1B4332',
    seatTaken: '#FEE2E2',
  },
  spacing: {
    xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
  },
  radius: {
    sm: 6, md: 12, lg: 16, xl: 24, full: 999,
  },
  font: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
    sizes: { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, xxxl: 32 },
  },
  shadow: {
    sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
    md: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
    lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  },
};
