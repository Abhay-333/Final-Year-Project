import { getSessionInsights, getSessionProgress } from "./sessionInsights";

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

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getReferenceDate(session) {
  const value =
    session.lastTrackedAt ||
    session.completedAt ||
    session.updatedAt ||
    session.createdAt ||
    session.date;

  return new Date(value);
}

function getTimeSlotLabel(hour) {
  const slot = TIME_SLOTS.find(({ start, end }) =>
    start < end ? hour >= start && hour < end : hour >= start || hour < end,
  );

  return slot?.label || "Morning";
}

function formatDate(value, options = {}) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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
    const sessionDay = startOfDay(new Date(session.date));
    const sessionKey = getDayKey(sessionDay);
    const bucket = dayMap.get(sessionKey);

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

export function getAdvancedAnalytics(sessions, dailyGoal = 120) {
  const overview = getSessionInsights(sessions, dailyGoal);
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
      completionRate: 0,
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
    overview,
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

export function createAnalyticsReportMarkup({
  analytics,
  userName,
  generatedAt = new Date(),
  dailyGoal = 120,
}) {
  const overview = analytics.overview || {};
  const recentDailyRows = (analytics.recentDailyLoad || [])
    .map((day) => {
      const completionRate = day.totalSessions
        ? Math.round((day.completedSessions / day.totalSessions) * 100)
        : 0;
      return `
        <tr>
          <td>${escapeHtml(formatDate(day.date))}</td>
          <td>${day.trackedMinutes} mins</td>
          <td>${day.plannedMinutes} mins</td>
          <td>${day.completedSessions}/${day.totalSessions}</td>
          <td>${completionRate}%</td>
        </tr>`;
    })
    .join("");

  const recommendationRows = (overview.suggestions || [])
    .map(
      (suggestion) => `
        <li>
          <strong>${escapeHtml(suggestion.title)}:</strong>
          ${escapeHtml(suggestion.description)}
        </li>`,
    )
    .join("");

  const subjectRows = analytics.subjects.length
    ? analytics.subjects
        .map(
          (subject) => `
            <tr>
              <td>${escapeHtml(subject.subject)}</td>
              <td>${subject.sessions}</td>
              <td>${subject.trackedMinutes} mins</td>
              <td>${subject.completionRate}%</td>
              <td>${subject.averageProgress}%</td>
              <td>${Math.min(subject.efficiency, 999)}%</td>
            </tr>`,
        )
        .join("")
    : `<tr><td colspan="6">No subject analytics available yet.</td></tr>`;

  const heatmapRows = analytics.heatmap.rows
    .map(
      (row) => `
        <tr>
          <th>${escapeHtml(row.label)}</th>
          ${row.cells
            .map(
              (cell) => `
                <td>${cell.trackedMinutes} mins (${cell.intensity}%)</td>`,
            )
            .join("")}
        </tr>`,
    )
    .join("");

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>Study Analytics Report</title>
      <style>
        @page { size: A4; margin: 16mm; }
        body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
        .container { padding: 4px; }
        h1, h2, h3, p { margin: 0 0 12px; }
        h1 { font-size: 28px; margin-bottom: 8px; }
        h2 { font-size: 20px; margin-bottom: 10px; margin-top: 8px; }
        h3 { font-size: 16px; margin-bottom: 8px; }
        .card { border: 1px solid #dbe4f0; border-radius: 14px; padding: 14px; margin-bottom: 12px; break-inside: avoid; }
        .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
        .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 14px 0; }
        .summary-item { border: 1px solid #dbe4f0; border-radius: 10px; padding: 10px; background: #f8fbff; }
        .summary-item p { margin: 0; }
        .summary-label { font-size: 12px; color: #475569; text-transform: uppercase; letter-spacing: 0.03em; }
        .summary-value { margin-top: 4px; font-size: 20px; font-weight: 700; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #dbe4f0; padding: 10px; text-align: left; font-size: 14px; }
        th { background: #eff6ff; }
        .muted { color: #475569; font-size: 14px; }
        .section { margin-top: 16px; break-inside: avoid; }
        ul { margin: 8px 0 0; padding-left: 18px; }
        li { margin-bottom: 8px; font-size: 14px; line-height: 1.5; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Comprehensive Study Analytics Report</h1>
        <p class="muted">Student: ${escapeHtml(userName || "Student")}</p>
        <p class="muted">Generated: ${escapeHtml(formatDateTime(generatedAt))}</p>
        <p class="muted">Daily goal: ${dailyGoal} mins</p>

        <div class="summary-grid">
          <div class="summary-item">
            <p class="summary-label">Total tracked</p>
            <p class="summary-value">${overview.totalTrackedMinutes || 0} mins</p>
          </div>
          <div class="summary-item">
            <p class="summary-label">Completion rate</p>
            <p class="summary-value">${overview.completionRate || 0}%</p>
          </div>
          <div class="summary-item">
            <p class="summary-label">Streak</p>
            <p class="summary-value">${overview.streak || 0} days</p>
          </div>
          <div class="summary-item">
            <p class="summary-label">Overdue sessions</p>
            <p class="summary-value">${overview.overdueSessions || 0}</p>
          </div>
          <div class="summary-item">
            <p class="summary-label">Goal probability</p>
            <p class="summary-value">${analytics.goals.probability}%</p>
          </div>
          <div class="summary-item">
            <p class="summary-label">Burnout risk</p>
            <p class="summary-value">${analytics.burnout.level} (${analytics.burnout.score})</p>
          </div>
        </div>

        <div class="grid">
          <div class="card">
            <h3>Goal Achievement Outlook</h3>
            <p><strong>${analytics.goals.probability}%</strong> - ${escapeHtml(analytics.goals.label)}</p>
            <p class="muted">7-day average: ${analytics.goals.basis.avgTrackedLast7} mins/day</p>
            <p class="muted">14-day average: ${analytics.goals.basis.avgTrackedLast14} mins/day</p>
          </div>
          <div class="card">
            <h3>Burnout Prediction</h3>
            <p><strong>${escapeHtml(analytics.burnout.level)}</strong> risk (${analytics.burnout.score}/100)</p>
            <p class="muted">${escapeHtml(analytics.burnout.summary)}</p>
            <p class="muted">${analytics.burnout.drivers.map(escapeHtml).join(" | ")}</p>
          </div>
        </div>

        <div class="section card">
          <h2>Recent 14-Day Study Load</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Tracked</th>
                <th>Planned</th>
                <th>Completed Sessions</th>
                <th>Completion</th>
              </tr>
            </thead>
            <tbody>
              ${recentDailyRows || `<tr><td colspan="5">No daily trend data available.</td></tr>`}
            </tbody>
          </table>
        </div>

        <div class="section card">
          <h2>Subject-wise Performance Comparison</h2>
          <p class="muted">Top subject: ${escapeHtml(analytics.comparisons.bestSubject?.subject || "N/A")} | Needs support: ${escapeHtml(analytics.comparisons.needsSupportSubject?.subject || "N/A")}</p>
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Sessions</th>
                <th>Tracked Time</th>
                <th>Completion</th>
                <th>Progress</th>
                <th>Efficiency</th>
              </tr>
            </thead>
            <tbody>${subjectRows}</tbody>
          </table>
        </div>

        <div class="section card">
          <h2>Weekly Productivity Heatmap (Time Slot Wise)</h2>
          <p class="muted">Peak study window: ${escapeHtml(analytics.heatmap.peakSlot)} (${analytics.heatmap.peakSlotMinutes} mins tracked)</p>
          <table>
            <thead>
              <tr>
                <th>Day</th>
                ${analytics.heatmap.slots.map((slot) => `<th>${escapeHtml(slot)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>${heatmapRows}</tbody>
          </table>
        </div>

        <div class="section card">
          <h2>Actionable Recommendations</h2>
          <ul>
            ${
              recommendationRows ||
              "<li>Keep following your current schedule and review this report weekly.</li>"
            }
          </ul>
        </div>
      </div>
    </body>
  </html>`;
}
