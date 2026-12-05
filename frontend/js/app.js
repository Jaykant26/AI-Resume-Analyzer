
const resumeForm = document.getElementById("resumeForm");
const resumeFile = document.getElementById("resumeFile");
const jobDescription = document.getElementById("jobDescription");

const analyzeBtn = document.getElementById("analyzeBtn");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");
const results = document.getElementById("results");

let latestReportData = null;


// Resume Analysis Form
resumeForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const file = resumeFile.files[0];
    const jobText = jobDescription.value.trim();

    if (!file || !jobText) {
        showError("Please upload a PDF and enter a job description.");
        return;
    }

    if (file.type !== "application/pdf") {
        showError("Please upload a valid PDF file.");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showError("PDF file must be smaller than 5 MB.");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_description", jobText);

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";
    loading.classList.remove("hidden");
    errorMessage.classList.add("hidden");
    results.classList.add("hidden");

    latestReportData = null;

    try {
        const endpoints = [
            "analyze-resume",
            "ats-check",
            "learning-roadmap",
            "improve-resume"
        ];

        // Send all requests independently.
        const requests = await Promise.allSettled(
            endpoints.map(endpoint =>
                fetch(`http://127.0.0.1:8000/api/${endpoint}`, {
                    method: "POST",
                    body: formData
                }).then(async response => {
                    let data = {};

                    try {
                        data = await response.json();
                    } catch {
                        data = {};
                    }

                    if (!response.ok) {
                        const error = new Error(
                            data.detail || `Request failed with status ${response.status}.`
                        );

                        error.status = response.status;
                        throw error;
                    }

                    return data;
                })
            )
        );

        // Extract successful results.
        const getResult = (index, key) => {
            const request = requests[index];

            if (
                request.status === "fulfilled" &&
                request.value &&
                request.value[key]
            ) {
                return request.value[key];
            }

            return null;
        };

        const analysis = getResult(0, "analysis");
        const atsAnalysis = getResult(1, "ats_analysis");
        const roadmap = getResult(2, "learning_roadmap");
        const improvements = getResult(3, "resume_improvements");

        // Show results even if some features fail.
        if (!analysis && !atsAnalysis && !roadmap && !improvements) {
            const failedRequest = requests.find(
                request => request.status === "rejected"
            );

            throw failedRequest?.reason ||
                new Error("All analysis services are currently unavailable.");
        }

        displayResults(
            analysis,
            atsAnalysis,
            roadmap,
            improvements,
            file.name
        );

        // Show a message if some features failed.
        const failedFeatures = requests
            .map((request, index) => ({
                request,
                endpoint: endpoints[index]
            }))
            .filter(item => item.request.status === "rejected");

        if (failedFeatures.length > 0) {
            const quotaError = failedFeatures.some(
                item => item.request.reason?.status === 429
            );

            if (quotaError) {
                showError(
                    "Some AI features are unavailable because the Gemini API free-tier quota has been exhausted. Available results are still displayed. Please try again after your quota resets."
                );
            } else {
                showError(
                    "Some features could not be generated. Available results are still displayed."
                );
            }
        }

    } catch (error) {
        if (error instanceof TypeError) {
            showError(
                "Unable to connect to the backend. Make sure your FastAPI server is running."
            );
        } else {
            showError(
                error.message || "Something went wrong. Please try again."
            );
        }

    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Analyze Resume";
        loading.classList.add("hidden");
    }
});


// Display Error
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("hidden");
}


// Display All Results
function displayResults(analysis, atsAnalysis, roadmap, improvements, filename) {

    latestReportData = {
        filename: filename,
        analysis: analysis,
        ats_analysis: atsAnalysis,
        learning_roadmap: roadmap,
        resume_improvements: improvements
    };

    let dashboardHTML = `
        <div class="results-header">
            <div>
                <span class="section-label">AI REPORT</span>
                <h2>Resume Analysis Results</h2>
                <p>Your available analysis results are displayed below.</p>
            </div>
        </div>
    `;

    // AI Compatibility Score and Skills Overview
    if (analysis) {
        const score = Math.min(
            100,
            Math.max(0, Number(analysis.compatibility_score) || 0)
        );

        dashboardHTML += `
            <div class="dashboard-grid">

                <div class="result-card score-card">
                    <h3>Compatibility Score</h3>

                    <div class="score-circle" style="--score: ${score}%">
                        <div class="score-inner">
                            <strong>${score}%</strong>
                            <span>Match Score</span>
                        </div>
                    </div>

                    <p>Estimated compatibility with this job description.</p>
                </div>

                <div class="result-card overview-card">
                    <h3>Skills Overview</h3>

                    <div class="overview-item">
                        <span>Matching Skills</span>
                        <strong>${Array.isArray(analysis.matching_skills) ? analysis.matching_skills.length : 0}</strong>
                    </div>

                    <div class="overview-item">
                        <span>Missing Skills</span>
                        <strong>${Array.isArray(analysis.missing_skills) ? analysis.missing_skills.length : 0}</strong>
                    </div>

                    <div class="overview-item">
                        <span>Recommendations</span>
                        <strong>${Array.isArray(analysis.recommendations) ? analysis.recommendations.length : 0}</strong>
                    </div>

                    <div class="overview-item">
                        <span>Interview Questions</span>
                        <strong>${Array.isArray(analysis.interview_questions) ? analysis.interview_questions.length : 0}</strong>
                    </div>
                </div>

            </div>

            <div class="result-card">
                <h3>Strengths</h3>
                ${createList(analysis.strengths)}
            </div>

            <div class="result-card">
                <h3>Areas to Improve</h3>
                ${createList(analysis.weaknesses)}
            </div>

            <div class="result-card">
                <h3>Matching Skills</h3>
                ${createBadges(analysis.matching_skills, "matching")}
            </div>

            <div class="result-card">
                <h3>Missing Skills</h3>
                ${createBadges(analysis.missing_skills, "missing")}
            </div>

            <div class="result-card">
                <h3>Career Recommendations</h3>
                ${createList(analysis.recommendations)}
            </div>

            <div class="result-card">
                <h3>Interview Preparation</h3>
                ${createList(analysis.interview_questions, true)}
            </div>
        `;
    } else {
        dashboardHTML += unavailableCard(
            "AI Resume Analysis",
            "AI compatibility analysis is currently unavailable. Check your Gemini API quota and try again later."
        );
    }

    // ATS Analysis
    if (atsAnalysis) {
        const atsScore = Math.min(
            100,
            Math.max(0, Number(atsAnalysis.ats_score) || 0)
        );

        dashboardHTML += `
            <div class="result-card ats-card">
                <h3>ATS Compatibility Estimate</h3>

                <div class="ats-score">
                    <strong>${atsScore}%</strong>
                    <span>ATS Score</span>
                </div>

                <div class="ats-progress">
                    <div class="ats-progress-fill" style="width: ${atsScore}%"></div>
                </div>

                <div class="overview-item">
                    <span>Matching Keywords</span>
                    <strong>${Number(atsAnalysis.matching_keyword_count) || 0}</strong>
                </div>

                <div class="overview-item">
                    <span>Missing Keywords</span>
                    <strong>${Number(atsAnalysis.missing_keyword_count) || 0}</strong>
                </div>

                <div class="overview-item">
                    <span>Keyword Score</span>
                    <strong>${Number(atsAnalysis.keyword_score) || 0}%</strong>
                </div>

                <div class="overview-item">
                    <span>Section Coverage</span>
                    <strong>${Number(atsAnalysis.section_score) || 0}%</strong>
                </div>
            </div>

            <div class="result-card">
                <h3>ATS Matching Keywords</h3>
                ${createBadges(atsAnalysis.matching_keywords, "matching")}
            </div>

            <div class="result-card">
                <h3>ATS Missing Keywords</h3>
                ${createBadges(atsAnalysis.missing_keywords, "missing")}
            </div>

            <div class="result-card">
                <h3>ATS Suggestions</h3>
                ${createList(atsAnalysis.suggestions)}
            </div>
        `;
    } else {
        dashboardHTML += unavailableCard(
            "ATS Compatibility",
            "ATS analysis could not be completed. Please try again."
        );
    }

    // Learning Roadmap
    if (roadmap) {
        dashboardHTML += `
            <div class="result-card">
                <h3>Personalized Learning Roadmap</h3>

                <p>${escapeHTML(roadmap.summary || "Your personalized learning plan.")}</p>

                ${(Array.isArray(roadmap.roadmap) ? roadmap.roadmap : []).map(item => `
                    <div class="overview-item">
                        <span>${escapeHTML(item.skill || "Skill")}</span>
                        <strong>${escapeHTML(item.priority || "Medium")}</strong>
                    </div>

                    <p><strong>Duration:</strong> ${escapeHTML(item.estimated_duration || "Not specified")}</p>

                    <p><strong>Why learn it:</strong> ${escapeHTML(item.reason || "")}</p>

                    <h4>Learning Steps</h4>
                    ${createList(item.learning_steps)}

                    <p><strong>Practice Task:</strong> ${escapeHTML(item.practice_task || "")}</p>

                    <p><strong>Project Idea:</strong> ${escapeHTML(item.project_idea || "")}</p>
                `).join("")}
            </div>
        `;
    } else {
        dashboardHTML += unavailableCard(
            "Personalized Learning Roadmap",
            "The learning roadmap could not be generated. Please try again later."
        );
    }

    // Resume Improvements
    if (improvements) {
        dashboardHTML += `
            <div class="result-card">
                <h3>Improved Professional Summary</h3>

                <p>${escapeHTML(improvements.professional_summary || "No summary available.")}</p>

                <button type="button"
                    onclick="copyText(this)"
                    data-copy="${escapeHTML(improvements.professional_summary || "")}">
                    Copy Summary
                </button>
            </div>

            <div class="result-card">
                <h3>Improved Project Descriptions</h3>

                ${(Array.isArray(improvements.improved_project_descriptions) ? improvements.improved_project_descriptions : []).map(project => `
                    <h4>${escapeHTML(project.project_name || "Project")}</h4>

                    <p>${escapeHTML(project.improved_description || "")}</p>

                    <button type="button"
                        onclick="copyText(this)"
                        data-copy="${escapeHTML(project.improved_description || "")}">
                        Copy Description
                    </button>
                `).join("")}
            </div>

            <div class="result-card">
                <h3>Skills to Highlight</h3>
                ${createBadges(improvements.skills_to_highlight, "matching")}
            </div>

            <div class="result-card">
                <h3>Resume Improvement Notes</h3>
                ${createList(improvements.improvement_notes)}
            </div>
        `;
    } else {
        dashboardHTML += unavailableCard(
            "Resume Improvement Suggestions",
            "Resume improvement suggestions are currently unavailable. Please try again later."
        );
    }

    // PDF Report
    dashboardHTML += `
        <div class="result-card download-card">
            <h3>Download Your Report</h3>
            <p>Download your available analysis results as a PDF document.</p>

            <button type="button" id="downloadReportBtn">
                Download PDF Report
            </button>
        </div>

        <p class="report-note">
            AI compatibility and ATS scores are estimates, not guaranteed
            ATS results or hiring decisions. Missing AI sections are not
            included in your report.
        </p>
    `;

    results.innerHTML = dashboardHTML;
    results.classList.remove("hidden");

    document.getElementById("downloadReportBtn")
        .addEventListener("click", downloadReport);

    results.scrollIntoView({ behavior: "smooth" });
}


// Display Unavailable Feature
function unavailableCard(title, message) {
    return `
        <div class="result-card unavailable-card">
            <h3>${escapeHTML(title)}</h3>
            <p>${escapeHTML(message)}</p>
        </div>
    `;
}


// Generate and Download PDF Report
async function downloadReport() {

    if (!latestReportData) {
        showError("Please analyze your resume first.");
        return;
    }

    const downloadBtn = document.getElementById("downloadReportBtn");

    downloadBtn.disabled = true;
    downloadBtn.textContent = "Generating PDF...";

    try {
        const response = await fetch(
            "http://127.0.0.1:8000/api/generate-report",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(latestReportData)
            }
        );

        if (!response.ok) {
            let message = "PDF generation failed.";

            try {
                const errorData = await response.json();
                message = errorData.detail || message;
            } catch {
                // Keep the default message.
            }

            throw new Error(message);
        }

        const pdfBlob = await response.blob();
        const downloadUrl = URL.createObjectURL(pdfBlob);

        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = "AI_Resume_Analysis_Report.pdf";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(downloadUrl);
        }, 1000);

        downloadBtn.textContent = "PDF Downloaded!";

    } catch (error) {
        showError(error.message || "Unable to generate PDF report.");
        downloadBtn.textContent = "Download PDF Report";

    } finally {
        downloadBtn.disabled = false;
    }
}


// Create List
function createList(items, numbered = false) {

    if (!Array.isArray(items) || items.length === 0) {
        return "<p class='empty-result'>No information available.</p>";
    }

    const tag = numbered ? "ol" : "ul";

    return `
        <${tag} class="result-list">
            ${items.map(item => `
                <li>${escapeHTML(item)}</li>
            `).join("")}
        </${tag}>
    `;
}


// Create Skill Badges
function createBadges(items, type) {

    if (!Array.isArray(items) || items.length === 0) {
        return "<p class='empty-result'>No skills available.</p>";
    }

    return `
        <div class="skill-badges">
            ${items.map(skill => `
                <span class="skill-badge ${type}">
                    ${escapeHTML(skill)}
                </span>
            `).join("")}
        </div>
    `;
}


// Escape HTML
function escapeHTML(value) {

    const div = document.createElement("div");
    div.textContent = String(value);

    return div.innerHTML
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


// Copy Text
function copyText(button) {

    const text = button.getAttribute("data-copy");

    navigator.clipboard.writeText(text)
        .then(() => {
            const originalText = button.textContent;
            button.textContent = "Copied!";

            setTimeout(() => {
                button.textContent = originalText;
            }, 1500);
        })
        .catch(() => {
            showError("Unable to copy. Please copy the text manually.");
        });
}
