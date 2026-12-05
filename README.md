# AI Resume Analyzer & Career Assistant

An AI-powered web application that analyzes resumes against job descriptions, estimates ATS compatibility, identifies skill gaps, generates personalized learning roadmaps, and provides resume improvement suggestions.

## Features

- **AI Resume Analysis:** Evaluates resume compatibility with a job description.
- **ATS Compatibility Checker:** Identifies matching and missing keywords and checks resume sections.
- **Personalized Learning Roadmap:** Generates learning steps, practice tasks, and project ideas for missing skills.
- **Resume Improvement:** Suggests an improved professional summary and project descriptions.
- **Interview Preparation:** Generates relevant interview questions.
- **PDF Report Generation:** Downloads a complete resume analysis report.

## Technologies Used

### Backend
- Python
- FastAPI
- Google Gemini API
- PyPDF
- ReportLab

### Frontend
- HTML5
- CSS3
- JavaScript (ES6)

### Tools
- Visual Studio Code
- Git and GitHub

## Project Structure

```text
AI-Resume-Analyzer/
│
├── backend/
│   └── app/
│       ├── routes/
│       ├── services/
│       ├── config.py
│       └── main.py
│
├── frontend/
│   ├── css/
│   ├── js/
│   └── index.html
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Resume-Analyzer.git
cd AI-Resume-Analyzer
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\Activate.ps1
```

### 3. Install Dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder with your own Gemini API key.

### 5. Start the Backend

```bash
uvicorn backend.app.main:app --reload
```

The API will run at:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 6. Open the Frontend

Open `frontend/index.html` in your browser.

Make sure the backend is running before using the application.

## How to Use

1. Upload a text-based PDF resume.
2. Paste the target job description.
3. Click **Analyze Resume**.
4. Review the AI analysis and ATS compatibility estimate.
5. Explore the personalized learning roadmap.
6. Review resume improvement suggestions.
7. Download the complete PDF report.

## Important Notes

- A valid Google Gemini API key is required.
- Uploaded resumes should be text-based PDFs.
- The ATS score is a simplified keyword-based estimate, not a guarantee of passing an actual ATS.
- AI-generated suggestions should be reviewed for accuracy before adding them to a resume.
- Never share your API key or upload your `.env` file to GitHub.

## Author

**Jay Kant**

Computer Science Graduate | AI & Machine Learning | Python

GitHub: https://github.com/Jaykant26