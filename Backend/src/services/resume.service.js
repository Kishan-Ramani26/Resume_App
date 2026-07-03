const { PDFParse } = require("pdf-parse")
const mammoth = require("mammoth")

const PDF_MIME_TYPES = new Set([
    "application/pdf"
])

const DOCX_MIME_TYPES = new Set([
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
])

function isPdfFile(file) {
    const fileName = file?.originalname?.toLowerCase() || ""
    return PDF_MIME_TYPES.has(file?.mimetype) || fileName.endsWith(".pdf")
}

function isDocxFile(file) {
    const fileName = file?.originalname?.toLowerCase() || ""
    return DOCX_MIME_TYPES.has(file?.mimetype) || fileName.endsWith(".docx")
}

async function extractResumeText(file) {
    if (!file?.buffer) {
        throw new Error("Resume file is missing.")
    }

    if (isPdfFile(file)) {
        const parser = new PDFParse({ data: file.buffer })

        try {
            const result = await parser.getText()
            return result.text?.trim() || ""
        } finally {
            await parser.destroy()
        }
    }

    if (isDocxFile(file)) {
        const result = await mammoth.extractRawText({ buffer: file.buffer })
        return result.value?.trim() || ""
    }

    throw new Error("Invalid file type. Upload a PDF or DOCX resume.")
}

module.exports = { extractResumeText }