const bcrypt = require('bcrypt');
const userRepository = require('../repositories/UserRepository');

const SALT_ROUNDS = 10;

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class AuthService {
  async register({ email, username, password, fullname, phone = '', address = '' }) {
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanFullname = typeof fullname === 'string' ? fullname.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanUsername || !rawPassword || !cleanFullname) {
      throw createError('email, username, password, and fullname are required', 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw createError('Invalid email format', 400);
    }

    if (rawPassword.length < 6) {
      throw createError('Password must be at least 6 characters', 400);
    }

    const existingEmail = await userRepository.findByEmail(cleanEmail);
    if (existingEmail) {
      throw createError('Email is already registered', 409);
    }

    const existingUsername = await userRepository.findByUsername(cleanUsername);
    if (existingUsername) {
      throw createError('Username is already taken', 409);
    }

    const passwordHash = await bcrypt.hash(rawPassword, SALT_ROUNDS);

    const user = await userRepository.create({
      email: cleanEmail,
      username: cleanUsername,
      passwordHash,
      fullname: cleanFullname,
      phone: typeof phone === 'string' ? phone.trim() : '',
      address: typeof address === 'string' ? address.trim() : '',
      role: 'customer',
    });

    return user.toJSON();
  }

  async login({ identifier, email, username, password }) {
    const loginId = (identifier || email || username || '').trim();
    const rawPassword = typeof password === 'string' ? password : '';

    if (!loginId || !rawPassword) {
      throw createError('Email/username and password are required', 400);
    }

    const record = await userRepository.findByEmailOrUsername(loginId);
    if (!record) {
      throw createError('Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(rawPassword, record.passwordHash);
    if (!isMatch) {
      throw createError('Invalid credentials', 401);
    }

    return record.user.toSessionUser();
  }
}

module.exports = new AuthService();
