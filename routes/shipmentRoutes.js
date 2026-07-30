const express = require('express');
const router = express.Router();
const shipmentController = require('../controllers/shipmentController');

router.post('/', shipmentController.createShipment);
router.get('/', shipmentController.getShipments);
router.put('/:id/status', shipmentController.updateShipmentStatus);
router.get('/:id/history', shipmentController.getShipmentHistory);

// Public Tracking Route
router.get('/track/:trackingNumber', shipmentController.trackShipmentByNumber);

module.exports = router;