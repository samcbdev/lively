import jwt from "jsonwebtoken"
import db from "../config/db.js"

const activeUsers = new Map()

const socket = (io) => {
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("No token provided"));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_TOKEN);

            socket.user = decoded; // attach user info
            next();

        } catch (err) {
            console.log(err);
            return next(new Error("Invalid token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        const userId = socket.user?.id

        if (!userId) return

        if(!activeUsers.has(userId)) {
            activeUsers.set(userId, new Set())
        }

        activeUsers.get(userId).add(socket.id)
        console.log("Active users: ", activeUsers);

        // Log all incoming events
        socket.onAny((eventName, ...args) => {
            console.log(`[Socket Server Incoming] ${eventName} from ${socket.id}:`, args);
        });

        socket.on("join_chat", ({chatId}) => {
            socket.join(chatId)
            console.log(`Socket ${socket.id} joined chat ${chatId}`);
        })

        socket.on("typing", ({chatId}) => {
            console.log("typing");
            io.to(userId).emit("user_typing", {
                userId, chatId
            })
        })

        socket.on("stop_typing", ({chatId}) => {
            console.log("typing stopped");
            io.to(userId).emit("user_stop_typing", {
                userId, chatId
            })
        })

        socket.on("send_message", async (data) => {
            console.log("Message:", data);
            const {chatId, text} = data

            const userId = socket.user.id

            await db.query(
                "INSERT INTO messages (chat_id, sender_id, content) values (?, ?, ?)",
                [chatId, userId, text]
            )

            const [result] = await db.query(
            "SELECT * FROM users WHERE id = ?",
            [userId]
            )
            const message = {
                chatId,
                name: result[0].name,
                content: text,
                senderId: userId,
                socketId: socket.id,
                time: new Date()
            }

            io.to(chatId).emit("receive_message", message);
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);

            const userId = socket.user?.id

            if (!userId) return

            const userSockets = activeUsers.get(userId)

            if (userSockets) {
                userSockets.delete(socket.id)

                if (userSockets.size === 0) {
                    activeUsers.delete(userId)
                    console.log(`User ${userId} is now offline`);
                    
                }
            }
        });
    });
}

export default socket