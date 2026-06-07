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

RESEND_API_KEY=re_xxxxxxxxx
RESEND_FROM_EMAIL=WritedIn <hello@votre-domaine.com>
RESEND_REPLY_TO=support@votre-domaine.com
RESEND_BATCH_SIZE=5
RESEND_AUDIENCE_ID=aud_xxxxxxxxx
# optionnel, si tu veux aussi ranger les contacts dans un segment Resend:
# RESEND_SEGMENT_ID=seg_xxxxxxxxx

ADMIN_EMAIL_TOKEN=une_cle_admin_longue_et_secrete
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
```

## Endpoints

### Tester Resend sans domaine verifie

Pour tester gratuitement avant d'avoir un domaine, utilise l'adresse de test Resend:

```env
RESEND_API_KEY=re_xxxxxxxxx
RESEND_TEST_FROM=WritedIn <onboarding@resend.dev>
RESEND_REPLY_TO=miganissa334@gmail.com
```

Puis lance:

```bash
npm run resend:test
```

Par defaut, le test envoie a `miganissa334@gmail.com`. Pour changer:

```bash
TEST_EMAIL=votre-email@example.com npm run resend:test
```

Important: `onboarding@resend.dev` sert au test et peut etre limite a l'email du compte Resend.
Pour envoyer aux vrais utilisateurs, il faudra un domaine verifie.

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

### Envoyer un email a tous les utilisateurs depuis Resend

Ce flow est fait pour envoyer directement depuis le dashboard Resend:

1. Exporte les contacts Firebase:

```bash
npm run export:contacts
```

Le fichier genere est:

```text
exports/resend-contacts.csv
```

2. Dans Resend, va dans `Audiences` puis importe ce CSV.
3. Va dans `Broadcasts`, cree un nouveau broadcast, puis colle le HTML de:

```text
resend/writedin-broadcast.html
```

4. Envoie d'abord un email de test a ta propre adresse.
5. Quand le rendu est bon, choisis ton audience et envoie.

Important: ton domaine d'envoi doit etre verifie dans Resend avant l'envoi production.

Pour ajouter automatiquement les nouveaux utilisateurs consentants dans Resend, renseigne `RESEND_AUDIENCE_ID`.
`RESEND_SEGMENT_ID` est optionnel. Le frontend appelle `POST /api/contacts/resend-sync` seulement quand
l'utilisateur accepte les emails hebdomadaires WritedIn ou modifie ce choix dans ses parametres.
La cle Resend reste uniquement cote serveur.

### Envoyer un email ponctuel via API

Cette route recupere uniquement les utilisateurs qui ont `marketingEmails: true` dans Firestore et envoie
un email individuel avec Resend. Pour les emails hebdomadaires marketing, privilegie `Broadcasts` dans Resend
avec le template `resend/writedin-broadcast.html`, car le lien `{{{RESEND_UNSUBSCRIBE_URL}}}` est gere par
Resend dans les Broadcasts/Automations.
Elle est protegee par le header `x-admin-email-token`.

Avant d'envoyer pour de vrai, fais un dry run:

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: une_cle_admin_longue_et_secrete" \
  -d "{\"subject\":\"News WritedIn\",\"text\":\"Salut, voici les nouvelles de WritedIn.\",\"dryRun\":true}"
```

Envoyer seulement a une adresse de test:

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: une_cle_admin_longue_et_secrete" \
  -d "{\"subject\":\"Test WritedIn\",\"html\":\"<p>Salut, ceci est un test.</p>\",\"testEmail\":\"vous@example.com\"}"
```

Envoyer a tous les utilisateurs:

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: une_cle_admin_longue_et_secrete" \
  -d "{\"subject\":\"News WritedIn\",\"html\":\"<p>Salut, voici les nouvelles de WritedIn.</p>\"}"
```

Important: `RESEND_FROM_EMAIL` doit utiliser un domaine verifie dans Resend pour envoyer en production.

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
