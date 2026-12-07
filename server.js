
require("dotenv").config();

const express = require("express");
const path = require("path");
const fs = require("fs");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3001;

// =========================
// Environment Variables
// =========================

const requiredVariables = [
    "GEMINI_API_KEY",
    "DATABASE_URL",
    "SESSION_SECRET"
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        console.error(`Missing environment variable: ${variable}`);
        process.exit(1);
    }
}

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.set("trust proxy", 1);

// =========================
// Supabase Database
// =========================

const certificatePath = path.join(
    __dirname,
    "supabase-ca.crt"
);

if (!fs.existsSync(certificatePath)) {
    console.error("Missing supabase-ca.crt certificate.");
    process.exit(1);
}

const pool = new Pool({

    connectionString: process.env.DATABASE_URL,

    ssl: {
        ca: fs.readFileSync(certificatePath, "utf8"),
        rejectUnauthorized: true
    },

    max: 5,

    connectionTimeoutMillis: 10000

});

pool.on("error", error => {
    console.error("Database pool error:", error.code);
});

// =========================
// Login Sessions
// =========================

app.use(session({

    store: new PgSession({
        pool: pool,
        createTableIfMissing: true
    }),

    name: "quizai.sid",

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }

}));

// =========================
// Gemini API
// =========================

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// =========================
// Authentication Protection
// =========================

function requireLogin(req, res, next) {

    if (!req.session.userId) {

        if (req.path.startsWith("/api/")) {

            return res.status(401).json({
                error: "Please sign in first."
            });

        }

        return res.redirect("/signin.html");

    }

    res.set("Cache-Control", "no-store");

    next();

}

// =========================
// Public Website Pages
// =========================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(__dirname, "index.html")
    );

});

const publicFiles = [
    "index.html",
    "signin.html",
    "signup.html",
    "style.css",
    "script.js"
];

publicFiles.forEach(file => {

    app.get("/" + file, (req, res) => {

        res.sendFile(
            path.join(__dirname, file)
        );

    });

});

// =========================
// Protected Website Pages
// =========================

const protectedFiles = [
    "dashboard.html",
    "quiz.html",
    "results.html",
    "history.html"
];

protectedFiles.forEach(file => {

    app.get("/" + file, requireLogin, (req, res) => {

        res.sendFile(
            path.join(__dirname, file)
        );

    });

});

// =========================
// Signup
// =========================

app.post("/api/signup", async (req, res) => {

    try {

        const {
            username,
            email,
            password
        } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {

            return res.status(400).json({
                error: "Please fill in all fields."
            });

        }

        const cleanUsername =
            username.trim().toLowerCase();

        const cleanEmail =
            email.trim().toLowerCase();

        // Validate username

        if (
            cleanUsername.length < 3 ||
            cleanUsername.length > 50
        ) {

            return res.status(400).json({
                error: "Username must contain 3 to 50 characters."
            });

        }

        // Validate email

        if (
            cleanEmail.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {

            return res.status(400).json({
                error: "Please enter a valid email."
            });

        }

        // Validate password

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {

            return res.status(400).json({
                error: "Password must contain at least 8 characters and no more than 72 bytes."
            });

        }

        // Hash password

        const hashedPassword = await bcrypt.hash(
            password,
            12
        );

        // Save user to Supabase

        await pool.query(

            `INSERT INTO users
            (username, email, password)
            VALUES ($1, $2, $3)`,

            [
                cleanUsername,
                cleanEmail,
                hashedPassword
            ]

        );

        console.log("New account created.");

        res.status(201).json({
            message: "Account created successfully!"
        });

    } catch (error) {

        if (error.code === "23505") {

            return res.status(409).json({
                error: "Username or email already exists."
            });

        }

        console.error(
            "Signup error:",
            error.code || error.name
        );

        res.status(500).json({
            error: "Unable to create account."
        });

    }

});

// =========================
// Signin
// =========================

app.post("/api/signin", async (req, res) => {

    try {

        const {
            username,
            password
        } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {

            return res.status(400).json({
                error: "Please enter your username and password."
            });

        }

        // Find user

        const result = await pool.query(

            "SELECT * FROM users WHERE username = $1",

            [username.trim().toLowerCase()]

        );

        if (result.rows.length === 0) {

            return res.status(401).json({
                error: "Invalid username or password."
            });

        }

        const user = result.rows[0];

        // Compare hashed password

        const passwordMatches = await bcrypt.compare(

            password,

            user.password

        );

        if (!passwordMatches) {

            return res.status(401).json({
                error: "Invalid username or password."
            });

        }

        // Create login session

        req.session.regenerate(error => {

            if (error) {

                return res.status(500).json({
                    error: "Unable to create login session."
                });

            }

            req.session.userId = user.id;

            req.session.username = user.username;

            req.session.save(error => {

                if (error) {

                    return res.status(500).json({
                        error: "Unable to save login session."
                    });

                }

                console.log("User signed in.");

                res.json({
                    message: "Login successful!",
                    username: user.username
                });

            });

        });

    } catch (error) {

        console.error(
            "Signin error:",
            error.code || error.name
        );

        res.status(500).json({
            error: "Unable to sign in."
        });

    }

});

// =========================
// Logout
// =========================

app.post("/api/logout", (req, res) => {

    req.session.destroy(error => {

        if (error) {

            return res.status(500).json({
                error: "Unable to log out."
            });

        }

        res.clearCookie("quizai.sid");

        res.json({
            message: "Logged out successfully."
        });

    });

});

// =========================
// Current User
// =========================

app.get("/api/user", requireLogin, (req, res) => {

    res.json({

        id: req.session.userId,

        username: req.session.username

    });

});

// =========================
// Generate Gemini Questions
// =========================

async function generateQuestions(topic, difficulty, count) {

    const prompt = `

        Generate a multiple-choice quiz.

        Topic: ${topic}

        Difficulty: ${difficulty}

        Number of questions: ${count}

        Return a JSON array in this format:

        [
            {
                "question": "Question text",

                "options": [
                    "Option 1",
                    "Option 2",
                    "Option 3",
                    "Option 4"
                ],

                "answer": "Option 2",

                "explanation": "Answer explanation"
            }
        ]

        Generate exactly ${count} questions.

        Each question must have four different
        answer choices.

        The correct answer must exactly match
        one of the options.

        Include an explanation for every question.

        Do not repeat questions.

    `;

    // Maximum number of generation attempts

    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {

        try {

            console.log(
                `Gemini generation attempt ${attempt}/${maxAttempts}`
            );

            const response = await ai.models.generateContent({

                model: "gemini-3.5-flash-lite",

                contents: prompt,

                config: {
                    responseMimeType: "application/json"
                }

            });

            // Parse Gemini response

            const questions = JSON.parse(response.text);

            // Validate response

            if (
                !Array.isArray(questions) ||
                questions.length !== count
            ) {

                throw new Error("Invalid quiz response.");

            }

            // Validate each question

            for (const question of questions) {

                if (
                    !question ||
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
                    !question.explanation.trim()
                ) {

                    throw new Error("Invalid question format.");

                }

            }

            console.log("Gemini generated valid questions!");

            return questions;

        } catch (error) {

            const status = Number(error.status);

            console.error(
                `Gemini attempt ${attempt} failed:`,
                error.status || error.name
            );

            // Check whether the error can be retried

            const retryable =
                [500, 502, 503, 504].includes(status) ||
                error instanceof SyntaxError ||
                error.message === "Invalid quiz response." ||
                error.message === "Invalid question format.";

            // Stop after the final attempt

            if (!retryable || attempt === maxAttempts) {

                throw error;

            }

            // Increase delay between attempts

            const delay =
                2000 * Math.pow(2, attempt - 1) +
                Math.floor(Math.random() * 500);

            console.log(
                `Retrying Gemini in ${delay}ms...`
            );

            await new Promise(resolve =>
                setTimeout(resolve, delay)
            );

        }

    }

}

// =========================
// Protected Quiz API
// =========================

app.post(
    "/api/generate-quiz",
    requireLogin,
    async (req, res) => {

        try {

            const {
                topic,
                difficulty,
                count
            } = req.body || {};

            const questionCount = Number(count);

            // Validate topic

            if (
                typeof topic !== "string" ||
                !topic.trim() ||
                topic.length > 200
            ) {

                return res.status(400).json({
                    error: "Please enter a valid topic."
                });

            }

            // Validate difficulty

            if (
                !["Easy", "Medium", "Hard"]
                    .includes(difficulty)
            ) {

                return res.status(400).json({
                    error: "Invalid difficulty."
                });

            }

            // Validate question count

            if (
                !Number.isInteger(questionCount) ||
                questionCount < 1 ||
                questionCount > 20
            ) {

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

            // Gemini temporarily unavailable

            if ([500, 502, 503, 504].includes(Number(error.status))) {

                return res.status(503).json({
                    error: "Gemini is currently busy. Please try again shortly."
                });

            }

            // Gemini usage limit

            if (Number(error.status) === 429) {

                return res.status(429).json({
                    error: "AI usage limit reached. Please try again later."
                });

            }

            // General generation error

            res.status(500).json({
                error: "Failed to generate quiz. Please try again."
            });

        }

    }
);

// =========================
// Server Health Check
// =========================

app.get("/health", async (req, res) => {

    try {

        await pool.query("SELECT 1");

        res.json({

            status: "OK",

            database: "Connected"

        });

    } catch (error) {

        res.status(503).json({

            status: "Error",

            database: "Disconnected"

        });

    }

});

// =========================
// Start Server
// =========================

async function startServer() {

    try {

        // Test database connection

        await pool.query(
            "SELECT 1 FROM users LIMIT 1"
        );

        console.log(
            "Supabase database connected successfully!"
        );

        // Start Express server

        const server = app.listen(
            PORT,
            "0.0.0.0"
        );

        server.on("listening", () => {

            console.log(
                `QuizAI server running on port ${PORT}`
            );

        });

        server.on("error", error => {

            console.error(
                "Server error:",
                error.code
            );

            process.exit(1);

        });

    } catch (error) {

        console.error(

            "Database connection failed:",

            error.code || error.name

        );

        console.error(error.message);

        process.exit(1);

    }

}

startServer();