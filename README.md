# WritedIn Server

Backend Express pour transformer un texte brut en publication engageante.

Gemini a été retiré. Le backend utilise maintenant un fallback multi-provider:

1. Groq
2. Mistral AI
3. OpenRouter

## Installation

```bash
npm install
npm run dev
```

## Variables d'environnement

Copie `.env.example` vers `.env`, puis configure au moins une clé API d'IA et Brevo pour les emails.

```env
PORT=5000
APP_NAME=WritedIn
CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174,https://writedin.netlify.app

# IA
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

# EMAILS BREVO (nouveau système)
BREVO_API_KEY=xkeysib-xxxxxxxxxx
BREVO_FROM_EMAIL=WritedIn <hello@votre-domaine.com>
BREVO_REPLY_TO=support@votre-domaine.com
BREVO_LIST_IDS=2,5
EMAIL_BATCH_SIZE=5

# Firebase
ADMIN_EMAIL_TOKEN=une_cle_admin_longue_et_secrete
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
```

## 📧 Configuration Brevo (Email Marketing)

WritedIn utilise maintenant **Brevo** (anciennement Sendinblue) pour l'email marketing automatique.

### Pourquoi Brevo ?

- ✅ **300 emails/jour gratuits** (vs 100/mois pour Resend)
- ✅ **Automatisation native** (workflows, triggers)
- ✅ **Contacts illimités** sur le plan gratuit
- ✅ **Templates visuels** drag & drop
- ✅ **Segmentation avancée**
- ✅ **Analytics détaillées**

### Étape 1: Créer un compte Brevo

1. Va sur [https://www.brevo.com/](https://www.brevo.com/)
2. Inscris-toi avec ton email (plan gratuit)
3. Vérifie ton email

### Étape 2: Obtenir la clé API

1. Dans Brevo, va dans **Settings** (roue dentée en haut à droite)
2. Clique sur **SMTP & API**
3. Onglet **API Keys**
4. Clique sur **Create a new API key**
5. Nomme-la `WritedIn Server`
6. Copie la clé (commence par `xkeysib-...`)
7. Ajoute dans ton `.env`:

```env
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxx
```

### Étape 3: Créer des listes de contacts

1. Dans Brevo, va dans **Contacts** > **Lists**
2. Clique sur **Create a list**
3. Crée ces listes:
   - `WritedIn Users` (tous les utilisateurs)
   - `WritedIn Marketing` (opt-in newsletter)
4. Note les **IDs des listes** (nombres visibles dans l'URL ou les paramètres)
5. Ajoute dans ton `.env`:

```env
BREVO_LIST_IDS=2,5
```

*(Remplace 2 et 5 par tes vrais IDs)*

### Étape 4: Configurer le domaine d'envoi

Pour éviter le spam et avoir un meilleur taux de délivrabilité:

1. Va dans **Settings** > **Senders & IP**
2. Clique sur **Senders**
3. Ajoute ton domaine (ex: `hello@writedin.com`)
4. Vérifie le domaine via les enregistrements DNS (SPF, DKIM)

**Pour tester sans domaine:**

```env
BREVO_FROM_EMAIL=WritedIn <ton-email-brevo@example.com>
```

### Étape 5: Synchroniser les utilisateurs Firebase

Lance le script de synchronisation pour importer tous les utilisateurs Firebase vers Brevo:

```bash
npm run brevo:sync
```

Ce script va:
- Récupérer tous les utilisateurs Firebase
- Créer/mettre à jour les contacts dans Brevo
- Ajouter aux listes marketing uniquement ceux qui ont `marketingEmails: true`
- Respecter les limites de taux Brevo (150ms entre chaque contact)

**Résultat attendu:**

```
🚀 Début de la synchronisation Firebase → Brevo...

✅ Créé: user1@example.com (marketing: OUI)
✅ Mis à jour: user2@example.com (marketing: NON)
⏭️  Ignoré: disabled@example.com (compte désactivé)

📊 Résumé de la synchronisation:
   Total d'utilisateurs: 150
   Synchronisés: 145
   Ignorés: 3
   Échecs: 2

✅ Synchronisation terminée !
```

### Étape 6: Créer une campagne d'automatisation

#### Option A: Automatisation Brevo (recommandé)

1. Dans Brevo, va dans **Automation** > **Create a scenario**
2. Choisis un trigger:
   - **Date-based**: Envoyer tous les lundis à 9h
   - **Contact added to list**: Bienvenue automatique
3. Configure l'email:
   - Utilise l'éditeur drag & drop
   - Personnalise avec `{PRENOM}`, `{NOM}`, etc.
4. Active le workflow

#### Option B: Envoi manuel via API

Envoie un email à tous les utilisateurs opt-in:

**Dry run (test sans envoi réel):**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Nouveautés WritedIn\",\"html\":\"<p>Salut {PRENOM}, voici nos nouveautés!</p>\",\"dryRun\":true}"
```

**Envoi à un email de test:**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Test WritedIn\",\"html\":\"<p>Ceci est un test</p>\",\"testEmail\":\"ton-email@example.com\"}"
```

**Envoi à tous les utilisateurs opt-in:**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Nouveautés WritedIn\",\"html\":\"<p>Découvrez nos dernières fonctionnalités!</p>\"}"
```

### Synchronisation automatique depuis le frontend

Le frontend appelle déjà l'API pour synchroniser les utilisateurs:

- **À l'inscription** si l'utilisateur accepte les emails
- **Dans les paramètres** quand l'utilisateur change sa préférence

L'endpoint `/api/contacts/brevo-sync` est automatiquement appelé (compatible avec l'ancien `/resend-sync`).

### Template HTML recommandé

Crée un fichier `server/templates/brevo-newsletter.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WritedIn Newsletter</title>
</head>
<body style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #4F46E5;">✍️ WritedIn</h1>
  </div>
  
  <p>Salut {{ contact.PRENOM }},</p>
  
  <p>Voici les dernières nouveautés de WritedIn...</p>
  
  <div style="margin: 30px 0; padding: 20px; background: #F3F4F6; border-radius: 8px;">
    <h2 style="margin-top: 0;">🚀 Nouveautés</h2>
    <ul>
      <li>Nouvelle fonctionnalité X</li>
      <li>Amélioration Y</li>
    </ul>
  </div>
  
  <p style="margin-top: 40px; font-size: 12px; color: #6B7280;">
    Tu reçois cet email car tu es inscrit à WritedIn.<br>
    <a href="{{ unsubscribe }}">Se désabonner</a>
  </p>
</body>
</html>
```

### Limites du plan gratuit Brevo

- ✅ 300 emails/jour
- ✅ Contacts illimités
- ✅ Logo Brevo dans les emails
- ⚠️ Pas de support prioritaire

Pour retirer le logo Brevo et augmenter les limites, passe au plan Lite (€25/mois).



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

### Synchronisation contact Brevo

Synchronise l'utilisateur connecté avec Brevo (appelé automatiquement par le frontend):

```http
POST http://localhost:5000/api/contacts/brevo-sync
Authorization: Bearer <firebase_token>
Content-Type: application/json

{
  "marketingOptIn": true
}
```

### Broadcast email (admin)

Envoie un email à tous les utilisateurs opt-in via Brevo.

**Dry run (simulation):**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Nouveautés WritedIn\",\"html\":\"<p>Contenu de l'email</p>\",\"dryRun\":true}"
```

**Envoi test:**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Test\",\"html\":\"<p>Test email</p>\",\"testEmail\":\"ton-email@example.com\"}"
```

**Envoi réel:**

```bash
curl -X POST http://localhost:5000/api/admin/emails/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-email-token: ta_cle_admin" \
  -d "{\"subject\":\"Newsletter\",\"html\":\"<p>Contenu</p>\"}"
```

Response:

```json
{
  "success": true,
  "dryRun": false,
  "recipients": 150,
  "sent": 148,
  "failed": 2,
  "failures": [],
  "sampleIds": [...]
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
