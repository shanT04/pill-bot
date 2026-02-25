const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/alerts/contacts
// @desc    Save an emergency contact for the logged-in user
// @access  Private
router.post('/contacts', protect, async (req, res) => {
    const { contactName, phoneNumber, relationship, isPrimary, notifyOnMissedDose } = req.body;

    try {
        if (!contactName || !phoneNumber) {
            return res.status(400).json({ message: 'Contact name and phone number are required.' });
        }

        const contact = await Alert.create({
            user: req.user._id,
            contactName,
            phoneNumber,
            relationship: relationship || 'Emergency Contact',
            isPrimary: isPrimary || false,
            notifyOnMissedDose: notifyOnMissedDose !== undefined ? notifyOnMissedDose : true,
        });

        res.status(201).json({ message: 'Contact saved successfully.', contact });
    } catch (error) {
        console.error('Save contact error:', error.message);
        res.status(500).json({ message: 'Server error saving contact.' });
    }
});

// @route   GET /api/alerts/contacts
// @desc    Get all emergency contacts for the logged-in user
// @access  Private
router.get('/contacts', protect, async (req, res) => {
    try {
        const contacts = await Alert.find({ user: req.user._id }).sort({ isPrimary: -1, createdAt: 1 });
        res.json(contacts);
    } catch (error) {
        console.error('Fetch contacts error:', error.message);
        res.status(500).json({ message: 'Server error fetching contacts.' });
    }
});

// @route   DELETE /api/alerts/contacts/:id
// @desc    Delete an emergency contact
// @access  Private
router.delete('/contacts/:id', protect, async (req, res) => {
    try {
        const contact = await Alert.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!contact) {
            return res.status(404).json({ message: 'Contact not found.' });
        }
        res.json({ message: 'Contact removed.' });
    } catch (error) {
        console.error('Delete contact error:', error.message);
        res.status(500).json({ message: 'Server error deleting contact.' });
    }
});

// @route   POST /api/alerts/trigger-call
// @desc    Trigger a Twilio emergency voice call to the primary contact
// @access  Private
router.post('/trigger-call', protect, async (req, res) => {
    try {
        const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;

        if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
            return res.status(503).json({ message: 'Twilio credentials are not configured in .env.' });
        }

        // Find the primary emergency contact for this user
        let primaryContact = await Alert.findOne({ user: req.user._id, isPrimary: true });
        if (!primaryContact) {
            // Fall back to first available contact
            const anyContact = await Alert.findOne({ user: req.user._id });
            if (!anyContact) {
                return res.status(404).json({ message: 'No emergency contact found. Please add one in the Alerts page.' });
            }
            // Use first contact even if not marked primary
            primaryContact = anyContact;
        }

        // Ensure phone number is in E.164 format
        let toNumber = primaryContact.phoneNumber.replace(/\s+/g, '');
        if (!toNumber.startsWith('+')) {
            toNumber = '+91' + toNumber; // default to India if no country code
        }

        const twilio = require('twilio');
        const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

        const call = await client.calls.create({
            twiml: `<Response><Say voice="alice">Hello, this is an automated emergency alert from Pill Watch Buddy. The patient ${req.user.patientName || req.user.username} has missed their medication. Please check on them immediately. This message will repeat. </Say><Pause length="1"/><Say voice="alice">The patient ${req.user.patientName || req.user.username} has missed their medication. Please check on them immediately.</Say></Response>`,
            to: toNumber,
            from: TWILIO_PHONE_NUMBER,
        });

        console.log(`📞 Emergency call placed to ${toNumber} for user ${req.user.username}. SID: ${call.sid}`);

        return res.status(200).json({
            message: `✅ Emergency call placed to ${primaryContact.contactName} (${toNumber}).`,
            callSid: call.sid,
            contact: primaryContact.contactName,
            triggeredBy: req.user.username,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Twilio call error:', error.message);
        res.status(500).json({ message: `Emergency call failed: ${error.message}` });
    }
});


module.exports = router;
