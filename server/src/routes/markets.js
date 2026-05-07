const express = require('express');
const router = express.Router();
const marketController = require('../controllers/marketController');

router.get('/search', marketController.search);
router.get('/crypto', marketController.getCryptoMarkets);
router.get('/stocks', marketController.getStockMarkets);
router.get('/:symbol/price', marketController.getPrice);
router.get('/:symbol/history', marketController.getHistory);
router.get('/:symbol/fundamentals', marketController.getFundamentals);
router.get('/:symbol/crypto-fundamentals', marketController.getCryptoFundamentals);
router.get('/:symbol/indicators', marketController.getTechnicalIndicators);

module.exports = router; 