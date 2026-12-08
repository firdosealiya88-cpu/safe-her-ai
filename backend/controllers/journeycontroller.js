
import db from "../config/db.js";

const getUserId = (req) =>
    req.user?.user_id ?? req.user?.id;

export const startJourney = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { origin, destination, expected_arrival } = req.body;

        if (!userId) {
            return res.status(401).json({
                status: "Error",
                message: "Authentication required."
            });
        }

        if (
            typeof origin !== "string" ||
            typeof destination !== "string" ||
            !origin.trim() ||
            !destination.trim()
        ) {
            return res.status(400).json({
                status: "Error",
                message: "Starting point and destination are required."
            });
        }

        if (origin.length > 255 || destination.length > 255) {
            return res.status(400).json({
                status: "Error",
                message: "Location names must be under 255 characters."
            });
        }

        if (expected_arrival && Number.isNaN(Date.parse(expected_arrival))) {
            return res.status(400).json({
                status: "Error",
                message: "Invalid expected arrival time."
            });
        }

        const [active] = await db.query(
            `SELECT journey_id
             FROM journeys
             WHERE user_id = ? AND journey_status = 'active'
             LIMIT 1`,
            [userId]
        );

        if (active.length) {
            return res.status(409).json({
                status: "Error",
                message: "You already have an active journey. Complete it first."
            });
        }

        const [result] = await db.query(
            `INSERT INTO journeys
             (user_id, origin, destination, expected_arrival)
             VALUES (?, ?, ?, ?)`,
            [
                userId,
                origin.trim(),
                destination.trim(),
                expected_arrival || null
            ]
        );

        const [rows] = await db.query(
            `SELECT journey_id, origin, destination,
                    expected_arrival, journey_status,
                    started_at, completed_at
             FROM journeys
             WHERE journey_id = ? AND user_id = ?`,
            [result.insertId, userId]
        );

        return res.status(201).json({
            status: "Success",
            message: "Journey started successfully.",
            journey: rows[0]
        });
    } catch (error) {
        console.error("Start journey error:", error.message);

        return res.status(500).json({
            status: "Error",
            message: "Unable to start journey."
        });
    }
};

export const getActiveJourney = async (req, res) => {
    try {
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({
                status: "Error",
                message: "Authentication required."
            });
        }

        const [rows] = await db.query(
            `SELECT journey_id, origin, destination,
                    expected_arrival, journey_status,
                    started_at, completed_at
             FROM journeys
             WHERE user_id = ? AND journey_status = 'active'
             ORDER BY journey_id DESC
             LIMIT 1`,
            [userId]
        );

        return res.json({
            status: "Success",
            journey: rows[0] || null
        });
    } catch (error) {
        console.error("Get journey error:", error.message);

        return res.status(500).json({
            status: "Error",
            message: "Unable to retrieve journey."
        });
    }
};

export const completeJourney = async (req, res) => {
    try {
        const userId = getUserId(req);
        const journeyId = Number(req.params.id);

        if (!userId) {
            return res.status(401).json({
                status: "Error",
                message: "Authentication required."
            });
        }

        if (!Number.isInteger(journeyId) || journeyId <= 0) {
            return res.status(400).json({
                status: "Error",
                message: "Invalid journey ID."
            });
        }

        const [result] = await db.query(
            `UPDATE journeys
             SET journey_status = 'completed',
                 completed_at = NOW()
             WHERE journey_id = ?
               AND user_id = ?
               AND journey_status = 'active'`,
            [journeyId, userId]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                status: "Error",
                message: "Active journey not found."
            });
        }

        return res.json({
            status: "Success",
            message: "Journey completed successfully."
        });
    } catch (error) {
        console.error("Complete journey error:", error.message);

        return res.status(500).json({
            status: "Error",
            message: "Unable to complete journey."
        });
    }
};