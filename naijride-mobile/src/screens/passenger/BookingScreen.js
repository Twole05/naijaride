// src/screens/passenger/BookingScreen.js
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, Linking,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { createBooking, initiatePayment, clearBooking } from '../../store';
import { theme } from '../../utils/theme';

const SEAT_ROWS = 6;
const SEAT_COLS = 5; // 2-aisle-2+1 layout

function SeatMap({ totalSeats, takenSeats, selectedSeats, onToggle }) {
  return (
    <View style={styles.seatMap}>
      {/* Bus front indicator */}
      <View style={styles.busFront}><Text style={styles.busFrontText}>🚌 Driver</Text></View>
      {/* Column headers */}
      <View style={styles.seatRow}>
        {['A', 'B', '', 'C', 'D'].map((col, i) => (
          <View key={i} style={[styles.seatSlot, col === '' && styles.aisle]}>
            {col !== '' && <Text style={styles.seatHeader}>{col}</Text>}
          </View>
        ))}
      </View>
      {Array.from({ length: Math.ceil(totalSeats / 4) }, (_, row) => (
        <View key={row} style={styles.seatRow}>
          {['A', 'B', 'aisle', 'C', 'D'].map((col, ci) => {
            if (col === 'aisle') return <View key={ci} style={styles.aisle} />;
            const seatNum = row * 4 + (ci > 2 ? ci - 1 : ci) + 1;
            if (seatNum > totalSeats) return <View key={ci} style={styles.seatSlot} />;
            const isTaken = takenSeats.includes(seatNum);
            const isSelected = selectedSeats.includes(seatNum);
            return (
              <TouchableOpacity
                key={ci}
                style={[styles.seat, isTaken && styles.seatTaken, isSelected && styles.seatSelected]}
                onPress={() => !isTaken && onToggle(seatNum)}
                disabled={isTaken}
              >
                <Text style={[styles.seatNum, isSelected && styles.seatNumSelected]}>
                  {seatNum}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.colors.seatAvailable }]} /><Text style={styles.legendText}>Available</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.colors.seatSelected }]} /><Text style={styles.legendText}>Selected</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.colors.seatTaken }]} /><Text style={styles.legendText}>Taken</Text></View>
      </View>
    </View>
  );
}

export default function BookingScreen({ navigation }) {
  const dispatch = useDispatch();
  const { selectedTrip } = useSelector((s) => s.trips);
  const { current: booking, paymentUrl, loading } = useSelector((s) => s.bookings);
  const [selectedSeats, setSelectedSeats] = useState([]);

  const trip = selectedTrip;
  if (!trip) return null;

  const toggleSeat = (num) => {
    setSelectedSeats((prev) =>
      prev.includes(num) ? prev.filter((s) => s !== num) : [...prev, num]
    );
  };

  const handleBook = async () => {
    if (!selectedSeats.length) return Alert.alert('Select seats', 'Please select at least one seat');
    const result = await dispatch(createBooking({ tripId: trip.id, seats: selectedSeats }));
    if (result.meta.requestStatus === 'fulfilled') {
      const payResult = await dispatch(initiatePayment(result.payload.id));
      if (payResult.meta.requestStatus === 'fulfilled') {
        // Open Paystack payment page
        Linking.openURL(payResult.payload.authorizationUrl);
      }
    }
  };

  const totalPrice = selectedSeats.length * (trip.priceNaira || 0);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Trip summary */}
      <View style={styles.tripSummary}>
        <View style={styles.summaryRoute}>
          <Text style={styles.summaryCity}>{trip.route.fromCity.name}</Text>
          <Text style={styles.summaryArrow}>→</Text>
          <Text style={styles.summaryCity}>{trip.route.toCity.name}</Text>
        </View>
        <Text style={styles.summaryMeta}>
          {new Date(trip.departureTime).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
          {' · '}{trip.operator.companyName}
        </Text>
        <Text style={styles.summaryMeta}>
          {new Date(trip.departureTime).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
          {' → '}{new Date(trip.arrivalTime).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
          {' · '}{trip.bus?.amenities?.join(' · ')}
        </Text>
      </View>

      {/* Seat map */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Your Seats</Text>
        <SeatMap
          totalSeats={trip.seatsTotal}
          takenSeats={[]}
          selectedSeats={selectedSeats}
          onToggle={toggleSeat}
        />
      </View>

      {/* Price breakdown */}
      {selectedSeats.length > 0 && (
        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Price breakdown</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceText}>₦{(trip.priceNaira || 0).toLocaleString()} × {selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''}</Text>
            <Text style={styles.priceValue}>₦{totalPrice.toLocaleString()}</Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₦{totalPrice.toLocaleString()}</Text>
          </View>
          <Text style={styles.seatsSelected}>Seats: {selectedSeats.sort((a,b)=>a-b).join(', ')}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.bookBtn, (!selectedSeats.length || loading) && styles.bookBtnDisabled]}
        onPress={handleBook}
        disabled={!selectedSeats.length || loading}
      >
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.bookBtnText}>Pay ₦{totalPrice.toLocaleString()} →</Text>
        }
      </TouchableOpacity>
      <Text style={styles.disclaimer}>Seats held for 10 minutes once you proceed to payment</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  tripSummary: { backgroundColor: theme.colors.primary, padding: 20, paddingTop: 40 },
  summaryRoute: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  summaryCity: { fontSize: 22, fontWeight: '800', color: '#fff' },
  summaryArrow: { fontSize: 20, color: 'rgba(255,255,255,0.5)' },
  summaryMeta: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: theme.colors.text, marginBottom: 16 },
  seatMap: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, ...theme.shadow.sm },
  busFront: { alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: theme.colors.border, marginBottom: 10 },
  busFrontText: { fontSize: 12, fontWeight: '600', color: theme.colors.textSecondary },
  seatRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 8, gap: 6 },
  seatSlot: { width: 44, height: 36, alignItems: 'center', justifyContent: 'center' },
  seatHeader: { fontSize: 11, color: theme.colors.textMuted, fontWeight: '600' },
  aisle: { width: 20 },
  seat: { width: 44, height: 36, borderRadius: 6, backgroundColor: theme.colors.seatAvailable, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#A7F3D0' },
  seatTaken: { backgroundColor: theme.colors.seatTaken, borderColor: '#FECACA' },
  seatSelected: { backgroundColor: theme.colors.seatSelected, borderColor: theme.colors.primary },
  seatNum: { fontSize: 11, fontWeight: '700', color: theme.colors.primary },
  seatNumSelected: { color: '#fff' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.border },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  legendText: { fontSize: 11, color: theme.colors.textSecondary },
  priceCard: { marginHorizontal: 20, backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: 16, marginBottom: 16, ...theme.shadow.sm },
  priceLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary, marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  priceText: { fontSize: 14, color: theme.colors.text },
  priceValue: { fontSize: 14, fontWeight: '600', color: theme.colors.text },
  totalRow: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: 10, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: theme.colors.text },
  totalValue: { fontSize: 18, fontWeight: '800', color: theme.colors.primary },
  seatsSelected: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 6 },
  bookBtn: { marginHorizontal: 20, marginBottom: 8, backgroundColor: theme.colors.accent, borderRadius: theme.radius.md, height: 54, alignItems: 'center', justifyContent: 'center' },
  bookBtnDisabled: { opacity: 0.5 },
  bookBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  disclaimer: { textAlign: 'center', fontSize: 11, color: theme.colors.textMuted, marginBottom: 32, paddingHorizontal: 20 },
});
