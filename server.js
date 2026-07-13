const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Hugging Face එකෙන් එන කනෙක්ෂන් වලට ඉඩ දීම (CORS Bypass)
const io = new Server(server, {
    cors: {
        origin: [
            "https://rasindu20-rasiya-voice-chat.static.hf.space",
            "https://rasindu20-rasiya-voice-chat.hf.space"
        ],
        methods: ["GET", "POST"],
        credentials: true
    }
});

app.use(express.static(path.join(__dirname, 'public')));

// රහස් කෝඩ් එක (අකුරු සහ ඉලක්කම් 5)
const SECRET_PIN = "R7X9Z"; 
const OWNER_PASSWORD = "rasiya"; 

let rooms = {
    "lobby": { name: "Gaming Lobby", users: [] }
};

io.on('connection', (socket) => {
    // PIN එක නිවැරදිද කියා පරික්ෂා කිරීම
    socket.on('verify-pin', (enteredPin) => {
        if (enteredPin === SECRET_PIN) {
            socket.emit('pin-verified', true);
            socket.emit('update-rooms', rooms);
        } else {
            socket.emit('pin-verified', false);
        }
    });

    socket.on('join-voice', (roomId) => {
        if (!rooms[roomId]) return;

        Object.keys(rooms).forEach(id => {
            rooms[id].users = rooms[id].users.filter(u => u !== socket.id);
        });

        rooms[roomId].users.push(socket.id);
        socket.join(roomId);
        socket.currentRoom = roomId;

        socket.emit('joined-success', rooms[roomId].name);
        io.emit('update-rooms', rooms);
        socket.to(roomId).emit('user-joined', socket.id);
    });

    socket.on('offer', (data) => { io.to(data.to).emit('offer', { offer: data.offer, from: socket.id }); });
    socket.on('answer', (data) => { io.to(data.to).emit('answer', { answer: data.answer, from: socket.id }); });
    socket.on('candidate', (data) => { io.to(data.to).emit('candidate', { candidate: data.candidate, from: socket.id }); });

    socket.on('create-custom-room', (roomName) => {
        const id = 'room_' + Date.now();
        rooms[id] = { name: roomName, users: [] };
        io.emit('update-rooms', rooms);
        socket.emit('room-created-success', id);
    });

    socket.on('delete-room-request', ({ roomId, ownerPass }) => {
        if (ownerPass === OWNER_PASSWORD) {
            if (roomId === "lobby") return socket.emit('error-msg', "Gaming Lobby එක මකන්න බෑ!");
            delete rooms[roomId];
            io.emit('update-rooms', rooms);
        } else {
            socket.emit('error-msg', "වැරදි Password එකක්!");
        }
    });

    socket.on('disconnect', () => {
        Object.keys(rooms).forEach(id => {
            rooms[id].users = rooms[id].users.filter(u => u !== socket.id);
        });
        io.emit('update-rooms', rooms);
    });
});

const PORT = process.env.PORT || 3000; // Host කරද්දී ඔටෝ පෝට් එක ගන්න
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});