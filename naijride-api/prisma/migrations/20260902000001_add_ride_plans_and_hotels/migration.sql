-- CreateEnum
CREATE TYPE "RidePlanType" AS ENUM ('PUBLIC_TRANSPORT', 'PRIVATE_CAR', 'PRIVATE_CAR_WITH_HOTEL');

-- CreateEnum
CREATE TYPE "HotelAmenity" AS ENUM ('WiFi', 'AC', 'TV', 'PARKING', 'POOL', 'RESTAURANT', 'GYM', 'LAUNDRY', 'ROOM_SERVICE');

-- AlterTable
ALTER TABLE "trips" ADD COLUMN "ridePlanId" TEXT;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN "hotelBookingId" TEXT;

-- CreateTable
CREATE TABLE "ride_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "RidePlanType" NOT NULL,
    "priceKobo" INTEGER,
    "maxPassengers" INTEGER NOT NULL,
    "amenities" TEXT[],
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ride_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotels" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "pricePerNightKobo" INTEGER NOT NULL,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "amenities" TEXT[],
    "roomsAvailable" INTEGER NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_bookings" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "checkInDate" TIMESTAMP(3) NOT NULL,
    "checkOutDate" TIMESTAMP(3) NOT NULL,
    "numberOfNights" INTEGER NOT NULL,
    "numberOfRooms" INTEGER NOT NULL,
    "totalKobo" INTEGER NOT NULL,
    "specialRequests" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ride_plans_name_type_key" ON "ride_plans"("name", "type");

-- CreateIndex
CREATE INDEX "hotels_state_idx" ON "hotels"("state");

-- CreateIndex
CREATE INDEX "hotels_city_idx" ON "hotels"("city");

-- CreateIndex
CREATE INDEX "hotels_isActive_idx" ON "hotels"("isActive");

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_ridePlanId_fkey" FOREIGN KEY ("ridePlanId") REFERENCES "ride_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_hotelBookingId_fkey" FOREIGN KEY ("hotelBookingId") REFERENCES "hotel_bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_bookings" ADD CONSTRAINT "hotel_bookings_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
