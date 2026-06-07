import { syncResendContact } from '../services/resendContactService.js';

export const syncCurrentUserToResend = async (req, res) => {
  try {
    const result = await syncResendContact({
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
    console.error('Resend contact sync failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Impossible de synchroniser le contact Resend.',
    });
  }
};
