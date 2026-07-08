import fs from 'node:fs/promises';
import path from 'node:path';
import admin from 'firebase-admin';

const workspaceRoot = process.cwd();
const serviceAccountPath = path.join(
  workspaceRoot,
  'meri-basti-firebase-adminsdk-fbsvc-ab3b634f63.json'
);

const gatNayaks = [
  { name: 'अक्षय कृष्ण जी', contactNo: '9175425958', basti: 'डिवाइन सिटी' },
  { name: 'अविनाश जी शर्मा', contactNo: '8889859447', basti: 'महालक्ष्मी' },
  { name: 'आलोक जी झा', contactNo: '9131457676', basti: 'महालक्ष्मी' },
  { name: 'सुनील जी लावगिंक', contactNo: '9413349652', basti: 'शिवंश' },
  { name: 'कपील जी भासार', contactNo: '9630313882', basti: 'साई रेजिडेंसी' },
  { name: 'दीपक जी नागर', contactNo: '9926230499', basti: 'साई रेजिडेंसी' },
  { name: 'भूपेन्द्र सिंह जी', contactNo: '7691920937', basti: 'साई रेजिडेंसी' },
  { name: 'मंदीप जी दमौदे', contactNo: '9039213130', basti: 'साई रेजिडेंसी' },
  { name: 'कैलाश जी भारदाज', contactNo: '7000203567', basti: 'साइबाग़' },
  { name: 'नागेंद्र जी राजावत', contactNo: '9074932044', basti: 'साइबाग़' },
  { name: 'प्रियंक जी नागर', contactNo: '9754252456', basti: 'साइबाग़' },
  { name: 'वनवारी दास जी वैष्णव', contactNo: '9302790033', basti: 'साइबाग़' },
  { name: 'भूपेन्द्र सिंह जी राजावत', contactNo: '9340402030', basti: 'साइबाग़' },
  { name: 'शिवमंगल जी सोनगरा', contactNo: '7974153603', basti: 'साइबाग़' },
  { name: 'सचिन जी पटवर्धन', contactNo: '8827023194', basti: 'साइबाग़' },
  { name: 'सुभाष जी गुहे', contactNo: '9424892144', basti: 'साइबाग़' },
  { name: 'कमल जी पटिदार', contactNo: '9753937707', basti: 'साईबिहार' },
  { name: 'गजेन्द्र जी विश्वकर्मा', contactNo: '9926911525', basti: 'साईबिहार' },
  { name: 'सुनील जी मंडलोई', contactNo: '8889908804', basti: 'साईबिहार' },
  { name: 'अजय सिंह जी राठौड़', contactNo: '9425494928', basti: 'साईबिहार एक्सक्लूसिव' },
  { name: 'अभिषेक विश्वकर्मा', contactNo: '9179895943', basti: '' },
  { name: 'आभिष्म जी शर्मा', contactNo: '9926463642', basti: '' },
  { name: 'कपील जी तोरे', contactNo: '9981734670', basti: '' }
];

function normalizeText(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

async function loadServiceAccount() {
  const raw = await fs.readFile(serviceAccountPath, 'utf8');
  return JSON.parse(raw);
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
  const collectionRef = db.collection('gatNayaks');
  const bastisCollection = db.collection('bastis');

  const existingDocs = await collectionRef.listDocuments();
  if (existingDocs.length > 0) {
    console.log(`Deleting ${existingDocs.length} existing Gat Nayak documents...`);
    const deleteWriter = db.bulkWriter();
    for (const docRef of existingDocs) {
      deleteWriter.delete(docRef);
    }
    await deleteWriter.close();
  }

  console.log(`Importing ${gatNayaks.length} Gat Nayak records...`);
  const writer = db.bulkWriter();
  const now = Date.now();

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

  for (const [index, item] of gatNayaks.entries()) {
    const docId = `gatnayak-${String(index + 1).padStart(2, '0')}`;

    const basti = normalizeText(item.basti);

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

    writer.set(collectionRef.doc(docId), {
      name: normalizeText(item.name),
      contactNo: normalizeText(item.contactNo),
      basti: basti,
      bastiId,
      createdOn: admin.firestore.Timestamp.fromDate(new Date(now + index)),
      updatedOn: admin.firestore.Timestamp.fromDate(new Date(now + index))
    });
  }

  await writer.close();
  console.log('Gat Nayak import complete.');
}

main().catch((error) => {
  console.error('Gat Nayak import failed:', error);
  process.exitCode = 1;
});
