
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/database.js";
import Team from "../models/Team.js";

const teams = [
  { name: "Chennai Super Kings", short: "CSK", homeGround: "M. A. Chidambaram Stadium" },
  { name: "Mumbai Indians", short: "MI", homeGround: "Wankhede Stadium" },
  { name: "Royal Challengers Bengaluru", short: "RCB", homeGround: "M. Chinnaswamy Stadium" },
  { name: "Kolkata Knight Riders", short: "KKR", homeGround: "Eden Gardens" },
  { name: "Sunrisers Hyderabad", short: "SRH", homeGround: "Rajiv Gandhi International Cricket Stadium" },
  { name: "Rajasthan Royals", short: "RR", homeGround: "Sawai Mansingh Stadium" },
  { name: "Delhi Capitals", short: "DC", homeGround: "Arun Jaitley Stadium" },
  { name: "Punjab Kings", short: "PBKS", homeGround: "New PCA Stadium" },
  { name: "Gujarat Titans", short: "GT", homeGround: "Narendra Modi Stadium" },
  { name: "Lucknow Super Giants", short: "LSG", homeGround: "BRSABV Ekana Cricket Stadium" },
];

const seedTeams = async () => {
  try {
    await connectDB();

    for (const team of teams) {
      await Team.updateOne(
        { short: team.short },
        { $setOnInsert: team },
        { upsert: true }
      );
    }

    console.log("IPL teams seeded successfully");

    const count = await Team.countDocuments();
    console.log(`Total teams in database: ${count}`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedTeams();
