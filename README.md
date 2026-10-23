# NaijaRide

Public source repository for the NaijaRide passenger booking application and API.

## Included projects

- `naijride-api` — Express API, Prisma schema and migrations, and API tests.
- `naijride-passenger` — passenger web application.
- `naijride-mobile` — Expo passenger and driver application.

This repository contains the passenger-facing source and API only.

## Local development

Each application is an independent npm project. Install dependencies from its
directory with `npm ci`.

### API

Configure `naijride-api/.env` using `.env.example`, provide PostgreSQL and Redis,
then run:

```sh
cd naijride-api
npm ci
npm run generate
npm run migrate:dev
npm run dev
```

Generate a local JWT secret rather than reusing a sample or production value:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Run API unit tests with `npm test -- --runInBand src/__tests__/unit`.
The integration tests require a configured PostgreSQL test database and Redis.
The seed script inserts synthetic development records; do not run it against a
production database.

### Passenger web

Set `VITE_API_URL` in `naijride-passenger/.env` to the API base URL, then run:

```sh
cd naijride-passenger
npm ci
npm run dev
```

Build with `npm run build`.

### Mobile

Set `EXPO_PUBLIC_API_URL` and the platform-specific map configuration before
building. The checked-in Expo configuration references image assets that are not
currently present; add the required app, splash, adaptive-icon, favicon, and
notification assets before attempting a release build.

## Public repository safety

Never commit `.env` files, credentials, signing keys, production data, logs, or
generated dependencies/build output. Only `.env.example` files belong in source
control. Treat any credential that has been committed or shared as compromised
and rotate it.
