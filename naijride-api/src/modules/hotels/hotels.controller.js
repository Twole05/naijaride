// src/modules/hotels/hotels.controller.js
const service = require('./hotels.service');
const { success } = require('../../utils/response');

async function search(req, res, next) {
  try {
    const results = await service.searchHotels(req.query);
    success(res, results, 'Hotels retrieved');
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const hotel = await service.getHotelById(req.params.id);
    success(res, hotel);
  } catch (err) {
    next(err);
  }
}

async function getByState(req, res, next) {
  try {
    const hotels = await service.getHotelsByState(req.params.state);
    success(res, hotels);
  } catch (err) {
    next(err);
  }
}

async function getByCity(req, res, next) {
  try {
    const hotels = await service.getHotelsByCity(req.params.city);
    success(res, hotels);
  } catch (err) {
    next(err);
  }
}

async function getStates(req, res, next) {
  try {
    const states = await service.getStates();
    success(res, states);
  } catch (err) {
    next(err);
  }
}

async function getCities(req, res, next) {
  try {
    const { state } = req.params;
    const cities = await service.getCitiesByState(state);
    success(res, cities);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const hotel = await service.createHotel(req.body);
    success(res, hotel, 'Hotel created', 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const hotel = await service.updateHotel(req.params.id, req.body);
    success(res, hotel, 'Hotel updated');
  } catch (err) {
    next(err);
  }
}

async function deleteHotel(req, res, next) {
  try {
    await service.deleteHotel(req.params.id);
    success(res, null, 'Hotel deleted');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  search,
  getById,
  getByState,
  getByCity,
  getStates,
  getCities,
  create,
  update,
  deleteHotel,
};
