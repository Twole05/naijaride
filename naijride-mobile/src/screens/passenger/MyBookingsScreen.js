// src/screens/passenger/MyBookingsScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { userAPI } from '../../services/api';
import { theme } from '../../utils/theme';

const STATUS_COLORS = {
  CONFIRMED: { bg: '#DCFCE7', text: '#166534' },
  PENDING:   { bg: '#FEF9C3', text: '#854D0E' },
  CANCELLED: { bg: '#FEE2E2', text: '#991B1B' },
  COMPLETED: { bg: '#EFF6FF', text: '#1E40AF' },
  EXPIRED:   { bg: '#F3F4F6', text: '#6B7280' },
};

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const { data } = await userAPI.myBookings();
      setBookings(data.data);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const renderBooking = ({ item }) => {
    const colors = STATUS_COLORS[item.status] || STATUS_COLORS.EXPIRED;
    const dep = new Date(item.trip?.departureTime);
    const canTrack = item.status === 'CONFIRMED' && item.trip?.status === 'DEPARTED';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.route}>
              {item.trip?.route?.fromCity?.name} → {item.trip?.route?.toCity?.name}
            </Text>
            <Text style={styles.operator}>{item.trip?.operator?.companyName}</Text>
          </View>
          <View style={[styles.statusChip, { backgroundColor: colors.bg }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.details}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>
              {dep.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Time</Text>
            <Text style={styles.detailValue}>
              {dep.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Seats</Text>
            <Text style={styles.detailValue}>{item.seatNumbers?.join(', ')}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={[styles.detailValue, { color: theme.colors.primary, fontWeight: '700' }]}>
              ₦{((item.totalKobo || 0) / 100).toLocaleString()}
            </Text>
          </View>
        </View>

        <Text style={styles.ref}>REF: {item.reference?.split('-')[0].toUpperCase()}</Text>

        {canTrack && (
          <TouchableOpacity
            style={styles.trackBtn}
            onPress={() => navigation.navigate('Tracking', { booking: item })}
          >
            <Text style={styles.trackBtnText}>📍 Track Live</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      data={bookings}
      keyExtractor={(b) => b.id}
      renderItem={renderBooking}
      onRefresh={() => load(true)}
      refreshing={refreshing}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🎫</Text>
          <Text style={styles.emptyTitle}>No bookings yet</Text>
          <Text style={styles.emptySub}>Search for a trip and book your first ride</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: theme.radius.lg, padding: 16, marginBottom: 12, ...theme.shadow.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  route: { fontSize: 16, fontWeight: '800', color: theme.colors.text },
  operator: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.full },
  statusText: { fontSize: 11, fontWeight: '700' },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 10 },
  detailItem: {},
  detailLabel: { fontSize: 10, color: theme.colors.textMuted, fontWeight: '600', letterSpacing: 0.5, marginBottom: 2 },
  detailValue: { fontSize: 13, color: theme.colors.text, fontWeight: '600' },
  ref: { fontSize: 11, color: theme.colors.textMuted, marginBottom: 10 },
  trackBtn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, height: 40, alignItems: 'center', justifyContent: 'center' },
  trackBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.colors.text },
  emptySub: { fontSize: 14, color: theme.colors.textSecondary, marginTop: 4 },
});
