import Team from "../models/Team.js";
import Subscription from "../models/Subscription.js";
import Notification from "../models/Notification.js";
import ChangeStreamCheckpoint from "../models/ChangeStreamCheckpoint.js";

const STREAM_NAME = "team-updates";
const IGNORED_FIELDS = ["updatedAt", "createdAt", "_id"];

const processTeamChange = async (change, io) => {
  if (change.operationType !== "update") {
    return;
  }

  // Identify the team using the document ID.
  const teamId = change.documentKey?._id;

  if (!teamId) {
    throw new Error("Team ID missing from Change Stream event");
  }

  // Use fullDocument for team information, not for changed values.
  const team =
    change.fullDocument || (await Team.findById(teamId).lean());

  if (!team) {
    console.log("Team no longer exists:", teamId);
    return;
  }

  const updatedFields =
    change.updateDescription?.updatedFields || {};

  const removedFields =
    change.updateDescription?.removedFields || [];

  const changes = [];

  // Preserve complete field paths, including nested paths.
  for (const [field, value] of Object.entries(updatedFields)) {
    if (IGNORED_FIELDS.includes(field.split(".")[0])) continue;

    changes.push({ field, value });
  }

  for (const field of removedFields) {
    if (IGNORED_FIELDS.includes(field.split(".")[0])) continue;

    changes.push({ field, value: null });
  }

  if (changes.length === 0) {
    return;
  }

  // A stable ID for this particular MongoDB event.
  const eventId = JSON.stringify(change._id);

  // Find all subscribers of this team.
  const subscriptions = await Subscription.find({
    teamId: team._id,
  }).lean();

  for (const subscription of subscriptions) {
    const selectedFields =
      subscription.fields?.length > 0
        ? subscription.fields
        : ["*"];

    const relevantChanges = changes.filter(({ field }) =>
      selectedFields.includes("*") ||
      selectedFields.includes(field)
    );

    if (relevantChanges.length === 0) {
      continue;
    }

    const changedFieldNames = [
      ...new Set(relevantChanges.map((item) => item.field)),
    ];

    // Upsert prevents duplicate records if an event is replayed.
    const result = await Notification.updateOne(
      {
        userId: subscription.userId,
        eventId,
      },
      {
        $setOnInsert: {
          userId: subscription.userId,
          teamId: team._id,
          eventId,
          title: `${team.name} updated`,
          message: `${changedFieldNames.join(", ")} updated`,
          changes: relevantChanges,
          isRead: false,
        },
      },
      { upsert: true }
    );

    // Emit only when a new notification was inserted.
    if (result.upsertedCount === 1 && io) {
      const notification = await Notification.findOne({
        userId: subscription.userId,
        eventId,
      });

      io.to(`user:${subscription.userId}`).emit(
        "team:notification",
        notification
      );
    }
  }

  console.log(
    `Processed ${team.short}: ${changes.length} changed fields`
  );
};

const startTeamChangeListener = async (io) => {
  console.log("Starting Team Change Stream...");

  // Retrieve the last successfully processed event.
  const checkpoint = await ChangeStreamCheckpoint.findOne({
    streamName: STREAM_NAME,
  }).lean();

  const watchOptions = {
    fullDocument: "updateLookup",
  };

  if (checkpoint?.resumeToken) {
    watchOptions.resumeAfter = checkpoint.resumeToken;
    console.log("Resuming from saved Change Stream checkpoint...");
  }

  const changeStream = Team.watch([], watchOptions);

  let processingQueue = Promise.resolve();
  let stopped = false;

  changeStream.on("change", (change) => {
    // Queue events so they are processed sequentially.
    processingQueue = processingQueue
      .then(async () => {
        if (stopped) return;

        await processTeamChange(change, io);

        // Save the resume token only after processing succeeds.
        await ChangeStreamCheckpoint.updateOne(
          { streamName: STREAM_NAME },
          {
            $set: {
              resumeToken: change._id,
            },
          },
          { upsert: true }
        );
      })
      .catch(async (error) => {
        stopped = true;

        console.error(
          "Change Stream processing failed:",
          error.message
        );

        // Stop processing later events so the checkpoint
        // cannot move beyond the failed event.
        await changeStream.close().catch(() => {});
        console.error(
          "Listener stopped. Restart the backend to resume from the last checkpoint."
        );
      });
  });

  changeStream.on("error", (error) => {
    console.error("MongoDB Change Stream error:", error.message);
  });

  changeStream.on("close", () => {
    console.log("Team Change Stream closed");
  });

  console.log("Team Change Stream is active");

  return changeStream;
};

export default startTeamChangeListener;