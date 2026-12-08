
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Account } from '../models/index.js';

// Check JWT configuration and generate a token.
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: userId },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '3d'
    }
  );
};

// Keep user response fields consistent across authentication endpoints.
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email
});

// REGISTER a new user.
export const register = async (req, res) => {
  const { name, email, password } = req.body;

  // Check JWT configuration before creating database records.
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: 'Server authentication configuration error'
    });
  }

  // Check whether the email is already registered.
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(409).json({
      message: 'Email already registered'
    });
  }

  // Hash password before saving it.
  const hashedPassword = await bcrypt.hash(password, 12);

  let user;

  try {
    user = await User.create({
      name,
      email,
      password: hashedPassword
    });

    // Automatically create a default Cash account.
    const defaultAccount = await Account.create({
      user: user._id,
      name: 'Cash',
      type: 'Cash'
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
      defaultAccount
    });

  } catch (error) {
    // Remove the newly created user if account creation fails.
    if (user) {
      await User.deleteOne({ _id: user._id }).catch(() => {});
    }

    // Handle duplicate email errors caused by simultaneous registrations.
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    throw error;
  }
};

// LOGIN an existing user.
export const login = async (req, res) => {
  const { email, password } = req.body;

  // Find user and explicitly include the hidden password field.
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return res.status(401).json({
      message: 'Invalid email or password'
    });
  }

  // Compare entered password with stored password hash.
  const passwordMatches = await bcrypt.compare(
    password,
    user.password
  );

  if (!passwordMatches) {
    return res.status(401).json({
      message: 'Invalid email or password'
    });
  }

  const token = generateToken(user._id);

  return res.json({
    token,
    user: formatUser(user)
  });
};

// GET currently authenticated user's information.
export const getMe = (req, res) => {
  return res.json({
    user: formatUser(req.user)
  });
};
