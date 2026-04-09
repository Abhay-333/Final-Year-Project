const express = require("express");
const {
  getAnalyticsSummary,
  downloadAnalyticsReport,
  getAnalyticsReportHistory,
} = require("../controller/analyticsController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getAnalyticsSummary);
router.get("/reports/history", getAnalyticsReportHistory);
router.get("/reports/download", downloadAnalyticsReport);

module.exports = router;
