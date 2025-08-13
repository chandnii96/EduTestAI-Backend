
const axios = require("axios");
require("dotenv").config();

const testGeneration = async (subject, title, difficulty) => {
  const headers = {
    Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    "Content-Type": "application/json",
  };

  const data = {
    model: "Compound-Beta",
    messages: [
      {
        role: "system",
        content:
          "You are an expert educational test generator. Your only task is to create high-quality multiple-choice tests in valid JSON format.",
      },
      {
        role: "user",
        content: `
        Create a multiple-choice test on the subject of ${subject}, focusing specifically on ${title}. 
        Generate exactly 10 questions based on difficulty level ${difficulty}. Each question should have:
        
        - A clear and concise question text.
        - Four distinct options labeled "A", "B", "C", and "D".
        - The correct answer indicated by a string key ("A", "B", "C", or "D").
        
        Return only valid JSON in the following format:
        
        {
          "title": "<Short, descriptive title>",
          "questions": [
            {
              "question": "<Question text>",
              "options": {
                "A": "<Option A text>",
                "B": "<Option B text>",
                "C": "<Option C text>",
                "D": "<Option D text>"
              },
              "correct_option": "<A|B|C|D>"
            },
            ...
          ]
        }
        
        Ensure the options are realistic and plausible for each question.
        Do not include any placeholder text like "Option A" - provide actual answer choices.
        The JSON must be valid and parsable.
        `,
      },
    ],
    temperature: 0.7,
    max_tokens: 2048,
  };

  try {
    const response = await axios.post(process.env.GROQ_API_URL, data, {
      headers,
    });
    const testContent = response.data.choices[0].message.content;

    // Clean the response string
    const cleanedResponse = testContent.replace(/```json|```/g, "").trim();
    const finalResult = JSON.parse(cleanedResponse);

    // Validate the options structure
    finalResult.questions.forEach((question) => {
      if (!question.options || typeof question.options !== "object") {
        throw new Error("Invalid options format in generated test");
      }
    });

    return finalResult;
  } catch (error) {
    console.error("Error in test generation:", error);
    throw new Error("Failed to generate test. Please try again.");
  }
};

module.exports={testGeneration};
