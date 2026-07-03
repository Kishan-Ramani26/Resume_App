const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")



async function authUser(req, res, next) {

    const token = req.cookies?.token

    if (!token) {
        return res.status(401).json({
            message: "Token not provided."
        })
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "JWT_SECRET is not configured."
        })
    }

    try {
        const isTokenBlacklisted = await tokenBlacklistModel.findOne({
            token
        })

        if (isTokenBlacklisted) {
            return res.status(401).json({
                message: "token is invalid"
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        if (!decoded?.id) {
            return res.status(401).json({
                message: "Invalid token."
            })
        }

        req.user = decoded

        next()

    } catch (err) {

        console.error("authUser middleware error:", err)

        return res.status(401).json({
            message: "Invalid token."
        })
    }

}


module.exports = { authUser }
