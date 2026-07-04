'use strict';

const errorHandler = (err, req, res, next) => {
  console.error('[GlobalErrorHandler]', err);
  res.status(500).json({
    status:  'error',
    message: 'Internal server error.',
  });
};

module.exports = errorHandler;
