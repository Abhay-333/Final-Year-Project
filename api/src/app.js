const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRouter = require("./routes/authRoutes");
const analyticsRouter = require("./routes/analyticsRoutes");
const adminRouter = require("./routes/adminRoutes");
const feedbackRouter = require("./routes/feedbackRoutes");
const sessionRouter = require("./routes/sessionRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
    exposedHeaders: ["Content-Disposition", "Content-Length"],
  }),
);
app.use(cookieParser());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use("/auth", authRouter);
app.use("/sessions", sessionRouter);
app.use("/analytics", analyticsRouter);
app.use("/feedback", feedbackRouter);
app.use("/admin", adminRouter);

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.statusCode || 500).json({
    message: error.message || "Internal server error",
  });
});

module.exports = app;
