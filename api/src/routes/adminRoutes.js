const express = require("express");
const {
  getAdminStats,
  getAdminUsers,
  deleteUser,
  toggleUserBan,
  getAdminSessions,
  getAdminSubjects,
  addAdminSubject,
  deleteAdminSubject,
  updateAdminSession,
  deleteAdminSession,
} = require("../controller/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

router.get("/stats", getAdminStats);
router.get("/users", getAdminUsers);
router.delete("/users/:id", deleteUser);
router.patch("/users/:id/ban", toggleUserBan);
router.get("/subjects", getAdminSubjects);
router.post("/subjects", addAdminSubject);
router.delete("/subjects/:id", deleteAdminSubject);
router.get("/sessions", getAdminSessions);
router.patch("/sessions/:id", updateAdminSession);
router.delete("/sessions/:id", deleteAdminSession);

module.exports = router;
