// src/screens/passenger/HomeScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Modal, FlatList, Platform,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { searchTrips, fetchCities, selectTrip } from '../../store';
import { theme } from '../../utils/theme';

function CityPicker({ visible, cities, onSelect, onClose, title }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.pickerContainer}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose}><Text style={styles.pickerClose}>✕</Text></TouchableOpacity>
        </View>
        <FlatList
          data={cities}
          keyExtractor={(c) => c.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.cityItem} onPress={() => { onSelect(item); onClose(); }}>
              <Text style={styles.cityName}>{item.name}</Text>
              <Text style={styles.cityState}>{item.state} State</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
}

export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const { cities, results, loading } = useSelector((s) => s.trips);
  const { user } = useSelector((s) => s.auth);

  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [date, setDate] = useState(new Date());
  const [passengers, setPassengers] = useState(1);
  const [showFrom, setShowFrom] = useState(false);
  const [showTo, setShowTo] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => { dispatch(fetchCities()); }, []);

  const handleSwap = () => { const tmp = from; setFrom(to); setTo(tmp); };

  const handleSearch = () => {
    if (!from || !to) return;
    setSearched(true);
    dispatch(searchTrips({
      fromCityId: from.id,
      toCityId: to.id,
      date: date.toISOString().split('T')[0],
      passengers,
    }));
  };

  const formatDate = (d) => d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' });

  const adjustDate = (delta) => {
    const d = new Date(date);
    d.setDate(d.getDate() + delta);
    if (d >= new Date(new Date().setHours(0,0,0,0))) setDate(d);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Greeting */}
      <View style={styles.headerSection}>
        <Text style={styles.greeting}>Good {getGreeting()},</Text>
        <Text style={styles.name}>{user?.firstName || 'Traveller'} 👋</Text>
        <Text style={styles.sub}>Where are you headed today?</Text>
      </View>

      {/* Search card */}
      <View style={styles.searchCard}>
        {/* From / To */}
        <View style={styles.routeRow}>
          <View style={styles.routeInputs}>
            <TouchableOpacity style={styles.cityInput} onPress={() => setShowFrom(true)}>
              <Text style={styles.inputLabel}>FROM</Text>
              <Text style={[styles.cityValue, !from && styles.placeholder]}>
                {from?.name || 'Departure city'}
              </Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.cityInput} onPress={() => setShowTo(true)}>
              <Text style={styles.inputLabel}>TO</Text>
              <Text style={[styles.cityValue, !to && styles.placeholder]}>
                {to?.name || 'Destination city'}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.swapBtn} onPress={handleSwap}>
            <Text style={styles.swapIcon}>⇅</Text>
          </TouchableOpacity>
        </View>

        {/* Date + Passengers */}
        <View style={styles.bottomRow}>
          <View style={styles.dateRow}>
            <TouchableOpacity onPress={() => adjustDate(-1)} style={styles.arrowBtn}>
              <Text style={styles.arrow}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.dateText}>{formatDate(date)}</Text>
            <TouchableOpacity onPress={() => adjustDate(1)} style={styles.arrowBtn}>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.paxRow}>
            <TouchableOpacity onPress={() => setPassengers(Math.max(1, passengers - 1))} style={styles.paxBtn}>
              <Text style={styles.paxBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.paxCount}>{passengers} pax</Text>
            <TouchableOpacity onPress={() => setPassengers(Math.min(10, passengers + 1))} style={styles.paxBtn}>
              <Text style={styles.paxBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.searchBtn, (!from || !to) && styles.searchBtnDisabled]}
          onPress={handleSearch}
          disabled={loading || !from || !to}
        >
          <Text style={styles.searchBtnText}>{loading ? 'Searching…' : '🔍  Search Trips'}</Text>
        </TouchableOpacity>
      </View>

      {/* Results */}
      {searched && (
        <View style={styles.results}>
          <Text style={styles.resultsHeader}>
            {results.length > 0
              ? `${results.length} trip${results.length > 1 ? 's' : ''} found`
              : 'No trips found for this route'}
          </Text>
          {results.map((trip) => (
            <TouchableOpacity
              key={trip.id}
              style={styles.tripCard}
              onPress={() => { dispatch(selectTrip(trip)); navigation.navigate('TripDetail'); }}
            >
              <View style={styles.tripTop}>
                <View>
                  <Text style={styles.tripTime}>{formatTime(trip.departureTime)}</Text>
                  <Text style={styles.tripCity}>{trip.route.fromCity.name}</Text>
                </View>
                <View style={styles.tripMiddle}>
                  <Text style={styles.duration}>{formatDuration(trip.route.durationMins)}</Text>
                  <View style={styles.tripLine}>
                    <View style={styles.dot} />
                    <View style={styles.line} />
                    <View style={styles.dot} />
                  </View>
                  <Text style={styles.seatsLeft}>{trip.seatsAvailable} seats</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.tripTime}>{formatTime(trip.arrivalTime)}</Text>
                  <Text style={styles.tripCity}>{trip.route.toCity.name}</Text>
                </View>
              </View>
              <View style={styles.tripBottom}>
                <Text style={styles.operator}>{trip.operator.companyName}</Text>
                <Text style={styles.amenities}>{trip.bus?.amenities?.join(' · ')}</Text>
                <Text style={styles.price}>₦{trip.priceNaira?.toLocaleString()}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <CityPicker visible={showFrom} cities={cities} onSelect={setFrom} onClose={() => setShowFrom(false)} title="Select departure city" />
      <CityPicker visible={showTo} cities={cities} onSelect={setTo} onClose={() => setShowTo(false)} title="Select destination city" />
    </ScrollView>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerSection: { paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 20, backgroundColor: theme.colors.primary },
  greeting: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  name: { color: '#fff', fontSize: 24, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2 },
  searchCard: { margin: 16, marginTop: -10, backgroundColor: theme.colors.surface, borderRadius: theme.radius.xl, padding: 16, ...theme.shadow.lg },
  routeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  routeInputs: { flex: 1, borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, overflow: 'hidden' },
  cityInput: { padding: 12 },
  inputLabel: { fontSize: 10, fontWeight: '700', color: theme.colors.textMuted, letterSpacing: 1, marginBottom: 2 },
  cityValue: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  placeholder: { color: theme.colors.textMuted, fontWeight: '400' },
  divider: { height: 1, backgroundColor: theme.colors.border },
  swapBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  swapIcon: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrowBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 18, color: theme.colors.text, fontWeight: '600', lineHeight: 22 },
  dateText: { fontSize: 14, fontWeight: '700', color: theme.colors.text, minWidth: 80, textAlign: 'center' },
  paxRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paxBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  paxBtnText: { fontSize: 16, color: theme.colors.text, fontWeight: '700', lineHeight: 20 },
  paxCount: { fontSize: 14, fontWeight: '600', color: theme.colors.text, minWidth: 45, textAlign: 'center' },
  searchBtn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, height: 50, alignItems: 'center', justifyContent: 'center' },
  searchBtnDisabled: { opacity: 0.5 },
  searchBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  results: { paddingHorizontal: 16, paddingBottom: 32 },
  resultsHeader: { fontSize: 14, fontWeight: '600', color: theme.colors.textSecondary, marginBottom: 10 },
  tripCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, marginBottom: 12, ...theme.shadow.sm },
  tripTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tripTime: { fontSize: 18, fontWeight: '800', color: theme.colors.text },
  tripCity: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  tripMiddle: { alignItems: 'center', flex: 1, paddingHorizontal: 8 },
  duration: { fontSize: 11, color: theme.colors.textSecondary, marginBottom: 4 },
  tripLine: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.primary },
  line: { flex: 1, height: 1.5, backgroundColor: theme.colors.border },
  seatsLeft: { fontSize: 11, color: theme.colors.success, marginTop: 4, fontWeight: '600' },
  tripBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  operator: { fontSize: 13, fontWeight: '600', color: theme.colors.text, flex: 1 },
  amenities: { fontSize: 11, color: theme.colors.textSecondary, flex: 1, textAlign: 'center' },
  price: { fontSize: 16, fontWeight: '800', color: theme.colors.accent },
  pickerContainer: { flex: 1, backgroundColor: theme.colors.background },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  pickerTitle: { fontSize: 17, fontWeight: '700', color: theme.colors.text },
  pickerClose: { fontSize: 18, color: theme.colors.textSecondary },
  cityItem: { padding: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  cityName: { fontSize: 16, fontWeight: '600', color: theme.colors.text },
  cityState: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },
});
