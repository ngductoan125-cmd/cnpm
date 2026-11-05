class User {
  constructor({
    id,
    email,
    username,
    fullname,
    phone = '',
    address = '',
    role = 'customer',
    created_at,
    createdAt,
  }) {
    this.id = id;
    this.email = email;
    this.username = username;
    this.fullname = fullname;
    this.phone = phone || '';
    this.address = address || '';
    this.role = role || 'customer';
    this.createdAt = createdAt || created_at || null;
  }

  toSessionUser() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      fullname: this.fullname,
      role: this.role,
    };
  }

  toJSON() {
    return {
      id: this.id,
      email: this.email,
      username: this.username,
      fullname: this.fullname,
      phone: this.phone,
      address: this.address,
      role: this.role,
      createdAt: this.createdAt,
    };
  }
}

module.exports = User;
