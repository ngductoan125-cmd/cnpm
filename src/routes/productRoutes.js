const express = require('express');
const productController = require('../controllers/ProductController');

const router = express.Router();

// Public product routes (US02, US03)
router.get('/products', (req, res) => productController.list(req, res));
router.get('/products/:id', (req, res) => productController.getById(req, res));

module.exports = router;
