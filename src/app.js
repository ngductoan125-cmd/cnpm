const path = require('path');
const express = require('express');
const session = require('express-session');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const viewRoutes = require('./routes/viewRoutes');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsers & static files
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Session configuration (30-minute timeout per SRS)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'shoestore-dev-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 30 * 60 * 1000,
      httpOnly: true,
    },
  })
);

// Expose current user to templates
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', app: 'ShoeStore' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use(cartRoutes);
app.use(orderRoutes);

// Web View Routes (EJS)
app.use(viewRoutes);

module.exports = app;
