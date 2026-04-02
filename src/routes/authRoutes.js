import express from "express"
import { validate } from "../middleware/validationMiddleware.js"
import { authenticate } from "../middleware/authMiddleware.js"
import { register, login, findById } from "../controllers/authController.js";
import { z } from "zod";

const router = express.Router()

const registerSchema = z.object({
    name: z.string().trim().min(2, "Name too short").max(100, "Name too long"),
    email: z.string().trim().toLowerCase().email("Invalid email").max(250, "Email too long"),
    password: z.string().min(6, "Password must be atleast 6 digits").max(250)
})

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email("Invalid email").max(250),
    password: z.string().min(6).max(250)
})

router.use("/register", validate(registerSchema), register)
router.use("/login", validate(loginSchema), login)

router.use("/me", authenticate, findById)

export default router