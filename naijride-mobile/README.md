# NaijaRide Mobile App 📱

React Native (Expo) passenger & driver app.

## Setup

```bash
npm install
cp .env.example .env    # add your API URL + Google Maps key
npx expo start
```

## Screens

**Passenger**
- Login — phone OTP authentication
- Home/Search — search trips by city, date, passengers
- Booking — seat map selector, hold seats, pay via Paystack
- My Trips — booking history, ticket details, live tracking button
- Tracking — real-time bus location on Google Maps
- Profile — settings, notifications, logout

**Driver**
- Driver Home — list of today's assigned trips
- Active Trip — GPS broadcasting, speed display, end trip

## Build for production

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Configure
eas build:configure

# Build
eas build --platform android   # APK / AAB
eas build --platform ios       # IPA (requires Apple Developer account)

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

## Environment variables

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_URL` | Backend API base URL |
| `EXPO_PUBLIC_GOOGLE_MAPS_KEY` | Google Maps API key |
