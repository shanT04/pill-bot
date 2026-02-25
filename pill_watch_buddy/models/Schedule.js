const mongoose = require('mongoose');

const ScheduleSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        medicationName: {
            type: String,
            required: [true, 'Medication name is required'],
            trim: true,
        },
        dosage: {
            type: String,
            trim: true,
            default: '',
        },
        // Array of times in "HH:MM" 24-hour format, e.g. ["08:00", "14:00", "21:00"]
        times: {
            type: [String],
            required: [true, 'At least one medication time is required'],
        },
        daysOfWeek: {
            // e.g. ["Mon", "Wed", "Fri"] or ["Daily"]
            type: [String],
            default: ['Daily'],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        notes: {
            type: String,
            default: '',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Schedule', ScheduleSchema);
