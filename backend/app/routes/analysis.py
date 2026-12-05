
import logging

from fastapi import Body
from fastapi.responses import StreamingResponse
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from starlette.concurrency import run_in_threadpool


from backend.app.services.pdf_service import extract_text_from_pdf
from backend.app.services.ai_service import analyze_resume
from backend.app.services.ats_service import analyze_ats
from backend.app.services.roadmap_service import generate_roadmap
from backend.app.services.resume_improvement_service import improve_resume
from backend.app.services.pdf_report_service import generate_pdf_report


logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):

    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    content = await file.read()

    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 5 MB."
        )

    try:
        resume_text = extract_text_from_pdf(content)

        return {
            "message": "Resume uploaded successfully!",
            "filename": file.filename,
            "extracted_text": resume_text
        }

    except Exception:
        logger.exception("PDF extraction failed")

        raise HTTPException(
            status_code=400,
            detail="Could not extract text from this PDF."
        )


@router.post("/analyze-resume")
async def analyze_resume_endpoint(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):

    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    if not job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty."
        )

    content = await file.read()

    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 5 MB."
        )

    try:
        resume_text = extract_text_from_pdf(content)

        result = await run_in_threadpool(
            analyze_resume,
            resume_text,
            job_description
        )

        return {
            "message": "Resume analyzed successfully!",
            "filename": file.filename,
            "analysis": result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        logger.exception("Gemini analysis failed")

        raise HTTPException(
            status_code=502,
            detail=f"AI analysis failed: {str(error)}"
        )

@router.post("/ats-check")
async def ats_check(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid PDF file."
        )

    if not job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty."
        )

    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 5 MB."
        )

    try:
        file_content = await file.read()
        resume_text = extract_text_from_pdf(file_content)

        ats_result = analyze_ats(
            resume_text,
            job_description
        )

        return {
            "message": "ATS check completed successfully!",
            "filename": file.filename,
            "ats_analysis": ats_result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        logger.exception("ATS analysis failed")
        raise HTTPException(
            status_code=500,
            detail="ATS analysis failed. Please try again."
        )

@router.post("/learning-roadmap")
async def learning_roadmap(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid PDF file."
        )

    if not job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty."
        )

    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 5 MB."
        )

    try:
        file_content = await file.read()
        resume_text = extract_text_from_pdf(file_content)

        ats_result = analyze_ats(
            resume_text,
            job_description
        )

        roadmap = await run_in_threadpool(
            generate_roadmap,
            ats_result["missing_keywords"],
            resume_text,
            job_description
        )

        return {
            "message": "Learning roadmap generated successfully!",
            "filename": file.filename,
            "learning_roadmap": roadmap
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        logger.exception("Learning roadmap generation failed")
        raise HTTPException(
            status_code=502,
            detail="Could not generate learning roadmap. Please try again."
        )

@router.post("/improve-resume")
async def improve_resume_endpoint(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):
    try:
        if file.content_type != "application/pdf":
            raise HTTPException(
                status_code=400,
                detail="Please upload a PDF file."
            )

        if not job_description.strip():
            raise HTTPException(
                status_code=400,
                detail="Job description is required."
            )

        file_content = await file.read()

        if len(file_content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="File size must not exceed 5 MB."
            )

        resume_text = extract_text_from_pdf(file_content)

        improvements = await run_in_threadpool(
            improve_resume,
            resume_text,
            job_description
        )

        return {
            "message": "Resume improvement suggestions generated successfully!",
            "filename": file.filename,
            "resume_improvements": improvements
        }

    except HTTPException:
        raise

    except Exception as error:
        logger.exception("Resume improvement failed")
        raise HTTPException(
            status_code=500,
            detail=f"Resume improvement failed: {str(error)}"
        )


@router.post("/generate-report")
async def generate_report_endpoint(
    report_data: dict = Body(...)
):
    try:
        analysis = report_data.get("analysis", {})
        ats_analysis = report_data.get("ats_analysis", {})
        roadmap = report_data.get("learning_roadmap", {})
        improvements = report_data.get("resume_improvements", {})
        filename = report_data.get("filename", "Resume.pdf")

        if not all([
            isinstance(analysis, dict),
            isinstance(ats_analysis, dict),
            isinstance(roadmap, dict),
            isinstance(improvements, dict)
        ]):
            raise HTTPException(
                status_code=400,
                detail="Invalid report data."
            )

        pdf_buffer = generate_pdf_report(
            filename,
            analysis,
            ats_analysis,
            roadmap,
            improvements
        )

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="AI_Resume_Analysis_Report.pdf"'
            }
        )

    except HTTPException:
        raise

    except Exception as error:
        logger.exception("PDF report generation failed")
        raise HTTPException(
            status_code=500,
            detail=f"PDF report generation failed: {str(error)}"
        )
