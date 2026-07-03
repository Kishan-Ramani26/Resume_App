const assert = require("node:assert/strict")
const jwt = require("jsonwebtoken")
const path = require("node:path")
const test = require("node:test")

const middlewarePath = path.resolve(__dirname, "../src/middlewares/auth.middleware.js")
const blacklistModelPath = path.resolve(__dirname, "../src/models/blacklist.model.js")

function loadAuthMiddlewareWithStubs(blacklistResult = null) {
    delete require.cache[middlewarePath]
    require.cache[blacklistModelPath] = {
        id: blacklistModelPath,
        filename: blacklistModelPath,
        loaded: true,
        exports: {
            findOne: async () => blacklistResult,
        },
    }

    return require(middlewarePath)
}

function createMockResponse() {
    return {
        statusCode: 200,
        body: undefined,
        status(code) {
            this.statusCode = code
            return this
        },
        json(payload) {
            this.body = payload
            return this
        },
    }
}

test.afterEach(() => {
    delete require.cache[middlewarePath]
    delete require.cache[blacklistModelPath]
    delete process.env.JWT_SECRET
})

test("auth middleware reports missing JWT_SECRET as server configuration error", async () => {
    const { authUser } = loadAuthMiddlewareWithStubs()
    const res = createMockResponse()
    let nextCalled = false

    await authUser({ cookies: { token: "token" } }, res, () => {
        nextCalled = true
    })

    assert.equal(nextCalled, false)
    assert.equal(res.statusCode, 500)
    assert.equal(res.body.message, "JWT_SECRET is not configured.")
})

test("auth middleware rejects signed tokens without a user id", async () => {
    process.env.JWT_SECRET = "test-secret"
    const token = jwt.sign({ username: "candidate" }, process.env.JWT_SECRET)
    const { authUser } = loadAuthMiddlewareWithStubs()
    const res = createMockResponse()
    let nextCalled = false

    await authUser({ cookies: { token } }, res, () => {
        nextCalled = true
    })

    assert.equal(nextCalled, false)
    assert.equal(res.statusCode, 401)
    assert.equal(res.body.message, "Invalid token.")
})
