import db from "../config/db.js";

// 1. ADMIN DASHBOARD OVERVIEW
export const getAdminOverview = async (req, res) => {
    try {
        const [reports] = await db.query(`
            SELECT
                COUNT(i.incident_id) AS total_reports,
                COALESCE(SUM(s.status_name = 'Submitted'), 0) AS submitted,
                COALESCE(SUM(s.status_name = 'Under Review'), 0) AS under_review,
                COALESCE(SUM(s.status_name = 'In Progress'), 0) AS in_progress,
                COALESCE(SUM(s.status_name = 'Resolved'), 0) AS resolved,
                COALESCE(SUM(s.status_name = 'Closed'), 0) AS closed,
                COALESCE(SUM(i.is_anonymous = TRUE), 0) AS anonymous_reports
            FROM incidents i
            LEFT JOIN incident_status s ON i.status_id = s.status_id
        `);

        const [users] = await db.query(
            "SELECT COUNT(*) AS total_users FROM users"
        );

        res.json({
            status: "Success",
            overview: {
                ...reports[0],
                total_users: users[0].total_users
            }
        });
    } catch (error) {
        console.error("Admin overview error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to load admin overview"
        });
    }
};

// 2. GET ALL INCIDENT REPORTS
export const getAllIncidents = async (req, res) => {
    try {
        const [incidents] = await db.query(`
            SELECT
                i.incident_id,
                i.category_id,
                c.category_name,
                i.status_id,
                s.status_name,
                i.incident_datetime,
                i.location,
                i.description,
                i.is_anonymous,
                i.created_at,
                CASE
                    WHEN i.is_anonymous = TRUE THEN 'Anonymous'
                    ELSE COALESCE(u.full_name, 'Unknown User')
                END AS reporter_name
            FROM incidents i
            LEFT JOIN categories c ON i.category_id = c.category_id
            LEFT JOIN incident_status s ON i.status_id = s.status_id
            LEFT JOIN users u ON i.reporter_user_id = u.user_id
            ORDER BY i.created_at DESC
        `);

        res.json({
            status: "Success",
            total: incidents.length,
            incidents
        });
    } catch (error) {
        console.error("Get incidents error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch reports"
        });
    }
};

// 3. GET SINGLE INCIDENT DETAILS AND HISTORY
export const getIncidentDetails = async (req, res) => {
    try {
        const { id } = req.params;

        const [incidents] = await db.query(`
            SELECT
                i.incident_id,
                i.category_id,
                c.category_name,
                i.status_id,
                s.status_name,
                i.incident_datetime,
                i.location,
                i.description,
                i.is_anonymous,
                i.created_at,
                CASE
                    WHEN i.is_anonymous = TRUE THEN 'Anonymous'
                    ELSE COALESCE(u.full_name, 'Unknown User')
                END AS reporter_name
            FROM incidents i
            LEFT JOIN categories c ON i.category_id = c.category_id
            LEFT JOIN incident_status s ON i.status_id = s.status_id
            LEFT JOIN users u ON i.reporter_user_id = u.user_id
            WHERE i.incident_id = ?
        `, [id]);

        if (!incidents.length) {
            return res.status(404).json({
                status: "Error",
                message: "Report not found"
            });
        }

        const [history] = await db.query(`
            SELECT
                h.history_id,
                h.status_id,
                s.status_name,
                h.changed_by,
                COALESCE(u.full_name, 'Administrator') AS changed_by_name,
                h.remarks
            FROM status_history h
            LEFT JOIN incident_status s ON h.status_id = s.status_id
            LEFT JOIN users u ON h.changed_by = u.user_id
            WHERE h.incident_id = ?
            ORDER BY h.history_id DESC
        `, [id]);

        res.json({
            status: "Success",
            incident: incidents[0],
            history
        });
    } catch (error) {
        console.error("Incident details error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch report details"
        });
    }
};

// 4. UPDATE INCIDENT STATUS AND SAVE ADMIN REMARKS
export const updateIncidentStatus = async (req, res) => {
    let connection;

    try {
        const { id } = req.params;
        const { status_id, remarks } = req.body;
        const parsedStatusId = Number(status_id);

        if (!Number.isInteger(parsedStatusId) || parsedStatusId <= 0) {
            return res.status(400).json({
                status: "Error",
                message: "Please select a valid status"
            });
        }

        if (
            remarks !== undefined &&
            (typeof remarks !== "string" || remarks.length > 2000)
        ) {
            return res.status(400).json({
                status: "Error",
                message: "Remarks must be text with a maximum of 2000 characters"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [incidents] = await connection.query(
            "SELECT incident_id FROM incidents WHERE incident_id = ?",
            [id]
        );

        if (!incidents.length) {
            await connection.rollback();
            return res.status(404).json({
                status: "Error",
                message: "Report not found"
            });
        }

        const [statuses] = await connection.query(
            "SELECT status_id FROM incident_status WHERE status_id = ?",
            [parsedStatusId]
        );

        if (!statuses.length) {
            await connection.rollback();
            return res.status(400).json({
                status: "Error",
                message: "Selected status does not exist"
            });
        }

        await connection.query(
            "UPDATE incidents SET status_id = ? WHERE incident_id = ?",
            [parsedStatusId, id]
        );

        await connection.query(`
            INSERT INTO status_history
            (incident_id, status_id, changed_by, remarks)
            VALUES (?, ?, ?, ?)
        `, [
            id,
            parsedStatusId,
            req.user.user_id,
            remarks?.trim() || null
        ]);

        await connection.commit();

        res.json({
            status: "Success",
            message: "Report status and remarks updated successfully"
        });
    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Update status error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to update report status"
        });
    } finally {
        if (connection) connection.release();
    }
};

// 5. GET REGISTERED USERS
export const getAllUsers = async (req, res) => {
    try {
        const [users] = await db.query(`
            SELECT
                user_id,
                full_name,
                email,
                phone,
                role,
                created_at
            FROM users
            ORDER BY created_at DESC
        `);

        res.json({
            status: "Success",
            total: users.length,
            users
        });
    } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch users"
        });
    }
};

// 6. GET AVAILABLE INCIDENT STATUSES
export const getAllStatuses = async (req, res) => {
    try {
        const [statuses] = await db.query(`
            SELECT status_id, status_name
            FROM incident_status
            ORDER BY status_id ASC
        `);

        res.json({
            status: "Success",
            statuses
        });
    } catch (error) {
        console.error("Get statuses error:", error);
        res.status(500).json({
            status: "Error",
            message: "Failed to fetch incident statuses"
        });
    }
};
