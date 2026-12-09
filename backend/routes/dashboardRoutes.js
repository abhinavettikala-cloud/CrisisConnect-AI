const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/stats', dashboardController.getStats);
router.get('/activities', dashboardController.getActivities);
router.get('/alerts', dashboardController.getAlerts);

module.exports = router;
