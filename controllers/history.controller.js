const mongoose = require("mongoose");
const test = require("../models/test");

const TestAttempt = require("../models/testAttempt"); // Adjust path as needed

const getTests = async (req, res) => {
  try {
    const userId = typeof req.user === "object" ? req.user.id : req.user;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const query = {
      userId: new mongoose.Types.ObjectId(userId),
      title: { $regex: search, $options: "i" },
    };

    const total = await test.countDocuments(query);

    const tests = await test
      .find(query)
      .select("title createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    // Fetch attempt status for each test
    const testIds = tests.map((t) => t._id);
    const attempts = await TestAttempt.find({
      userId: userId,
      testId: { $in: testIds },
    }).select("testId isCompleted");

    // Map testId to attempt status
    const attemptStatusMap = {};
    attempts.forEach((attempt) => {
      attemptStatusMap[attempt.testId.toString()] = attempt.isCompleted
        ? "completed"
        : "in_progress";
    });

    // Attach attempt status to each test
    const testsWithStatus = tests.map((test) => {
      const status = attemptStatusMap[test._id.toString()] || "not_attempted";
      return {
        _id: test._id,
        title: test.title,
        createdAt: test.createdAt,
        attemptStatus: status,
      };
    });

    res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      data: testsWithStatus,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getTests,
};
