/* ===== FIREBASE SYNC LAYER ===== */
/* Syncs localStorage data to/from Firestore in the background.
   - On init: pulls all data from Firestore → localStorage
   - On write: pushes data to both localStorage AND Firestore
   - Falls back to localStorage-only if Firebase is not configured */

const FirebaseSync = (() => {
    // Firestore collection names mapped to localStorage keys
    const COLLECTIONS = {
        'cms_users': 'users',
        'cms_admins': 'admins',
        'cms_colleges': 'colleges',
        'cms_complaints': 'complaints',
        'cms_comments': 'comments',
        'cms_notifications': 'notifications',
        'cms_counter': 'counter'
    };

    let syncEnabled = false;
    let initialSyncDone = false;

    /* --- Initialize sync --- */
    async function init() {
        if (!firebaseReady || !db) {
            console.warn('🔄 Firebase sync disabled – using localStorage only');
            syncEnabled = false;
            initialSyncDone = true;
            return false;
        }
        syncEnabled = true;
        try {
            await pullAllFromFirestore();
            initialSyncDone = true;
            console.log('✅ Initial data sync from Firestore completed');
            return true;
        } catch (error) {
            console.error('❌ Initial sync failed, using localStorage:', error);
            initialSyncDone = true;
            return false;
        }
    }

    /* --- Pull ALL collections from Firestore → localStorage --- */
    async function pullAllFromFirestore() {
        if (!syncEnabled) return;
        
        for (const [lsKey, collectionName] of Object.entries(COLLECTIONS)) {
            try {
                if (collectionName === 'counter') {
                    // Counter is a single document
                    const doc = await db.collection('_meta').doc('counter').get();
                    if (doc.exists) {
                        localStorage.setItem(lsKey, JSON.stringify(doc.data().value));
                    }
                } else {
                    const snapshot = await db.collection(collectionName).get();
                    if (!snapshot.empty) {
                        const data = [];
                        snapshot.forEach(doc => data.push(doc.data()));
                        localStorage.setItem(lsKey, JSON.stringify(data));
                    }
                }
            } catch (error) {
                console.warn(`⚠️ Failed to pull ${collectionName}:`, error.message);
            }
        }
    }

    /* --- Push a single collection from localStorage → Firestore --- */
    async function pushToFirestore(localStorageKey) {
        if (!syncEnabled) return;
        
        const collectionName = COLLECTIONS[localStorageKey];
        if (!collectionName) return;
        
        try {
            const raw = localStorage.getItem(localStorageKey);
            if (!raw) return;
            
            if (collectionName === 'counter') {
                // Counter is a single value
                const value = JSON.parse(raw);
                await db.collection('_meta').doc('counter').set({ value, updatedAt: new Date().toISOString() });
                return;
            }
            
            const data = JSON.parse(raw);
            if (!Array.isArray(data)) return;
            
            // Use batched writes for efficiency (max 500 ops per batch)
            const batchSize = 450;
            for (let i = 0; i < data.length; i += batchSize) {
                const batch = db.batch();
                const chunk = data.slice(i, i + batchSize);
                
                chunk.forEach(item => {
                    // Use the item's id as the document ID if available
                    const docId = item.id || `doc_${i}_${Date.now()}`;
                    const ref = db.collection(collectionName).doc(docId);
                    batch.set(ref, item);
                });
                
                await batch.commit();
            }
        } catch (error) {
            console.warn(`⚠️ Failed to push ${localStorageKey} to Firestore:`, error.message);
        }
    }

    /* --- Push a single document to Firestore --- */
    async function pushDocument(collectionName, docId, data) {
        if (!syncEnabled) return;
        try {
            await db.collection(collectionName).doc(docId).set(data);
        } catch (error) {
            console.warn(`⚠️ Failed to push doc ${docId}:`, error.message);
        }
    }

    /* --- Delete a document from Firestore --- */
    async function deleteDocument(collectionName, docId) {
        if (!syncEnabled) return;
        try {
            await db.collection(collectionName).doc(docId).delete();
        } catch (error) {
            console.warn(`⚠️ Failed to delete doc ${docId}:`, error.message);
        }
    }

    /* --- Update counter in Firestore --- */
    async function updateCounter(value) {
        if (!syncEnabled) return;
        try {
            await db.collection('_meta').doc('counter').set({ value, updatedAt: new Date().toISOString() });
        } catch (error) {
            console.warn('⚠️ Failed to update counter:', error.message);
        }
    }

    /* --- Sync entire localStorage state to Firestore --- */
    async function pushAllToFirestore() {
        if (!syncEnabled) return;
        console.log('🔄 Syncing all data to Firestore...');
        for (const lsKey of Object.keys(COLLECTIONS)) {
            await pushToFirestore(lsKey);
        }
        console.log('✅ Full sync to Firestore completed');
    }

    /* --- Check if sync is enabled and ready --- */
    function isReady() { return initialSyncDone; }
    function isEnabled() { return syncEnabled; }

    return {
        init,
        pushToFirestore,
        pushDocument,
        deleteDocument,
        updateCounter,
        pushAllToFirestore,
        pullAllFromFirestore,
        isReady,
        isEnabled
    };
})();
