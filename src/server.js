import express from "express"
import http from "http"
import { Server } from "socket.io"
import dotenv from "dotenv"
import cors from "cors"
import authRoutes from "../src/routes/authRoutes.js"
import chatRoutes from "../src/routes/chatRoutes.js"

import socket from "../src/utils/socket.js"

dotenv.config()

const app = express()

const server = http.createServer(app)

const io = new Server(server, {
    cors: {
        origin: "*"
    }
})

socket(io)

app.use(express.json())
app.use(cors({
    origin: "*"
}))
app.set("io", io)

app.use("/api/auth", authRoutes)
app.use("/api/chat", chatRoutes)

server.listen(process.env.PORT, () => {
    console.log("listening on ", process.env.PORT);
})