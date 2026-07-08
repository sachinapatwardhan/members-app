import fs from 'node:fs/promises';
import path from 'node:path';
import XLSX from 'xlsx';
import admin from 'firebase-admin';

const workspaceRoot = process.cwd();
const workbookPath = path.join(workspaceRoot, 'members.xlsx');
const serviceAccountPath = path.join(
  workspaceRoot,
  'meri-basti-firebase-adminsdk-fbsvc-ab3b634f63.json'
);

function normalizeText(value) {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value).replace(/\s+/g, ' ').trim();
}

function normalizeContactNo(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }

  return normalizeText(value).replace(/\.0$/, '');
}

function normalizeUniform(value) {
  const normalized = normalizeText(value).toLowerCase();
  return normalized === 'yes' || normalized === 'true' || normalized === '1';
}

function getRowValue(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) {
      return row[key];
    }
    const normalizedKey = Object.keys(row).find((k) => k.toLowerCase() === key.toLowerCase());
    if (normalizedKey) {
      return row[normalizedKey];
    }
  }
  return null;
}

async function loadServiceAccount() {
  const raw = await fs.readFile(serviceAccountPath, 'utf8');
  return JSON.parse(raw);
}

function getWorkbookRows() {
  const workbook = XLSX.readFile(workbookPath);
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: null });
  const headers = rows[0].map((header) => normalizeText(header));
  return rows
    .slice(1)
    .filter((row) => row.some((cell) => cell !== null && cell !== ''))
    .map((row) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = row[index] ?? null;
      });
      return record;
    });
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
  const membersCollection = db.collection('members');
  const bastisCollection = db.collection('bastis');

  const existingDocs = await membersCollection.listDocuments();
  if (existingDocs.length > 0) {
    console.log(`Deleting ${existingDocs.length} existing member documents...`);
    const deleteWriter = db.bulkWriter();
    for (const docRef of existingDocs) {
      deleteWriter.delete(docRef);
    }
    await deleteWriter.close();
  }

  const sourceRows = getWorkbookRows();
  console.log(`Importing ${sourceRows.length} rows from members.xlsx...`);

  const now = Date.now();
  let imported = 0;
  let skipped = 0;
  const writer = db.bulkWriter();

  // Load existing bastis into a map name -> id
  const bastisSnapshot = await bastisCollection.get();
  const bastiMap = new Map();
  bastisSnapshot.forEach((doc) => {
    const data = doc.data() || {};
    const name = normalizeText(data.name || '');
    if (name) {
      bastiMap.set(name.toLowerCase(), doc.id);
    }
  });

  for (const [index, row] of sourceRows.entries()) {
const docId = normalizeText(getRowValue(row, ['id', 'ID', 'Id'])) || `row-${index + 1}`;
  const fullName = normalizeText(getRowValue(row, ['fullName', 'fullname', 'Full Name', 'full name']));
  const contactNo = normalizeContactNo(getRowValue(row, ['contactNo', 'contactno', 'Contact Number', 'contact number', 'phone']));
  const basti = normalizeText(getRowValue(row, ['bastiname', 'basti', 'basti name', 'Basti Name', 'BastiName']));
  const occupation = normalizeText(getRowValue(row, ['occupation', 'Occupation']));
  const gatNayakName = normalizeText(getRowValue(row, ['gatNayakName', 'gatnayakname', 'Gat Nayak Name', 'gat nayak name']));

    if (!fullName) {
      skipped += 1;
      continue;
    }

    // resolve bastiId (create new basti if missing)
    let bastiId = '';
    if (basti) {
      bastiId = bastiMap.get(basti.toLowerCase()) || '';
      if (!bastiId) {
        const bastiDocRef = await bastisCollection.add({
          name: basti,
          createdOn: admin.firestore.Timestamp.fromDate(new Date(now + index)),
          updatedOn: admin.firestore.Timestamp.fromDate(new Date(now + index))
        });
        bastiId = bastiDocRef.id;
        bastiMap.set(basti.toLowerCase(), bastiId);
      }
    }

    writer.set(membersCollection.doc(String(docId)), {
      fullName,
      contactNo,
      basti,
      bastiId,
      occupation,
      havingUniform: normalizeUniform(row.havingUniform),
      gatNayakName,
      createdOn: admin.firestore.Timestamp.fromDate(new Date(now + index)),
      updatedOn: admin.firestore.Timestamp.fromDate(new Date(now + index))
    });

    imported += 1;
  }

  await writer.close();
  console.log(`Import complete. Imported ${imported} records. Skipped ${skipped} rows.`);
}

main().catch((error) => {
  console.error('Import failed:', error);
  process.exitCode = 1;
});
