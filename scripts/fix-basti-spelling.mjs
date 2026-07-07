import fs from 'node:fs/promises';
import path from 'node:path';
import admin from 'firebase-admin';

const workspaceRoot = process.cwd();
const serviceAccountPath = path.join(
  workspaceRoot,
  'meri-basti-firebase-adminsdk-fbsvc-ab3b634f63.json'
);

const replacements = [
  ['साईबाग', 'साइबाग़'],
  ['साइविहार', 'साईविहार']
];

function normalizeText(value) {
  if (typeof value !== 'string') {
    return value;
  }

  return replacements.reduce((accumulator, [oldText, newText]) => {
    return accumulator.split(oldText).join(newText);
  }, value);
}

function deepReplace(value) {
  if (Array.isArray(value)) {
    return value.map(deepReplace);
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const next = {};
    for (const [key, childValue] of Object.entries(value)) {
      next[key] = deepReplace(childValue);
    }
    return next;
  }

  return normalizeText(value);
}

async function loadServiceAccount() {
  const raw = await fs.readFile(serviceAccountPath, 'utf8');
  return JSON.parse(raw);
}

async function updateCollection(db, collectionName) {
  const collectionRef = db.collection(collectionName);
  const snapshot = await collectionRef.get();
  let updated = 0;

  const writer = db.bulkWriter();
  for (const doc of snapshot.docs) {
    const current = doc.data();
    const next = deepReplace(current);
    if (JSON.stringify(current) === JSON.stringify(next)) {
      continue;
    }

    writer.set(doc.ref, next, { merge: false });
    updated += 1;
  }

  await writer.close();
  return updated;
}

async function main() {
  const serviceAccount = await loadServiceAccount();

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id
    });
  }

  const db = admin.firestore();

  const membersUpdated = await updateCollection(db, 'members');
  const gatNayaksUpdated = await updateCollection(db, 'gatNayaks');

  console.log(`Updated ${membersUpdated} member docs and ${gatNayaksUpdated} Gat Nayak docs.`);
}

main().catch((error) => {
  console.error('Spelling fix failed:', error);
  process.exitCode = 1;
});
