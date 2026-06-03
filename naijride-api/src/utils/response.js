// src/utils/response.js

function success(res, data = {}, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

function created(res, data = {}, message = 'Created') {
  return success(res, data, message, 201);
}

function paginate(res, items, total, page, limit, message = 'Success') {
  return res.json({
    success: true,
    message,
    data: items,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / limit),
    },
  });
}

module.exports = { success, created, paginate };
