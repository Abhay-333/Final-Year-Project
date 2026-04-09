const Analytics = require("../model/Analytics");
const ReportExport = require("../model/ReportExport");
const Task = require("../model/Task");
const { getAdvancedAnalytics } = require("../services/analyticsService");
const {
  buildSimplePdfBuffer,
  createAnalyticsReportLines,
} = require("../services/pdfReportService");

const getAnalyticsSummary = async (req, res, next) => {
  try {
    const [analytics, sessions] = await Promise.all([
      Analytics.findOne({ user: req.user._id }),
      Task.find({ user: req.user._id }).sort({ date: 1, createdAt: -1 }).lean(),
    ]);
    const dashboard = getAdvancedAnalytics(sessions, Number(req.user.dailyGoal || 120));

    res.status(200).json({
      analytics: analytics || {
        user: req.user._id,
        totalTime: 0,
        completedTasks: 0,
      },
      dashboard,
      settings: {
        dailyGoal: Number(req.user.dailyGoal || 120),
      },
    });
  } catch (error) {
    next(error);
  }
};

const downloadAnalyticsReport = async (req, res, next) => {
  try {
    const dailyGoal = Number(req.user.dailyGoal || 120);
    const sessions = await Task.find({ user: req.user._id }).sort({ date: 1, createdAt: -1 }).lean();
    const dashboard = getAdvancedAnalytics(sessions, dailyGoal);
    const generatedAt = new Date();
    const safeDate = generatedAt.toISOString().slice(0, 10);
    const reportName = `study-report-${safeDate}.pdf`;
    const lines = createAnalyticsReportLines({
      userName: req.user.name,
      generatedAt,
      dailyGoal,
      dashboard,
    });
    const pdfBuffer = buildSimplePdfBuffer(lines);

    await ReportExport.create({
      user: req.user._id,
      reportName,
      dailyGoal,
      pressureScore: dashboard.burnout.score,
      pressureLevel: dashboard.burnout.level,
      goalProbability: dashboard.goals.probability,
      completionRate: dashboard.overview.completionRate,
      totalTrackedMinutes: dashboard.overview.totalTrackedMinutes,
      snapshot: {
        generatedAt,
        overview: dashboard.overview,
        burnout: dashboard.burnout,
        goals: dashboard.goals,
        comparisons: dashboard.comparisons,
      },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${reportName}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

const getAnalyticsReportHistory = async (req, res, next) => {
  try {
    const reports = await ReportExport.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.status(200).json({
      reports: reports.map((item) => ({
        id: item._id,
        reportName: item.reportName,
        dailyGoal: item.dailyGoal,
        pressureScore: item.pressureScore,
        pressureLevel: item.pressureLevel,
        goalProbability: item.goalProbability,
        completionRate: item.completionRate,
        totalTrackedMinutes: item.totalTrackedMinutes,
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalyticsSummary,
  downloadAnalyticsReport,
  getAnalyticsReportHistory,
};
