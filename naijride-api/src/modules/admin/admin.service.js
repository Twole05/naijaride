// src/modules/admin/admin.service.js
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/error.middleware');

async function getPlatformStats() {
  const now = new Date();
  const today = new Date(now); today.setHours(0,0,0,0);
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonth = new Date(now.getFullYear(), now.getMonth()-1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  const [totalUsers,newUsersToday,newUsersMonth,totalOperators,verifiedOperators,pendingOperators,totalTrips,activeTrips,tripsToday,totalBookings,bookingsMonth,revenueAll,revenueMonth,revenueLastMonth,totalBuses] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({where:{createdAt:{gte:today}}}),
    prisma.user.count({where:{createdAt:{gte:thisMonth}}}),
    prisma.operator.count(),
    prisma.operator.count({where:{isVerified:true}}),
    prisma.operator.count({where:{isVerified:false}}),
    prisma.trip.count(),
    prisma.trip.count({where:{status:{in:['BOARDING','DEPARTED']}}}),
    prisma.trip.count({where:{departureTime:{gte:today}}}),
    prisma.booking.count({where:{status:{in:['CONFIRMED','COMPLETED']}}}),
    prisma.booking.count({where:{status:{in:['CONFIRMED','COMPLETED']},createdAt:{gte:thisMonth}}}),
    prisma.payment.aggregate({where:{status:'SUCCESS'},_sum:{amountKobo:true}}),
    prisma.payment.aggregate({where:{status:'SUCCESS',paidAt:{gte:thisMonth}},_sum:{amountKobo:true}}),
    prisma.payment.aggregate({where:{status:'SUCCESS',paidAt:{gte:lastMonth,lte:lastMonthEnd}},_sum:{amountKobo:true}}),
    prisma.bus.count({where:{status:'ACTIVE'}}),
  ]);
  const revMonth=(revenueMonth._sum.amountKobo||0)/100;
  const revLast=(revenueLastMonth._sum.amountKobo||0)/100;
  return {
    users:{total:totalUsers,today:newUsersToday,thisMonth:newUsersMonth},
    operators:{total:totalOperators,verified:verifiedOperators,pending:pendingOperators},
    trips:{total:totalTrips,active:activeTrips,today:tripsToday},
    bookings:{total:totalBookings,thisMonth:bookingsMonth},
    revenue:{total:(revenueAll._sum.amountKobo||0)/100,thisMonth:revMonth,lastMonth:revLast,growth:revLast>0?Math.round(((revMonth-revLast)/revLast)*100):0},
    fleet:{activeBuses:totalBuses},
  };
}

async function getRevenueChart() {
  const months=[];
  for(let i=11;i>=0;i--){
    const d=new Date(); d.setDate(1); d.setHours(0,0,0,0); d.setMonth(d.getMonth()-i);
    const end=new Date(d.getFullYear(),d.getMonth()+1,0,23,59,59);
    const agg=await prisma.payment.aggregate({where:{status:'SUCCESS',paidAt:{gte:d,lte:end}},_sum:{amountKobo:true},_count:true});
    months.push({month:d.toLocaleDateString('en-NG',{month:'short',year:'2-digit'}),revenue:(agg._sum.amountKobo||0)/100,payments:agg._count});
  }
  return months;
}

async function getAllOperators({page=1,limit=20,search,verified}={}) {
  const skip=(page-1)*limit;
  const where={
    ...(search&&{companyName:{contains:search,mode:'insensitive'}}),
    ...(verified!==undefined&&{isVerified:verified==='true'||verified===true}),
  };
  const [operators,total]=await Promise.all([
    prisma.operator.findMany({where,skip,take:Number(limit),orderBy:{createdAt:'desc'},include:{user:{select:{phone:true,email:true,isActive:true}},buses:{select:{id:true,status:true}},_count:{select:{trips:true}}}}),
    prisma.operator.count({where}),
  ]);
  return {operators,total};
}

async function verifyOperator(operatorId,isVerified) {
  const op=await prisma.operator.findUnique({where:{id:operatorId}});
  if(!op) throw new AppError('Operator not found',404);
  return prisma.operator.update({where:{id:operatorId},data:{isVerified}});
}

async function getAllUsers({page=1,limit=20,search,role}={}) {
  const skip=(page-1)*limit;
  const where={...(role&&{role}),...(search&&{OR:[{phone:{contains:search}},{firstName:{contains:search,mode:'insensitive'}},{lastName:{contains:search,mode:'insensitive'}}]})};
  const [users,total]=await Promise.all([
    prisma.user.findMany({where,skip,take:Number(limit),orderBy:{createdAt:'desc'},select:{id:true,phone:true,email:true,firstName:true,lastName:true,role:true,isActive:true,isVerified:true,createdAt:true,_count:{select:{bookings:true}}}}),
    prisma.user.count({where}),
  ]);
  return {users,total};
}

async function suspendUser(userId,suspend) {
  return prisma.user.update({where:{id:userId},data:{isActive:!suspend}});
}

async function getAllBookings({page=1,limit=20,status,search}={}) {
  const skip=(page-1)*limit;
  const where={...(status&&{status}),...(search&&{OR:[{reference:{contains:search,mode:'insensitive'}},{user:{phone:{contains:search}}}]})};
  const [bookings,total]=await Promise.all([
    prisma.booking.findMany({where,skip,take:Number(limit),orderBy:{createdAt:'desc'},include:{user:{select:{phone:true,firstName:true,lastName:true}},trip:{include:{route:{include:{fromCity:true,toCity:true}},operator:{select:{companyName:true}}}},payment:{select:{status:true,amountKobo:true,channel:true,paidAt:true,paystackReference:true}}}}),
    prisma.booking.count({where}),
  ]);
  return {bookings,total};
}

async function getAllPayments({page=1,limit=20,status}={}) {
  const skip=(page-1)*limit;
  const where={...(status&&{status})};
  const [payments,total]=await Promise.all([
    prisma.payment.findMany({where,skip,take:Number(limit),orderBy:{createdAt:'desc'},include:{booking:{include:{user:{select:{phone:true,firstName:true,lastName:true}},trip:{include:{route:{include:{fromCity:true,toCity:true}}}}}}}}),
    prisma.payment.count({where}),
  ]);
  return {payments,total};
}

async function getCitiesAdmin() {
  return prisma.city.findMany({orderBy:{name:'asc'},include:{_count:{select:{fromRoutes:true}}}});
}

async function getAllRoutes() {
  return prisma.route.findMany({orderBy:{createdAt:'desc'},include:{fromCity:true,toCity:true,_count:{select:{trips:true}}}});
}

async function toggleCity(cityId,active) { return prisma.city.update({where:{id:cityId},data:{isActive:active}}); }
async function toggleRoute(routeId,active) { return prisma.route.update({where:{id:routeId},data:{isActive:active}}); }

module.exports = {getPlatformStats,getRevenueChart,getAllOperators,verifyOperator,getAllUsers,suspendUser,getAllBookings,getAllPayments,getCitiesAdmin,getAllRoutes,toggleCity,toggleRoute};
