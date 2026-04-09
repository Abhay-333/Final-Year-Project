const express = require("express");
const {
  register,
  login,
  adminLogin,
  getMe,
  updateMe,
  logout,
} = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.post("/logout", logout);

module.exports = router;
