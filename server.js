const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// Hugging Face Static Space එක සඳහා CORS සැකසුම
const io = new Server(server, {
    cors: {
        origin: "*", // ඕනෑම ප්ලැට්ෆෝම් එකකින් කනෙක්ෂන් එක එන්න ඉඩ දෙන්න
        methods: ["GET", "POST"]
    }
});

const SECRET_PIN = "R7X9Z"; 
const OWNER_PASSWORD = "rasiya"; 

let rooms = {
    "lobby": { name: "Gaming Lobby", users: [] }
};

io.on('connection', (socket) => {
    socket.on('verify-pin', (enteredPin) => {
        socket.emit('pin-verified', enteredPin === SECRET_PIN);
        if(enteredPin === SECRET_PIN) socket.emit('update-rooms', rooms);
    });

    socket.on('join-voice', (roomId) => {
        if (!rooms[roomId]) return;
        socket.join(roomId);
        socket.emit('joined-success', rooms[roomId].name);
        socket.to(roomId).emit('user-joined', socket.id);
    });

    // WebRTC Signaling (මේ ටික හරියටම තියෙන්න ඕනේ)
    socket.on('offer', (data) => socket.to(data.to).emit('offer', { offer: data.offer, from: socket.id }));
    socket.on('answer', (data) => socket.to(data.to).emit('answer', { answer: data.answer, from: socket.id }));
    socket.on('candidate', (data) => socket.to(data.to).emit('candidate', { candidate: data.candidate, from: socket.id }));

    socket.on('create-custom-room', (roomName) => {
        const id = 'room_' + Date.now();
        rooms[id] = { name: roomName, users: [] };
        io.emit('update-rooms', rooms);
    });

    socket.on('disconnect', () => io.emit('update-rooms', rooms));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});