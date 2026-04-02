import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { findByEmail, createUser } from "../models/userModel.js";
import db from "../config/db.js"

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body

        const user = await findByEmail(email)

        if (user) {
            return res.status(400).json({ message: "User already exists" })
        }

        const hashed = await bcrypt.hash(password, 12)

        const userId = await createUser(name, email, hashed)
        res.json({ message: "registered successfully", userId: userId })
    } catch (err) {
        res.status(500).json(err)
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body

        const user = await findByEmail(email)

        if (!user) {
            return res.status(404).json({ message: "User not exists" })
        }

        const valid = await bcrypt.compare(password, user.password)

        if (!valid) {
            return res.status(401).json({ message: "Password mismatch" })
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_TOKEN,
            { expiresIn: "7d" }
        )
        res.json({ message: "login successfully", token: token, userId: user.id, email: user.email })
    } catch (err) {
        res.status(500).json(err)
    }
}

export const findById = async (req, res) => {
    const userId = req.user.id

    const [result] = await db.query(
        "SELECT * FROM users WHERE id = ? ",
        userId
    )
    const user = result[0]
    res.json({message: "User retrived", user})
}