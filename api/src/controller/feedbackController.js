const Feedback = require("../model/Feedback");

const createFeedback = async (req, res, next) => {
  try {
    const { category, rating, message } = req.body;

    if (!String(message || "").trim()) {
      return res.status(400).json({ message: "Feedback message is required" });
    }

    if (
      typeof category !== "undefined" &&
      !["General", "Bug", "Feature", "Support"].includes(category)
    ) {
      return res.status(400).json({ message: "Invalid feedback category" });
    }

    if (typeof rating !== "undefined" && rating !== null) {
      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
      }
    }

    const feedback = await Feedback.create({
      user: req.user._id,
      category: category || "General",
      rating: typeof rating === "undefined" || rating === null ? null : Number(rating),
      message: String(message).trim(),
    });

    return res.status(201).json({
      message: "Feedback submitted successfully",
      feedback,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ feedback });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createFeedback,
  getMyFeedback,
};
