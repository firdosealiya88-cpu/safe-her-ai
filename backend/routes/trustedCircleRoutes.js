
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    getTrustedContacts,
    addTrustedContact,
    deleteTrustedContact
} from "../controllers/trustedCircleController.js";

const router = express.Router();

router.get("/", authMiddleware, getTrustedContacts);
router.post("/", authMiddleware, addTrustedContact);
router.delete("/:id", authMiddleware, deleteTrustedContact);

export default router;
