// src/screens/passenger/TrackingScreen.js
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { trackingAPI } from '../../services/api';
import { theme } from '../../utils/theme';

const POLL_INTERVAL = 10000; // 10 seconds

export default function TrackingScreen({ route }) {
  const { booking } = route.params;
  const mapRef = useRef(null);
  const intervalRef = useRef(null);

  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [path, setPath] = useState([]);

  const tripId = booking?.trip?.id;
  const fromCity = booking?.trip?.route?.fromCity;
  const toCity = booking?.trip?.route?.toCity;

  const fetchLocation = async () => {
    try {
      const { data } = await trackingAPI.getLocation(tripId);
      const loc = data.data;
      setLocation(loc);
      setError(null);
      setPath((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.latitude !== loc.lat || last.longitude !== loc.lng) {
          return [...prev, { latitude: loc.lat, longitude: loc.lng }];
        }
        return prev;
      });
      mapRef.current?.animateToRegion({
        latitude: loc.lat, longitude: loc.lng,
        latitudeDelta: 0.05, longitudeDelta: 0.05,
      }, 800);
    } catch (e) {
      setError(e.response?.data?.message || 'Location unavailable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();
    intervalRef.current = setInterval(fetchLocation, POLL_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, []);

  const initialRegion = fromCity ? {
    latitude: fromCity.lat, longitude: fromCity.lng,
    latitudeDelta: 2, longitudeDelta: 2,
  } : { latitude: 9.0765, longitude: 7.3986, latitudeDelta: 5, longitudeDelta: 5 };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        showsUserLocation
        showsTraffic
      >
        {location && (
          <Marker
            coordinate={{ latitude: location.lat, longitude: location.lng }}
            title="Your bus"
            description={location.speedKph ? `${Math.round(location.speedKph)} km/h` : 'Speed unknown'}
          >
            <View style={styles.busMarker}><Text style={styles.busMarkerText}>🚌</Text></View>
          </Marker>
        )}
        {path.length > 1 && (
          <Polyline coordinates={path} strokeColor={theme.colors.primary} strokeWidth={3} lineDashPattern={[8, 4]} />
        )}
        {fromCity && (
          <Marker coordinate={{ latitude: fromCity.lat, longitude: fromCity.lng }} title={fromCity.name} pinColor="green" />
        )}
        {toCity && (
          <Marker coordinate={{ latitude: toCity.lat, longitude: toCity.lng }} title={toCity.name} pinColor="red" />
        )}
      </MapView>

      {/* Info overlay */}
      <View style={styles.infoCard}>
        <View style={styles.routeRow}>
          <Text style={styles.city}>{fromCity?.name}</Text>
          <Text style={styles.arrow}>→</Text>
          <Text style={styles.city}>{toCity?.name}</Text>
        </View>

        {loading && <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 8 }} />}

        {error && <Text style={styles.error}>{error}</Text>}

        {location && !loading && (
          <View style={styles.statusRow}>
            <View style={[styles.liveChip, !location.isLive && styles.liveChipStale]}>
              <View style={[styles.liveDot, !location.isLive && styles.liveDotStale]} />
              <Text style={[styles.liveText, !location.isLive && styles.liveTextStale]}>
                {location.isLive ? 'LIVE' : 'LAST KNOWN'}
              </Text>
            </View>
            {location.speedKph != null && (
              <Text style={styles.speed}>{Math.round(location.speedKph)} km/h</Text>
            )}
            <Text style={styles.updated}>
              Updated {formatAgo(location.updatedAt)}
            </Text>
          </View>
        )}

        <Text style={styles.seats}>Your seats: {booking.seatNumbers?.join(', ')}</Text>
        <Text style={styles.ref}>Ref: {booking.reference?.split('-')[0].toUpperCase()}</Text>
      </View>

      {/* Refresh button */}
      <TouchableOpacity style={styles.refreshBtn} onPress={fetchLocation}>
        <Text style={styles.refreshText}>↻</Text>
      </TouchableOpacity>
    </View>
  );
}

function formatAgo(iso) {
  const secs = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (secs < 60) return `${secs}s ago`;
  return `${Math.floor(secs / 60)}m ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  busMarker: { backgroundColor: theme.colors.primary, borderRadius: 20, padding: 6, borderWidth: 2, borderColor: '#fff' },
  busMarkerText: { fontSize: 18 },
  infoCard: {
    position: 'absolute', bottom: 32, left: 16, right: 16,
    backgroundColor: '#fff', borderRadius: theme.radius.xl,
    padding: 16, ...theme.shadow.lg,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  city: { fontSize: 18, fontWeight: '800', color: theme.colors.text },
  arrow: { fontSize: 16, color: theme.colors.textSecondary },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.full },
  liveChipStale: { backgroundColor: '#FEF9C3' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  liveDotStale: { backgroundColor: theme.colors.warning },
  liveText: { fontSize: 10, fontWeight: '800', color: theme.colors.success, letterSpacing: 0.5 },
  liveTextStale: { color: theme.colors.warning },
  speed: { fontSize: 13, fontWeight: '700', color: theme.colors.text },
  updated: { fontSize: 11, color: theme.colors.textMuted },
  seats: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  ref: { fontSize: 11, color: theme.colors.textMuted, marginTop: 2 },
  error: { color: theme.colors.error, fontSize: 13, marginTop: 4 },
  refreshBtn: {
    position: 'absolute', top: 60, right: 16,
    backgroundColor: '#fff', width: 44, height: 44,
    borderRadius: 22, alignItems: 'center', justifyContent: 'center',
    ...theme.shadow.md,
  },
  refreshText: { fontSize: 22, color: theme.colors.primary, fontWeight: '700' },
});
