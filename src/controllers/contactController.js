import { syncBrevoContact } from '../services/brevoContactService.js';

export const syncCurrentUserToBrevo = async (req, res) => {
  try {
    const result = await syncBrevoContact({
      email: req.authUser.email,
      displayName: req.authUser.name,
      uid: req.authUser.uid,
      marketingOptIn: req.body?.marketingOptIn === true,
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Brevo contact sync failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Impossible de synchroniser le contact Brevo.',
    });
  }
};
