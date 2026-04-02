import db from "../config/db.js"

export const chatList = async (req, res) => {
    const userId = req.user ? req.user.id : null

    const [result] = await db.query(
        "SELECT chats.id, chats.name, chats.type, chats.created_by, cm.user_id, cm.role, cm.joined_at FROM chat_members cm JOIN chats ON chats.id = cm.chat_id WHERE cm.user_id = ? ORDER BY chats.updated_at DESC",
        [userId]
    )

    res.json({message: "list retrived", result})
}

export const chatListMembers = async (req, res) => {
    const userId = req.user ? req.user.id : null
    const chatId = (req.body && req.body.chatId) || req.query.chatId

    const [result] = await db.query(
        "SELECT cm.*, u.name FROM chat_members cm JOIN users u ON cm.user_id = u.id WHERE cm.chat_id = ? ORDER BY cm.joined_at DESC",
        [chatId]
    )

    res.json({message: "list retrived", result})
}

export const createChat = async (req, res) => {
    const {name, type} = req.body
    const userId = req.user.id
    
    const [result] = await db.query(
        "INSERT INTO chats (type, name, created_by) VALUES (?, ?, ?)",
        [type, name, userId]
    )

    await db.query(
        "INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)",
        [result.insertId, userId, "admin"]
    )

    res.json({message: "chat created", id: result.insertId})
}

export const addMember = async (req, res) => {
    const {chatId, userId, role} = req.body
    const currentUserId = req.user.id

    const [isAccess] = await db.query(
        "SELECT * FROM chat_members WHERE user_id = ? AND role = 'admin'",
        [currentUserId]
    )

    if (!isAccess[0]) {
        return res.status(400).json({
            message: "No access"
        })
    }

    const [userExists] = await db.query(
        "SELECT * FROM users WHERE id = ?",
        [userId]
    )

    if (!userExists[0]) {
        return res.status(400).json({
            message: "No user exists"
        })
    }

    await db.query(
        "INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)",
        [chatId, userId, role]
    )
    res.json({message: "Member added"})
}

export const getMessages = async (req, res) => {
    const {chatId} = req.params

    const [result] = await db.query(
        "SELECT m.*, u.name FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.chat_id = ? ORDER BY m.created_at ASC",
        [chatId]
    )
    res.json({message: "Messages retrived", result: result})
}

export const sendMessage = async (req, res) => {
    const {chat_id, sender_id, content} = req.body

    await db.query(
        "INSERT INTO messages (chat_id, sender_id, content) VALUES (?, ?, ?)",
        [chat_id, sender_id, content]
    )
    res.json({message: "Message sent"})
}