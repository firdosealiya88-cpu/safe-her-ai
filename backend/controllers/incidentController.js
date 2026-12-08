import db from "../config/db.js";
import crypto from "crypto";

const INDIAN_STATES = new Set([
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
    "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi", "Jammu and Kashmir", "Ladakh",
    "Lakshadweep", "Puducherry"
]);

// 1. CREATE INCIDENT REPORT
export const createIncident = async (req, res) => {
    try {
        const {
            category_id,
            incident_datetime,
            location,
            area_state,
            area_district,
            description,
            is_anonymous
        } = req.body;

        if (!category_id || !incident_datetime || !description) {
            return res.status(400).json({
                status: "Error",
                message: "Category, date/time and description are required"
            });
        }

        const selectedState = String(area_state || "").trim();
        const selectedDistrict = String(area_district || "").trim();

        if (selectedState && !INDIAN_STATES.has(selectedState)) {
            return res.status(400).json({
                status: "Error",
                message: "Please select a valid Indian state or union territory"
            });
        }

        if (selectedDistrict.length > 100) {
            return res.status(400).json({
                status: "Error",
                message: "District name must be 100 characters or fewer"
            });
        }

        if (selectedDistrict && !selectedState) {
            return res.status(400).json({
                status: "Error",
                message: "Select a state or union territory before entering a district"
            });
        }

        const [categories] = await db.query(
            "SELECT category_id FROM categories WHERE category_id = ?",
            [category_id]
        );

        if (!categories.length) {
            return res.status(400).json({
                status: "Error",
                message: "Invalid incident category"
            });
        }

        const [statuses] = await db.query(
            "SELECT status_id FROM incident_status WHERE status_name = 'Submitted'"
        );

        if (!statuses.length) {
            return res.status(500).json({
                status: "Error",
                message: "Default report status is not configured"
            });
        }

        const anonymous =
            is_anonymous === true ||
            is_anonymous === "true" ||
            is_anonymous === "1";

        const reporterId = anonymous ? null : req.user.user_id;

        const trackingCode = anonymous
            ? crypto.randomBytes(16).toString("hex").toUpperCase()
            : null;

        const [result] = await db.query(
            `INSERT INTO incidents
            (
                reporter_user_id,
                category_id,
                status_id,
                incident_datetime,
                location,
                area_state,
                area_district,
                description,
                is_anonymous,
                tracking_code
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                reporterId,
                category_id,
                statuses[0].status_id,
                incident_datetime,
                location || null,
                selectedState || null,
                selectedDistrict || null,
                description,
                anonymous,
                trackingCode
            ]
        );

        return res.status(201).json({
            status: "Success",
            message: "Incident report submitted successfully",
            incident_id: result.insertId,
            tracking_code: trackingCode
        });

    } catch (error) {
        console.error("Incident creation error:", error.message);

        return res.status(500).json({
            status: "Error",
            message: "Failed to submit incident report"
        });
    }
};

// 2. GET INCIDENT CATEGORIES
export const getCategories = async (req, res) => {
    try {
        const [categories] = await db.query(
            `SELECT category_id, category_name, description
             FROM categories
             ORDER BY category_id`
        );

        res.json({ status: "Success", categories });

    } catch (error) {
        console.error("Category error:", error.message);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch categories"
        });
    }
};

// 3. GET LOGGED-IN USER REPORTS
export const getMyIncidents = async (req, res) => {
    try {
        const [incidents] = await db.query(
            `SELECT
                i.incident_id,
                c.category_name,
                s.status_name,
                i.incident_datetime,
                i.location,
                i.area_state,
                i.area_district,
                i.description,
                i.created_at
            FROM incidents i
            JOIN categories c ON i.category_id = c.category_id
            JOIN incident_status s ON i.status_id = s.status_id
            WHERE i.reporter_user_id = ?
            ORDER BY i.created_at DESC`,
            [req.user.user_id]
        );

        res.json({ status: "Success", incidents });

    } catch (error) {
        console.error("Incident retrieval error:", error.message);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch incident reports"
        });
    }
};

// 4. TRACK ANONYMOUS REPORT
export const trackAnonymousIncident = async (req, res) => {
    try {
        const { tracking_code } = req.body;

        if (
            typeof tracking_code !== "string" ||
            !/^[A-F0-9]{32}$/.test(tracking_code.trim().toUpperCase())
        ) {
            return res.status(400).json({
                status: "Error",
                message: "Please enter a valid tracking code"
            });
        }

        const [incidents] = await db.query(
            `SELECT
                i.incident_id,
                c.category_name,
                s.status_name,
                i.incident_datetime,
                i.created_at
            FROM incidents i
            JOIN categories c ON i.category_id = c.category_id
            JOIN incident_status s ON i.status_id = s.status_id
            WHERE i.tracking_code = ?
              AND i.is_anonymous = TRUE`,
            [tracking_code.trim().toUpperCase()]
        );

        if (!incidents.length) {
            return res.status(404).json({
                status: "Error",
                message: "No report found. Please check your tracking code."
            });
        }

        res.json({
            status: "Success",
            incident: incidents[0]
        });

    } catch (error) {
        console.error("Anonymous tracking error:", error.message);
        res.status(500).json({
            status: "Error",
            message: "Unable to track report"
        });
    }
};
