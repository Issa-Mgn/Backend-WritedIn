import fs from 'node:fs';
import path from 'node:path';
import { getFirebaseAdmin } from '../src/config/firebaseAdmin.js';

const outputPath = path.join(process.cwd(), 'exports', 'resend-contacts.csv');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeCsv = (value) => {
  const text = value == null ? '' : String(value);

  if (!/[",\n\r]/.test(text)) {
    return text;
  }

  return `"${text.replaceAll('"', '""')}"`;
};

const normalizeEmail = (email) => {
  if (typeof email !== 'string') return null;

  const normalized = email.trim().toLowerCase();
  return emailPattern.test(normalized) ? normalized : null;
};

const getContacts = async () => {
  const firebase = getFirebaseAdmin();
  const contacts = new Map();
  let pageToken;

  do {
    const page = await firebase.auth().listUsers(1000, pageToken);

    for (const user of page.users) {
      const email = normalizeEmail(user.email);

      if (!email || user.disabled) {
        continue;
      }

      const [firstName = '', ...lastNameParts] = (user.displayName || '').trim().split(/\s+/).filter(Boolean);

      contacts.set(email, {
        email,
        firstName,
        lastName: lastNameParts.join(' '),
        displayName: user.displayName || '',
      });
    }

    pageToken = page.pageToken;
  } while (pageToken);

  return [...contacts.values()].sort((a, b) => a.email.localeCompare(b.email));
};

const contacts = await getContacts();
const rows = [
  ['email', 'first_name', 'last_name', 'display_name'],
  ...contacts.map(contact => [
    contact.email,
    contact.firstName,
    contact.lastName,
    contact.displayName,
  ]),
];

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(
  outputPath,
  rows.map(row => row.map(escapeCsv).join(',')).join('\n'),
  'utf8'
);

console.log(`Export Resend pret: ${outputPath}`);
console.log(`${contacts.length} contact(s) exporte(s).`);
