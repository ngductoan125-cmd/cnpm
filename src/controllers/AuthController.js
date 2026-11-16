const authService = require('../services/AuthService');

class AuthController {
  async register(req, res) {
    try {
      const user = await authService.register(req.body || {});
      return res.status(201).json({ user });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
  }

  async login(req, res) {
    try {
      const sessionUser = await authService.login(req.body || {});
      req.session.user = sessionUser;
      return res.status(200).json({ user: sessionUser });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
  }

  logout(req, res) {
    if (!req.session) {
      return res.status(200).json({ message: 'Logged out successfully' });
    }
    return req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to destroy session' });
      }
      res.clearCookie('connect.sid');
      return res.status(200).json({ message: 'Logged out successfully' });
    });
  }

  me(req, res) {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    return res.status(200).json({ user: req.session.user });
  }
}

module.exports = new AuthController();
