const express = require("express");
const { createFeedback, getMyFeedback } = require("../controller/feedbackController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorizeRoles("user"));

router.post("/", createFeedback);
router.get("/mine", getMyFeedback);

module.exports = router;
