import { getFirebaseAdmin } from '../src/config/firebaseAdmin.js';
import { syncBrevoContact } from '../src/services/brevoContactService.js';
import { env } from '../src/config/env.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => {
  if (typeof email !== 'string') return null;

  const normalized = email.trim().toLowerCase();
  return emailPattern.test(normalized) ? normalized : null;
};

/**
 * Synchronise tous les utilisateurs Firebase vers Brevo
 * Seuls les utilisateurs avec marketingEmails: true seront ajoutés aux listes marketing
 */
const syncAllContactsToBrevo = async () => {
  console.log('🚀 Début de la synchronisation Firebase → Brevo...\n');

  const firebase = getFirebaseAdmin();
  const stats = {
    total: 0,
    synced: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  let pageToken;

  do {
    const page = await firebase.auth().listUsers(1000, pageToken);

    for (const user of page.users) {
      stats.total++;
      const email = normalizeEmail(user.email);

      if (!email || user.disabled) {
        console.log(`⏭️  Ignoré: ${user.email || user.uid} (email invalide ou compte désactivé)`);
        stats.skipped++;
        continue;
      }

      try {
        // Récupérer les paramètres utilisateur pour consentement marketing
        const settings = await firebase.firestore().collection('settings').doc(user.uid).get();
        const marketingOptIn = settings.exists && settings.data()?.marketingEmails === true;

        const result = await syncBrevoContact({
          email,
          displayName: user.displayName || '',
          uid: user.uid,
          marketingOptIn,
        });

        console.log(
          `✅ ${result.action === 'created' ? 'Créé' : 'Mis à jour'}: ${email} (marketing: ${marketingOptIn ? 'OUI' : 'NON'})`
        );
        stats.synced++;
      } catch (error) {
        console.error(`❌ Erreur pour ${email}:`, error.message);
        stats.failed++;
        stats.errors.push({
          email,
          error: error.message,
        });
      }

      // Pause pour respecter les limites de taux Brevo (10 req/sec sur le plan gratuit)
      await new Promise(resolve => setTimeout(resolve, 150));
    }

    pageToken = page.pageToken;
  } while (pageToken);

  console.log('\n📊 Résumé de la synchronisation:');
  console.log(`   Total d'utilisateurs: ${stats.total}`);
  console.log(`   Synchronisés: ${stats.synced}`);
  console.log(`   Ignorés: ${stats.skipped}`);
  console.log(`   Échecs: ${stats.failed}`);

  if (stats.errors.length > 0) {
    console.log('\n❌ Erreurs détaillées:');
    stats.errors.slice(0, 10).forEach(({ email, error }) => {
      console.log(`   - ${email}: ${error}`);
    });
    
    if (stats.errors.length > 10) {
      console.log(`   ... et ${stats.errors.length - 10} autres erreurs.`);
    }
  }

  console.log('\n✅ Synchronisation terminée !');

  if (!env.mail.brevoListIds || env.mail.brevoListIds.length === 0) {
    console.log('\n⚠️  ATTENTION: BREVO_LIST_IDS n\'est pas configuré.');
    console.log('   Les contacts sont créés mais pas ajoutés aux listes marketing.');
    console.log('   Ajoute BREVO_LIST_IDS dans ton .env pour activer les listes.\n');
  }

  process.exit(stats.failed > 0 ? 1 : 0);
};

syncAllContactsToBrevo().catch((error) => {
  console.error('\n💥 Erreur fatale:', error);
  process.exit(1);
});
