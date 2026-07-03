const assert = require("node:assert/strict")
const path = require("node:path")
const test = require("node:test")

const controllerPath = path.resolve(__dirname, "../src/controllers/auth.controller.js")
const userModelPath = path.resolve(__dirname, "../src/models/user.model.js")
const blacklistModelPath = path.resolve(__dirname, "../src/models/blacklist.model.js")

function loadAuthControllerWithStubs(userModelStub = {}) {
    delete require.cache[controllerPath]
    require.cache[userModelPath] = {
        id: userModelPath,
        filename: userModelPath,
        loaded: true,
        exports: {
            findOne: async () => {
                throw new Error("userModel.findOne should not be called")
            },
            create: async () => {
                throw new Error("userModel.create should not be called")
            },
            findById: async () => null,
            ...userModelStub,
        },
    }
    require.cache[blacklistModelPath] = {
        id: blacklistModelPath,
        filename: blacklistModelPath,
        loaded: true,
        exports: {
            create: async () => ({}),
        },
    }

    return require(controllerPath)
}

function createMockResponse() {
    return {
        statusCode: 200,
        body: undefined,
        cookies: [],
        clearedCookies: [],
        status(code) {
            this.statusCode = code
            return this
        },
        json(payload) {
            this.body = payload
            return this
        },
        cookie(name, value, options) {
            this.cookies.push({ name, value, options })
            return this
        },
        clearCookie(name, options) {
            this.clearedCookies.push({ name, options })
            return this
        },
    }
}

test.afterEach(() => {
    delete require.cache[controllerPath]
    delete require.cache[userModelPath]
    delete require.cache[blacklistModelPath]
})

test("register rejects non-string request fields before querying users", async () => {
    const { registerUserController } = loadAuthControllerWithStubs()
    const res = createMockResponse()

    await registerUserController({
        body: {
            username: "candidate",
            email: { $ne: null },
            password: "password123",
        },
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(res.body.message, "Please provide username, email and password as text values")
})

test("login rejects non-string credentials before querying users", async () => {
    const { loginUserController } = loadAuthControllerWithStubs()
    const res = createMockResponse()

    await loginUserController({
        body: {
            email: { $ne: null },
            password: "password123",
        },
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(res.body.message, "Please provide email and password as text values")
})
