const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/authMiddleware");
const { testData, genTest ,startTest,submitAnswer,resumeTest, getTestById, finalSubmit, getUserAttempt, result} = require("../controllers/testController");

router.get("/data", auth, testData);
router.post("/insertTest", auth, genTest);
router.post("/start", auth, startTest);
router.post("/submit",auth, submitAnswer);
router.get("/resume/:attemptId", auth,resumeTest);
router.get("/:testId", getTestById);
router.post("/final", auth,finalSubmit);
router.post("/attmept/:testId", auth,getUserAttempt);
router.get("/result/:attemptId", auth,result);

module.exports = router;
