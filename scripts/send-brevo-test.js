import { sendTransactionalEmail } from '../src/services/brevoEmailService.js';
import { env } from '../src/config/env.js';

/**
 * Script de test pour envoyer un email via Brevo
 * Usage: node scripts/send-brevo-test.js
 * Ou avec un email personnalisé: TEST_EMAIL=user@example.com node scripts/send-brevo-test.js
 */

const testBrevoEmail = async () => {
  console.log('🧪 Test d\'envoi Brevo...\n');

  // Email de test (utilise la variable d'environnement ou un email par défaut)
  const testEmail = process.env.TEST_EMAIL || 'miganissa334@gmail.com';

  console.log(`📧 Destinataire: ${testEmail}`);
  console.log(`📤 Expéditeur: ${env.mail.from}`);
  console.log(`↩️  Reply-to: ${env.mail.replyTo || 'non configuré'}\n`);

  const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test WritedIn</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
      border-radius: 10px 10px 0 0;
    }
    .content {
      background: #f9fafb;
      padding: 30px;
      border-radius: 0 0 10px 10px;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 6px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      margin-top: 30px;
      font-size: 12px;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>✍️ WritedIn</h1>
    <p>Test d'envoi via Brevo</p>
  </div>
  
  <div class="content">
    <h2>🎉 L'envoi via Brevo fonctionne !</h2>
    
    <p>Si tu reçois cet email, cela signifie que ton intégration Brevo est correctement configurée.</p>
    
    <p><strong>Configuration actuelle :</strong></p>
    <ul>
      <li>✅ API Brevo connectée</li>
      <li>✅ Email FROM configuré</li>
      <li>✅ Envoi transactionnel opérationnel</li>
    </ul>
    
    <p>Tu peux maintenant :</p>
    <ol>
      <li>Synchroniser tes contacts Firebase avec <code>npm run brevo:sync</code></li>
      <li>Créer des templates dans le dashboard Brevo</li>
      <li>Configurer des automatisations (bienvenue, newsletter)</li>
      <li>Envoyer des broadcasts via l'API</li>
    </ol>
    
    <div style="text-align: center;">
      <a href="https://app.brevo.com" class="button">Ouvrir le dashboard Brevo →</a>
    </div>
  </div>
  
  <div class="footer">
    <p>WritedIn © 2026 - Email de test</p>
    <p>miganissa334@gmail.com</p>
  </div>
</body>
</html>
  `;

  const textContent = `
WritedIn - Test d'envoi Brevo

L'envoi via Brevo fonctionne !

Si tu reçois cet email, cela signifie que ton intégration Brevo est correctement configurée.

Configuration actuelle :
- API Brevo connectée
- Email FROM configuré
- Envoi transactionnel opérationnel

Tu peux maintenant :
1. Synchroniser tes contacts Firebase avec npm run brevo:sync
2. Créer des templates dans le dashboard Brevo
3. Configurer des automatisations
4. Envoyer des broadcasts via l'API

WritedIn © 2026 - Email de test
miganissa334@gmail.com
  `;

  try {
    console.log('⏳ Envoi en cours...\n');

    const result = await sendTransactionalEmail({
      to: testEmail,
      subject: '✨ WritedIn - Test d\'envoi Brevo',
      html: htmlContent,
      text: textContent,
    });

    console.log('✅ Email envoyé avec succès !\n');
    console.log('📬 Détails:');
    console.log(`   - Email: ${result.to}`);
    console.log(`   - Message ID: ${result.messageId || 'N/A'}`);
    console.log(`   - Provider: Brevo\n`);

    console.log('💡 Prochaines étapes:');
    console.log('   1. Vérifie ta boîte mail (regarde aussi les spams)');
    console.log('   2. Synchronise tes contacts: npm run brevo:sync');
    console.log('   3. Configure des automatisations dans Brevo\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de l\'envoi:\n');
    console.error(error.message);
    console.error('\n💡 Vérifications:');
    console.error('   1. BREVO_API_KEY est défini dans .env');
    console.error('   2. BREVO_FROM_EMAIL est valide');
    console.error('   3. Le domaine FROM est vérifié dans Brevo');
    console.error('   4. Le compte Brevo est actif\n');

    process.exit(1);
  }
};

// Vérifier la configuration avant d'envoyer
if (!env.mail.brevoApiKey) {
  console.error('❌ ERREUR: BREVO_API_KEY n\'est pas défini dans .env\n');
  console.error('📝 Ajoute cette ligne dans ton .env:');
  console.error('   BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxx\n');
  process.exit(1);
}

if (!env.mail.from) {
  console.error('❌ ERREUR: BREVO_FROM_EMAIL n\'est pas défini dans .env\n');
  console.error('📝 Ajoute cette ligne dans ton .env:');
  console.error('   BREVO_FROM_EMAIL=WritedIn <hello@ton-domaine.com>\n');
  process.exit(1);
}

testBrevoEmail();
