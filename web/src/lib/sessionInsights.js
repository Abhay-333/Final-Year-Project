function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toDateKey(date) {
  return startOfDay(date).toISOString().slice(0, 10);
}

function getLevel(count) {
  if (count >= 4) {
    return 4;
  }

  if (count >= 3) {
    return 3;
  }

  if (count >= 2) {
    return 2;
  }

  if (count >= 1) {
    return 1;
  }

  return 0;
}

function addPreviewContributionData(completionCounts, today) {
  const previewPattern = [
    [-1, 2],
    [-2, 1],
    [-3, 3],
    [-4, 2],
    [-5, 1],
    [-6, 3],
    [-7, 1],
    [-8, 2],
    [-9, 1],
    [-10, 4],
    [-11, 2],
    [-12, 3],
    [-13, 2],
    [-15, 1],
    [-16, 2],
    [-17, 4],
    [-18, 3],
    [-20, 1],
    [-21, 3],
    [-22, 2],
    [-24, 4],
    [-25, 2],
    [-27, 4],
    [-29, 1],
    [-31, 1],
    [-33, 3],
    [-34, 2],
    [-36, 2],
    [-38, 4],
    [-39, 1],
    [-41, 3],
    [-43, 2],
    [-45, 1],
    [-48, 1],
    [-50, 3],
    [-52, 2],
    [-55, 4],
    [-57, 1],
    [-59, 3],
    [-63, 2],
    [-66, 4],
    [-68, 1],
    [-72, 3],
    [-75, 2],
    [-78, 4],
    [-81, 1],
    [-84, 1],
    [-88, 3],
    [-91, 2],
    [-96, 4],
    [-100, 1],
    [-103, 3],
    [-107, 2],
    [-110, 2],
    [-114, 4],
    [-118, 1],
    [-121, 3],
    [-124, 2],
  ];

  previewPattern.forEach(([offset, count]) => {
    const dateKey = toDateKey(addDays(today, offset));
    if (!completionCounts.has(dateKey)) {
      completionCounts.set(dateKey, count);
    }
  });
}

export function getSessionProgress(session) {
  const duration = Number(session.duration || 0);
  const trackedMinutes = Number(session.trackedMinutes || 0);

  if (!duration) {
    return 0;
  }

  return Math.min(100, Math.round((trackedMinutes / duration) * 100));
}

export function getSessionInsights(sessions, dailyGoal = 120) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekEnd = endOfDay(addDays(todayStart, 6));
  const weekStart = startOfDay(addDays(todayStart, -6));

  let todaySessions = 0;
  let todayPlannedMinutes = 0;
  let todayTrackedMinutes = 0;
  let weeklyPlannedMinutes = 0;
  let weeklyTrackedMinutes = 0;
  let weeklyCompletedMinutes = 0;
  let completedCount = 0;
  let overdueSessions = 0;
  let inProgressCount = 0;
  let totalTrackedMinutes = 0;
  let totalFocusBlocks = 0;
  let totalCompletedSessions = 0;
  let activeCompletionDays = 0;
  let bestDayCount = 0;
  let bestDayLabel = "No completions yet";
  let completionMinutes = 0;

  const completedDates = new Set();
  const completionCounts = new Map();
  const priorityMix = { High: 0, Medium: 0, Low: 0 };

  sessions.forEach((session) => {
    const sessionDate = new Date(session.date);
    const trackedMinutes = Number(session.trackedMinutes || 0);
    const duration = Number(session.duration || 0);
    totalTrackedMinutes += trackedMinutes;
    totalFocusBlocks += Number(session.focusBlocks || 0);
    priorityMix[session.priority] = (priorityMix[session.priority] || 0) + 1;

    if (session.status === "In Progress") {
      inProgressCount += 1;
    }

    if (sessionDate >= todayStart && sessionDate <= todayEnd) {
      todaySessions += 1;
      todayPlannedMinutes += duration;
      todayTrackedMinutes += trackedMinutes;
    }

    if (sessionDate >= todayStart && sessionDate <= weekEnd) {
      weeklyPlannedMinutes += duration;
    }

    if (session.completed) {
      completedCount += 1;
      totalCompletedSessions += 1;
      const completionDate = new Date(session.completedAt || session.updatedAt || session.date);
      if (completionDate >= weekStart && completionDate <= todayEnd) {
        weeklyCompletedMinutes += duration;
      }
      completionMinutes += duration;
      completedDates.add(startOfDay(completionDate).toDateString());
      const completionKey = toDateKey(completionDate);
      completionCounts.set(completionKey, (completionCounts.get(completionKey) || 0) + 1);
    }

    if (session.lastTrackedAt) {
      const trackedAt = new Date(session.lastTrackedAt);
      if (trackedAt >= weekStart && trackedAt <= todayEnd) {
        weeklyTrackedMinutes += trackedMinutes;
      }
    } else if (trackedMinutes > 0 && sessionDate >= weekStart && sessionDate <= todayEnd) {
      weeklyTrackedMinutes += trackedMinutes;
    }

    if (sessionDate < todayStart && !session.completed && session.status !== "Skipped") {
      overdueSessions += 1;
    }

  });

  let streak = 0;
  const cursor = new Date(todayStart);
  while (completedDates.has(cursor.toDateString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  activeCompletionDays = completionCounts.size;

  for (const [dateKey, count] of completionCounts.entries()) {
    if (count > bestDayCount) {
      bestDayCount = count;
      bestDayLabel = new Date(dateKey).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
    }
  }

  const completionRate = sessions.length
    ? Math.round((completedCount / sessions.length) * 100)
    : 0;
  const averageProgress = sessions.length
    ? Math.round(
        sessions.reduce((total, session) => total + getSessionProgress(session), 0) /
          sessions.length,
      )
    : 0;
  const goalProgress = dailyGoal
    ? Math.min(100, Math.round((todayTrackedMinutes / dailyGoal) * 100))
    : 0;

  const suggestions = [];

  if (overdueSessions > 0) {
    suggestions.push({
      id: "overdue",
      title: "Clear overdue sessions first",
      description: `${overdueSessions} pending block${overdueSessions > 1 ? "s are" : " is"} behind schedule. Start with the shortest overdue task to build momentum.`,
      tone: "warning",
      tag: "Priority reset",
    });
  }

  if (todayTrackedMinutes < dailyGoal && todaySessions > 0) {
    suggestions.push({
      id: "goal",
      title: "Daily goal is still in progress",
      description: `${Math.max(dailyGoal - todayTrackedMinutes, 0)} more minutes will help you reach today's target.`,
      tone: "info",
      tag: "Daily target",
    });
  }

  if (inProgressCount > 2) {
    suggestions.push({
      id: "in-progress",
      title: "Too many active sessions",
      description: `${inProgressCount} sessions are active at the same time. Completing one first can reduce context switching.`,
      tone: "warning",
      tag: "Focus hygiene",
    });
  }

  if (!suggestions.length) {
    suggestions.push({
      id: "stable",
      title: "System is working well",
      description: "Your current workflow looks balanced. This pattern can later be upgraded with AI-based next-step recommendations.",
      tone: "success",
      tag: "AI-ready",
    });
  }

  return {
    todaySessions,
    overdueSessions,
    weeklyPlannedMinutes,
    weeklyTrackedMinutes,
    weeklyCompletedMinutes,
    todayPlannedMinutes,
    todayTrackedMinutes,
    priorityMix,
    streak,
    completionRate,
    goalProgress,
    totalTrackedMinutes,
    totalFocusBlocks,
    totalCompletedSessions,
    activeCompletionDays,
    bestDayCount,
    bestDayLabel,
    completionMinutes,
    averageProgress,
    suggestions,
  };
}

export function getConsistencyHeatmapData(
  sessions,
  totalDays = 126,
  includePreviewData = false,
) {
  const completionCounts = new Map();
  const today = startOfDay(new Date());

  sessions.forEach((session) => {
    if (!session.completed) {
      return;
    }

    const completionDate = new Date(session.completedAt || session.updatedAt || session.date);
    const key = toDateKey(completionDate);
    completionCounts.set(key, (completionCounts.get(key) || 0) + 1);
  });

  if (includePreviewData) {
    addPreviewContributionData(completionCounts, today);
  }

  const days = [];

  for (let index = totalDays - 1; index >= 0; index -= 1) {
    const date = addDays(today, -index);
    const dateKey = toDateKey(date);
    const count = completionCounts.get(dateKey) || 0;

    days.push({
      dateKey,
      date,
      count,
      level: getLevel(count),
      isToday: index === 0,
    });
  }

  const firstDay = days[0]?.date.getDay() || 0;
  const padded = [...Array(firstDay).fill(null), ...days];
  const weeks = [];

  for (let index = 0; index < padded.length; index += 7) {
    weeks.push(padded.slice(index, index + 7));
  }

  const monthLabels = weeks.map((week) => {
    const firstRealDay = week.find(Boolean);
    return firstRealDay
      ? firstRealDay.date.toLocaleDateString("en-IN", { month: "short" })
      : "";
  });

  return {
    weeks,
    monthLabels,
    totalContributions: days.reduce((total, day) => total + day.count, 0),
    activeDays: days.filter((day) => day.count > 0).length,
  };
}
