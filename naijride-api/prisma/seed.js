// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const cities = [
  { name: 'Lagos', state: 'Lagos', lat: 6.5244, lng: 3.3792 },
  { name: 'Abuja', state: 'FCT', lat: 9.0765, lng: 7.3986 },
  { name: 'Kano', state: 'Kano', lat: 12.0022, lng: 8.5920 },
  { name: 'Port Harcourt', state: 'Rivers', lat: 4.8156, lng: 7.0498 },
  { name: 'Ibadan', state: 'Oyo', lat: 7.3775, lng: 3.9470 },
  { name: 'Benin City', state: 'Edo', lat: 6.3350, lng: 5.6037 },
  { name: 'Enugu', state: 'Enugu', lat: 6.4584, lng: 7.5464 },
  { name: 'Kaduna', state: 'Kaduna', lat: 10.5167, lng: 7.4333 },
  { name: 'Owerri', state: 'Imo', lat: 5.4836, lng: 7.0352 },
  { name: 'Calabar', state: 'Cross River', lat: 4.9517, lng: 8.3220 },
  { name: 'Uyo', state: 'Akwa Ibom', lat: 5.0110, lng: 7.9162 },
  { name: 'Warri', state: 'Delta', lat: 5.5167, lng: 5.7500 },
  { name: 'Jos', state: 'Plateau', lat: 9.8965, lng: 8.8583 },
  { name: 'Ilorin', state: 'Kwara', lat: 8.5000, lng: 4.5500 },
  { name: 'Onitsha', state: 'Anambra', lat: 6.1667, lng: 6.7833 },
];

const routes = [
  // Lagos hub
  { from: 'Lagos', to: 'Abuja', distanceKm: 767, durationMins: 660 },
  { from: 'Lagos', to: 'Ibadan', distanceKm: 128, durationMins: 120 },
  { from: 'Lagos', to: 'Benin City', distanceKm: 326, durationMins: 300 },
  { from: 'Lagos', to: 'Port Harcourt', distanceKm: 667, durationMins: 600 },
  { from: 'Lagos', to: 'Warri', distanceKm: 500, durationMins: 480 },
  { from: 'Lagos', to: 'Enugu', distanceKm: 720, durationMins: 660 },
  // Abuja hub
  { from: 'Abuja', to: 'Kano', distanceKm: 348, durationMins: 300 },
  { from: 'Abuja', to: 'Kaduna', distanceKm: 186, durationMins: 180 },
  { from: 'Abuja', to: 'Jos', distanceKm: 278, durationMins: 300 },
  { from: 'Abuja', to: 'Port Harcourt', distanceKm: 762, durationMins: 660 },
  { from: 'Abuja', to: 'Enugu', distanceKm: 480, durationMins: 420 },
  // South-South
  { from: 'Port Harcourt', to: 'Owerri', distanceKm: 66, durationMins: 90 },
  { from: 'Port Harcourt', to: 'Calabar', distanceKm: 218, durationMins: 240 },
  { from: 'Port Harcourt', to: 'Uyo', distanceKm: 116, durationMins: 150 },
  { from: 'Warri', to: 'Benin City', distanceKm: 100, durationMins: 120 },
  // South-East
  { from: 'Enugu', to: 'Onitsha', distanceKm: 96, durationMins: 120 },
  { from: 'Enugu', to: 'Owerri', distanceKm: 164, durationMins: 180 },
  // North
  { from: 'Kano', to: 'Kaduna', distanceKm: 190, durationMins: 180 },
  { from: 'Kano', to: 'Jos', distanceKm: 310, durationMins: 300 },
  // West
  { from: 'Ibadan', to: 'Ilorin', distanceKm: 200, durationMins: 180 },
  { from: 'Ilorin', to: 'Abuja', distanceKm: 305, durationMins: 300 },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Cities
  console.log('→ Creating cities...');
  await Promise.all(
    cities.map((c) =>
      prisma.city.upsert({ where: { name: c.name }, update: {}, create: c })
    )
  );

  const cityMap = Object.fromEntries(
    (await prisma.city.findMany()).map((c) => [c.name, c.id])
  );

  // Routes (both directions)
  console.log('→ Creating routes...');
  for (const r of routes) {
    const fromId = cityMap[r.from];
    const toId = cityMap[r.to];

    await prisma.route.upsert({
      where: { fromCityId_toCityId: { fromCityId: fromId, toCityId: toId } },
      update: {},
      create: { fromCityId: fromId, toCityId: toId, distanceKm: r.distanceKm, durationMins: r.durationMins },
    });

    // Reverse direction
    await prisma.route.upsert({
      where: { fromCityId_toCityId: { fromCityId: toId, toCityId: fromId } },
      update: {},
      create: { fromCityId: toId, toCityId: fromId, distanceKm: r.distanceKm, durationMins: r.durationMins },
    });
  }

  // Demo operator
  console.log('→ Creating demo operator...');
  const demoUser = await prisma.user.upsert({
    where: { phone: '+2340000000000' },
    update: {},
    create: {
      phone: '+2340000000000',
      firstName: 'Demo',
      lastName: 'Operator',
      role: 'OPERATOR',
      isVerified: true,
    },
  });

  const demoOperator = await prisma.operator.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      companyName: 'Demo Transport',
      rcNumber: 'RC-DEMO-0000',
      address: '1 Demo Road, Lagos',
      isVerified: true,
    },
  });

  // Demo bus
  const demoBus = await prisma.bus.upsert({
    where: { plateNumber: 'DEMO-000' },
    update: {},
    create: {
      operatorId: demoOperator.id,
      plateNumber: 'DEMO-000',
      model: 'Toyota Coaster',
      capacity: 30,
      amenities: ['AC', 'WiFi'],
    },
  });

  // Demo trips: Lagos → Abuja for next 7 days
  const lagosAbuja = await prisma.route.findFirst({
    where: {
      fromCity: { name: 'Lagos' },
      toCity: { name: 'Abuja' },
    },
  });

  if (lagosAbuja) {
    for (let i = 0; i < 7; i++) {
      const departure = new Date();
      departure.setDate(departure.getDate() + i);
      departure.setHours(7, 0, 0, 0);

      const arrival = new Date(departure);
      arrival.setMinutes(arrival.getMinutes() + lagosAbuja.durationMins);

      await prisma.trip.create({
        data: {
          routeId: lagosAbuja.id,
          operatorId: demoOperator.id,
          busId: demoBus.id,
          departureTime: departure,
          arrivalTime: arrival,
          priceKobo: 1200000, // ₦12,000
          seatsTotal: 30,
        },
      }).catch(() => {}); // Skip if duplicate
    }
  }

  console.log('✅ Seed complete!');
  console.log(`   ${cities.length} cities`);
  console.log(`   ${routes.length * 2} routes (bidirectional)`);
  console.log(`   1 demo operator (Demo Transport)`);
  console.log(`   7 demo trips (Lagos → Abuja)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
