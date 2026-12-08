
import express from "express";

import {
    createIncident,
    getCategories,
    getMyIncidents,
    trackAnonymousIncident
} from "../controllers/incidentController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// GET INCIDENT CATEGORIES
router.get("/categories", getCategories);

// SUBMIT INCIDENT REPORT
router.post("/", authMiddleware, createIncident);

// GET LOGGED-IN USER REPORTS
router.get("/my-reports", authMiddleware, getMyIncidents);

// TRACK ANONYMOUS REPORT
router.post("/track-anonymous", trackAnonymousIncident);

export default router;
