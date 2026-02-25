const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// ──────────────────────────────────────────────────────────────────────────────
// Middleware
// ──────────────────────────────────────────────────────────────────────────────

// CORS — allow Lovable frontend (and any origin during development)
app.use(
    cors({
        origin: process.env.FRONTEND_URL || '*', // Set FRONTEND_URL in .env for production
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Parse incoming JSON
app.use(express.json());

// ──────────────────────────────────────────────────────────────────────────────
// Routes
// ──────────────────────────────────────────────────────────────────────────────

app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/iot', require('./routes/iot'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/schedule', require('./routes/schedule'));

// Health check
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: '💊 Pill Watch Buddy API is running',
        timestamp: new Date().toISOString(),
    });
});

// 404 handler for unknown routes
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found.` });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.stack);
    res.status(500).json({ message: err.message || 'Internal Server Error' });
});

// ──────────────────────────────────────────────────────────────────────────────
// Start Server
// ──────────────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
