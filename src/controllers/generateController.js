import { generatePost as generateAiPost } from '../services/postGenerationService.js';
import { normalizeGenerationOptions, validateInputText } from '../utils/optionValidator.js';

const mapLegacyPreferencesToOptions = (preferences = {}) => ({
  useEmojis: true,
  maxEmojis: 2,
  lineCount: preferences.professional ? 8 : 6,
  allowLongPost: Boolean(preferences.professional),
  useHashtags: preferences.hashtags !== false,
});

export const generatePost = async (req, res) => {
  const body = req.body || {};
  const rawText = body.text ?? body.idea;
  const validation = validateInputText(rawText);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: validation.error,
    });
  }

  const options = normalizeGenerationOptions(
    body.options || mapLegacyPreferencesToOptions(body.preferences)
  );

  try {
    const result = await generateAiPost(validation.text, options);

    return res.json({
      ...result,
      options,
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      error: 'Service WritedIn temporairement indisponible.',
      details: error.details || [{ message: error.message }],
    });
  }
};
