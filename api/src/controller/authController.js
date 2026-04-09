const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../model/User");

const COOKIE_NAME = "token";

const createToken = (user) =>
  jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isBanned: user.isBanned,
  dailyGoal: Number(user.dailyGoal || 120),
});

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "user",
      lastLoginAt: new Date(),
    });

    const token = createToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.status(201).json({
      message: "Registration successful",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  return handleLogin(req, res, next, "user");
};

const adminLogin = async (req, res, next) => {
  return handleLogin(req, res, next, "admin");
};

const handleLogin = async (req, res, next, expectedRole) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.role !== expectedRole) {
      return res.status(403).json({ message: "You do not have access to this portal" });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: "This account has been banned" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = createToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.status(200).json({
      message: "Login successful",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    user: sanitizeUser(req.user),
  });
};

const updateMe = async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.dailyGoal !== undefined) {
      const dailyGoal = Number(req.body.dailyGoal);

      if (!Number.isFinite(dailyGoal) || dailyGoal < 30) {
        return res.status(400).json({ message: "Daily goal must be at least 30 minutes" });
      }

      updates.dailyGoal = dailyGoal;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "No valid profile updates provided" });
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      message: "Profile updated",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.status(200).json({ message: "Logout successful" });
};

module.exports = {
  register,
  login,
  adminLogin,
  getMe,
  updateMe,
  logout,
};
