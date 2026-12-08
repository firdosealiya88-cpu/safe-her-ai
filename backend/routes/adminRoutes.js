import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

import {
    getAdminOverview,
    getAllIncidents,
    getIncidentDetails,
    updateIncidentStatus,
    getAllUsers,
    getAllStatuses
} from "../controllers/adminController.js";

import {
    getSafetyIntelligence
} from "../controllers/intelligenceController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/overview", getAdminOverview);

router.get("/incidents", getAllIncidents);
router.get("/incidents/:id", getIncidentDetails);
router.patch("/incidents/:id/status", updateIncidentStatus);

router.get("/intelligence", getSafetyIntelligence);

router.get("/users", getAllUsers);
router.get("/statuses", getAllStatuses);

export default router;
