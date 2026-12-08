
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    getContacts,
    addContact,
    deleteContact,
    createAlert,
    getAlerts,
    resolveAlert
} from "../controllers/emergencyController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/contacts", getContacts);
router.post("/contacts", addContact);
router.delete("/contacts/:id", deleteContact);

router.post("/alerts", createAlert);
router.get("/alerts", getAlerts);
router.patch("/alerts/:id/resolve", resolveAlert);

export default router;
