# NaijaRide API 🚌

> Inter-city travel booking backend for Nigeria — Node.js + PostgreSQL + Redis

## Stack
- **Runtime**: Node.js 20 + Express
- **Database**: PostgreSQL via Prisma ORM
- **Cache / Seat locking**: Redis
- **Payments**: Paystack
- **SMS / OTP**: Termii
- **Push notifications**: Firebase FCM
- **Deployment**: AWS ECS (Fargate) + ECR
- **CI/CD**: GitHub Actions

---

## Quick start (local)

```bash
# 1. Clone and install
npm install

# 2. Copy env file and fill in values
cp .env.example .env

# 3. Start Postgres + Redis
docker-compose up postgres redis -d

# 4. Run migrations and seed
npm run migrate:dev
npm run seed

# 5. Start dev server
npm run dev
```

Server runs at `http://localhost:3000`

---

## Docker (full stack)

```bash
docker-compose up --build
```

---

## API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/send-otp` | Send OTP to phone number |
| POST | `/api/v1/auth/verify-otp` | Verify OTP → receive JWT |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| POST | `/api/v1/auth/logout` | Revoke refresh token |

### Trips (Search)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/trips/search?fromCityId=X&toCityId=Y&date=YYYY-MM-DD` | Search available trips |
| GET | `/api/v1/trips/:id` | Get trip details |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/bookings` | Create booking (locks seats 10 min) |
| GET | `/api/v1/bookings/:id` | Get booking |
| DELETE | `/api/v1/bookings/:id` | Cancel booking |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/payments/initiate` | Init Paystack payment |
| GET | `/api/v1/payments/verify/:reference` | Verify payment |
| POST | `/api/v1/payments/webhook` | Paystack webhook (auto-confirms booking) |
| POST | `/api/v1/payments/refund` | Refund (operator only) |

### Tracking
| Method | Endpoint | Description |
|--------|----------|-------------|
| PUT | `/api/v1/tracking/:tripId/location` | Driver pushes GPS |
| GET | `/api/v1/tracking/:tripId/location` | Passenger gets live location |

### Operator Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/operators/onboard` | Register as operator |
| GET | `/api/v1/operators/dashboard` | Stats overview |
| POST | `/api/v1/operators/fleet` | Add bus |
| GET | `/api/v1/operators/fleet` | List buses |
| POST | `/api/v1/operators/drivers` | Add driver |
| POST | `/api/v1/trips` | Create trip |
| PATCH | `/api/v1/trips/:id/status` | Update trip status |

---

## Booking flow

```
1. GET /trips/search          → find a trip
2. POST /bookings             → lock seats (10 min window)
3. POST /payments/initiate    → get Paystack payment URL
4. User pays on Paystack
5. Paystack POST /payments/webhook → booking auto-confirmed + SMS sent
```

---

## Deployment (AWS ECS)

1. Push secrets to AWS Secrets Manager (see `aws/ecs-task-definition.json`)
2. Create ECR repository: `naijride-api`
3. Create ECS cluster: `naijride-cluster`
4. Add GitHub Actions secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `SUBNET_ID`, `SG_ID`
5. Push to `main` — GitHub Actions handles the rest

---

## Project structure

```
src/
├── app.js                  # Express setup
├── server.js               # Entry point
├── config/
│   ├── database.js         # Prisma singleton
│   ├── redis.js            # Redis + seat locking helpers
│   └── logger.js           # Pino logger
├── middleware/
│   ├── auth.middleware.js  # JWT protect + role guards
│   ├── error.middleware.js # Global error handler
│   └── notFound.middleware.js
├── modules/
│   ├── auth/               # OTP → JWT
│   ├── users/              # Profile, booking history
│   ├── routes/             # Cities + routes
│   ├── trips/              # Trip search + operator CRUD
│   ├── bookings/           # Seat locking + booking lifecycle
│   ├── payments/           # Paystack integration
│   ├── tracking/           # Live GPS tracking
│   ├── operators/          # Operator onboarding + fleet
│   └── notifications/      # SMS (Termii)
├── utils/
│   ├── jwt.js
│   └── response.js
prisma/
├── schema.prisma           # Full DB schema
└── seed.js                 # 15 cities, 40 routes, demo data
aws/
└── ecs-task-definition.json
.github/workflows/
└── deploy.yml              # CI/CD pipeline
```
