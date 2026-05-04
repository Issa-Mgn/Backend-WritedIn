import { env } from '../config/env.js';

const PROVIDER_ORDER = ['groq', 'mistral', 'openrouter'];

const providerDisplayNames = {
  groq: 'Groq',
  mistral: 'Mistral AI',
  openrouter: 'OpenRouter',
};

const buildHeaders = (providerKey) => {
  const provider = env.ai.providers[providerKey];
  const headers = {
    Authorization: `Bearer ${provider.apiKey}`,
    'Content-Type': 'application/json',
  };

  if (providerKey === 'openrouter') {
    if (provider.siteUrl) headers['HTTP-Referer'] = provider.siteUrl;
    headers['X-Title'] = env.appName;
  }

  return headers;
};

const buildPayload = (providerKey, prompt) => {
  const provider = env.ai.providers[providerKey];
  const payload = {
    model: provider.model,
    messages: [
      {
        role: 'system',
        content: 'Tu es WritedIn, un assistant expert en rédaction de publications LinkedIn.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    temperature: 0.75,
  };

  if (providerKey === 'groq') {
    payload.max_completion_tokens = env.ai.maxOutputTokens;
  } else {
    payload.max_tokens = env.ai.maxOutputTokens;
  }

  return payload;
};

const readProviderResponse = (providerKey, data) => {
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content !== 'string' || !content.trim()) {
    throw new Error(`${providerDisplayNames[providerKey]} a renvoyé une réponse vide.`);
  }

  return content.trim();
};

export const getProviderStatus = () => PROVIDER_ORDER.map((key) => ({
  key,
  name: providerDisplayNames[key],
  configured: Boolean(env.ai.providers[key].apiKey),
  model: env.ai.providers[key].model,
}));

export const callProvider = async (providerKey, prompt) => {
  const provider = env.ai.providers[providerKey];

  if (!provider?.apiKey) {
    throw new Error(`${providerDisplayNames[providerKey]} n'est pas configuré.`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.ai.timeoutMs);

  try {
    const response = await fetch(provider.endpoint, {
      method: 'POST',
      headers: buildHeaders(providerKey),
      body: JSON.stringify(buildPayload(providerKey, prompt)),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = data?.error?.message || data?.message || response.statusText || 'Erreur API IA';
      throw new Error(`${providerDisplayNames[providerKey]} ${response.status}: ${message}`);
    }

    return {
      provider: providerKey,
      providerName: providerDisplayNames[providerKey],
      model: provider.model,
      text: readProviderResponse(providerKey, data),
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`${providerDisplayNames[providerKey]} timeout après ${env.ai.timeoutMs} ms.`);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export const getProviderOrder = () => PROVIDER_ORDER;
