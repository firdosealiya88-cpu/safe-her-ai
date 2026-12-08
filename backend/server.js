
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import helmet from "helmet";

import db from "./config/db.js";
import authMiddleware from "./middleware/authMiddleware.js";

import incidentRoutes from "./routes/incidentRoutes.js";
import journeyRoutes from "./routes/journeyRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import emergencyRoutes from "./routes/emergencyRoutes.js";
import trustedCircleRoutes from "./routes/trustedCircleRoutes.js";

const app = express();

app.use(helmet());

app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

/* EXISTING API ROUTES */
app.use("/api/auth", authRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/journeys", journeyRoutes);
app.use("/api/emergency", emergencyRoutes);

/* NEW FEATURE: TRUSTED CIRCLE */
app.use("/api/trusted-circle", trustedCircleRoutes);

/* PROTECTED USER PROFILE */
app.get("/api/auth/profile", authMiddleware, (req, res) => {
    res.json({
        status: "Success",
        message: "Protected profile accessed successfully",
        user: req.user
    });
});

/* HOME */
app.get("/", (req, res) => {
    res.json({
        message: "Women Safety Incident Reporting API is running!",
        status: "Success"
    });
});

/* HEALTH CHECK */
app.get("/api/health", (req, res) => {
    res.json({
        server: "Online",
        application: "Women Safety Incident Reporting System"
    });
});

/* DATABASE TEST */
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            status: "Success",
            message: "MySQL connected successfully!",
            database: rows[0].database_name
        });
    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            status: "Error",
            message: "Database connection failed"
        });
    }
});

/* SERVER */
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`SafeHer backend running at http://localhost:${PORT}`);
});

server.on("error", (error) => {
    console.error("Backend server error:", error);
});

export default app;
