const mongoose = require("mongoose");

const portalUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    email: {
      type: String,
      default: "",
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["admin", "client"],
      required: true,
    },

    // -----------------------------------------------------
    // OLD SINGLE-BUSINESS FIELD
    // Keep this temporarily so existing client logins
    // continue working during migration.
    // -----------------------------------------------------
    clientId: {
      type: String,
      default: "",
      trim: true,
    },

    // -----------------------------------------------------
    // NEW MULTIPLE-BUSINESS FIELD
    //
    // Example:
    // [
    //   "CTS-GBP-0001",
    //   "CTS-GBP-0008",
    //   "CTS-GBP-0014"
    // ]
    //
    // One portal user can now be linked to multiple
    // CTS businesses.
    // -----------------------------------------------------
    clientIds: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      default: [],
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "PortalUser",
  portalUserSchema
);