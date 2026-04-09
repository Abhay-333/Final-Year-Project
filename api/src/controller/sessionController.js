const mongoose = require("mongoose");
const Analytics = require("../model/Analytics");
const Subject = require("../model/Subject");
const StudySession = require("../model/StudySession");
const Task = require("../model/Task");

const allowedStatuses = ["Planned", "In Progress", "Completed", "Skipped"];
const defaultSubjects = ["DSA", "Web Dev", "DBMS", "OS"];
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const serializeTask = (taskDocument) => {
  const task = taskDocument.toObject ? taskDocument.toObject() : taskDocument;

  return {
    ...task,
    topic: task.title,
    taskId: task._id,
  };
};

const syncUserAnalytics = async (userId) => {
  const [timeSummary, completedTasks] = await Promise.all([
    Task.aggregate([
      { $match: { user: userId } },
      {
        $lookup: {
          from: "studysessions",
          localField: "_id",
          foreignField: "task",
          as: "sessionLogs",
        },
      },
      {
        $project: {
          totalTaskTime: { $sum: "$sessionLogs.timeSpent" },
        },
      },
      {
        $group: {
          _id: null,
          totalTime: { $sum: "$totalTaskTime" },
        },
      },
    ]),
    Task.countDocuments({ user: userId, completed: true }),
  ]);

  const totalTime = timeSummary[0]?.totalTime || 0;

  await Analytics.findOneAndUpdate(
    { user: userId },
    {
      user: userId,
      totalTime,
      completedTasks,
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    },
  );
};

const normalizePayload = ({
  topic,
  title,
  subject,
  duration,
  priority,
  date,
  completed,
  notes,
  status,
}) => {
  const nextStatus = status || (completed ? "Completed" : "Planned");
  const isCompleted = nextStatus === "Completed" || completed === true;

  return {
    title: title || topic,
    subject,
    duration: Number(duration),
    priority,
    date,
    notes: notes?.trim() || "",
    status: isCompleted ? "Completed" : nextStatus,
    completed: isCompleted,
    completedAt: isCompleted ? new Date() : null,
  };
};

const validatePayload = ({
  topic,
  title,
  subject,
  duration,
  priority,
  date,
  status,
  notes,
}) => {
  if (!(topic || title) || !subject || !duration || !priority || !date) {
    return "Title, subject, duration, priority and date are required";
  }

  if (Number(duration) < 10) {
    return "Duration must be at least 10 minutes";
  }

  if (!["Low", "Medium", "High"].includes(priority)) {
    return "Priority must be Low, Medium or High";
  }

  if (status && !allowedStatuses.includes(status)) {
    return "Invalid session status";
  }

  if (notes && notes.length > 500) {
    return "Notes can be at most 500 characters";
  }

  return null;
};

const ensureDefaultSubjects = async () => {
  const count = await Subject.countDocuments();

  if (count > 0) {
    return Subject.find().sort({ name: 1 });
  }

  await Subject.insertMany(defaultSubjects.map((name) => ({ name })));
  return Subject.find().sort({ name: 1 });
};

const getAvailableSubjects = async (_req, res, next) => {
  try {
    const subjects = await ensureDefaultSubjects();
    return res.status(200).json({ subjects });
  } catch (error) {
    return next(error);
  }
};

const validateSubjectInCatalog = async (subjectValue) => {
  const normalizedSubject = String(subjectValue || "").trim();
  if (!normalizedSubject) {
    return false;
  }

  await ensureDefaultSubjects();
  const matched = await Subject.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(normalizedSubject)}$`, "i") },
  });
  return Boolean(matched);
};

const getSessions = async (req, res, next) => {
  try {
    const sessions = await Task.find({ user: req.user._id }).sort({
      date: 1,
      createdAt: -1,
    });

    res.status(200).json({ sessions: sessions.map(serializeTask) });
  } catch (error) {
    next(error);
  }
};

const addSession = async (req, res, next) => {
  try {
    const message = validatePayload(req.body);
    if (message) {
      return res.status(400).json({ message });
    }

    const isAllowedSubject = await validateSubjectInCatalog(req.body.subject);
    if (!isAllowedSubject) {
      return res.status(400).json({
        message: "Selected subject is not available. Ask admin to add it first.",
      });
    }

    const task = await Task.create({
      ...normalizePayload(req.body),
      user: req.user._id,
    });

    res.status(201).json({
      message: "Task created",
      session: serializeTask(task),
    });
  } catch (error) {
    next(error);
  }
};

const updateSession = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    const message = validatePayload(req.body);
    if (message) {
      return res.status(400).json({ message });
    }

    const isAllowedSubject = await validateSubjectInCatalog(req.body.subject);
    if (!isAllowedSubject) {
      return res.status(400).json({
        message: "Selected subject is not available. Ask admin to add it first.",
      });
    }

    const currentTask = await Task.findOne({ _id: id, user: req.user._id });

    if (!currentTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    const normalized = normalizePayload({
      ...req.body,
      completed:
        typeof req.body.completed === "boolean"
          ? req.body.completed
          : currentTask.completed,
    });

    if (normalized.completed && currentTask.completedAt) {
      normalized.completedAt = currentTask.completedAt;
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, user: req.user._id },
      normalized,
      {
        new: true,
        runValidators: true,
      },
    );

    await syncUserAnalytics(req.user._id);

    res.status(200).json({
      message: "Task updated",
      session: serializeTask(task),
    });
  } catch (error) {
    next(error);
  }
};

const deleteSession = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    const task = await Task.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await StudySession.deleteMany({ task: id });
    await syncUserAnalytics(req.user._id);

    res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    next(error);
  }
};

const toggleSessionCompletion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { completed } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    if (typeof completed !== "boolean") {
      return res.status(400).json({ message: "Completed must be a boolean" });
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, user: req.user._id },
      {
        completed,
        status: completed ? "Completed" : "Planned",
        completedAt: completed ? new Date() : null,
      },
      { new: true, runValidators: true },
    );

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await syncUserAnalytics(req.user._id);

    res.status(200).json({
      message: completed ? "Task completed" : "Task marked as planned",
      session: serializeTask(task),
    });
  } catch (error) {
    next(error);
  }
};

const trackSessionProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const minutes = Number(req.body.minutes);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session id" });
    }

    if (!Number.isFinite(minutes) || minutes <= 0) {
      return res.status(400).json({ message: "Minutes must be greater than 0" });
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await StudySession.create({
      task: task._id,
      timeSpent: minutes,
      sessionDate: new Date(),
    });

    task.trackedMinutes = Number(task.trackedMinutes || 0) + minutes;
    task.focusBlocks = Number(task.focusBlocks || 0) + 1;
    task.lastTrackedAt = new Date();

    if (!task.completed) {
      if (task.trackedMinutes >= Number(task.duration || 0)) {
        task.completed = true;
        task.status = "Completed";
        task.completedAt = task.completedAt || new Date();
      } else {
        task.status = "In Progress";
      }
    }

    await task.save();
    await syncUserAnalytics(req.user._id);

    res.status(200).json({
      message: "Session progress updated",
      session: serializeTask(task),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAvailableSubjects,
  getSessions,
  addSession,
  updateSession,
  deleteSession,
  toggleSessionCompletion,
  trackSessionProgress,
};
