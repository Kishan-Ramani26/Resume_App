const mongoose = require("mongoose")

function getServerSelectionTimeoutMS() {
    const configuredTimeout = Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS)

    if (Number.isFinite(configuredTimeout) && configuredTimeout > 0) {
        return configuredTimeout
    }

    return 10000
}

async function connectToDB() {

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not configured.")
    }

    const serverSelectionTimeoutMS = getServerSelectionTimeoutMS()
    let timeoutId

    const connectionPromise = mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS,
    })

    connectionPromise.catch(() => {})

    try {
        await Promise.race([
            connectionPromise,
            new Promise((resolve, reject) => {
                timeoutId = setTimeout(() => {
                    reject(new Error(`MongoDB connection timed out after ${serverSelectionTimeoutMS}ms.`))
                }, serverSelectionTimeoutMS)
            }),
        ])
    } finally {
        clearTimeout(timeoutId)
    }

    console.log("Connected to Database")
}

module.exports = connectToDB
