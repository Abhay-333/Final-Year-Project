require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectToDb = require("../src/config/dbConnect");
const User = require("../src/model/User");
const Task = require("../src/model/Task");
const StudySession = require("../src/model/StudySession");

const DAY = 24 * 60 * 60 * 1000;

const demoUsers = [
  {
    name: "Aarav Mehta",
    email: "demo.student1@ssp.local",
    password: "Demo@123456",
    role: "user",
  },
  {
    name: "Siya Kapoor",
    email: "demo.student2@ssp.local",
    password: "Demo@123456",
    role: "user",
  },
  {
    name: "Kabir Singh",
    email: "demo.student3@ssp.local",
    password: "Demo@123456",
    role: "user",
  },
];

function atMidday(date) {
  const next = new Date(date);
  next.setHours(12, 0, 0, 0);
  return next;
}

function makeTask(dateOffset, title, subject, duration, trackedMinutes, status, extra = {}) {
  const date = atMidday(new Date(Date.now() + dateOffset * DAY));
  const completed = status === "Completed";

  return {
    title,
    subject,
    duration,
    trackedMinutes,
    focusBlocks: trackedMinutes ? Math.max(1, Math.ceil(trackedMinutes / 25)) : 0,
    lastTrackedAt: trackedMinutes ? new Date(date.getTime() + 2 * 60 * 60 * 1000) : null,
    priority: extra.priority || "Medium",
    status,
    completed,
    completedAt: completed ? new Date(date.getTime() + 4 * 60 * 60 * 1000) : null,
    notes: extra.notes || "",
    date,
    createdAt: new Date(date.getTime() - 6 * 60 * 60 * 1000),
    updatedAt: new Date(date.getTime() + 5 * 60 * 60 * 1000),
  };
}

function buildSessionsForUser(index) {
  if (index === 0) {
    return [
      makeTask(-35, "Recursion Practice", "DSA", 90, 90, "Completed", {
        priority: "High",
        notes: "Solved tree recursion sheets and dry runs.",
      }),
      makeTask(-21, "DBMS Joins Revision", "DBMS", 60, 60, "Completed", {
        notes: "Covered inner, outer, and self joins.",
      }),
      makeTask(-14, "Operating System Scheduling", "OS", 75, 50, "In Progress", {
        priority: "High",
      }),
      makeTask(-7, "React Router Notes", "Web Dev", 80, 80, "Completed"),
      makeTask(-3, "Dynamic Programming Set 1", "DSA", 120, 75, "In Progress", {
        priority: "High",
      }),
      makeTask(0, "System Design Basics", "Other", 60, 20, "In Progress"),
      makeTask(1, "SQL Query Practice", "DBMS", 45, 0, "Planned"),
      makeTask(3, "Node API Error Handling", "Web Dev", 70, 0, "Planned"),
      makeTask(5, "Greedy Algorithms Revision", "DSA", 90, 0, "Planned", {
        priority: "High",
      }),
      makeTask(8, "Computer Networks Quick Review", "Other", 50, 0, "Planned"),
    ];
  }

  if (index === 1) {
    return [
      makeTask(-26, "Stacks and Queues", "DSA", 70, 70, "Completed"),
      makeTask(-16, "Normalization Practice", "DBMS", 65, 65, "Completed"),
      makeTask(-9, "HTML Semantics Refresh", "Web Dev", 40, 20, "In Progress"),
      makeTask(-1, "CPU Scheduling MCQs", "OS", 60, 60, "Completed"),
      makeTask(2, "Backend Authentication Flow", "Web Dev", 95, 0, "Planned", {
        priority: "High",
      }),
      makeTask(6, "Graphs Revision", "DSA", 100, 0, "Planned"),
    ];
  }

  return [
    makeTask(-18, "ER Model Revision", "DBMS", 55, 55, "Completed"),
    makeTask(-12, "Binary Search Questions", "DSA", 90, 45, "In Progress"),
    makeTask(-4, "Process Synchronization", "OS", 80, 80, "Completed"),
    makeTask(0, "Tailwind Components Practice", "Web Dev", 60, 30, "In Progress"),
    makeTask(4, "Greedy vs DP Comparison", "DSA", 75, 0, "Planned"),
    makeTask(9, "Indexing and Transactions", "DBMS", 70, 0, "Planned"),
  ];
}

function buildStudyLogs(task) {
  if (!task.trackedMinutes) {
    return [];
  }

  const chunks = [];
  let remaining = task.trackedMinutes;
  let pointer = 0;

  while (remaining > 0) {
    const chunk = Math.min(remaining, pointer % 2 === 0 ? 25 : 20);
    chunks.push({
      timeSpent: chunk,
      sessionDate: new Date(task.date.getTime() + pointer * 60 * 60 * 1000),
    });
    remaining -= chunk;
    pointer += 1;
  }

  return chunks;
}

async function seedDemoData({ skipConnect = false } = {}) {
  if (!skipConnect) {
    await connectToDb();
  }

  const existingUsers = await User.find({
    email: { $in: demoUsers.map((user) => user.email) },
  }).select("_id email");

  const existingUserIds = existingUsers.map((user) => user._id);

  if (existingUserIds.length) {
    const existingTasks = await Task.find({ user: { $in: existingUserIds } }).select("_id");
    const existingTaskIds = existingTasks.map((task) => task._id);

    if (existingTaskIds.length) {
      await StudySession.deleteMany({ task: { $in: existingTaskIds } });
    }

    await Task.deleteMany({ user: { $in: existingUserIds } });
    await User.deleteMany({ _id: { $in: existingUserIds } });
  }

  const createdUsers = [];

  for (const user of demoUsers) {
    const hashedPassword = await bcrypt.hash(user.password, 12);
    const createdUser = await User.create({
      name: user.name,
      email: user.email,
      password: hashedPassword,
      role: user.role,
      isBanned: false,
      lastLoginAt: new Date(),
    });
    createdUsers.push(createdUser);
  }

  let totalTasks = 0;

  for (const [index, user] of createdUsers.entries()) {
    const tasks = buildSessionsForUser(index).map((task) => ({
      ...task,
      user: user._id,
    }));

    const createdTasks = await Task.insertMany(tasks);
    totalTasks += createdTasks.length;

    const sessionLogs = createdTasks.flatMap((task) =>
      buildStudyLogs(task).map((log) => ({
        ...log,
        task: task._id,
      })),
    );

    if (sessionLogs.length) {
      await StudySession.insertMany(sessionLogs);
    }
  }

  console.log("Demo data seeded successfully.");
  console.log(`Users: ${createdUsers.length}`);
  console.log(`Tasks: ${totalTasks}`);
  console.log("Login with:");
  console.log("  email: demo.student1@ssp.local");
  console.log("  password: Demo@123456");
  return { users: createdUsers.length, tasks: totalTasks };
}

module.exports = { seedDemoData };

if (require.main === module) {
  seedDemoData()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Failed to seed demo data", error);
      process.exit(1);
    });
}
