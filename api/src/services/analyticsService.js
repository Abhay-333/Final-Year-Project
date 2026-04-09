const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_SLOTS = [
  { label: "Early", start: 5, end: 9 },
  { label: "Morning", start: 9, end: 13 },
  { label: "Afternoon", start: 13, end: 17 },
  { label: "Evening", start: 17, end: 21 },
  { label: "Night", start: 21, end: 24 },
  { label: "Late Night", start: 0, end: 5 },
];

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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getSessionProgress(session) {
  const duration = Number(session.duration || 0);
  const trackedMinutes = Number(session.trackedMinutes || 0);

  if (!duration) {
    return 0;
  }

  return Math.min(100, Math.round((trackedMinutes / duration) * 100));
}

function getTimeSlotLabel(hour) {
  const slot = TIME_SLOTS.find(({ start, end }) =>
    start < end ? hour >= start && hour < end : hour >= start || hour < end,
  );

  return slot?.label || "Morning";
}

function getReferenceDate(session) {
  return new Date(
    session.lastTrackedAt ||
      session.completedAt ||
      session.updatedAt ||
      session.createdAt ||
      session.date,
  );
}

function getDayKey(date) {
  return startOfDay(date).toISOString().slice(0, 10);
}

function getRecentDailyLoad(sessions, totalDays = 14) {
  const today = startOfDay(new Date());
  const days = [];

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = addDays(today, -offset);
    days.push({
      key: getDayKey(day),
      date: day,
      trackedMinutes: 0,
      plannedMinutes: 0,
      completedSessions: 0,
      totalSessions: 0,
    });
  }

  const dayMap = new Map(days.map((day) => [day.key, day]));

  sessions.forEach((session) => {
    const key = getDayKey(new Date(session.date));
    const bucket = dayMap.get(key);

    if (!bucket) {
      return;
    }

    bucket.totalSessions += 1;
    bucket.plannedMinutes += Number(session.duration || 0);
    bucket.trackedMinutes += Number(session.trackedMinutes || 0);
    if (session.completed) {
      bucket.completedSessions += 1;
    }
  });

  return days;
}

function getOverview(sessions, dailyGoal = 120) {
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
      const completionKey = getDayKey(completionDate);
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
    activeCompletionDays: completionCounts.size,
    bestDayCount,
    bestDayLabel,
    completionMinutes,
    averageProgress,
    inProgressCount,
  };
}

function getSuggestions(overview, dailyGoal) {
  const suggestions = [];

  if (overview.overdueSessions > 0) {
    suggestions.push({
      id: "overdue",
      title: "Clear overdue sessions first",
      description: `${overview.overdueSessions} pending block${overview.overdueSessions > 1 ? "s are" : " is"} behind schedule. Start with the shortest overdue task to build momentum.`,
      tone: "warning",
      tag: "Priority reset",
    });
  }

  if (overview.todayTrackedMinutes < dailyGoal && overview.todaySessions > 0) {
    suggestions.push({
      id: "goal",
      title: "Daily goal is still in progress",
      description: `${Math.max(dailyGoal - overview.todayTrackedMinutes, 0)} more minutes will help you reach today's target.`,
      tone: "info",
      tag: "Daily target",
    });
  }

  if (overview.inProgressCount > 2) {
    suggestions.push({
      id: "in-progress",
      title: "Too many active sessions",
      description: `${overview.inProgressCount} sessions are active at the same time. Completing one first can reduce context switching.`,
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

  return suggestions;
}

function getAdvancedAnalytics(sessions, dailyGoal = 120) {
  const overview = getOverview(sessions, dailyGoal);
  const heatmapMatrix = WEEKDAY_LABELS.map((label) => ({
    label,
    cells: TIME_SLOTS.map((slot) => ({
      slot: slot.label,
      trackedMinutes: 0,
      sessions: 0,
      intensity: 0,
    })),
  }));
  const timeSlotTotals = new Map(TIME_SLOTS.map((slot) => [slot.label, 0]));
  const subjectMap = new Map();
  const recentDailyLoad = getRecentDailyLoad(sessions, 14);

  sessions.forEach((session) => {
    const trackedMinutes = Number(session.trackedMinutes || 0);
    const duration = Number(session.duration || 0);
    const progress = getSessionProgress(session);
    const subjectKey = session.subject || "General";
    const currentSubject = subjectMap.get(subjectKey) || {
      subject: subjectKey,
      sessions: 0,
      trackedMinutes: 0,
      plannedMinutes: 0,
      averageProgress: 0,
      completedSessions: 0,
      focusBlocks: 0,
    };

    currentSubject.sessions += 1;
    currentSubject.trackedMinutes += trackedMinutes;
    currentSubject.plannedMinutes += duration;
    currentSubject.averageProgress += progress;
    currentSubject.focusBlocks += Number(session.focusBlocks || 0);
    if (session.completed) {
      currentSubject.completedSessions += 1;
    }

    subjectMap.set(subjectKey, currentSubject);

    const referenceDate = getReferenceDate(session);
    const dayIndex = referenceDate.getDay();
    const slotLabel = getTimeSlotLabel(referenceDate.getHours());
    const slotIndex = TIME_SLOTS.findIndex((slot) => slot.label === slotLabel);
    const cell = heatmapMatrix[dayIndex]?.cells[slotIndex];

    if (cell) {
      cell.trackedMinutes += trackedMinutes || duration;
      cell.sessions += 1;
    }

    timeSlotTotals.set(slotLabel, (timeSlotTotals.get(slotLabel) || 0) + trackedMinutes);
  });

  const maxHeat = Math.max(
    1,
    ...heatmapMatrix.flatMap((row) => row.cells.map((cell) => cell.trackedMinutes)),
  );

  heatmapMatrix.forEach((row) => {
    row.cells.forEach((cell) => {
      cell.intensity = clamp(Math.round((cell.trackedMinutes / maxHeat) * 100), 0, 100);
    });
  });

  const subjectPerformance = [...subjectMap.values()]
    .map((subject) => ({
      ...subject,
      completionRate: subject.sessions
        ? Math.round((subject.completedSessions / subject.sessions) * 100)
        : 0,
      averageProgress: subject.sessions
        ? Math.round(subject.averageProgress / subject.sessions)
        : 0,
      efficiency: subject.plannedMinutes
        ? Math.round((subject.trackedMinutes / subject.plannedMinutes) * 100)
        : 0,
    }))
    .sort((left, right) => right.trackedMinutes - left.trackedMinutes);

  const bestSubject = subjectPerformance[0] || null;
  const needsSupportSubject =
    [...subjectPerformance]
      .filter((subject) => subject.sessions > 0)
      .sort((left, right) => left.completionRate - right.completionRate)[0] || null;

  const peakSlot = [...timeSlotTotals.entries()].sort((left, right) => right[1] - left[1])[0];
  const avgTrackedLast7 =
    recentDailyLoad.slice(-7).reduce((sum, day) => sum + day.trackedMinutes, 0) / 7;
  const avgTrackedLast14 =
    recentDailyLoad.reduce((sum, day) => sum + day.trackedMinutes, 0) / 14;
  const highIntensityDays = recentDailyLoad.filter(
    (day) => day.trackedMinutes >= dailyGoal * 1.2,
  ).length;
  const lowRecoveryDays = recentDailyLoad.filter((day) => day.trackedMinutes <= dailyGoal * 0.25)
    .length;
  const lateNightLoad = timeSlotTotals.get("Late Night") || 0;
  const overduePenalty = overview.overdueSessions * 6;
  const burnoutRiskScore = clamp(
    Math.round(
      (avgTrackedLast7 / Math.max(dailyGoal, 1)) * 34 +
        highIntensityDays * 8 +
        (lateNightLoad / Math.max(overview.totalTrackedMinutes || 1, 1)) * 24 +
        overduePenalty -
        lowRecoveryDays * 4,
    ),
    8,
    96,
  );
  const burnoutLevel =
    burnoutRiskScore >= 70 ? "High" : burnoutRiskScore >= 45 ? "Moderate" : "Low";
  const burnoutSummary =
    burnoutLevel === "High"
      ? "Recent study intensity is very high and recovery looks limited."
      : burnoutLevel === "Moderate"
        ? "Momentum is solid, but rest and task balancing need attention."
        : "Current study rhythm looks sustainable with manageable pressure.";

  const consistencyFactor = clamp(overview.streak * 6, 0, 24);
  const completionFactor = clamp(overview.completionRate * 0.32, 0, 32);
  const paceFactor = clamp((avgTrackedLast7 / Math.max(dailyGoal, 1)) * 28, 0, 28);
  const overdueImpact = clamp(overview.overdueSessions * 5, 0, 24);
  const goalAchievementProbability = clamp(
    Math.round(consistencyFactor + completionFactor + paceFactor - overdueImpact + 18),
    5,
    98,
  );
  const probabilityLabel =
    goalAchievementProbability >= 75
      ? "Very likely"
      : goalAchievementProbability >= 55
        ? "On track"
        : "Needs intervention";

  return {
    overview: {
      ...overview,
      suggestions: getSuggestions(overview, dailyGoal),
    },
    heatmap: {
      rows: heatmapMatrix,
      slots: TIME_SLOTS.map((slot) => slot.label),
      peakSlot: peakSlot?.[0] || "Morning",
      peakSlotMinutes: peakSlot?.[1] || 0,
    },
    burnout: {
      score: burnoutRiskScore,
      level: burnoutLevel,
      summary: burnoutSummary,
      drivers: [
        `${highIntensityDays} high-intensity day${highIntensityDays === 1 ? "" : "s"} in last 14 days`,
        `${overview.overdueSessions} overdue session${overview.overdueSessions === 1 ? "" : "s"} increasing cognitive load`,
        `${Math.round(lateNightLoad)} mins tracked in late-night windows`,
      ],
    },
    goals: {
      probability: goalAchievementProbability,
      label: probabilityLabel,
      basis: {
        avgTrackedLast7: Math.round(avgTrackedLast7),
        avgTrackedLast14: Math.round(avgTrackedLast14),
        consistencyFactor,
        completionFactor,
        paceFactor,
      },
    },
    subjects: subjectPerformance,
    comparisons: {
      bestSubject,
      needsSupportSubject,
    },
    recentDailyLoad,
  };
}

module.exports = {
  getAdvancedAnalytics,
};
