
import re


# Important technical skills and phrases to detect
TECHNICAL_KEYWORDS = [
    "python",
    "javascript",
    "java",
    "c++",
    "machine learning",
    "artificial intelligence",
    "generative ai",
    "large language models",
    "llms",
    "fastapi",
    "flask",
    "django",
    "node.js",
    "express.js",
    "rest api",
    "rest apis",
    "sql",
    "mysql",
    "postgresql",
    "mongodb",
    "database management",
    "pandas",
    "numpy",
    "scikit-learn",
    "random forest",
    "streamlit",
    "data analysis",
    "data structures",
    "object-oriented programming",
    "oop",
    "git",
    "github",
    "html",
    "css",
    "bootstrap",
    "react",
    "api development",
    "debugging",
    "problem solving",
    "software development",
    "software engineering",
    "data science"
]


def contains_keyword(text: str, keyword: str) -> bool:
    """Check for a keyword or phrase without matching partial words."""

    pattern = (
        r"(?<!\w)"
        + re.escape(keyword)
        + r"(?!\w)"
    )

    return bool(re.search(pattern, text, re.IGNORECASE))


def analyze_ats(resume_text: str, job_description: str) -> dict:

    resume_lower = resume_text.lower()
    job_lower = job_description.lower()

    # Check common resume sections
    sections = {
        "Education": ["education", "academic background"],
        "Skills": ["skills", "technical skills", "technical expertise"],
        "Projects": ["projects", "personal projects", "academic projects"],
        "Experience": [
            "experience",
            "work experience",
            "professional experience",
            "internship"
        ]
    }

    section_results = {}

    for section, headings in sections.items():
        section_results[section] = any(
            contains_keyword(resume_lower, heading)
            for heading in headings
        )

    # Identify relevant technical keywords in the job description
    job_keywords = [
        keyword
        for keyword in TECHNICAL_KEYWORDS
        if contains_keyword(job_lower, keyword)
    ]

    # Identify which technical keywords appear in the resume
    matching_keywords = [
        keyword
        for keyword in job_keywords
        if contains_keyword(resume_lower, keyword)
    ]

    missing_keywords = [
        keyword
        for keyword in job_keywords
        if keyword not in matching_keywords
    ]

    # Calculate keyword score
    total_keywords = len(job_keywords)

    if total_keywords:
        keyword_score = round(
            len(matching_keywords) / total_keywords * 100
        )
    else:
        keyword_score = 0

    # Calculate section coverage
    sections_found = sum(section_results.values())

    section_score = round(
        sections_found / len(sections) * 100
    )

    # Calculate overall ATS estimate
    ats_score = round(
        (keyword_score * 0.7) +
        (section_score * 0.3)
    )

    # Generate suggestions
    suggestions = []

    for section, found in section_results.items():
        if not found:
            suggestions.append(
                f"Consider adding a clearly labeled {section} section."
            )

    if missing_keywords:
        suggestions.append(
            "Review the missing technical keywords and include only "
            "those that accurately represent your knowledge or experience."
        )

    if total_keywords == 0:
        suggestions.append(
            "No supported technical keywords were identified in the "
            "job description."
        )

    if len(resume_text.split()) < 150:
        suggestions.append(
            "Your resume text appears short. Consider adding relevant "
            "project details, skills, and achievements."
        )

    return {
        "ats_score": ats_score,
        "keyword_score": keyword_score,
        "section_score": section_score,
        "total_job_keywords": total_keywords,
        "matching_keyword_count": len(matching_keywords),
        "missing_keyword_count": len(missing_keywords),
        "sections": section_results,
        "matching_keywords": matching_keywords,
        "missing_keywords": missing_keywords,
        "suggestions": suggestions
    }
