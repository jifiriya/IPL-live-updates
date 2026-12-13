import mongoose from "mongoose";

const changeStreamCheckpointSchema = new mongoose.Schema(
  {
    streamName: {
      type: String,
      required: true,
      unique: true,
    },
    resumeToken: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  { timestamps: true }
);

const ChangeStreamCheckpoint = mongoose.model(
  "ChangeStreamCheckpoint",
  changeStreamCheckpointSchema
);

export default ChangeStreamCheckpoint;