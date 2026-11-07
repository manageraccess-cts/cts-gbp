const mongoose = require("mongoose");

const syncHistorySchema = new mongoose.Schema(
  {
    syncType: {
      type: String,

      enum: [
        "manual",
        "weekly-auto",
        "scheduled-auto",
      ],

      default: "manual",
    },

    status: {
      type: String,
      enum: ["running", "completed", "failed"],
      default: "running",
    },

    year: {
      type: Number,
      required: true,
    },

    month: {
      type: Number,
      required: true,
    },

    totalClients: {
      type: Number,
      default: 0,
    },

    successCount: {
      type: Number,
      default: 0,
    },

    failedCount: {
      type: Number,
      default: 0,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    endedAt: {
      type: Date,
      default: null,
    },

    durationSeconds: {
      type: Number,
      default: 0,
    },

    triggeredBy: {
      type: String,
      default: "system",
    },

    error: {
      type: String,
      default: "",
    },

    results: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SyncHistory", syncHistorySchema);