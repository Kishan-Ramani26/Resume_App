const assert = require("node:assert/strict")
const path = require("node:path")
const test = require("node:test")

const databasePath = path.resolve(__dirname, "../src/config/database.js")
const mongoosePath = require.resolve("mongoose")

function loadDatabaseWithMongooseStub(connect) {
    delete require.cache[databasePath]
    require.cache[mongoosePath] = {
        id: mongoosePath,
        filename: mongoosePath,
        loaded: true,
        exports: { connect },
    }

    return require(databasePath)
}

test.afterEach(() => {
    delete require.cache[databasePath]
    delete require.cache[mongoosePath]
    delete process.env.MONGO_URI
    delete process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS
})

test("connectToDB uses a bounded MongoDB server selection timeout", async () => {
    process.env.MONGO_URI = "mongodb://localhost:27017/interview-ai-test"
    let receivedOptions
    const connectToDB = loadDatabaseWithMongooseStub(async (uri, options) => {
        receivedOptions = options
        assert.equal(uri, process.env.MONGO_URI)
    })

    await connectToDB()

    assert.equal(receivedOptions.serverSelectionTimeoutMS, 10000)
})

test("connectToDB honors configured MongoDB server selection timeout", async () => {
    process.env.MONGO_URI = "mongodb://localhost:27017/interview-ai-test"
    process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS = "2500"
    let receivedOptions
    const connectToDB = loadDatabaseWithMongooseStub(async (uri, options) => {
        receivedOptions = options
    })

    await connectToDB()

    assert.equal(receivedOptions.serverSelectionTimeoutMS, 2500)
})

test("connectToDB rejects when the MongoDB connection attempt exceeds the configured timeout", { timeout: 300 }, async () => {
    process.env.MONGO_URI = "mongodb://localhost:27017/interview-ai-test"
    process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS = "20"
    const connectToDB = loadDatabaseWithMongooseStub(() => new Promise(() => {}))

    await assert.rejects(connectToDB(), /MongoDB connection timed out after 20ms/)
})
