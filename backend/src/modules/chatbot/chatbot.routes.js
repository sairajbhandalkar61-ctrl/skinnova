/**
 * SKINNOVA - Chatbot Routes
 */
const express = require('express');
const router = express.Router();
const chatbotController = require('./chatbot.controller');
const { rateLimiter } = require('../../middlewares/rateLimiter.middleware');

router.post('/message', rateLimiter({ maxRequests: 30, windowMs: 60000 }), chatbotController.askChatbot);
router.post('/check-conflicts', chatbotController.validateConflicts);

module.exports = router;
