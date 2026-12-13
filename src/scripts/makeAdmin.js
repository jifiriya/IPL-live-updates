
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/database.js";
import User from "../models/User.js";

const makeAdmin = async () => {
  try {
    await connectDB();

    const email = "test@example.com";

    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "ADMIN" } },
      { new: true }
    );

    if (!user) {
      console.log("User not found. Register the account first.");
      return;
    }

    console.log(`${user.email} is now an ADMIN`);
  } catch (error) {
    console.error("Failed to promote user:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

makeAdmin();
