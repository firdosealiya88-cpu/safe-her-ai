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

const allowedOrigins = [
    "http://localhost:5173",
    "https://safe-her-ai-five.vercel.app",
    ...(process.env.FRONTEND_URL || "")
        .split(",")
        .map(url => url.trim())
        .filter(Boolean)
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("CORS: Origin not allowed"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/journeys", journeyRoutes);
app.use("/api/emergency", emergencyRoutes);
app.use("/api/trusted-circle", trustedCircleRoutes);

app.get("/api/auth/profile", authMiddleware, (req, res) => {
    res.json({
        status: "Success",
        message: "Protected profile accessed successfully",
        user: req.user
    });
});

app.get("/", (req, res) => {
    res.json({
        message: "Women Safety Incident Reporting API is running!",
        status: "Success"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        server: "Online",
        application: "Women Safety Incident Reporting System"
    });
});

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

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`SafeHer backend running at http://localhost:${PORT}`);
});

server.on("error", (error) => {
    console.error("Backend server error:", error);
});

export default app;
