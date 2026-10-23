// src/navigation/AppNavigator.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, Platform } from 'react-native';
import { useSelector } from 'react-redux';

import LoginScreen        from '../screens/auth/LoginScreen';
import HomeScreen         from '../screens/passenger/HomeScreen';
import BookingScreen      from '../screens/passenger/BookingScreen';
import MyBookingsScreen   from '../screens/passenger/MyBookingsScreen';
import TrackingScreen     from '../screens/passenger/TrackingScreen';
import ProfileScreen      from '../screens/passenger/ProfileScreen';
import DriverScreen       from '../screens/driver/DriverScreen';
import { theme }          from '../utils/theme';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

const TAB_ICON = { Search: '🔍', 'My Trips': '🎫', Profile: '👤' };

function TabIcon({ label, color, focused }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.6 }}>{TAB_ICON[label]}</Text>
    </View>
  );
}

function PassengerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor:   theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 6,
          height: Platform.OS === 'ios' ? 82 : 62,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 12,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
        tabBarIcon: ({ color, focused }) => (
          <TabIcon label={route.name} color={color} focused={focused} />
        ),
        headerShown: false,
      })}
    >
      <Tab.Screen name="Search"    component={HomeScreen}       />
      <Tab.Screen name="My Trips"  component={MyBookingsScreen} />
      <Tab.Screen name="Profile"   component={ProfileScreen}    />
    </Tab.Navigator>
  );
}

const HEADER_OPTS = (title) => ({
  headerShown: true,
  title,
  headerBackTitle: '',
  headerTintColor: theme.colors.primary,
  headerStyle: { backgroundColor: '#fff' },
  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
  headerShadowVisible: false,
});

export default function AppNavigator() {
  const { user } = useSelector(s => s.auth);
  const isDriver = user?.role === 'DRIVER';

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : isDriver ? (
          <Stack.Screen name="Driver" component={DriverScreen} />
        ) : (
          <>
            <Stack.Screen name="PassengerTabs" component={PassengerTabs} />
            <Stack.Screen name="TripDetail" component={BookingScreen}  options={HEADER_OPTS('Select Seats')} />
            <Stack.Screen name="Tracking"   component={TrackingScreen} options={{ ...HEADER_OPTS('Live Tracking'), headerStyle: { backgroundColor: 'transparent' }, headerTransparent: true, headerTintColor: '#fff' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
