// src/screens/passenger/ProfileScreen.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store';
import { theme } from '../../utils/theme';

export default function ProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const [notifications, setNotifications] = useState(true);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => dispatch(logout()) },
    ]);
  };

  const MENU = [
    { section: 'Account', items: [
      { icon: '🎫', label: 'My Bookings', onPress: () => navigation.navigate('MyBookings') },
      { icon: '👤', label: 'Edit Profile', onPress: () => {} },
      { icon: '🔔', label: 'Notifications', right: <Switch value={notifications} onValueChange={setNotifications} trackColor={{ true: theme.colors.primary }} />, onPress: null },
    ]},
    { section: 'Support', items: [
      { icon: '❓', label: 'Help Centre', onPress: () => {} },
      { icon: '📞', label: 'Contact Support', onPress: () => {} },
      { icon: '⭐', label: 'Rate the App', onPress: () => {} },
    ]},
    { section: 'Legal', items: [
      { icon: '📄', label: 'Terms of Service', onPress: () => {} },
      { icon: '🔒', label: 'Privacy Policy', onPress: () => {} },
    ]},
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.firstName?.[0]}{user?.lastName?.[0]}</Text>
        </View>
        <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
        <Text style={styles.phone}>{user?.phone}</Text>
        {user?.isVerified && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Verified</Text>
          </View>
        )}
      </View>

      {/* Menu */}
      {MENU.map(section => (
        <View key={section.section} style={styles.section}>
          <Text style={styles.sectionLabel}>{section.section}</Text>
          <View style={styles.sectionCard}>
            {section.items.map((item, i) => (
              <TouchableOpacity key={item.label} style={[styles.menuItem, i < section.items.length - 1 && styles.menuItemBorder]}
                onPress={item.onPress} activeOpacity={item.onPress ? 0.6 : 1}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.menuIcon}><Text style={styles.menuIconText}>{item.icon}</Text></View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                {item.right || <Text style={styles.menuArrow}>›</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      {/* Logout */}
      <View style={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
        <Text style={styles.version}>NaijaRide v1.0.0 · Made with ❤️ in Nigeria</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.primary, padding: 24, paddingTop: 60, alignItems: 'center' },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(212,160,23,0.3)', borderWidth: 3, borderColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 24, fontWeight: '800', color: theme.colors.accent },
  name: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 4 },
  phone: { fontSize: 14, color: 'rgba(255,255,255,0.6)' },
  verifiedBadge: { backgroundColor: 'rgba(22,163,74,0.2)', borderWidth: 1, borderColor: 'rgba(22,163,74,0.4)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8 },
  verifiedText: { fontSize: 12, fontWeight: '700', color: '#86EFAC' },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, paddingHorizontal: 4 },
  sectionCard: { backgroundColor: '#fff', borderRadius: theme.radius.xl, overflow: 'hidden', ...theme.shadow.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  menuItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  menuIconText: { fontSize: 16 },
  menuLabel: { fontSize: 15, fontWeight: '600', color: theme.colors.text },
  menuArrow: { fontSize: 20, color: theme.colors.textMuted, fontWeight: '300' },
  logoutBtn: { marginTop: 8, backgroundColor: '#FEE2E2', borderRadius: theme.radius.lg, height: 52, alignItems: 'center', justifyContent: 'center' },
  logoutText: { color: '#DC2626', fontWeight: '800', fontSize: 15 },
  version: { textAlign: 'center', fontSize: 12, color: theme.colors.textMuted, marginTop: 16 },
});
