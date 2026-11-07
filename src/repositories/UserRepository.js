const { getDb } = require('../config/db');
const User = require('../models/User');

class UserRepository {
  async findById(id) {
    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, username, password_hash, fullname, phone, address, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return row ? { user: new User(row), passwordHash: row.password_hash } : null;
  }

  async findByEmail(email) {
    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, username, password_hash, fullname, phone, address, role, created_at FROM users WHERE LOWER(email) = LOWER(?)',
      [email]
    );
    return row ? { user: new User(row), passwordHash: row.password_hash } : null;
  }

  async findByUsername(username) {
    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, username, password_hash, fullname, phone, address, role, created_at FROM users WHERE LOWER(username) = LOWER(?)',
      [username]
    );
    return row ? { user: new User(row), passwordHash: row.password_hash } : null;
  }

  async findByEmailOrUsername(identifier) {
    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, username, password_hash, fullname, phone, address, role, created_at FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)',
      [identifier, identifier]
    );
    return row ? { user: new User(row), passwordHash: row.password_hash } : null;
  }

  async create({ email, username, passwordHash, fullname, phone = '', address = '', role = 'customer' }) {
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO users (email, username, password_hash, fullname, phone, address, role)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [email, username, passwordHash, fullname, phone, address, role]
    );
    const created = await this.findById(result.lastInsertRowid);
    return created ? created.user : null;
  }
}

module.exports = new UserRepository();
