const mongoose = require("mongoose");

const reportExportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reportName: {
      type: String,
      required: true,
      trim: true,
    },
    dailyGoal: {
      type: Number,
      default: 120,
      min: 1,
    },
    pressureScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    pressureLevel: {
      type: String,
      required: true,
      trim: true,
    },
    goalProbability: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    completionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    totalTrackedMinutes: {
      type: Number,
      required: true,
      min: 0,
    },
    snapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("ReportExport", reportExportSchema);
