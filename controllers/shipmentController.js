const db = require('../config/db');

// 1. Create a new shipment
const createShipment = async (req, res) => {
    const { tracking_number, sender_id, receiver_name, receiver_address, warehouse_id } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO shipments (tracking_number, sender_id, receiver_name, receiver_address, warehouse_id, status) VALUES (?, ?, ?, ?, ?, ?)',
            [tracking_number, sender_id, receiver_name, receiver_address, warehouse_id || null, 'Pending']
        );
        res.status(201).json({ message: 'Shipment created successfully', shipmentId: result.insertId });
    } catch (err) {
        console.error('Error creating shipment:', err);
        res.status(500).json({ error: 'Failed to create shipment', details: err.message });
    }
};

// 2. Get all shipments
const getShipments = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM shipments ORDER BY id DESC');
        res.json(rows);
    } catch (err) {
        console.error('Error in getShipments query:', err);
        res.status(500).json({ error: 'Failed to fetch shipments', details: err.message });
    }
};

// 3. Update shipment status & log milestone record
const updateShipmentStatus = async (req, res) => {
    const { id } = req.params;
    const { status, location } = req.body;

    if (!status) {
        return res.status(400).json({ message: 'Status is required' });
    }

    try {
        // Check if shipment exists
        const [shipmentRows] = await db.query('SELECT * FROM shipments WHERE id = ?', [id]);
        if (shipmentRows.length === 0) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        // Update main shipment status
        await db.query('UPDATE shipments SET status = ? WHERE id = ?', [status, id]);

        // Insert milestone into shipment_updates timeline table
        const updateLocation = location || shipmentRows[0].receiver_address || 'Sorting Hub';
        await db.query(
            'INSERT INTO shipment_updates (shipment_id, status, location) VALUES (?, ?, ?)',
            [id, status, updateLocation]
        );

        return res.json({ message: 'Shipment status updated and logged successfully!' });
    } catch (err) {
        console.error('Error updating status:', err);
        return res.status(500).json({ error: 'Failed to update shipment status', details: err.message });
    }
};

// 4. Get shipment history updates by ID
const getShipmentHistory = async (req, res) => {
    const { id } = req.params;
    try {
        // FIXED: Changed created_at to timestamp to match your database schema
        const [rows] = await db.query(
            `SELECT status, location, timestamp 
             FROM shipment_updates 
             WHERE shipment_id = ? 
             ORDER BY timestamp DESC`,
            [id]
        );
        res.json(rows);
    } catch (err) {
        console.error('Error fetching history:', err);
        res.status(500).json({ error: 'Failed to fetch history', details: err.message });
    }
};

// 5. Track package details and timeline history by Tracking Number
// FIXED: Changed exports.trackShipmentByNumber to const trackShipmentByNumber
const trackShipmentByNumber = async (req, res) => {
    const { trackingNumber } = req.params;

    try {
        // 1. Fetch shipment details
        const [shipments] = await db.query(
            'SELECT * FROM shipments WHERE tracking_number = ?',
            [trackingNumber]
        );

        if (shipments.length === 0) {
            return res.status(404).json({ message: 'Shipment not found' });
        }

        const shipment = shipments[0];

        // 2. Fetch history records for this shipment
        // FIXED: Changed FROM shipment_history to FROM shipment_updates to match update flow
        const [history] = await db.query(
            `SELECT status, location, timestamp 
             FROM shipment_updates 
             WHERE shipment_id = ? 
             ORDER BY timestamp DESC`,
            [shipment.id]
        );

        // Return combined response
        res.json({
            ...shipment,
            history: history
        });
    } catch (err) {
        console.error('Error tracking shipment:', err);
        res.status(500).json({ message: 'Server error tracking shipment' });
    }
};

// Export all controller functions cleanly
module.exports = {
    createShipment,
    getShipments,
    updateShipmentStatus,
    getShipmentHistory,
    trackShipmentByNumber
};