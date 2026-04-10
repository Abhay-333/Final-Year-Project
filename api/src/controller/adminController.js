const mongoose = require("mongoose");
const Feedback = require("../model/Feedback");
const Subject = require("../model/Subject");
const Task = require("../model/Task");
const StudySession = require("../model/StudySession");
const User = require("../model/User");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const startOfToday = () => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
};

const getAdminStats = async (_req, res, next) => {
  try {
    const today = startOfToday();

    const [
      totalUsers,
      totalSessions,
      studyMinutesSummary,
      activeUsersToday,
      subjectBreakdown,
      dailySessions,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Task.countDocuments(),
      Task.aggregate([
        {
          $group: {
            _id: null,
            totalTrackedMinutes: { $sum: "$trackedMinutes" },
          },
        },
      ]),
      User.countDocuments({
        role: "user",
        isBanned: false,
        lastLoginAt: { $gte: today },
      }),
      Task.aggregate([
        {
          $group: {
            _id: "$subject",
            totalSessions: { $sum: 1 },
          },
        },
        { $sort: { totalSessions: -1, _id: 1 } },
      ]),
      Task.aggregate([
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$date" },
            },
            totalSessions: { $sum: 1 },
            completedSessions: {
              $sum: {
                $cond: [{ $eq: ["$completed", true] }, 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const totalTrackedMinutes = studyMinutesSummary[0]?.totalTrackedMinutes || 0;

    res.status(200).json({
      stats: {
        totalUsers,
        totalSessions,
        totalTrackedMinutes,
        totalStudyHours: Number((totalTrackedMinutes / 60).toFixed(1)),
        activeUsersToday,
      },
      charts: {
        subjectBreakdown: subjectBreakdown.map((item) => ({
          subject: item._id || "Uncategorized",
          totalSessions: item.totalSessions,
        })),
        dailySessions: dailySessions.map((item) => ({
          date: item._id,
          totalSessions: item.totalSessions,
          completedSessions: item.completedSessions,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminUsers = async (_req, res, next) => {
  try {
    const users = await User.aggregate([
      { $match: { role: "user" } },
      {
        $lookup: {
          from: "tasks",
          localField: "_id",
          foreignField: "user",
          as: "tasks",
        },
      },
      {
        $project: {
          name: 1,
          email: 1,
          role: 1,
          isBanned: 1,
          bannedAt: 1,
          lastLoginAt: 1,
          createdAt: 1,
          totalStudyMinutes: { $sum: "$tasks.trackedMinutes" },
          sessionsCompleted: {
            $size: {
              $filter: {
                input: "$tasks",
                as: "task",
                cond: { $eq: ["$$task.completed", true] },
              },
            },
          },
          totalSessions: { $size: "$tasks" },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const user = await User.findById(id);

    if (!user || user.role !== "user") {
      return res.status(404).json({ message: "User not found" });
    }

    const tasks = await Task.find({ user: user._id }).select("_id");
    const taskIds = tasks.map((task) => task._id);

    if (taskIds.length) {
      await StudySession.deleteMany({ task: { $in: taskIds } });
    }

    await Task.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    return res.status(200).json({ message: "User deleted" });
  } catch (error) {
    return next(error);
  }
};

const toggleUserBan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isBanned } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    if (typeof isBanned !== "boolean") {
      return res.status(400).json({ message: "isBanned must be a boolean" });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, role: "user" },
      {
        isBanned,
        bannedAt: isBanned ? new Date() : null,
      },
      {
        new: true,
        runValidators: true,
      },
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: isBanned ? "User banned" : "User unbanned",
      user,
    });
  } catch (error) {
    return next(error);
  }
};

const getAdminSessions = async (req, res, next) => {
  try {
    const { userId, subject, date } = req.query;
    const filters = {};

    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      filters.user = userId;
    }

    if (subject) {
      filters.subject = subject;
    }

    if (date) {
      const selectedDate = new Date(date);
      if (!Number.isNaN(selectedDate.getTime())) {
        const start = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
        );
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        filters.date = { $gte: start, $lt: end };
      }
    }

    const sessions = await Task.find(filters)
      .populate("user", "name email")
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json({
      sessions: sessions.map((session) => ({
        ...session.toObject(),
        topic: session.title,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const getAdminFeedback = async (_req, res, next) => {
  try {
    const feedback = await Feedback.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({ feedback });
  } catch (error) {
    return next(error);
  }
};

const updateAdminFeedback = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid feedback id" });
    }

    if (
      typeof status !== "undefined" &&
      !["Open", "Reviewed", "Resolved"].includes(status)
    ) {
      return res.status(400).json({ message: "Invalid feedback status" });
    }

    if (typeof adminNote !== "undefined" && String(adminNote).length > 500) {
      return res.status(400).json({ message: "Admin note can be at most 500 characters" });
    }

    const update = {};
    if (typeof status !== "undefined") {
      update.status = status;
      update.resolvedAt = status === "Resolved" ? new Date() : null;
    }
    if (typeof adminNote !== "undefined") {
      update.adminNote = String(adminNote).trim();
    }

    const feedback = await Feedback.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).populate("user", "name email");

    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    return res.status(200).json({
      message: "Feedback updated",
      feedback,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteAdminFeedback = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid feedback id" });
    }

    const feedback = await Feedback.findByIdAndDelete(id);
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    return res.status(200).json({ message: "Feedback deleted" });
  } catch (error) {
    return next(error);
  }
};

const getAdminSubjects = async (_req, res, next) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 });
    return res.status(200).json({ subjects });
  } catch (error) {
    return next(error);
  }
};

const addAdminSubject = async (req, res, next) => {
  try {
    const rawName = req.body?.name;
    const name = String(rawName || "").trim();

    if (!name) {
      return res.status(400).json({ message: "Subject name is required" });
    }

    const normalizedName = name.replace(/\s+/g, " ");
    const existing = await Subject.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(normalizedName)}$`, "i") },
    });

    if (existing) {
      return res.status(409).json({ message: "Subject already exists" });
    }

    const subject = await Subject.create({
      name: normalizedName,
      createdBy: req.user?._id || null,
    });

    return res.status(201).json({
      message: "Subject added",
      subject,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteAdminSubject = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid subject id" });
    }

    const subject = await Subject.findById(id);

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    const sessionsUsingSubject = await Task.countDocuments({ subject: subject.name });
    if (sessionsUsingSubject > 0) {
      return res.status(400).json({
        message: "This subject is used in sessions. Remove related sessions first.",
      });
    }

    await Subject.deleteOne({ _id: subject._id });

    return res.status(200).json({ message: "Subject deleted" });
  } catch (error) {
    return next(error);
  }
};

const updateAdminSession = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    const session = await Task.findById(id);

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const {
      topic,
      title,
      subject,
      duration,
      trackedMinutes,
      priority,
      status,
      notes,
      date,
      completed,
    } = req.body;

    if (typeof duration !== "undefined" && Number(duration) < 10) {
      return res.status(400).json({ message: "Duration must be at least 10 minutes" });
    }

    if (typeof trackedMinutes !== "undefined" && Number(trackedMinutes) < 0) {
      return res.status(400).json({ message: "Tracked minutes cannot be negative" });
    }

    if (
      typeof priority !== "undefined" &&
      !["Low", "Medium", "High"].includes(priority)
    ) {
      return res.status(400).json({ message: "Priority must be Low, Medium or High" });
    }

    if (
      typeof status !== "undefined" &&
      !["Planned", "In Progress", "Completed", "Skipped"].includes(status)
    ) {
      return res.status(400).json({ message: "Invalid session status" });
    }

    if (typeof notes !== "undefined" && String(notes).length > 500) {
      return res.status(400).json({ message: "Notes can be at most 500 characters" });
    }

    if (typeof title !== "undefined" || typeof topic !== "undefined") {
      const nextTitle = (title || topic || "").trim();
      if (!nextTitle) {
        return res.status(400).json({ message: "Session title is required" });
      }
    }

    if (typeof subject !== "undefined" && !String(subject).trim()) {
      return res.status(400).json({ message: "Subject is required" });
    }

    if (typeof date !== "undefined") {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: "Invalid session date" });
      }
      session.date = parsedDate;
    }

    if (typeof title !== "undefined" || typeof topic !== "undefined") {
      session.title = (title || topic || "").trim();
    }

    if (typeof subject !== "undefined") {
      session.subject = String(subject).trim();
    }

    if (typeof duration !== "undefined") {
      session.duration = Number(duration);
    }

    if (typeof trackedMinutes !== "undefined") {
      session.trackedMinutes = Number(trackedMinutes);
    }

    if (typeof priority !== "undefined") {
      session.priority = priority;
    }

    if (typeof notes !== "undefined") {
      session.notes = String(notes).trim();
    }

    if (typeof completed === "boolean") {
      session.completed = completed;
      session.completedAt = completed ? session.completedAt || new Date() : null;
      if (typeof status === "undefined") {
        session.status = completed ? "Completed" : "Planned";
      }
    }

    if (typeof status !== "undefined") {
      session.status = status;
      if (status === "Completed") {
        session.completed = true;
        session.completedAt = session.completedAt || new Date();
      } else if (typeof completed !== "boolean") {
        session.completed = false;
        session.completedAt = null;
      }
    }

    await session.save();

    return res.status(200).json({
      message: "Session updated",
      session: {
        ...session.toObject(),
        topic: session.title,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteAdminSession = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    const session = await Task.findByIdAndDelete(id);

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    await StudySession.deleteMany({ task: session._id });

    return res.status(200).json({ message: "Session deleted" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAdminStats,
  getAdminUsers,
  deleteUser,
  toggleUserBan,
  getAdminSessions,
  getAdminFeedback,
  updateAdminFeedback,
  deleteAdminFeedback,
  getAdminSubjects,
  addAdminSubject,
  deleteAdminSubject,
  updateAdminSession,
  deleteAdminSession,
};
