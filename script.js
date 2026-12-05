
// =========================
// Sample Quiz Questions
// =========================

const questions = [
    {
        question: "What is the largest planet in our solar system?",
        options: ["Earth", "Jupiter", "Mars", "Venus"],
        answer: "Jupiter",
        explanation: "Jupiter is the largest planet in our solar system because it has the greatest mass and diameter."
    },
    {
        question: "What is the capital of France?",
        options: ["London", "Rome", "Paris", "Berlin"],
        answer: "Paris",
        explanation: "Paris is the capital city of France and the location of its national government."
    }
];

// =========================
// Generate Quiz
// =========================

function generateQuiz() {

    const topic = document.getElementById("topic").value.trim();
    const difficulty = document.getElementById("difficulty").value;

    if (topic === "") {
        alert("Please enter a quiz topic.");
        return;
    }

    localStorage.setItem("topic", topic);
    localStorage.setItem("difficulty", difficulty);

    window.location.href = "quiz.html";
}

// =========================
// Automatic Scoring
// =========================

function submitQuiz(event) {

    event.preventDefault();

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

    // Make sure all questions are answered
    if (answers.includes("")) {
        alert("Please answer every question.");
        return;
    }

    // Calculate final percentage
    const percentage = Math.round(
        (score / questions.length) * 100
    );

    // Store quiz information
    const result = {
        topic: localStorage.getItem("topic") || "General Knowledge",
        difficulty: localStorage.getItem("difficulty") || "Easy",
        score: score,
        total: questions.length,
        percentage: percentage,
        answers: answers,
        questions: questions,
        date: new Date().toLocaleDateString()
    };

    // Save the latest quiz result
    localStorage.setItem(
        "quizResult",
        JSON.stringify(result)
    );

    // Retrieve previous quiz history
    let history = JSON.parse(
        localStorage.getItem("quizHistory") || "[]"
    );

    // Add newest quiz to the beginning
    history.unshift(result);

    // Save updated history
    localStorage.setItem(
        "quizHistory",
        JSON.stringify(history)
    );

    // Redirect to results page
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

    // Display final percentage
    document.getElementById("score").textContent =
        result.percentage + "%";

    // Display number of correct answers
    document.getElementById("score-text").textContent =
        `You answered ${result.score} out of ${result.total} questions correctly.`;

    // Performance feedback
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

    // Answer review section
    const review = document.getElementById("answer-review");

    review.innerHTML = "";

    const completedQuestions = result.questions || questions;

    completedQuestions.forEach((question, index) => {

        const userAnswer = result.answers[index];
        const isCorrect = userAnswer === question.answer;

        // Create question card
        const card = document.createElement("div");
        card.className = "card";

        // Question number
        const heading = document.createElement("h3");
        heading.textContent = `Question ${index + 1}`;

        // Question text
        const questionText = document.createElement("p");
        questionText.textContent = question.question;

        // Correct or incorrect status
        const status = document.createElement("p");
        status.className = isCorrect ? "correct" : "incorrect";
        status.textContent = isCorrect ? "Correct!" : "Incorrect";

        // User's selected answer
        const selectedAnswer = document.createElement("p");
        selectedAnswer.textContent = `Your answer: ${userAnswer}`;

        // Correct answer
        const correctAnswer = document.createElement("p");
        correctAnswer.className = "correct";
        correctAnswer.textContent =
            `Correct answer: ${question.answer}`;

        // Answer explanation
        const explanation = document.createElement("p");
        explanation.className = "explanation";
        explanation.textContent =
            `Explanation: ${question.explanation}`;

        // Add everything to the card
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
// Quiz History Tracking
// =========================

function displayHistory() {

    const history = JSON.parse(
        localStorage.getItem("quizHistory") || "[]"
    );

    const table = document.getElementById("history-table");

    table.innerHTML = "";

    let totalScore = 0;
    let bestScore = 0;

    // Display each completed quiz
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

    // Calculate average score
    const average = history.length > 0
        ? Math.round(totalScore / history.length)
        : 0;

    // Display completed quiz count
    document.getElementById("completed").textContent =
        history.length;

    // Display average score
    document.getElementById("average").textContent =
        average + "%";

    // Display best score
    document.getElementById("best").textContent =
        bestScore + "%";

    // Empty history message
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

    const confirmed = confirm(
        "Are you sure you want to delete your quiz history?"
    );

    if (confirmed) {

        localStorage.removeItem("quizHistory");
        localStorage.removeItem("quizResult");

        displayHistory();
    }
}

// =========================
// Automatically Load Page Data
// =========================

document.addEventListener("DOMContentLoaded", function () {

    if (document.getElementById("answer-review")) {
        displayResults();
    }

    if (document.getElementById("history-table")) {
        displayHistory();
    }

});