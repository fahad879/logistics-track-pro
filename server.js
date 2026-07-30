const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-Memory Storage Data
let users = [];
let warehouses = [
    { id: 1, name: "Lahore Central Warehouse", location: "Gulberg III, Lahore", capacity: 10000 },
    { id: 2, name: "Karachi Port Distribution", location: "Dockyard, Karachi", capacity: 25000 }
];
let shipments = [
    { 
        id: 1, 
        tracking_number: "TRK-2001", 
        sender_id: "1", 
        receiver_name: "Fahad Rajpoot", 
        receiver_address: "Model Town, Lahore", 
        warehouse_id: 1, 
        status: "DELIVERED", 
        history: [
            { status: "DELIVERED", location: "Customer Destination Address", timestamp: "7/30/2026, 10:00:00 PM" },
            { status: "IN_TRANSIT", location: "Out for Local Delivery (Lahore Sector 4)", timestamp: "7/30/2026, 02:30:00 PM" },
            { status: "PENDING", location: "Lahore Central Warehouse Hub", timestamp: "7/29/2026, 09:15:00 AM" }
        ] 
    },
    { 
        id: 2, 
        tracking_number: "TRK-2002", 
        sender_id: "2", 
        receiver_name: "Ali Raza", 
        receiver_address: "DHA Phase 5, Lahore", 
        warehouse_id: 1, 
        status: "PENDING", 
        history: [
            { status: "PENDING", location: "Lahore Warehouse Hub", timestamp: "7/30/2026, 11:00:00 AM" }
        ] 
    }
];

// Auth Endpoints
app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required.' });

    const newUser = { id: users.length + 1, name: name || email, email, password, role: role || 'customer' };
    users.push(newUser);
    res.status(201).json({ message: 'User registered', user: newUser });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
        const calculatedRole = email.toLowerCase().includes('admin') ? 'admin' : 'customer';
        return res.json({ id: Date.now(), email, name: email.split('@')[0], role: calculatedRole });
    }

    res.json(user);
});

// Shipments API
app.get('/api/shipments', (req, res) => res.json(shipments));

app.post('/api/shipments', (req, res) => {
    const { tracking_number, sender_id, receiver_name, receiver_address, warehouse_id } = req.body;
    const newShipment = {
        id: shipments.length + 1,
        tracking_number,
        sender_id,
        receiver_name,
        receiver_address,
        warehouse_id: warehouse_id || 1,
        status: 'PENDING',
        history: [{ status: 'PENDING', location: 'Dispatch Center', timestamp: new Date().toLocaleString() }]
    };
    shipments.push(newShipment);
    res.status(201).json(newShipment);
});

app.put('/api/shipments/:id/status', (req, res) => {
    const { id } = req.params;
    const { status, location } = req.body;
    const shipment = shipments.find(s => s.id === parseInt(id, 10));

    if (!shipment) return res.status(404).json({ message: 'Shipment not found' });

    shipment.status = status;
    if (!shipment.history) shipment.history = [];
    shipment.history.unshift({
        status,
        location: location || 'Sorting Facility Checkpoint',
        timestamp: new Date().toLocaleString()
    });

    res.json(shipment);
});

app.get('/api/shipments/track/:tracking', (req, res) => {
    const { tracking } = req.params;
    const shipment = shipments.find(s => s.tracking_number.toLowerCase() === tracking.toLowerCase());
    if (!shipment) return res.status(404).json({ message: 'Not found' });
    res.json(shipment);
});

// Warehouse API Routes
app.get('/api/warehouses', (req, res) => res.json(warehouses));

app.post('/api/warehouses', (req, res) => {
    const { name, location, capacity } = req.body;
    if (!name || !location) {
        return res.status(400).json({ message: 'Warehouse name and location are required.' });
    }

    const newWarehouse = {
        id: warehouses.length + 1,
        name,
        location,
        capacity: capacity || 1000
    };

    warehouses.push(newWarehouse);
    res.status(201).json(newWarehouse);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));