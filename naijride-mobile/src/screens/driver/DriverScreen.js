// src/screens/driver/DriverScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, FlatList, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { trackingAPI, operatorAPI } from '../../services/api';
import { theme } from '../../utils/theme';

export default function DriverScreen() {
  const [trips, setTrips] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [location, setLocation] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | tracking | error
  const locationSub = useRef(null);

  useEffect(() => {
    loadTrips();
    return () => stopTracking();
  }, []);

  const loadTrips = async () => {
    try {
      const { data } = await operatorAPI.getTrips({ status: 'BOARDING' });
      setTrips(data.data || []);
    } catch {}
  };

  const startTracking = async (trip) => {
    const { status: perm } = await Location.requestForegroundPermissionsAsync();
    if (perm !== 'granted') {
      Alert.alert('Permission denied', 'Location permission is required to track your trip.');
      return;
    }

    setActiveTrip(trip);
    setTracking(true);
    setStatus('tracking');

    // Update trip status to DEPARTED
    try { await operatorAPI.updateTripStatus(trip.id, 'DEPARTED'); } catch {}

    locationSub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 8000, distanceInterval: 50 },
      async (loc) => {
        const { latitude, longitude, speed, heading } = loc.coords;
        setLocation({ lat: latitude, lng: longitude, speed });
        try {
          await trackingAPI.pushLocation(trip.id, {
            lat: latitude, lng: longitude,
            speedKph: speed ? speed * 3.6 : null,
            heading,
          });
        } catch {}
      }
    );
  };

  const stopTracking = async () => {
    if (locationSub.current) { locationSub.current.remove(); locationSub.current = null; }
    if (activeTrip) {
      try { await operatorAPI.updateTripStatus(activeTrip.id, 'ARRIVED'); } catch {}
    }
    setTracking(false); setActiveTrip(null); setStatus('idle');
  };

  const handleStop = () => {
    Alert.alert('End Trip', 'Mark this trip as arrived?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'End Trip', style: 'destructive', onPress: stopTracking },
    ]);
  };

  if (tracking && activeTrip) {
    return (
      <View style={styles.container}>
        <View style={styles.activeHeader}>
          <Text style={styles.activeLabel}>TRIP IN PROGRESS</Text>
          <Text style={styles.activeRoute}>
            {activeTrip.route?.fromCity?.name} → {activeTrip.route?.toCity?.name}
          </Text>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Broadcasting live location</Text>
          </View>
        </View>

        <View style={styles.locationCard}>
          {location ? (
            <>
              <Text style={styles.coordLabel}>Current position</Text>
              <Text style={styles.coords}>{location.lat.toFixed(5)}, {location.lng.toFixed(5)}</Text>
              {location.speed != null && (
                <Text style={styles.speed}>{Math.round(location.speed * 3.6)} km/h</Text>
              )}
            </>
          ) : (
            <ActivityIndicator color={theme.colors.primary} />
          )}
        </View>

        <View style={styles.tips}>
          <Text style={styles.tipTitle}>Reminders</Text>
          <Text style={styles.tip}>• Keep your phone charged and data on</Text>
          <Text style={styles.tip}>• Passengers can see your live location</Text>
          <Text style={styles.tip}>• Tap "End Trip" when you arrive</Text>
        </View>

        <TouchableOpacity style={styles.stopBtn} onPress={handleStop}>
          <Text style={styles.stopBtnText}>🏁 End Trip</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>My Trips Today</Text>
      <Text style={styles.pageSub}>Select a trip to start broadcasting your location</Text>

      <FlatList
        data={trips}
        keyExtractor={(t) => t.id}
        style={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🚌</Text>
            <Text style={styles.emptyText}>No trips assigned today</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.tripCard}>
            <View>
              <Text style={styles.tripRoute}>
                {item.route?.fromCity?.name} → {item.route?.toCity?.name}
              </Text>
              <Text style={styles.tripMeta}>
                {new Date(item.departureTime).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                {' · '}{item.bus?.plateNumber}{' · '}{item.seatsBooked}/{item.seatsTotal} passengers
              </Text>
            </View>
            <TouchableOpacity style={styles.startBtn} onPress={() => startTracking(item)}>
              <Text style={styles.startBtnText}>Start</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: 20, paddingTop: 60 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: theme.colors.text },
  pageSub: { fontSize: 14, color: theme.colors.textSecondary, marginTop: 4, marginBottom: 20 },
  list: { flex: 1 },
  tripCard: { backgroundColor: '#fff', borderRadius: theme.radius.lg, padding: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...theme.shadow.sm },
  tripRoute: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  tripMeta: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  startBtn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, paddingHorizontal: 18, paddingVertical: 10 },
  startBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  activeHeader: { alignItems: 'center', marginBottom: 24 },
  activeLabel: { fontSize: 11, fontWeight: '800', color: theme.colors.success, letterSpacing: 1.5, marginBottom: 8 },
  activeRoute: { fontSize: 24, fontWeight: '800', color: theme.colors.text, textAlign: 'center' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#DCFCE7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 10 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.success },
  liveText: { fontSize: 12, fontWeight: '600', color: theme.colors.success },
  locationCard: { backgroundColor: '#fff', borderRadius: theme.radius.lg, padding: 20, alignItems: 'center', marginBottom: 20, ...theme.shadow.sm },
  coordLabel: { fontSize: 11, color: theme.colors.textMuted, letterSpacing: 0.5, marginBottom: 4 },
  coords: { fontSize: 16, fontWeight: '700', color: theme.colors.text, fontVariant: ['tabular-nums'] },
  speed: { fontSize: 28, fontWeight: '800', color: theme.colors.primary, marginTop: 8 },
  tips: { backgroundColor: '#EBF5EE', borderRadius: theme.radius.lg, padding: 16, marginBottom: 24 },
  tipTitle: { fontWeight: '700', color: theme.colors.primary, marginBottom: 8 },
  tip: { fontSize: 13, color: theme.colors.text, marginBottom: 4 },
  stopBtn: { backgroundColor: theme.colors.error, borderRadius: theme.radius.md, height: 54, alignItems: 'center', justifyContent: 'center' },
  stopBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 10 },
  emptyText: { fontSize: 15, color: theme.colors.textSecondary },
});
