import mongoose from "mongoose";
import Team from "../models/Team.js";
import Subscription from "../models/Subscription.js";

const ALLOWED_FIELDS = [
  "name",
  "short",
  "captain",
  "headCoach",
  "homeGround",
  "titles",
  "wins",
  "losses",
  "points",
];

export const getAllTeams = async (req, res) => {
  try {
    const teams = await Team.find().sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: teams.length,
      teams,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch teams",
    });
  }
};

export const getMySubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({
      userId: req.user.userId,
    }).populate("teamId");

    return res.status(200).json({
      success: true,
      count: subscriptions.length,
      subscriptions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch subscriptions",
    });
  }
};

export const subscribeTeam = async (req, res) => {
  try {
    const { teamId } = req.params;
    const requestedFields = req.body.fields;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    const team = await Team.findById(teamId);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found",
      });
    }

    // No field selection means follow all fields.
    const fields =
      requestedFields === undefined ? ["*"] : requestedFields;

    if (
      !Array.isArray(fields) ||
      fields.length === 0 ||
      !fields.every(
        (field) =>
          typeof field === "string" &&
          (field === "*" || ALLOWED_FIELDS.includes(field))
      ) ||
      (fields.includes("*") && fields.length > 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid fields. Use ['*'] or valid team field names.",
      });
    }

    const subscription = await Subscription.findOneAndUpdate(
      {
        userId: req.user.userId,
        teamId: team._id,
      },
      {
        $set: { fields },
        $setOnInsert: {
          userId: req.user.userId,
          teamId: team._id,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("teamId");

    return res.status(200).json({
      success: true,
      message: `Subscribed to ${team.name}`,
      subscription,
    });
  } catch (error) {
    // Handles a duplicate subscription if concurrent requests occur.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Subscription already exists",
      });
    }

    console.error("Subscribe error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Subscription failed",
    });
  }
};

export const unsubscribeTeam = async (req, res) => {
  try {
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    const subscription = await Subscription.findOneAndDelete({
      userId: req.user.userId,
      teamId,
    });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "Subscription not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Unsubscribed successfully",
    });
  } catch (error) {
    console.error("Unsubscribe error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unsubscription failed",
    });
  }
};

export const updateTeam = async (req, res) => {
  try {
    const { teamId } = req.params;

    const allowedFields = [
      "name",
      "short",
      "captain",
      "headCoach",
      "homeGround",
      "titles",
      "wins",
      "losses",
      "points",
    ];

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const team = await Team.findByIdAndUpdate(
      teamId,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Team updated successfully",
      team,
    });
  } catch (error) {
    console.error("Team update error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update team",
    });
  }
};