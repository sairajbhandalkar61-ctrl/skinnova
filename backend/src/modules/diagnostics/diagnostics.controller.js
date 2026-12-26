/**
 * SKINNOVA - Diagnostics Controller
 */
const fs = require('fs');
const path = require('path');
const config = require('../../config');
const diagnosticsService = require('./diagnostics.service');

async function analyzeScan(req, res, next) {
  try {
    const patientId = req.user ? req.user.id : 'p0000000-0000-0000-0000-000000000001';
    const fitzpatrickType = req.body.fitzpatrick_type || (req.user ? req.user.fitzpatrick_type : 'IV') || 'IV';
    const previousSessionId = req.body.previous_session_id || null;

    let imageUrl = req.body.image_url || null;
    let imagePath = null;

    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
      imagePath = req.file.path;
    } else if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('data:image')) {
      try {
        const matches = imageUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
        if (matches) {
          const rawExt = matches[1].toLowerCase();
          const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
          const filename = `scan_b64_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
          const savePath = path.join(config.uploadDir, filename);
          const buffer = Buffer.from(matches[2], 'base64');
          fs.writeFileSync(savePath, buffer);
          imageUrl = `/uploads/${filename}`;
          imagePath = savePath;
        }
      } catch (decodeErr) {
        console.warn('Base64 image buffer write error:', decodeErr.message);
      }
    }

    if (!imageUrl) {
      imageUrl = '/uploads/clinical_scan_default.jpg';
    }

    const report = await diagnosticsService.analyzeSkinImage({
      imagePath,
      imageUrl,
      patientId,
      fitzpatrickType,
      previousSessionId
    });

    res.status(200).json({
      success: true,
      message: 'Clinical image analysis completed with dual-model consensus verification.',
      data: report
    });
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const patientId = req.user ? req.user.id : req.params.patientId;
    const history = await diagnosticsService.getDiagnosticHistory(patientId);

    res.status(200).json({
      success: true,
      data: history
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  analyzeScan,
  getHistory
};
