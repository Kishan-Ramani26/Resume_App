const express = require("express")
const multer = require("multer")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({
                message: "Resume file must be 5MB or smaller."
            })
        }

        return res.status(400).json({
            message: err.message
        })
    }

    if (err?.message === "Invalid file type. Upload a PDF or DOCX resume.") {
        return res.status(400).json({
            message: err.message
        })
    }

    console.error("Unhandled backend error:", err)

    return res.status(err?.status || 500).json({
        message: err?.message || "Internal server error"
    })
})



module.exports = app