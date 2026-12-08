
export default (err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Server error';

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    status = 400;
    message = err.message;
  }

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid resource ID';
  }

  // Duplicate MongoDB document
  if (err.code === 11000) {
    status = 409;
    message = 'A record with this value already exists';
  }

  // Invalid JSON request body
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON request body';
  }

  // Don't expose internal server details
  if (status >= 500) {
    status = 500;
    message = 'Internal server error';
  }

  res.status(status).json({ message });
};
