
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    startJourney,
    getActiveJourney,
    completeJourney
} from "../controllers/journeyController.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/start", startJourney);
router.get("/active", getActiveJourney);
router.patch("/:id/complete", completeJourney);

export default router;