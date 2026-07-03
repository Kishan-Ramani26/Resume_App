const mongoose = require("mongoose")
const interviewReportModel = require("../models/interviewReport.model")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const { extractResumeText } = require("../services/resume.service")

function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id)
}

function isProvidedNonString(value) {
    return value !== undefined && typeof value !== "string"
}

/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {
    try {
        const { selfDescription = "", jobDescription = "" } = req.body || {}

        if (isProvidedNonString(jobDescription)) {
            return res.status(400).json({
                message: "Please provide job description as a text value."
            })
        }

        if (isProvidedNonString(selfDescription)) {
            return res.status(400).json({
                message: "Please provide self description as a text value."
            })
        }

        const normalizedSelfDescription = selfDescription.trim()
        const normalizedJobDescription = jobDescription.trim()

        if (!normalizedJobDescription) {
            return res.status(400).json({
                message: "Please provide a job description."
            })
        }

        if (!req.file?.buffer && !normalizedSelfDescription) {
            return res.status(400).json({
                message: "Please provide either a resume file or a self description."
            })
        }

        let resumeContent = ""

        if (req.file?.buffer) {
            try {
                resumeContent = await extractResumeText(req.file)
            } catch (parseErr) {
                console.error("generateInterViewReportController resume parse error:", parseErr)

                if (parseErr.message === "Invalid file type. Upload a PDF or DOCX resume.") {
                    return res.status(400).json({
                        message: parseErr.message
                    })
                }

                if (parseErr.message === "Resume file is missing.") {
                    return res.status(400).json({
                        message: parseErr.message
                    })
                }

                return res.status(500).json({
                    message: "Failed to read resume file.",
                    error: parseErr?.message
                })
            }
        }

        let interViewReportByAi

        try {
            interViewReportByAi = await generateInterviewReport({
                resume: resumeContent,
                selfDescription: normalizedSelfDescription,
                jobDescription: normalizedJobDescription
            })
        } catch (aiErr) {
            console.error("generateInterViewReportController AI error:", aiErr)
            return res.status(500).json({
                message: "Failed to generate interview report.",
                error: aiErr?.message
            })
        }

        let interviewReport

        try {
            interviewReport = await interviewReportModel.create({
                user: req.user.id,
                resume: resumeContent,
                selfDescription: normalizedSelfDescription,
                jobDescription: normalizedJobDescription,
                ...interViewReportByAi
            })
        } catch (dbErr) {
            console.error("generateInterViewReportController database error:", dbErr)
            return res.status(500).json({
                message: "Failed to save interview report.",
                error: dbErr?.message
            })
        }

        res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        })

    } catch (err) {
        console.error("generateInterViewReportController error:", err)

        return res.status(500).json({
            message: "Failed to process resume upload.",
            error: err?.message
        })
    }

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    if (!isValidObjectId(interviewId)) {
        return res.status(400).json({
            message: "Invalid interview report id."
        })
    }

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    if (!isValidObjectId(interviewReportId)) {
        return res.status(400).json({
            message: "Invalid interview report id."
        })
    }

    const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}

module.exports = { generateInterViewReportController, getInterviewReportByIdController, getAllInterviewReportsController, generateResumePdfController }
