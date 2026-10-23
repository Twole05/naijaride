# NaijaRide Passenger Web App 🌐

React + Vite passenger-facing web application.

## Pages

| Route | Description |
|---|---|
| `/` | Homepage — hero, search widget, routes, features, testimonials |
| `/search` | Trip search results with filters and sorting |
| `/book/:tripId` | Seat selector → booking → Paystack payment |
| `/login` | Phone OTP authentication |
| `/bookings` | Booking history with ticket viewer |
| `/payment/confirm` | Payment confirmation / failure page |

## Setup

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:3001
npm run build      # production build → dist/
npm run preview    # preview production build
```

## Deploy to Vercel / Netlify

**Vercel:**
```bash
vercel --prod
```

**Netlify:** drag `dist/` folder into Netlify dashboard, set redirect rule:
```
/* /index.html 200
```

Set `VITE_API_URL` to your backend URL in environment variables.
