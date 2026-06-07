import { broadcastEmailToUsers } from '../services/emailBroadcastService.js';

export const broadcastEmail = async (req, res) => {
  try {
    const result = await broadcastEmailToUsers(req.body || {});

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Email broadcast failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || "Impossible d'envoyer les emails.",
    });
  }
};
