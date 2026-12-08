
import db from "../config/db.js";

const adminMiddleware = async (req, res, next) => {
    try {
        // Check whether the authenticated user still exists
        const [users] = await db.query(
            "SELECT user_id, role FROM users WHERE user_id = ?",
            [req.user.user_id]
        );

        if (users.length === 0) {
            return res.status(401).json({
                status: "Error",
                message: "User account not found. Please login again."
            });
        }

        // Verify the current database role
        if (users[0].role !== "admin") {
            return res.status(403).json({
                status: "Error",
                message: "Access denied. Admin privileges required."
            });
        }

        // Store verified role
        req.user.role = users[0].role;

        next();

    } catch (error) {
        console.error("Admin authorization error:", error.message);

        return res.status(500).json({
            status: "Error",
            message: "Unable to verify admin access."
        });
    }
};

export default adminMiddleware;
