const mongoose = require("mongoose");

const dailyPerformanceSchema = new mongoose.Schema(
  {
    googleLocationId: {
      type: String,
      required: true,
    },

    date: {
      type: String,
      required: true,
    },

    year: {
      type: Number,
      required: true,
    },

    month: {
      type: Number,
      required: true,
    },

    desktopSearch: {
      type: Number,
      default: 0,
    },

    mobileSearch: {
      type: Number,
      default: 0,
    },

    searchViews: {
      type: Number,
      default: 0,
    },

    desktopMaps: {
      type: Number,
      default: 0,
    },

    mobileMaps: {
      type: Number,
      default: 0,
    },

    mapsViews: {
      type: Number,
      default: 0,
    },

    totalViews: {
      type: Number,
      default: 0,
    },

    callClicks: {
      type: Number,
      default: 0,
    },

    websiteClicks: {
      type: Number,
      default: 0,
    },

    directionRequests: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

dailyPerformanceSchema.index(
  { googleLocationId: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model("DailyPerformance", dailyPerformanceSchema);