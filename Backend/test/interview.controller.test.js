const assert = require("node:assert/strict")
const path = require("node:path")
const test = require("node:test")

const controllerPath = path.resolve(__dirname, "../src/controllers/interview.controller.js")
const interviewReportModelPath = path.resolve(__dirname, "../src/models/interviewReport.model.js")
const aiServicePath = path.resolve(__dirname, "../src/services/ai.service.js")
const resumeServicePath = path.resolve(__dirname, "../src/services/resume.service.js")

function loadInterviewControllerWithStubs() {
    delete require.cache[controllerPath]
    require.cache[interviewReportModelPath] = {
        id: interviewReportModelPath,
        filename: interviewReportModelPath,
        loaded: true,
        exports: {
            create: async () => {
                throw new Error("interviewReportModel.create should not be called")
            },
            findOne: async () => null,
            find: () => ({
                sort: () => ({
                    select: async () => [],
                }),
            }),
        },
    }
    require.cache[aiServicePath] = {
        id: aiServicePath,
        filename: aiServicePath,
        loaded: true,
        exports: {
            generateInterviewReport: async () => {
                throw new Error("generateInterviewReport should not be called")
            },
            generateResumePdf: async () => Buffer.from("pdf"),
        },
    }
    require.cache[resumeServicePath] = {
        id: resumeServicePath,
        filename: resumeServicePath,
        loaded: true,
        exports: {
            extractResumeText: async () => "",
        },
    }

    return require(controllerPath)
}

function createMockResponse() {
    return {
        statusCode: 200,
        body: undefined,
        headers: {},
        status(code) {
            this.statusCode = code
            return this
        },
        json(payload) {
            this.body = payload
            return this
        },
        set(nameOrHeaders, value) {
            if (typeof nameOrHeaders === "string") {
                this.headers[nameOrHeaders.toLowerCase()] = value
            } else {
                Object.assign(this.headers, nameOrHeaders)
            }
            return this
        },
        send(payload) {
            this.body = payload
            return this
        },
    }
}

test.afterEach(() => {
    delete require.cache[controllerPath]
    delete require.cache[interviewReportModelPath]
    delete require.cache[aiServicePath]
    delete require.cache[resumeServicePath]
})

test("generate interview report rejects non-string job description before AI call", async () => {
    const { generateInterViewReportController } = loadInterviewControllerWithStubs()
    const res = createMockResponse()

    await generateInterViewReportController({
        body: {
            selfDescription: "Node.js backend developer",
            jobDescription: { $ne: null },
        },
        user: { id: "507f1f77bcf86cd799439011" },
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(res.body.message, "Please provide job description as a text value.")
})

test("generate interview report rejects non-string self description before AI call", async () => {
    const { generateInterViewReportController } = loadInterviewControllerWithStubs()
    const res = createMockResponse()

    await generateInterViewReportController({
        body: {
            selfDescription: { $ne: null },
            jobDescription: "Build an Express API",
        },
        user: { id: "507f1f77bcf86cd799439011" },
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(res.body.message, "Please provide self description as a text value.")
})
