import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const snapshot = await getDocs(collection(db, 'responses'));
  const docs = snapshot.docs.map(d => d.data());
  console.log("Total docs:", docs.length);
  if (docs.length > 0) {
    console.log("Sample doc keys:", Object.keys(docs[0]));
    console.log("Sample doc:", JSON.stringify(docs[0], null, 2));
    
    // Let's check what fields are actually populated
    const fields = {};
    docs.forEach(d => {
      Object.keys(d).forEach(k => {
        fields[k] = (fields[k] || 0) + 1;
      });
    });
    console.log("Field frequencies:", fields);
  }
}
run();
