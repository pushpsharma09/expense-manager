
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export default async function auth(req, res, next) {
  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: 'Authentication configuration error'
      });
    }

    const header = req.headers.authorization || '';

    const token = header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required'
      });
    }

    const payload = jwt.verify(token, secret);

    if (!payload.id) {
      return res.status(401).json({
        message: 'Invalid authentication'
      });
    }

    const user = await User.findById(payload.id)
      .select('_id name email');

    if (!user) {
      return res.status(401).json({
        message: 'Invalid authentication'
      });
    }

    req.user = user;

    return next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError' ||
        error.name === 'TokenExpiredError' ||
        error.name === 'NotBeforeError') {
      return res.status(401).json({
        message: 'Invalid or expired token'
      });
    }

    return next(error);
  }
}
