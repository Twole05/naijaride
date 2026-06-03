// src/screens/auth/LoginScreen.js
import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { sendOtp, verifyOtp, clearError } from '../../store';
import { theme } from '../../utils/theme';

export default function LoginScreen() {
  const dispatch = useDispatch();
  const { loading, error, otpSent } = useSelector((s) => s.auth);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);

  const handleSendOtp = () => {
    if (phone.length < 10) return Alert.alert('Error', 'Enter a valid Nigerian phone number');
    dispatch(sendOtp(phone));
  };

  const handleOtpChange = (val, idx) => {
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (next.every((d) => d !== '')) {
      dispatch(verifyOtp({ phone, code: next.join('') }));
    }
  };

  const handleOtpKeyPress = (e, idx) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  if (error) Alert.alert('Error', error, [{ text: 'OK', onPress: () => dispatch(clearError()) }]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🚌</Text>
        <Text style={styles.brand}>NaijaRide</Text>
        <Text style={styles.tagline}>Travel smarter across Nigeria</Text>
      </View>

      <View style={styles.card}>
        {!otpSent ? (
          <>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.phoneRow}>
              <View style={styles.flag}><Text style={styles.flagText}>🇳🇬 +234</Text></View>
              <TextInput
                style={styles.phoneInput}
                value={phone}
                onChangeText={setPhone}
                placeholder="0812 345 6789"
                keyboardType="phone-pad"
                maxLength={11}
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <TouchableOpacity style={styles.btn} onPress={handleSendOtp} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send OTP</Text>}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>Enter 6-digit code sent to {phone}</Text>
            <View style={styles.otpRow}>
              {otp.map((digit, i) => (
                <TextInput
                  key={i}
                  ref={(r) => (otpRefs.current[i] = r)}
                  style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                  value={digit}
                  onChangeText={(v) => handleOtpChange(v.slice(-1), i)}
                  onKeyPress={(e) => handleOtpKeyPress(e, i)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                />
              ))}
            </View>
            {loading && <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 16 }} />}
            <TouchableOpacity onPress={() => dispatch(sendOtp(phone))} style={styles.resend}>
              <Text style={styles.resendText}>Resend OTP</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet;
const styles = s.create({
  container: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', padding: theme.spacing.lg },
  header: { alignItems: 'center', marginBottom: theme.spacing.xl },
  logo: { fontSize: 56 },
  brand: { fontSize: 32, fontWeight: '800', color: theme.colors.primary, letterSpacing: -1 },
  tagline: { fontSize: 14, color: theme.colors.textSecondary, marginTop: 4 },
  card: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.xl, padding: theme.spacing.lg, ...theme.shadow.md },
  label: { fontSize: 14, fontWeight: '600', color: theme.colors.text, marginBottom: 10 },
  phoneRow: { flexDirection: 'row', borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, overflow: 'hidden', marginBottom: 16 },
  flag: { backgroundColor: theme.colors.surfaceAlt, paddingHorizontal: 12, justifyContent: 'center' },
  flagText: { fontSize: 14, color: theme.colors.text, fontWeight: '600' },
  phoneInput: { flex: 1, height: 52, paddingHorizontal: 12, fontSize: 16, color: theme.colors.text },
  btn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.md, height: 52, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  otpBox: { width: 46, height: 56, borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: theme.radius.md, textAlign: 'center', fontSize: 22, fontWeight: '700', color: theme.colors.text },
  otpBoxFilled: { borderColor: theme.colors.primary, backgroundColor: '#EBF5EE' },
  resend: { alignItems: 'center', marginTop: 16 },
  resendText: { color: theme.colors.primary, fontWeight: '600', fontSize: 14 },
});
