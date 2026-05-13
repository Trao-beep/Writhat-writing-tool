// firebase-init.js - COMPLETE VERSION
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, serverTimestamp, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getAuth, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

const firebaseConfig = {
  apiKey: "AIzaSyDKdMpJZMyGMxzEDbO0CLtDOLgQAoT0OLA",
  authDomain: "writhat-research-tool.firebaseapp.com",
  projectId: "writhat-research-tool",
  storageBucket: "writhat-research-tool.firebasestorage.app",
  messagingSenderId: "830028356719",
  appId: "1:830028356719:web:f36f0773ba7619d4cd419a"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Emulator connections disabled - using production Firebase
// Uncomment below if you want to use emulators (requires running: firebase emulators:start)
/*
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
  try {
    // Connect to Auth emulator
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    console.log('Connected to Auth emulator');
  } catch (error) {
    console.log('Auth emulator already connected or not available');
  }
  
  try {
    // Connect to Firestore emulator
    connectFirestoreEmulator(db, 'localhost', 8080);
    console.log('Connected to Firestore emulator');
  } catch (error) {
    console.log('Firestore emulator already connected or not available');
  }
}
*/

export { app, db, auth };

export const DocumentManager = {
  _getAll() {
    try {
      return JSON.parse(localStorage.getItem('writhat-docs') || '[]');
    } catch (e) { return []; }
  },
  _saveAll(docs) {
    localStorage.setItem('writhat-docs', JSON.stringify(docs));
  },
  async getDocuments() {
    return this._getAll().sort((a, b) => new Date(b.dateModified) - new Date(a.dateModified));
  },
  async saveDocument(title, content) {
    if (!title || !title.trim()) throw new Error("Document title is required");
    const docs = this._getAll();
    const existing = docs.find(d => d.title === title.trim());
    if (existing) {
      existing.content = content;
      existing.dateModified = new Date().toISOString();
    } else {
      docs.push({
        id: Date.now().toString(),
        title: title.trim(),
        content,
        dateCreated: new Date().toISOString(),
        dateModified: new Date().toISOString()
      });
    }
    this._saveAll(docs);
  },
  async deleteDocument(docId) {
    this._saveAll(this._getAll().filter(d => d.id !== docId));
  }
};
