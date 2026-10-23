// src/modules/rideplans/rideplans.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function getAllPlans() {
  return prisma.ridePlan.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
}

async function getPlanById(id) {
  const plan = await prisma.ridePlan.findUnique({ where: { id } });
  if (!plan) throw new AppError('Ride plan not found', 404);
  return plan;
}

async function getPlansByType(type) {
  return prisma.ridePlan.findMany({
    where: { type, isActive: true },
    orderBy: { name: 'asc' },
  });
}

async function createPlan(data) {
  const { name, description, type, priceKobo, maxPassengers, amenities, imageUrl } = data;

  // Check for duplicates
  const exists = await prisma.ridePlan.findFirst({
    where: { name, type },
  });
  if (exists) throw new AppError('Ride plan with this name and type already exists', 409);

  return prisma.ridePlan.create({
    data: {
      name,
      description,
      type,
      priceKobo: priceKobo || 0,
      maxPassengers,
      amenities: amenities || [],
      imageUrl,
    },
  });
}

async function updatePlan(id, data) {
  const plan = await prisma.ridePlan.findUnique({ where: { id } });
  if (!plan) throw new AppError('Ride plan not found', 404);

  const { name, description, type, priceKobo, maxPassengers, amenities, imageUrl, isActive } = data;

  // Check for name/type duplicates (exclude current plan)
  if (name || type) {
    const duplicate = await prisma.ridePlan.findFirst({
      where: {
        AND: [
          { id: { not: id } },
          { name: name || plan.name },
          { type: type || plan.type },
        ],
      },
    });
    if (duplicate) throw new AppError('Ride plan with this name and type already exists', 409);
  }

  return prisma.ridePlan.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(description !== undefined && { description }),
      ...(type && { type }),
      ...(priceKobo !== undefined && { priceKobo }),
      ...(maxPassengers && { maxPassengers }),
      ...(amenities && { amenities }),
      ...(imageUrl && { imageUrl }),
      ...(isActive !== undefined && { isActive }),
    },
  });
}

async function deletePlan(id) {
  const plan = await prisma.ridePlan.findUnique({ where: { id } });
  if (!plan) throw new AppError('Ride plan not found', 404);

  // Soft delete - just set inactive
  return prisma.ridePlan.update({
    where: { id },
    data: { isActive: false },
  });
}

async function togglePlanStatus(id, isActive) {
  const plan = await prisma.ridePlan.findUnique({ where: { id } });
  if (!plan) throw new AppError('Ride plan not found', 404);

  return prisma.ridePlan.update({
    where: { id },
    data: { isActive },
  });
}

module.exports = {
  getAllPlans,
  getPlanById,
  getPlansByType,
  createPlan,
  updatePlan,
  deletePlan,
  togglePlanStatus,
};
