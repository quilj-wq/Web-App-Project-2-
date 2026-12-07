# QuizAI

## Project Description

QuizAI is an AI-powered quiz web application being developed for Project 2: AI Full Stack Web App. The goal is to allow users to create customized quizzes, test their knowledge, receive feedback, and track their learning progress.

The application currently has a frontend prototype built using HTML, CSS, and JavaScript. Sample questions are used to demonstrate quiz functionality before integrating Google's Gemini API.

## Features Developed So Far

### User Interface
- Public welcome page with Sign In and Sign Up buttons.
- Sign-in form with username and password fields.
- Sign-up form with username, email, and password fields.
- Navigation between the homepage, authentication pages, dashboard, quiz, results, and history pages.
- Quiz dashboard with topic and difficulty selection and a question-count selector (sample mode uses two fixed questions).

### Quiz Functionality
- Multiple-choice sample questions.
- Automatically numbered answer choices.
- Radio buttons for selecting answers.
- Validation to ensure every question is answered before submission.
- Automatic grading and percentage calculation.

### Results and Feedback
- Final percentage score and correct-answer count.
- Display of the user's selected answer and the correct answer.
- Green indicators for correct answers and red indicators for incorrect answers.
- Explanations for each question.
- Performance feedback based on the final score.
- Navigation to start a new quiz or view quiz history.

### Quiz History and Performance Tracking
- Saving completed quizzes using browser localStorage.
- Tracking selected topics, difficulty, scores, and completion dates.
- Displaying total quizzes completed, average score, and best score.
- Displaying newer quiz results first.
- Clear History functionality with a confirmation prompt.
- Retaining quiz history after refreshing the browser.

### Frontend Design
- Consistent blue-and-white color scheme.
- Shared CSS stylesheet across all pages.
- Rounded buttons, card layouts, and hover effects.
- Centered sign-in and sign-up forms.
- Numbered and aligned radio buttons with keyboard focus styling.
- Responsive desktop, tablet, and mobile layouts.
- Responsive statistics grid and horizontally scrollable history table.

## Technologies Used

| Technology | Purpose |
| --- | --- |
| HTML | Website structure and pages |
| CSS | Styling and responsive design |
| JavaScript | Quiz interactions, grading, and performance tracking |
| localStorage | Temporary browser-based storage of quiz results |
| JSON | Serialization and retrieval of stored quiz data |

## Project Structure

```text
quiz-ai/
├── index.html       # Public welcome page
├── signin.html      # Sign-in interface
├── signup.html      # Registration interface
├── dashboard.html   # Quiz configuration
├── quiz.html        # Multiple-choice quiz
├── results.html     # Scores and answer explanations
├── history.html     # Quiz history and statistics
├── style.css        # Shared styling
├── script.js        # Frontend functionality
└── README.md        # Project documentation
```

## How to Run the Current Frontend

1. Open the project folder in Visual Studio Code.
2. Install the Live Server extension if it is not already installed.
3. Open `index.html` using Live Server (right-click the file and select Open with Live Server).
4. Navigate to Sign In and enter dummy credentials to reach the dashboard.
5. Enter a topic, select a difficulty, and start the sample quiz.
6. Answer both questions, submit the quiz, and review the results and history.

Use the same local server address throughout testing so that all pages share the same localStorage. No backend server, database credentials, or API key is required for the current frontend prototype.

## AI API

Planned API: Google Gemini API.

Gemini will generate quiz questions, answer choices, correct answers, and explanations based on the user's selected topic, difficulty, and question count. API integration and response validation have not been implemented yet.

## Data Storage and Database Schema

Currently, quiz information is stored in localStorage using the `topic`, `difficulty`, `quizResult`, and `quizHistory` keys. Each new result includes the topic, difficulty, score, total questions, percentage, selected answers, question data, and completion date.

The planned database is PostgreSQL. The following is the proposed users table, not a currently implemented database schema:

| Field | Data Type | Description |
| --- | --- | --- |
| id | SERIAL PRIMARY KEY | Unique user ID |
| username | VARCHAR(50), UNIQUE, NOT NULL | Username |
| email | VARCHAR(255), UNIQUE, NOT NULL | Email address |
| password | VARCHAR(255), NOT NULL | Secure password hash, never plaintext |
| created_at | TIMESTAMP | Account creation date |

User-specific quiz history and persistent sessions will be added during backend development.

## Planned Backend and Deployment

- Node.js and Express for the backend server.
- PostgreSQL for permanent account and quiz history storage.
- bcryptjs for password hashing.
- Express sessions for authentication.
- Google Gemini API for dynamic quiz generation.
- GitHub for source control.
- Render for public website hosting.

## Remaining Tasks

- [ ] Verify that the results and history HTML pages are connected to the updated JavaScript.
- [ ] Test scoring, explanations, history, navigation, and mobile layouts.
- [ ] Implement the Node.js and Express backend.
- [ ] Connect the PostgreSQL database and create database tables.
- [ ] Implement real account registration, login, password hashing, and secure sessions.
- [ ] Protect private pages and implement functional logout.
- [ ] Integrate Gemini and validate API responses.
- [ ] Generate quizzes dynamically according to user preferences.
- [ ] Store quiz history separately for each registered user.
- [ ] Create the assignment's required test account (`test` / `test`).
- [ ] Upload the project to GitHub and deploy it on Render without entering payment information.
- [ ] Update this README with final backend startup instructions, database schema, and deployment URLs.

## Current Limitations

- Quiz questions are hardcoded. Topic and difficulty selections do not yet change the generated questions.
- Sign-in and sign-up currently demonstrate navigation only; accounts are not saved or authenticated, and private pages are not protected yet.
- Quiz history is stored per browser, not per user account. It can be removed by clearing browser data.
- The frontend code has been drafted, but complete integration and browser testing are still pending.
- The database, Gemini API, and public deployment are not yet implemented.

## Submission Information

- GitHub repository URL: To be added.
- Deployed application URL: To be added.
- Required test account: Username `test`, password `test` (to be created during backend development).

## Project Status

Frontend development is nearly complete. The next major milestone is implementing the backend, database, authentication, and Gemini integration, followed by testing and deployment.
