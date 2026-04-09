const express = require("express");
const {
  getAvailableSubjects,
  getSessions,
  addSession,
  updateSession,
  deleteSession,
  toggleSessionCompletion,
  trackSessionProgress,
} = require("../controller/sessionController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/subjects", getAvailableSubjects);
router.get("/", getSessions);
router.post("/", addSession);
router.put("/:id", updateSession);
router.patch("/:id/completion", toggleSessionCompletion);
router.patch("/:id/progress", trackSessionProgress);
router.delete("/:id", deleteSession);

module.exports = router;
