import db from "../config/db.js";

const getUserId = async (req) => {
    const user = req.user || {};

    const directId = user.user_id || user.id || user.uid;

    if (directId) {
        return Number(directId);
    }

    if (user.email) {
        const [rows] = await db.query(
            "SELECT user_id FROM users WHERE email = ? LIMIT 1",
            [user.email]
        );

        if (rows.length) {
            return rows[0].user_id;
        }
    }

    return null;
};

// Get trusted contacts
export const getContacts = async (req, res) => {
    try {
        const userId = await getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Unable to identify logged-in user."
            });
        }

        const [contacts] = await db.query(
            `SELECT contact_id, contact_name, phone,
                    relationship_label, created_at
             FROM emergency_contacts
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json(contacts);
    } catch (error) {
        console.error("Get contacts:", error);

        res.status(500).json({
            message: "Unable to load emergency contacts."
        });
    }
};

// Add trusted contact
export const addContact = async (req, res) => {
    try {
        const userId = await getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Unable to identify logged-in user."
            });
        }

        const { contact_name, phone, relationship_label } = req.body;

        if (!contact_name?.trim() || !phone?.trim()) {
            return res.status(400).json({
                message: "Contact name and phone number are required."
            });
        }

        if (!/^[+0-9()\-\s]{7,20}$/.test(phone.trim())) {
            return res.status(400).json({
                message: "Please enter a valid phone number."
            });
        }

        const [result] = await db.query(
            `INSERT INTO emergency_contacts
             (user_id, contact_name, phone, relationship_label)
             VALUES (?, ?, ?, ?)`,
            [
                userId,
                contact_name.trim(),
                phone.trim(),
                relationship_label?.trim() || null
            ]
        );

        res.status(201).json({
            message: "Trusted contact added successfully.",
            contact_id: result.insertId
        });
    } catch (error) {
        console.error("Add contact:", error);

        res.status(500).json({
            message: "Unable to add trusted contact."
        });
    }
};

// Delete trusted contact
export const deleteContact = async (req, res) => {
    try {
        const userId = await getUserId(req);

        const [result] = await db.query(
            `DELETE FROM emergency_contacts
             WHERE contact_id = ? AND user_id = ?`,
            [req.params.id, userId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Contact not found."
            });
        }

        res.json({
            message: "Contact deleted successfully."
        });
    } catch (error) {
        console.error("Delete contact:", error);

        res.status(500).json({
            message: "Unable to delete contact."
        });
    }
};

// Create SOS or Silent SOS
export const createAlert = async (req, res) => {
    try {
        const userId = await getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Unable to identify logged-in user."
            });
        }

        const {
            alert_type,
            alert_message,
            latitude,
            longitude
        } = req.body;

        if (!["sos", "silent"].includes(alert_type)) {
            return res.status(400).json({
                message: "Invalid emergency alert type."
            });
        }

        const validCoordinates =
            Number.isFinite(Number(latitude)) &&
            Number.isFinite(Number(longitude)) &&
            latitude !== null &&
            longitude !== null &&
            latitude !== undefined &&
            longitude !== undefined;

        const [result] = await db.query(
            `INSERT INTO emergency_alerts
             (user_id, alert_type, alert_message, latitude, longitude)
             VALUES (?, ?, ?, ?, ?)`,
            [
                userId,
                alert_type,
                alert_message || null,
                validCoordinates ? latitude : null,
                validCoordinates ? longitude : null
            ]
        );

        res.status(201).json({
            message: "Emergency alert recorded successfully.",
            alert_id: result.insertId,
            alert_type,
            alert_status: "active"
        });
    } catch (error) {
        console.error("Create emergency alert:", error);

        res.status(500).json({
            message: "Unable to record emergency alert."
        });
    }
};

// Get alert history
export const getAlerts = async (req, res) => {
    try {
        const userId = await getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Unable to identify logged-in user."
            });
        }

        const [alerts] = await db.query(
            `SELECT alert_id, alert_type, alert_message,
                    latitude, longitude, alert_status,
                    created_at, resolved_at
             FROM emergency_alerts
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 50`,
            [userId]
        );

        res.json(alerts);
    } catch (error) {
        console.error("Get alerts:", error);

        res.status(500).json({
            message: "Unable to load emergency history."
        });
    }
};

// Resolve an alert
export const resolveAlert = async (req, res) => {
    try {
        const userId = await getUserId(req);

        const [result] = await db.query(
            `UPDATE emergency_alerts
             SET alert_status = 'resolved',
                 resolved_at = NOW()
             WHERE alert_id = ?
             AND user_id = ?
             AND alert_status = 'active'`,
            [req.params.id, userId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Active alert not found."
            });
        }

        res.json({
            message: "Alert marked as resolved."
        });
    } catch (error) {
        console.error("Resolve alert:", error);

        res.status(500).json({
            message: "Unable to resolve alert."
        });
    }
};