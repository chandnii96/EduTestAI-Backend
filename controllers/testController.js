require("dotenv").config();
const test = require("../models/test");
const TestAttempt = require("../models/testAttempt");
const { testGeneration } = require("../utils/testGeneration");
const mongoose = require("mongoose");

const testData = async (req, res) => {
  try {
    const userId = req.user;

    const response = await test.find({ userId: userId });

    if (!response) {
      return res.status(500).json({
        message: "Internal server error",
      });
    }

    res.status(200).json({
      data: response,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const genTest = async (req, res) => {
  try {
    const userId = req.user;
    const { subject, title, difficulty } = req.body;

    if (!subject || !title || !difficulty) {
      return res.status(400).json({
        message: "Please provide all the required fields.",
      });
    }

    const testData = await testGeneration(subject, title, difficulty);

    // Transform questions with proper options
    const questionData = testData.questions.map((question, index) => ({
      questionId: `q${index + 1}`,
      question: question.question,
      options: question.options,
      correct_option: question.correct_option
    }));

    // Create the test document
    const newTest = await test.create({
      title: testData.title,
      seriesData: questionData,
      userId: userId
    });

    // Return the response in the exact same format as before
    return res.status(200).json({
      _id: newTest._id,
      title: newTest.title,
      seriesData: newTest.seriesData,
      userId: newTest.userId,
      __v: newTest.__v,
      createdAt: newTest.createdAt,
      updatedAt: newTest.updatedAt
    });

  } catch (error) {
    console.log("Error in genTest:", error);
    return res.status(500).json({
      error: error.message,
    });
  }
};
const startTest = async (req, res) => {
  const { testId } = req.body;
  const userId = req.user;

  try {
    const Test = await test.findById(testId);
    if (!Test) {
      return res.status(404).json({ message: "Test not found" });
    }

    // Check if user already has an attempt for this test
    const existingAttempt = await TestAttempt.findOne({ testId, userId });
    
    if (existingAttempt) {
      if (existingAttempt.isCompleted) {
        return res.status(400).json({ 
          message: "Test already completed", 
          attemptId: existingAttempt._id 
        });
      } else {
        // Return existing attempt ID for resuming
        return res.status(200).json({ 
          message: "Resuming existing attempt",
          attemptId: existingAttempt._id 
        });
      }
    }

    const attempt = await TestAttempt.create({
      testId,
      userId,
      answers: [],
      currentQuestionIndex: 0,
      score: 0,
      isCompleted: false,
      startedAt: new Date(),
      updatedAt: new Date(),
    });

    res.status(200).json({ attemptId: attempt._id });
  } catch (error) {
    console.error("Error in startTest:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const submitAnswer = async (req, res) => {
  const { attemptId, questionId, selectedOption } = req.body;

  try {
    const attempt = await TestAttempt.findById(attemptId);
    if (!attempt || attempt.isCompleted) {
      return res.status(400).json({ message: "Attempt not found or already completed" });
    }

    const Test = await test.findById(attempt.testId);
    if (!Test || !Test.seriesData || Test.seriesData.length === 0) {
      return res.status(404).json({ message: "Test data not found or invalid" });
    }

    const question = Test.seriesData.find((q) => q.questionId === questionId);
    if (!question) {
      return res.status(400).json({ message: "Invalid questionId" });
    }

    // Check if the question has already been answered
    const existingAnswerIndex = attempt.answers.findIndex((answer) => answer.questionId === questionId);

    // Check if the selected option is correct
    const isCorrect = question.correct_option === selectedOption;

    if (existingAnswerIndex !== -1) {
      // Update the existing answer
      const wasCorrectBefore = attempt.answers[existingAnswerIndex].isCorrect;
      attempt.answers[existingAnswerIndex] = { questionId, selectedOption, isCorrect };
      
      // Adjust score if correctness changed
      if (wasCorrectBefore && !isCorrect) {
        attempt.score = Math.max(0, attempt.score - 1);
      } else if (!wasCorrectBefore && isCorrect) {
        attempt.score += 1;
      }
    } else {
      // Add the answer to the answers array
      attempt.answers.push({ questionId, selectedOption, isCorrect });
      if (isCorrect) {
        attempt.score += 1;
      }
    }

    // Check if the test is completed (all questions answered)
    const isCompleted = attempt.answers.length === Test.seriesData.length;
    if (isCompleted) {
      attempt.isCompleted = true;
    }

    // Update the updatedAt timestamp
    attempt.updatedAt = new Date();

    // Save the updated attempt
    await attempt.save();

    res.status(200).json({ 
      message: "Answer submitted successfully", 
      isCompleted: attempt.isCompleted,
      score: attempt.score,
      isCorrect: isCorrect
    });
  } catch (error) {
    console.error("Error in submitAnswer:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const resumeTest = async (req, res) => {
  const { attemptId } = req.params;

  try {
    const attempt = await TestAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    // Check if the attempt belongs to the requesting user
    if (attempt.userId.toString() !== req.user.toString()) {
      return res.status(403).json({ message: "Unauthorized access to attempt" });
    }

    const Test = await test.findById(attempt.testId);
    if (!Test) {
      return res.status(404).json({ message: "Test not found" });
    }

    res.status(200).json({
      testTitle: Test.title,
      answers: attempt.answers,
      score: attempt.score,
      isCompleted: attempt.isCompleted,
      testData: Test
    });
  } catch (error) {
    console.error("Error in resumeTest:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const getUserAttempt = async (req, res) => {
  const { testId } = req.params;
  const userId = req.user;

  try {
    const attempt = await TestAttempt.findOne({ 
      testId, 
      userId 
    }).sort({ createdAt: -1 }); // Get the latest attempt

    if (!attempt) {
      return res.status(404).json({ message: "No attempt found" });
    }

    res.status(200).json(attempt);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Also modify your finalSubmit function to prevent double submission
const finalSubmit = async (req, res) => {
  const { attemptId } = req.body;

  try {
    const attempt = await TestAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    // Check if the attempt belongs to the requesting user
    if (attempt.userId.toString() !== req.user.toString()) {
      return res.status(403).json({ message: "Unauthorized access to attempt" });
    }

    if (attempt.isCompleted) {  
      // Return the existing score instead of error
      return res.status(200).json({ 
        message: "Test was already completed", 
        score: attempt.score,
        alreadyCompleted: true 
      });
    }

    attempt.isCompleted = true;
    attempt.updatedAt = new Date();

    // Save the updated attempt
    await attempt.save();

    res.status(200).json({ 
      message: "Test submitted successfully", 
      score: attempt.score,
      alreadyCompleted: false 
    });
  } catch (error) {
    console.error("Error in finalSubmit:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
  const getTestById = async (req, res) => {
  try {
    const { testId } = req.params;

    // Check if testId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(testId)) {
      return res.status(400).json({ error: 'Invalid test ID' });
    }

    const foundTest = await test.findById(testId);

    if (!foundTest) {
      return res.status(404).json({ error: 'Test not found' });
    }

    res.status(200).json(foundTest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const result = async (req, res) => {
 try {
    const attempt = await TestAttempt.findById(req.params.attemptId)
      .populate({
        path: 'testId',
        model: 'test', // Use the model name as defined in your schema
        select: 'title subject difficulty seriesData'
      });
    
    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    // Check if the attempt belongs to the requesting user
    if (attempt.userId.toString() !== req.user.toString()) {
      return res.status(403).json({ message: "Unauthorized access to attempt" });
    }

    // Format the response
    const formattedResponse = {
      attemptId: attempt._id,
      testId: attempt.testId._id,
      title: attempt.testId.title,
      subject: attempt.testId.subject,
      difficulty: attempt.testId.difficulty,
      score: attempt.score,
      totalQuestions: attempt.testId.seriesData.length,
      answers: attempt.answers.map((answer, index) => ({
        questionNumber: index + 1,
        question: attempt.testId.seriesData[index].question,
        selectedOption: answer.selectedOption,
        correctOption: attempt.testId.seriesData[index].correct_option,
        isCorrect: answer.isCorrect
      })),
      startedAt: attempt.startedAt,
      completedAt: attempt.updatedAt,
      isCompleted: attempt.isCompleted
    };

    res.status(200).json(formattedResponse);
  } catch (error) {
    console.error("Error in getTestResult:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
}; 

module.exports = {
  startTest,
  submitAnswer,
  resumeTest,
  testData,
  genTest,
  finalSubmit,
  getTestById,
  getUserAttempt,
  result
};
