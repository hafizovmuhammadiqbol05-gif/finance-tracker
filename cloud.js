'use strict';

/* =========================================================================
   Cloud: sign-in (Firebase Authentication) and data sync (Cloud Firestore)

   Where data lives
     workspaces/ceo/...       shared by the CEO accounts
     workspaces/{uid}/...     every other user's own private space
   Each workspace holds people/{id}, debtors/{id} and meta/state (the list of
   deleted ids). Who may read or write which workspace is enforced on Google's
   servers by firestore.rules, not only by this page.

   Every device also keeps a full copy in its own browser storage, so the app
   opens and works offline; changes upload as soon as there is internet.
   ========================================================================= */

// Which Gmail accounts count as CEO is decided only by the database's security
// rules (firestore.rules, stored in Firebase). The list is deliberately not in
// this public file: an account is CEO if Google lets it open the CEO workspace.
const Cloud = {
    enabled: false,
    auth: null,
    db: null,
    ws: null,
    status: 'idle',          // idle | syncing | synced | offline | error
    remote: null,
    ready: null,
    unsub: [],
    pushTimer: null,
    inFlight: 0
};

// 'ceo' or the user's own id. Remembered per user so the app also opens offline.
async function cloudWorkspaceFor(user) {
    const cacheKey = 'finance_app_ws_' + user.uid;
    try {
        await Cloud.db.collection('workspaces').doc('ceo').collection('meta').doc('state').get();
        localStorage.setItem(cacheKey, 'ceo');
        return 'ceo';
    } catch (e) {
        if (e && e.code === 'permission-denied') {
            localStorage.setItem(cacheKey, user.uid);
            return user.uid;
        }
        const cached = localStorage.getItem(cacheKey);
        if (cached) return cached;
        throw e;
    }
}

function cloudInit(onAuthChange) {
    const config = window.FIREBASE_CONFIG;
    if (!config || !config.apiKey || typeof firebase === 'undefined') return false;
    try {
        firebase.initializeApp(config);
        Cloud.auth = firebase.auth();
        Cloud.db = firebase.firestore();
    } catch (e) {
        console.error('Firebase could not start', e);
        return false;
    }
    Cloud.enabled = true;
    Cloud.auth.onAuthStateChanged(user => onAuthChange(user));
    window.addEventListener('online', () => { setCloudStatus(Cloud.inFlight ? 'syncing' : 'synced'); schedulePush(); });
    window.addEventListener('offline', () => setCloudStatus('offline'));
    return true;
}

/* ---------- Sign-in ---------- */
async function cloudSignInGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
        return await Cloud.auth.signInWithPopup(provider);
    } catch (e) {
        if (e && e.code === 'auth/operation-not-supported-in-this-environment') return Cloud.auth.signInWithRedirect(provider);
        throw e;
    }
}

function cloudSignIn(email, password) {
    return Cloud.auth.signInWithEmailAndPassword(email, password);
}

async function cloudSignUp(email, password) {
    const cred = await Cloud.auth.createUserWithEmailAndPassword(email, password);
    await cred.user.sendEmailVerification();
    return cred;
}

function cloudResetPassword(email) {
    return Cloud.auth.sendPasswordResetEmail(email);
}

function cloudResendVerification() {
    return Cloud.auth.currentUser ? Cloud.auth.currentUser.sendEmailVerification() : Promise.resolve();
}

// After the user clicks the link in the email: refresh so the server sees the confirmed address
async function cloudReloadUser() {
    const user = Cloud.auth.currentUser;
    if (!user) return null;
    await user.reload();
    await user.getIdToken(true);
    return Cloud.auth.currentUser;
}

async function cloudSignOut() {
    stopSync();
    await Cloud.auth.signOut();
}

function cloudErrorKey(e) {
    const code = (e && e.code) || '';
    const map = {
        'auth/invalid-credential': 'errLogin',
        'auth/invalid-login-credentials': 'errLogin',
        'auth/wrong-password': 'errLogin',
        'auth/user-not-found': 'errLogin',
        'auth/email-already-in-use': 'errEmailInUse',
        'auth/weak-password': 'errWeakPassword',
        'auth/invalid-email': 'errBadEmail',
        'auth/missing-password': 'errWeakPassword',
        'auth/network-request-failed': 'errNetwork',
        'auth/too-many-requests': 'errTooMany',
        'auth/unauthorized-domain': 'errDomain',
        'auth/operation-not-allowed': 'errProvider',
        'auth/popup-blocked': 'errPopup',
        'auth/cancelled-popup-request': 'errPopup',
        'auth/popup-closed-by-user': null,
        'permission-denied': 'errPermission'
    };
    return code in map ? map[code] : 'errGeneric';
}

/* ---------- Sync ---------- */
// Same content regardless of key order, for comparing local and cloud copies
function stableJSON(value) {
    if (Array.isArray(value)) return '[' + value.map(stableJSON).join(',') + ']';
    if (value && typeof value === 'object') {
        return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort()
            .map(k => JSON.stringify(k) + ':' + stableJSON(value[k])).join(',') + '}';
    }
    return JSON.stringify(value === undefined ? null : value);
}

// Firestore rejects undefined values; a JSON round trip drops them
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function setCloudStatus(status) {
    if (!navigator.onLine && status !== 'error') status = 'offline';
    if (Cloud.status === status) return;
    Cloud.status = status;
    updateSyncChip();
}

function startSync(ws) {
    stopSync();
    Cloud.ws = ws;
    Cloud.remote = { people: new Map(), debtors: new Map(), deleted: {} };
    Cloud.ready = { people: false, debtors: false, meta: false };
    setCloudStatus('syncing');
    const base = Cloud.db.collection('workspaces').doc(ws);
    const onError = e => {
        console.error('Sync error', e);
        setCloudStatus('error');
        const key = cloudErrorKey(e);
        if (key && key !== 'errGeneric') toast(t(key), 'error');
    };
    Cloud.unsub.push(base.collection('people').onSnapshot(snap => {
        Cloud.remote.people = new Map(snap.docs.map(d => [d.id, d.data()]));
        Cloud.ready.people = true;
        reconcile();
    }, onError));
    Cloud.unsub.push(base.collection('debtors').onSnapshot(snap => {
        Cloud.remote.debtors = new Map(snap.docs.map(d => [d.id, d.data()]));
        Cloud.ready.debtors = true;
        reconcile();
    }, onError));
    Cloud.unsub.push(base.collection('meta').doc('state').onSnapshot(doc => {
        Cloud.remote.deleted = (doc.exists && doc.data().deleted) || {};
        Cloud.ready.meta = true;
        reconcile();
    }, onError));
}

function stopSync() {
    Cloud.unsub.forEach(fn => { try { fn(); } catch (e) { /* already stopped */ } });
    Cloud.unsub = [];
    clearTimeout(Cloud.pushTimer);
    Cloud.ws = null;
    Cloud.ready = null;
}

function syncReady() {
    return !!(Cloud.ws && Cloud.ready && Cloud.ready.people && Cloud.ready.debtors && Cloud.ready.meta);
}

// Bring cloud changes into this device, then upload whatever the cloud is missing
function reconcile() {
    if (!syncReady()) return;
    const before = stableJSON([state.people, state.debtors]);
    mergeData([...Cloud.remote.people.values()], [...Cloud.remote.debtors.values()], Cloud.remote.deleted, true);
    if (stableJSON([state.people, state.debtors]) !== before && !modalState && !isTyping()) render();
    schedulePush(0);
}

function isTyping() {
    const el = document.activeElement;
    return !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'));
}

function schedulePush(delay = 500) {
    if (!syncReady()) return;
    clearTimeout(Cloud.pushTimer);
    Cloud.pushTimer = setTimeout(pushChanges, delay);
}

function pushChanges() {
    if (!syncReady()) return;
    const base = Cloud.db.collection('workspaces').doc(Cloud.ws);
    const ops = [];
    const diffCollection = (name, local, remote) => {
        local.forEach(item => {
            const data = plain(item);
            if (stableJSON(data) !== stableJSON(remote.get(item.id))) ops.push(b => b.set(base.collection(name).doc(item.id), data));
        });
        remote.forEach((_, id) => {
            if (state.deleted[id] && !local.some(x => x.id === id)) ops.push(b => b.delete(base.collection(name).doc(id)));
        });
    };
    diffCollection('people', state.people, Cloud.remote.people);
    diffCollection('debtors', state.debtors, Cloud.remote.debtors);
    if (stableJSON(state.deleted) !== stableJSON(Cloud.remote.deleted)) {
        ops.push(b => b.set(base.collection('meta').doc('state'), { deleted: plain(state.deleted) }));
    }
    if (!ops.length) {
        if (!Cloud.inFlight) setCloudStatus('synced');
        return;
    }

    setCloudStatus('syncing');
    // A batch holds at most 500 writes
    for (let i = 0; i < ops.length; i += 450) {
        const batch = Cloud.db.batch();
        ops.slice(i, i + 450).forEach(op => op(batch));
        Cloud.inFlight++;
        batch.commit()
            .then(() => {
                Cloud.inFlight--;
                if (!Cloud.inFlight) setCloudStatus('synced');
            })
            .catch(e => {
                Cloud.inFlight--;
                console.error('Upload failed', e);
                setCloudStatus('error');
                const key = cloudErrorKey(e);
                if (key && key !== 'errGeneric') toast(t(key), 'error');
            });
    }
}
