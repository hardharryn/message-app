// server.js
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Open to all origins for quick demo; lock this down in production
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// Serve the static UI
app.use(express.static(path.join(__dirname, 'public')));

// In-memory tracking of users (socket.id -> name)
const users = new Map();

// Minimal HTML escape to avoid XSS in broadcasted strings
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

io.on('connection', (socket) => {
  // Client sends chosen display name
  socket.on('join', (rawName) => {
    const name = escapeHtml(rawName?.trim() || 'Anonymous');
    users.set(socket.id, name);

    // Notify others & update user list
    socket.broadcast.emit('system', `${name} joined the chat`);
    io.emit('userlist', Array.from(users.values()));
  });

  // Client sends a text message
  socket.on('message', (rawText) => {
    const name = users.get(socket.id) || 'Anonymous';
    const text = escapeHtml(String(rawText ?? '').trim());
    if (!text) return;

    io.emit('message', {
      name,
      text,
      time: new Date().toISOString()
    });
  });

  socket.on('disconnect', () => {
    const name = users.get(socket.id);
    if (name) {
      users.delete(socket.id);
      socket.broadcast.emit('system', `${name} left the chat`);
      io.emit('userlist', Array.from(users.values()));
    }
  });
});

server.listen(PORT, () => {
  console.log(`✅ Chat server running at http://localhost:${PORT}`);
});