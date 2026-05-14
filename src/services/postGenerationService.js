import { callProvider, getProviderOrder, getProviderStatus } from './aiProviderService.js';
import { buildGenerationPrompt } from '../utils/promptBuilder.js';
import { enforceGenerationOptions } from '../utils/postProcessor.js';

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

  const error = new Error('Tous les providers IA ont échoué.');
  error.details = errors;
  throw error;
};
