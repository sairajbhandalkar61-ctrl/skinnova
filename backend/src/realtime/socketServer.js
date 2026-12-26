/**
 * SKINNOVA - WebRTC Signaling & Real-Time Clinical Collaboration Server
 * Handles SDP Offer/Answer exchange, ICE candidates, Remote 4K Freeze Frame, and Live Grad-CAM overlay.
 */
const { Server } = require('socket.io');

function initSocketServer(httpServer, corsOrigin = '*') {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true
    },
    path: '/webrtc-socket/'
  });

  // Track active rooms and connected clinical participants
  const rooms = new Map(); // roomId -> Set of socket IDs

  io.on('connection', (socket) => {
    console.log(`🔌 [WebRTC Socket] Client connected: ${socket.id}`);

    // Join Telehealth Room
    socket.on('join-room', ({ roomId, userId, role }) => {
      socket.join(roomId);
      socket.roomId = roomId;
      socket.userId = userId;
      socket.role = role;

      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Set());
      }
      rooms.get(roomId).add(socket.id);

      const peersInRoom = Array.from(rooms.get(roomId)).filter(id => id !== socket.id);
      console.log(`🏥 [WebRTC Room] ${role} (${userId}) joined room: ${roomId}. Active peers: ${peersInRoom.length}`);

      // Notify peer that a new participant joined
      socket.to(roomId).emit('peer-joined', {
        socketId: socket.id,
        userId,
        role
      });

      // Send list of existing peers to the joining socket
      socket.emit('existing-peers', {
        peers: peersInRoom
      });
    });

    // 1. WebRTC SDP Offer Exchange
    socket.on('offer', ({ targetSocketId, sdp }) => {
      io.to(targetSocketId).emit('offer', {
        senderSocketId: socket.id,
        sdp
      });
    });

    // 2. WebRTC SDP Answer Exchange
    socket.on('answer', ({ targetSocketId, sdp }) => {
      io.to(targetSocketId).emit('answer', {
        senderSocketId: socket.id,
        sdp
      });
    });

    // 3. ICE Candidate Routing
    socket.on('ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('ice-candidate', {
        senderSocketId: socket.id,
        candidate
      });
    });

    // 4. Clinical Feature: Doctor Triggers 4K Remote Freeze Frame
    socket.on('trigger-4k-freeze', ({ roomId }) => {
      console.log(`📸 [Clinical Telehealth] Doctor triggered 4K Freeze Frame in room ${roomId}`);
      socket.to(roomId).emit('capture-freeze-frame', {
        requestedBy: socket.userId,
        timestamp: Date.now()
      });
    });

    // 5. Clinical Feature: Live Grad-CAM Heatmap Toggle
    socket.on('toggle-gradcam-overlay', ({ roomId, enabled, coordinates }) => {
      socket.to(roomId).emit('gradcam-state-changed', {
        enabled,
        coordinates,
        toggledBy: socket.role
      });
    });

    // 6. In-Call Clinical Chat & Notes
    socket.on('send-telehealth-message', ({ roomId, message }) => {
      io.to(roomId).emit('receive-telehealth-message', {
        senderId: socket.userId,
        senderRole: socket.role,
        message,
        timestamp: new Date().toISOString()
      });
    });

    // Disconnect handling
    socket.on('disconnect', () => {
      console.log(`❌ [WebRTC Socket] Client disconnected: ${socket.id}`);
      if (socket.roomId && rooms.has(socket.roomId)) {
        rooms.get(socket.roomId).delete(socket.id);
        if (rooms.get(socket.roomId).size === 0) {
          rooms.delete(socket.roomId);
        }
        socket.to(socket.roomId).emit('peer-left', {
          socketId: socket.id,
          userId: socket.userId
        });
      }
    });
  });

  return io;
}

module.exports = {
  initSocketServer
};
