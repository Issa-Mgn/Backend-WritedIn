import { callProvider, getProviderOrder, getProviderStatus } from './aiProviderService.js';
import { buildGenerationPrompt } from '../utils/promptBuilder.js';
import { enforceGenerationOptions } from '../utils/postProcessor.js';
import { buildFallbackPost } from '../utils/fallbackPost.js';

export const getAiStatus = () => ({
  providers: getProviderStatus(),
});

export const generatePost = async (inputText, options) => {
  const prompt = buildGenerationPrompt({ text: inputText, options });
  const errors = [];

  for (const providerKey of getProviderOrder()) {
    try {
      const result = await callProvider(providerKey, prompt);
      const post = enforceGenerationOptions(result.text, options);

      return {
        success: true,
        post,
        text: post,
        provider: result.provider,
        providerName: result.providerName,
        model: result.model,
        attempts: errors,
      };
    } catch (error) {
      errors.push({
        provider: providerKey,
        message: error.message,
      });
      console.warn(`Provider ${providerKey} failed:`, error.message);
    }
  }

  console.warn('Tous les providers IA ont échoué. Utilisation du fallback local.');
  const fallbackText = buildFallbackPost(inputText, options);
  const post = enforceGenerationOptions(fallbackText, options);

  return {
    success: true,
    post,
    text: post,
    provider: 'fallback',
    providerName: 'Système de secours (Local)',
    model: 'Rule-based local generator',
    attempts: errors,
  };
};
