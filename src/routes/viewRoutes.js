const express = require('express');

const router = express.Router();

// Home page
router.get('/', (req, res) => {
  res.render('index', { title: 'AESHOP - Trang chủ' });
});

// Product catalog with search & filters
router.get('/products', (req, res) => {
  res.render('products', {
    title: 'Sản phẩm - AESHOP',
    query: req.query || {},
  });
});

// Product detail page
router.get('/products/:id', (req, res) => {
  res.render('product-detail', {
    title: 'Chi tiết sản phẩm - AESHOP',
    productId: req.params.id,
  });
});

// Auth pages
router.get('/login', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  return res.render('login', { title: 'Đăng nhập - AESHOP' });
});

router.get('/register', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  return res.render('register', { title: 'Đăng ký - AESHOP' });
});

module.exports = router;
