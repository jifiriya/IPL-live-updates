
import express from "express";
import {
  getAllTeams,
  getMySubscriptions,
  subscribeTeam,
  unsubscribeTeam,
  updateTeam,
} from "../controllers/teamController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Public route
router.get("/", getAllTeams);

// Protected routes
router.get("/subscriptions/me", authMiddleware, getMySubscriptions);
router.post("/:teamId/subscribe", authMiddleware, subscribeTeam);
router.delete("/:teamId/subscribe", authMiddleware, unsubscribeTeam);
router.patch("/:teamId",authMiddleware,adminMiddleware,updateTeam);

export default router;
