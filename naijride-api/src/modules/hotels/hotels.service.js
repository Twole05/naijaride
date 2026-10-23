// src/modules/hotels/hotels.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function searchHotels(filters = {}) {
  const { state, city, minPrice, maxPrice, amenity } = filters;
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));

  const where = { isActive: true };
  if (state) where.state = { contains: state, mode: 'insensitive' };
  if (city) where.city = { contains: city, mode: 'insensitive' };
  if (minPrice || maxPrice) {
    where.pricePerNightKobo = {};
    if (minPrice) where.pricePerNightKobo.gte = Number(minPrice);
    if (maxPrice) where.pricePerNightKobo.lte = Number(maxPrice);
  }

  if (amenity) where.amenities = { has: amenity };

  const skip = (page - 1) * limit;
  const hotels = await prisma.hotel.findMany({
    where,
    skip,
    take: limit,
    orderBy: { rating: 'desc' },
  });

  const total = await prisma.hotel.count({ where });

  return { hotels, total, page, limit };
}

async function getHotelById(id) {
  const hotel = await prisma.hotel.findUnique({ where: { id } });
  if (!hotel) throw new AppError('Hotel not found', 404);
  return hotel;
}

async function getHotelsByState(state) {
  return prisma.hotel.findMany({
    where: { state: { contains: state, mode: 'insensitive' }, isActive: true },
    orderBy: { rating: 'desc' },
  });
}

async function getHotelsByCity(city) {
  return prisma.hotel.findMany({
    where: { city: { contains: city, mode: 'insensitive' }, isActive: true },
    orderBy: { rating: 'desc' },
  });
}

async function createHotel(data) {
  const { name, state, city, address, description, imageUrl, pricePerNightKobo, amenities, phone, email, website, roomsAvailable } = data;

  // Check for duplicates
  const exists = await prisma.hotel.findFirst({
    where: { name, city, state },
  });
  if (exists) throw new AppError('Hotel with this name already exists in this city', 409);

  return prisma.hotel.create({
    data: {
      name,
      state,
      city,
      address,
      description,
      imageUrl,
      pricePerNightKobo: Number(pricePerNightKobo),
      amenities: amenities || [],
      phone,
      email,
      website,
      roomsAvailable: roomsAvailable === undefined ? 100 : Number(roomsAvailable),
    },
  });
}

async function updateHotel(id, data) {
  const hotel = await prisma.hotel.findUnique({ where: { id } });
  if (!hotel) throw new AppError('Hotel not found', 404);

  const { name, state, city, address, description, imageUrl, pricePerNightKobo, amenities, phone, email, website, roomsAvailable, isActive } = data;

  // Check for name/city/state duplicates (exclude current hotel)
  if (name || city || state) {
    const duplicate = await prisma.hotel.findFirst({
      where: {
        AND: [
          { id: { not: id } },
          { name: name || hotel.name },
          { city: city || hotel.city },
          { state: state || hotel.state },
        ],
      },
    });
    if (duplicate) throw new AppError('Hotel with this name already exists in this city', 409);
  }

  return prisma.hotel.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(state && { state }),
      ...(city && { city }),
      ...(address && { address }),
      ...(description !== undefined && { description }),
      ...(imageUrl && { imageUrl }),
      ...(pricePerNightKobo !== undefined && { pricePerNightKobo: Number(pricePerNightKobo) }),
      ...(amenities && { amenities }),
      ...(phone && { phone }),
      ...(email && { email }),
      ...(website && { website }),
      ...(roomsAvailable !== undefined && { roomsAvailable: Number(roomsAvailable) }),
      ...(isActive !== undefined && { isActive }),
    },
  });
}

async function deleteHotel(id) {
  const hotel = await prisma.hotel.findUnique({ where: { id } });
  if (!hotel) throw new AppError('Hotel not found', 404);

  // Soft delete
  return prisma.hotel.update({
    where: { id },
    data: { isActive: false },
  });
}

async function getStates() {
  const hotels = await prisma.hotel.findMany({
    where: { isActive: true },
    select: { state: true },
    distinct: ['state'],
  });
  return hotels.map(h => h.state).sort();
}

async function getCitiesByState(state) {
  const hotels = await prisma.hotel.findMany({
    where: { state, isActive: true },
    select: { city: true },
    distinct: ['city'],
  });
  return hotels.map(h => h.city).sort();
}

module.exports = {
  searchHotels,
  getHotelById,
  getHotelsByState,
  getHotelsByCity,
  createHotel,
  updateHotel,
  deleteHotel,
  getStates,
  getCitiesByState,
};
