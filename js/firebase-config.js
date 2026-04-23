/* ===== FIREBASE CONFIGURATION ===== */
/* Keys fetched from /api/config — NO secrets in this file */

let firebaseConfig = {};
let firebaseApp = null;
let db = null;
let firebaseReady = false;

async function initFirebase() {
    try {
        const resp = await fetch('/api/config');
        if (!resp.ok) throw new Error('Config API not available');
        firebaseConfig = await resp.json();
        if (!firebaseConfig.apiKey) {
            console.warn('Firebase not configured, using localStorage only.');
            return false;
        }
        firebaseApp = firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        firebaseReady = true;
        console.log('Firebase connected!');
        return true;
    } catch (error) {
        console.warn('Firebase not available, using localStorage:', error.message);
        return false;
    }
}
