/**
 * SKINNOVA - Chatbot Controller
 */
const chatbotService = require('./chatbot.service');

async function askChatbot(req, res, next) {
  try {
    const { message, current_actives, fitzpatrick_type } = req.body;
    if (!message) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'message field is required.'
      });
    }

    const response = await chatbotService.queryChatbot({
      message,
      currentActives: current_actives || [],
      fitzpatrickType: fitzpatrick_type || 'IV'
    });

    res.status(200).json({
      success: true,
      data: response
    });
  } catch (err) {
    next(err);
  }
}

async function validateConflicts(req, res, next) {
  try {
    const { actives } = req.body;
    if (!actives || !Array.isArray(actives)) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'actives array is required.'
      });
    }

    const result = await chatbotService.checkIngredientConflicts(actives);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  askChatbot,
  validateConflicts
};
