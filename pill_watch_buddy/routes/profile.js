const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

// @route   GET /api/profile
// @desc    Get logged-in user's profile (patientName & treatingDoctor)
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        // req.user is set by the protect middleware
        const { patientName, treatingDoctor, username } = req.user;
        res.json({ username, patientName, treatingDoctor });
    } catch (error) {
        console.error('Profile fetch error:', error.message);
        res.status(500).json({ message: 'Server error fetching profile.' });
    }
});

module.exports = router;
