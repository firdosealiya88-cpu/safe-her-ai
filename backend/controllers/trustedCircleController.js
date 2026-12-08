
import db from "../config/db.js";

export const getTrustedContacts = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId || req.user.user_id;

        const [contacts] = await db.query(
            "SELECT id, contact_name, phone, relationship, created_at FROM trusted_contacts WHERE user_id = ? ORDER BY created_at DESC",
            [userId]
        );

        res.json(contacts);
    } catch (error) {
        res.status(500).json({ message: "Unable to load trusted contacts." });
    }
};

export const addTrustedContact = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId || req.user.user_id;
        const { contact_name, phone, relationship } = req.body;

        if (!contact_name?.trim() || !phone?.trim()) {
            return res.status(400).json({
                message: "Contact name and phone are required."
            });
        }

        const [result] = await db.query(
            "INSERT INTO trusted_contacts (user_id, contact_name, phone, relationship) VALUES (?, ?, ?, ?)",
            [userId, contact_name.trim(), phone.trim(), relationship?.trim() || null]
        );

        res.status(201).json({
            message: "Trusted contact added successfully.",
            id: result.insertId
        });
    } catch (error) {
        res.status(500).json({ message: "Unable to add trusted contact." });
    }
};

export const deleteTrustedContact = async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId || req.user.user_id;

        const [result] = await db.query(
            "DELETE FROM trusted_contacts WHERE id = ? AND user_id = ?",
            [req.params.id, userId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: "Contact not found." });
        }

        res.json({ message: "Trusted contact deleted successfully." });
    } catch (error) {
        res.status(500).json({ message: "Unable to delete trusted contact." });
    }
};
