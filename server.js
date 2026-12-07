
require("dotenv").config();

const express = require("express");
const { GoogleGenAI } = require("@google/genai");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Check API key
if (!process.env.GEMINI_API_KEY) {
    console.error("Gemini API key is missing.");
    process.exit(1);
}

// Connect Gemini
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Serve frontend files safely
const frontendFiles = [
    "index.html",
    "signin.html",
    "signup.html",
    "dashboard.html",
    "quiz.html",
    "results.html",
    "history.html",
    "style.css",
    "script.js"
];

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

frontendFiles.forEach(file => {
    app.get("/" + file, (req, res) => {
        res.sendFile(path.join(__dirname, file));
    });
});

// Generate quiz questions
async function generateQuestions(topic, difficulty, count) {

    const prompt = `
        Generate a multiple-choice quiz.

        Topic: ${topic}
        Difficulty: ${difficulty}
        Number of questions: ${count}

        Each question must contain four different answer
        choices, one correct answer, and an explanation.

        Return a JSON array in this exact format:

        [
            {
                "question": "Question text",
                "options": ["Option 1", "Option 2",
                            "Option 3", "Option 4"],
                "answer": "Option 2",
                "explanation": "Answer explanation"
            }
        ]

        The correct answer must exactly match one option.
        Generate exactly ${count} questions.
        Do not repeat questions.
    `;

    const response = await ai.models.generateContent({

        model: "gemini-3.5-flash-lite",

        contents: prompt,

        config: {
            responseMimeType: "application/json"
        }

    });

    // Parse Gemini's response
    const questions = JSON.parse(response.text);

    // Validate generated questions
    if (!Array.isArray(questions) ||
        questions.length !== count) {
        throw new Error("Invalid quiz response");
    }

    for (const question of questions) {

        if (!question ||
            typeof question.question !== "string" ||
            !question.question.trim() ||
            !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            !question.options.every(option =>
                typeof option === "string" &&
                option.trim() !== ""
            ) ||
            new Set(question.options).size !== 4 ||
            !question.options.includes(question.answer) ||
            typeof question.explanation !== "string" ||
            !question.explanation.trim()) {

            throw new Error("Invalid question format");
        }
    }

    return questions;
}

// Generate quiz API endpoint
app.post("/api/generate-quiz", async (req, res) => {

    try {

        const { topic, difficulty, count } = req.body || {};

        const questionCount = Number(count);

        // Validate topic
        if (typeof topic !== "string" ||
            !topic.trim() ||
            topic.length > 200) {

            return res.status(400).json({
                error: "Please enter a valid topic."
            });
        }

        // Validate difficulty
        if (!["Easy", "Medium", "Hard"].includes(difficulty)) {

            return res.status(400).json({
                error: "Invalid difficulty."
            });
        }

        // Validate number of questions
        if (!Number.isInteger(questionCount) ||
            questionCount < 1 ||
            questionCount > 20) {

            return res.status(400).json({
                error: "Choose between 1 and 20 questions."
            });
        }

        console.log("Generating quiz...");

        const questions = await generateQuestions(
            topic.trim(),
            difficulty,
            questionCount
        );

        console.log("Quiz generated successfully!");

        res.json({
            topic: topic.trim(),
            difficulty: difficulty,
            questions: questions
        });

    } catch (error) {

        console.error(
            "Gemini error:",
            error.status || error.name
        );

        res.status(500).json({
            error: "Failed to generate quiz. Please try again."
        });

    }
});

// Temporary Gemini test
app.get("/test-gemini", async (req, res) => {

    try {

        const questions = await generateQuestions(
            "Science",
            "Easy",
            3
        );

        res.json(questions);

    } catch (error) {

        console.error(
            "Gemini test failed:",
            error.status || error.name
        );

        res.status(500).json({
            error: "Failed to generate quiz."
        });

    }
});

// Start server
const server = app.listen(PORT, "127.0.0.1");

server.on("listening", () => {
    console.log(
        `QuizAI running at http://localhost:${PORT}`
    );
});

server.on("error", error => {

    if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use.`);
    } else {
        console.error("Server error:", error.code);
    }

    process.exit(1);
});
