const express = require('express');
const router = express.Router();
const Schedule = require('../models/Schedule');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/schedule
// @desc    Create a new medication schedule entry
// @access  Private
router.post('/', protect, async (req, res) => {
    const { medicationName, dosage, times, daysOfWeek, notes } = req.body;

    try {
        if (!medicationName || !times || times.length === 0) {
            return res.status(400).json({ message: 'Medication name and at least one time are required.' });
        }

        const schedule = await Schedule.create({
            user: req.user._id,
            medicationName,
            dosage: dosage || '',
            times,
            daysOfWeek: daysOfWeek || ['Daily'],
            notes: notes || '',
        });

        res.status(201).json({ message: 'Schedule created.', schedule });
    } catch (error) {
        console.error('Create schedule error:', error.message);
        res.status(500).json({ message: 'Server error creating schedule.' });
    }
});

// @route   GET /api/schedule
// @desc    Get all medication schedules for the logged-in user
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const schedules = await Schedule.find({ user: req.user._id, isActive: true }).sort({ createdAt: -1 });
        res.json(schedules);
    } catch (error) {
        console.error('Fetch schedule error:', error.message);
        res.status(500).json({ message: 'Server error fetching schedules.' });
    }
});

// @route   DELETE /api/schedule/:id
// @desc    Delete a schedule entry
// @access  Private
router.delete('/:id', protect, async (req, res) => {
    try {
        const schedule = await Schedule.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!schedule) {
            return res.status(404).json({ message: 'Schedule entry not found.' });
        }
        res.json({ message: 'Schedule entry removed.' });
    } catch (error) {
        console.error('Delete schedule error:', error.message);
        res.status(500).json({ message: 'Server error deleting schedule.' });
    }
});

module.exports = router;
