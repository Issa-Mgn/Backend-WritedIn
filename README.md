# WritedIn Server

Backend Express pour transformer un texte brut en publication engageante.

Gemini a ete retire. Le backend utilise maintenant un fallback multi-provider:

1. Groq
2. Mistral AI
3. OpenRouter

## Installation

```bash
npm install
npm run dev
```

## Variables d'environnement

Copie `.env.example` vers `.env`, puis ajoute au moins une cle API.

```env
PORT=5000
APP_NAME=WritedIn
CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174,https://writedin.netlify.app

GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant

MISTRAL_API_KEY=your_mistral_api_key_here
MISTRAL_MODEL=mistral-small-latest

OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENROUTER_SITE_URL=https://writedin.netlify.app

AI_TIMEOUT_MS=12000
AI_MAX_OUTPUT_TOKENS=900
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20
```

## Endpoints

### Health

```http
GET http://localhost:5000/api/health
```

### Generate

Les deux routes sont disponibles:

```http
POST http://localhost:5000/generate
POST http://localhost:5000/api/generate
Content-Type: application/json
```

Body Postman:

```json
{
  "text": "j'ai termine mon projet aujourd'hui",
  "options": {
    "useEmojis": true,
    "maxEmojis": 2,
    "lineCount": 6,
    "allowLongPost": false,
    "useHashtags": true
  }
}
```

Response:

```json
{
  "success": true,
  "post": "...",
  "text": "...",
  "provider": "groq",
  "providerName": "Groq",
  "model": "llama-3.1-8b-instant",
  "options": {
    "useEmojis": true,
    "maxEmojis": 2,
    "lineCount": 6,
    "allowLongPost": false,
    "useHashtags": true
  }
}
```

## Options

- `useEmojis`: si `false`, tous les emojis sont interdits.
- `maxEmojis`: limite stricte entre 0 et 10.
- `lineCount`: nombre de lignes souhaite, entre 1 et 30.
- `allowLongPost`: si `false`, le post est limite a 10 lignes max.
- `useHashtags`: si `false`, aucun hashtag n'est autorise.

## Render

Build command:

```bash
npm install
```

Start command:

```bash
npm start
```

Sur Render, configure les variables `.env` dans l'onglet Environment. Sur Netlify, configure:

```env
VITE_API_URL=https://your-render-service.onrender.com
```
