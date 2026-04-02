import express from "express"
import { createChat, chatList, chatListMembers, addMember, getMessages, sendMessage } from "../controllers/chatController.js"
import { authenticate } from "../middleware/authMiddleware.js"
import { validate } from "../middleware/validationMiddleware.js"
import { z } from "zod"

const router = express.Router()

const createChatSchema = z.object({
    name: z.string().trim().min(2).max(150),
    type: z.enum(["private", "public"])
})

const addChatMemberSchema = z.object({
    userId: z.number(),
    chatId: z.number(),
    role: z.enum(["member", "admin"])
})

router.get("/list", authenticate, chatList)
router.post("/list/members", authenticate, chatListMembers)
router.post("/create-chat", validate(createChatSchema), authenticate, createChat)
router.post("/add-member", validate(addChatMemberSchema), authenticate, addMember)
router.get("/get-messages/:chatId", getMessages)
router.post("/send-message", authenticate, sendMessage)

export default router