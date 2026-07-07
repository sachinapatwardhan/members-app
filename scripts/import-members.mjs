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

  for (const [index, row] of sourceRows.entries()) {
    const docId = normalizeText(row.id) || `row-${index + 1}`;
    const fullName = normalizeText(row.fullName);
    const contactNo = normalizeContactNo(row.contactNo);
    const basti = normalizeText(row.basti);
    const occupation = normalizeText(row.occupation);
    const gatNayakName = normalizeText(row.gatNayakName);

    if (!fullName) {
      skipped += 1;
      continue;
    }

    writer.set(membersCollection.doc(String(docId)), {
      fullName,
      contactNo,
      basti,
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
