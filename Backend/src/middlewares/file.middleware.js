const multer = require("multer")

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB (matches frontend text)
    },
    fileFilter: (req, file, cb) => {
        const allowedMimes = new Set([
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ])

        const isAllowed =
            allowedMimes.has(file.mimetype) ||
            file.originalname?.toLowerCase().endsWith(".pdf") ||
            file.originalname?.toLowerCase().endsWith(".docx")

        if (!isAllowed) {
            return cb(new Error("Invalid file type. Upload a PDF or DOCX resume."))
        }

        cb(null, true)
    },
})

module.exports = upload
