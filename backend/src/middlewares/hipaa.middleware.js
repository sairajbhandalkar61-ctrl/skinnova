/**
 * SKINNOVA - HIPAA / DISHA Compliance & Audit Logging Middleware
 * Enforces immutable audit trails for Protected Health Information (PHI) access.
 */
const db = require('../config/database');

function maskAbhaId(abhaId) {
  if (!abhaId || abhaId.length < 10) return abhaId;
  return abhaId.substring(0, 3) + '****-****-' + abhaId.slice(-4);
}

function auditPhiAccess(actionType, targetTable) {
  return async (req, res, next) => {
    // Record audit event asynchronously after response is sent
    res.on('finish', async () => {
      try {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          const actorId = req.user ? req.user.id : 'unauthenticated-guest';
          const actorRole = req.user ? req.user.role : 'guest';
          const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
          const recordId = req.params.id || req.body.patient_id || req.body.session_id || 'batch';

          const metadata = {
            method: req.method,
            path: req.originalUrl,
            status: res.statusCode,
            timestamp_epoch: Date.now()
          };

          await db.query(
            `INSERT INTO hipaa_audit_trail (event_type, actor_id, actor_role, ip_address, affected_table, record_id, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [actionType, actorId, actorRole, ip, targetTable, recordId, JSON.stringify(metadata)]
          );
        }
      } catch (err) {
        console.error('[HIPAA Audit Logging Warning] Failed to log compliance record:', err.message);
      }
    });

    next();
  };
}

module.exports = {
  auditPhiAccess,
  maskAbhaId
};
