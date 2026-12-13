
import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Short Form Name  : RR, CSK etc
    short: {
      type: String,
      required: true,
      uppercase: true,
      unique: true,
      trim: true,
    },
    captain: {
      type: String,
      default: "TBD",
    },
    headCoach: {
      type: String,
      default: "TBD",
    },
    homeGround: {
      type: String,
      default: "TBD",
    },
    titles: {
      type: Number,
      default: 0,
      min: 0,
    },
    wins: {
      type: Number,
      default: 0,
      min: 0,
    },
    losses: {
      type: Number,
      default: 0,
      min: 0,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

const Team = mongoose.model("Team", teamSchema);

export default Team;
