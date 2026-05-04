const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Database setup
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Initialize tables
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS users (
                email TEXT PRIMARY KEY,
                role TEXT
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS pickups (
                id TEXT PRIMARY KEY,
                userId TEXT,
                name TEXT,
                address TEXT,
                type TEXT,
                quantity TEXT,
                instructions TEXT,
                lat REAL,
                lng REAL,
                status TEXT,
                date TEXT
            )`);
        });
    }
});

// Helper for queries
const runQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
};

const getQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

// API: Login (Create session / mock user)
app.post('/api/login', async (req, res) => {
    const { email, role } = req.body;
    try {
        await runQuery('INSERT OR IGNORE INTO users (email, role) VALUES (?, ?)', [email, role]);
        res.status(200).json({ success: true, user: { email, role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Get all pickups
app.get('/api/pickups', async (req, res) => {
    try {
        const rows = await getQuery('SELECT * FROM pickups');
        res.status(200).json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Create a new pickup
app.post('/api/pickups', async (req, res) => {
    const { id, userId, name, address, type, quantity, instructions, lat, lng, status, date } = req.body;
    try {
        const sql = `INSERT INTO pickups (id, userId, name, address, type, quantity, instructions, lat, lng, status, date) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        await runQuery(sql, [id, userId, name, address, type, quantity, instructions, lat, lng, status, date]);
        res.status(201).json({ id, userId, name, address, type, quantity, instructions, lat, lng, status, date });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Cancel a pickup
app.delete('/api/pickups/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await runQuery('DELETE FROM pickups WHERE id = ?', [id]);
        res.status(200).json({ success: true, message: 'Pickup deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Clear all pickups (Admin)
app.delete('/api/pickups', async (req, res) => {
    try {
        await runQuery('DELETE FROM pickups');
        res.status(200).json({ success: true, message: 'All pickups deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
