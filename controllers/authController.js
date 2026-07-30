const db = require('../config/db');

// 1. Register User
const registerUser = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!email || !password || !name) {
        return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    try {
        // Check if user already exists
        const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        // Insert new user
        const userRole = role || 'customer';
        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, password, userRole]
        );

        res.status(201).json({
            message: 'User registered successfully!',
            user: { id: result.insertId, name, email, role: userRole }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ message: 'Server error during registration', details: err.message });
    }
};

// 2. Login User
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const user = users[0];

        // Direct comparison (or compare bcrypt hashes if using hashing)
        if (user.password !== password) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Clean user response object
        const userData = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'customer'
        };

        res.json({
            message: 'Login successful!',
            user: userData
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error during login', details: err.message });
    }
};

module.exports = {
    registerUser,
    loginUser
};