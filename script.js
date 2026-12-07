
// =========================
// Generate AI Quiz
// =========================

async function generateQuiz() {

    const topic = document.getElementById("topic").value.trim();
    const difficulty = document.getElementById("difficulty").value;
    const count = Number(document.getElementById("question-count").value);

    const button = document.getElementById("generate-button");

    if (topic === "") {
        alert("Please enter a quiz topic.");
        return;
    }

    button.disabled = true;
    button.textContent = "Generating Quiz...";

    try {

        // Send quiz settings to the backend
        const response = await fetch("/api/generate-quiz", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                topic: topic,
                difficulty: difficulty,
                count: count
            })
        });

        // Check login session
        if (response.status === 401) {
            clearUserData();
            window.location.replace("signin.html");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Quiz generation failed.");
        }

        // Save generated questions
        localStorage.setItem(
            "questions",
            JSON.stringify(data.questions)
        );

        localStorage.setItem("topic", data.topic);
        localStorage.setItem("difficulty", data.difficulty);

        // Open quiz page
        window.location.href = "quiz.html";

    } catch (error) {

        alert(error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Generate Quiz";

    }
}

// =========================
// Display AI Questions
// =========================

function displayQuiz() {

    const questions = JSON.parse(
        localStorage.getItem("questions") || "[]"
    );

    const container = document.getElementById("quiz-questions");

    container.innerHTML = "";

    if (questions.length === 0) {
        alert("Please generate a quiz first.");
        window.location.href = "dashboard.html";
        return;
    }

    questions.forEach((question, index) => {

        const card = document.createElement("div");
        card.className = "card";

        const heading = document.createElement("h3");
        heading.textContent = `Question ${index + 1}`;

        const questionText = document.createElement("p");
        questionText.textContent = question.question;

        card.append(heading, questionText);

        question.options.forEach(option => {

            const label = document.createElement("label");
            label.className = "answer-option";

            const input = document.createElement("input");
            input.type = "radio";
            input.name = `q${index + 1}`;
            input.value = option;
            input.required = true;

            const span = document.createElement("span");
            span.textContent = option;

            label.append(input, span);

            card.appendChild(label);

        });

        container.appendChild(card);

    });
}

// =========================
// Automatic Scoring
// =========================

function submitQuiz(event) {

    event.preventDefault();

    const questions = JSON.parse(
        localStorage.getItem("questions") || "[]"
    );

    if (questions.length === 0) {
        alert("Please generate a quiz first.");
        return;
    }

    let score = 0;
    let answers = [];

    questions.forEach((question, index) => {

        const selected = document.querySelector(
            `input[name="q${index + 1}"]:checked`
        );

        const userAnswer = selected ? selected.value : "";

        answers.push(userAnswer);

        if (userAnswer === question.answer) {
            score++;
        }

    });

    if (answers.includes("")) {
        alert("Please answer every question.");
        return;
    }

    const percentage = Math.round(
        (score / questions.length) * 100
    );

    const result = {
        topic: localStorage.getItem("topic"),
        difficulty: localStorage.getItem("difficulty"),
        score: score,
        total: questions.length,
        percentage: percentage,
        answers: answers,
        questions: questions,
        date: new Date().toLocaleDateString()
    };

    localStorage.setItem(
        "quizResult",
        JSON.stringify(result)
    );

    // Save quiz history
    const history = JSON.parse(
        localStorage.getItem("quizHistory") || "[]"
    );

    history.unshift(result);

    localStorage.setItem(
        "quizHistory",
        JSON.stringify(history)
    );

    window.location.href = "results.html";
}

// =========================
// Display Quiz Results
// =========================

function displayResults() {

    const result = JSON.parse(
        localStorage.getItem("quizResult")
    );

    if (!result) {
        return;
    }

    document.getElementById("score").textContent =
        result.percentage + "%";

    document.getElementById("score-text").textContent =
        `You answered ${result.score} out of ${result.total} questions correctly.`;

    const feedback = document.getElementById("feedback");

    if (feedback) {

        if (result.percentage === 100) {
            feedback.textContent = "Excellent! Perfect score!";
        } else if (result.percentage >= 70) {
            feedback.textContent = "Great job! Keep practicing.";
        } else if (result.percentage >= 50) {
            feedback.textContent = "Good effort! Review your mistakes.";
        } else {
            feedback.textContent = "Keep practicing. You can improve!";
        }

    }

    const review = document.getElementById("answer-review");

    review.innerHTML = "";

    const completedQuestions = result.questions || [];

    completedQuestions.forEach((question, index) => {

        const userAnswer = result.answers[index];
        const isCorrect = userAnswer === question.answer;

        const card = document.createElement("div");
        card.className = "card";

        const heading = document.createElement("h3");
        heading.textContent = `Question ${index + 1}`;

        const questionText = document.createElement("p");
        questionText.textContent = question.question;

        const status = document.createElement("p");
        status.className = isCorrect ? "correct" : "incorrect";
        status.textContent = isCorrect ? "Correct!" : "Incorrect";

        const selectedAnswer = document.createElement("p");
        selectedAnswer.textContent = `Your answer: ${userAnswer}`;

        const correctAnswer = document.createElement("p");
        correctAnswer.className = "correct";
        correctAnswer.textContent =
            `Correct answer: ${question.answer}`;

        const explanation = document.createElement("p");
        explanation.className = "explanation";
        explanation.textContent =
            `Explanation: ${question.explanation}`;

        card.append(
            heading,
            questionText,
            status,
            selectedAnswer,
            correctAnswer,
            explanation
        );

        review.appendChild(card);

    });
}

// =========================
// Display Quiz History
// =========================

function displayHistory() {

    const history = JSON.parse(
        localStorage.getItem("quizHistory") || "[]"
    );

    const table = document.getElementById("history-table");

    table.innerHTML = "";

    let totalScore = 0;
    let bestScore = 0;

    history.forEach(result => {

        const row = table.insertRow();

        row.insertCell().textContent = result.topic;
        row.insertCell().textContent = result.difficulty;
        row.insertCell().textContent = result.percentage + "%";
        row.insertCell().textContent = result.date;

        totalScore += result.percentage;

        if (result.percentage > bestScore) {
            bestScore = result.percentage;
        }

    });

    const average = history.length > 0
        ? Math.round(totalScore / history.length)
        : 0;

    document.getElementById("completed").textContent =
        history.length;

    document.getElementById("average").textContent =
        average + "%";

    document.getElementById("best").textContent =
        bestScore + "%";

    if (history.length === 0) {

        const row = table.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 4;
        cell.textContent = "No quizzes completed yet.";

    }
}

// =========================
// Clear Quiz History
// =========================

function clearHistory() {

    if (confirm("Are you sure you want to delete your quiz history?")) {

        localStorage.removeItem("quizHistory");
        localStorage.removeItem("quizResult");

        displayHistory();

    }
}

// =========================
// Clear User Data
// =========================

function clearUserData() {

    localStorage.removeItem("questions");
    localStorage.removeItem("quizResult");
    localStorage.removeItem("quizHistory");
    localStorage.removeItem("topic");
    localStorage.removeItem("difficulty");
    localStorage.removeItem("quizUserId");

}

// =========================
// Logout Functionality
// =========================

async function logout() {

    try {

        const response = await fetch("/api/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error("Logout failed. Please try again.");
        }

        // Remove previous user's quiz data
        clearUserData();

        // Return to signin page
        window.location.replace("signin.html");

    } catch (error) {

        alert(error.message);

    }
}

// =========================
// Check Login Session
// =========================

async function checkLogin() {

    try {

        const response = await fetch("/api/user", {
            cache: "no-store"
        });

        if (response.status === 401) {

            clearUserData();
            window.location.replace("signin.html");
            return false;

        }

        if (!response.ok) {
            throw new Error("Unable to verify login.");
        }

        const user = await response.json();

        const previousUser = localStorage.getItem("quizUserId");
        const currentUser = String(user.id);

        // Prevent another account from seeing old quiz data
        if (previousUser !== currentUser) {
            clearUserData();
        }

        localStorage.setItem("quizUserId", currentUser);

        return true;

    } catch (error) {

        alert(error.message);
        window.location.replace("signin.html");
        return false;

    }
}

// =========================
// Automatically Load Pages
// =========================

document.addEventListener("DOMContentLoaded", async function () {

    const currentPage = window.location.pathname.split("/").pop();

    const protectedPages = [
        "dashboard.html",
        "quiz.html",
        "results.html",
        "history.html"
    ];

    // Verify authentication on protected pages
    if (protectedPages.includes(currentPage)) {

        const loggedIn = await checkLogin();

        if (!loggedIn) {
            return;
        }

    }

    // Connect existing Log Out links
    document.querySelectorAll("nav a").forEach(link => {

        const linkText = link.textContent.trim().toLowerCase();

        if (linkText === "log out" || linkText === "logout") {

            link.addEventListener("click", function(event) {

                event.preventDefault();
                logout();

            });

        }

    });

    // Load generated questions
    if (document.getElementById("quiz-questions")) {
        displayQuiz();
    }

    // Load quiz results
    if (document.getElementById("answer-review")) {
        displayResults();
    }

    // Load quiz history
    if (document.getElementById("history-table")) {
        displayHistory();
    }

});

// =========================
// Recheck Session After Back Button
// =========================

window.addEventListener("pageshow", function(event) {

    const currentPage = window.location.pathname.split("/").pop();

    const protectedPages = [
        "dashboard.html",
        "quiz.html",
        "results.html",
        "history.html"
    ];

    if (event.persisted && protectedPages.includes(currentPage)) {
        window.location.reload();
    }

});
