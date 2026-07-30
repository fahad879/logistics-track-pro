const db = require('../config/db');

// Create Warehouse
exports.createWarehouse = async (req, res) => {
    const { name, location, capacity } = req.body;
    if (!name || !location || !capacity) {
        return res.status(400).json({ error: 'Please provide name, location, and capacity.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO warehouses (name, location, capacity) VALUES (?, ?, ?)',
            [name, location, capacity]
        );
        res.status(201).json({ message: 'Warehouse created successfully!', warehouseId: result.insertId });
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
};

// Get All Warehouses
exports.getWarehouses = async (req, res) => {
    try {
        const [warehouses] = await db.query('SELECT * FROM warehouses');
        res.json(warehouses);
    } catch (err) {
        res.status(500).json({ error: 'Server error', details: err.message });
    }
};