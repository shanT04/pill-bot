const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        contactName: {
            type: String,
            required: [true, 'Contact name is required'],
            trim: true,
        },
        phoneNumber: {
            type: String,
            required: [true, 'Phone number is required'],
            trim: true,
        },
        relationship: {
            // e.g. "Spouse", "Son", "Caregiver"
            type: String,
            trim: true,
            default: 'Emergency Contact',
        },
        isPrimary: {
            type: Boolean,
            default: false,
        },
        notifyOnMissedDose: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Alert', AlertSchema);
