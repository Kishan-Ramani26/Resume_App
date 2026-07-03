const assert = require("node:assert/strict")
const test = require("node:test")

const {
    parseInterviewReportResponse,
    parseResumeHtmlResponse,
    withAiTimeout,
} = require("../src/services/ai.service")

test("parseInterviewReportResponse rejects malformed AI interview report JSON", () => {
    assert.throws(() => {
        parseInterviewReportResponse(JSON.stringify({
            title: "Backend Engineer",
            matchScore: "95",
            technicalQuestions: [],
            behavioralQuestions: [],
            skillGaps: [],
            preparationPlan: [],
        }))
    }, /AI interview report response did not match the expected schema/)
})

test("parseResumeHtmlResponse returns validated HTML from AI JSON", () => {
    const html = parseResumeHtmlResponse(JSON.stringify({
        html: "<main><h1>Candidate</h1></main>",
    }))

    assert.equal(html, "<main><h1>Candidate</h1></main>")
})

test("withAiTimeout rejects when an AI request exceeds the configured timeout", { timeout: 300 }, async () => {
    process.env.GOOGLE_GENAI_TIMEOUT_MS = "20"

    await assert.rejects(
        withAiTimeout(new Promise(() => {}), "interview report"),
        /AI interview report request timed out after 20ms/
    )

    delete process.env.GOOGLE_GENAI_TIMEOUT_MS
})
