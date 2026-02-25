const express = require('express');
const router = express.Router();

// In-memory store for the latest ESP32 status (replace with DB write if persistence needed)
let latestPillBoxStatus = null;

// @route   POST /api/iot/esp32/status
// @desc    Receive live status update from ESP32 pill box
// @access  Public (secured by device key in production - see notes)
router.post('/esp32/status', (req, res) => {
    try {
        const {
            deviceId,
            compartmentStates, // e.g. { "AM": true, "PM": false } — true = pill taken
            batteryLevel,
            timestamp,
        } = req.body;

        if (!deviceId || !compartmentStates) {
            return res.status(400).json({ message: 'deviceId and compartmentStates are required.' });
        }

        latestPillBoxStatus = {
            deviceId,
            compartmentStates,
            batteryLevel: batteryLevel ?? null,
            receivedAt: timestamp || new Date().toISOString(),
        };

        console.log(`📦 ESP32 [${deviceId}] status received:`, latestPillBoxStatus);

        res.status(200).json({
            message: 'Status received successfully.',
            data: latestPillBoxStatus,
        });
    } catch (error) {
        console.error('IoT status error:', error.message);
        res.status(500).json({ message: 'Server error processing ESP32 status.' });
    }
});

// @route   GET /api/iot/esp32/status
// @desc    Retrieve latest pill box status (for frontend polling)
// @access  Public
router.get('/esp32/status', (req, res) => {
    if (!latestPillBoxStatus) {
        return res.status(404).json({ message: 'No status received yet from any ESP32 device.' });
    }
    res.json(latestPillBoxStatus);
});

module.exports = router;
