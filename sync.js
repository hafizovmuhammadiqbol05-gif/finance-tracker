'use strict';

/* =========================================================================
   Automatic sync between every copy of FinanceTracker
   (the local version on the computer, the website and the installed app)

   All copies share one encrypted file in a PRIVATE GitHub repository.
   sync-config.js holds the GitHub access key and the data key, both locked
   with the CEO login (PBKDF2 + AES-256-GCM), so the public website reveals
   nothing. After logging in, a device keeps the unlocked keys in its own
   storage until "Log out".

   Each device:
     - downloads the shared file when it opens, every 20 s, when it comes
       back online and when the app is brought to the front
     - combines it with its own data (newest edit wins, deletions are kept)
     - uploads the combined result whenever something changed
   If two devices upload at the same moment, GitHub rejects the second one;
   that device downloads again, combines and retries, so nothing is lost.
   ========================================================================= */

const SYNC_SECRET_KEY = 'finance_app_sync_secret';
const SYNC_POLL_MS = 20000;

const Sync = {
    secret: null,     // { token, owner, repo, path, key }
    sha: null,        // version of the shared file this device last saw
    status: 'off',    // off | syncing | synced | offline | error
    running: false,
    again: false,
    pushTimer: null,
    pollTimer: null,
    lastError: ''
};

function syncConfigured() {
    return !!(window.APP_SYNC && Array.isArray(window.APP_SYNC.accounts) && window.APP_SYNC.accounts.length);
}

const hexBytes = h => Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16)));
const b64Bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const bytesB64 = bytes => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
};

// Unlock the sync keys with the login name + password. Returns true on success.
async function syncUnlock(name, password) {
    if (!syncConfigured()) return false;
    const cfg = window.APP_SYNC;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(name.trim().toLowerCase() + '\n' + password), 'PBKDF2', false, ['deriveKey']);
    for (const a of cfg.accounts) {
        const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: hexBytes(a.salt), iterations: cfg.iterations },
            base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        try {
            const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexBytes(a.iv) }, key, b64Bytes(a.data));
            const secret = JSON.parse(new TextDecoder().decode(plain));
            secret.configId = cfg.id;
            store.set(SYNC_SECRET_KEY, JSON.stringify(secret));
            Sync.secret = secret;
            return true;
        } catch (e) {
            /* locked for the other login */
        }
    }
    return false;
}

// A device that logged in before sync existed (or before the keys changed) logs in once more
function syncNeedsLogin() {
    if (!syncConfigured()) return false;
    const saved = readJSON(SYNC_SECRET_KEY).value;
    if (saved && saved.configId === window.APP_SYNC.id && saved.token) {
        Sync.secret = saved;
        return false;
    }
    return true;
}

function syncForget() {
    syncStop();
    store.set(SYNC_SECRET_KEY, '');
    Sync.secret = null;
    Sync.sha = null;
}

async function dataKey() {
    return crypto.subtle.importKey('raw', hexBytes(Sync.secret.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function apiUrl() {
    const s = Sync.secret;
    return `https://api.github.com/repos/${s.owner}/${s.repo}/contents/${s.path}`;
}

function apiHeaders() {
    return {
        Authorization: 'Bearer ' + Sync.secret.token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
    };
}

async function syncDownload() {
    const res = await fetch(apiUrl() + '?ref=main&t=' + Date.now(), { headers: apiHeaders(), cache: 'no-store' });
    if (res.status === 404) return { sha: null, data: null };
    if (!res.ok) throw Object.assign(new Error('download ' + res.status), { status: res.status });
    const file = await res.json();
    let content = file.content;
    if (!content && file.git_url) {
        // Files over 1 MB come without content; fetch the raw blob instead
        const blob = await (await fetch(file.git_url, { headers: apiHeaders(), cache: 'no-store' })).json();
        content = blob.content;
    }
    const box = JSON.parse(new TextDecoder().decode(b64Bytes(content.replace(/\s/g, ''))));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexBytes(box.iv) }, await dataKey(), b64Bytes(box.data));
    return { sha: file.sha, data: JSON.parse(new TextDecoder().decode(plain)) };
}

async function syncUpload(sha) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const payload = new TextEncoder().encode(JSON.stringify({ people: state.people, debtors: state.debtors, deleted: state.deleted }));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await dataKey(), payload));
    const box = JSON.stringify({ v: 1, iv: [...iv].map(b => b.toString(16).padStart(2, '0')).join(''), data: bytesB64(sealed) });
    const body = { message: 'sync ' + new Date().toISOString(), content: bytesB64(new TextEncoder().encode(box)), branch: 'main' };
    if (sha) body.sha = sha;
    const res = await fetch(apiUrl(), { method: 'PUT', headers: { ...apiHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 409 || res.status === 422) return null;   // someone else uploaded first
    if (!res.ok) throw Object.assign(new Error('upload ' + res.status), { status: res.status });
    return (await res.json()).content.sha;
}

// Same content gives the same text, whatever order items are stored in
function canonical(value) {
    if (Array.isArray(value)) {
        const items = value.map(canonical);
        if (value.every(x => x && typeof x === 'object' && 'id' in x)) {
            const ids = value.map(x => String(x.id));
            return '[' + items.map((txt, i) => [ids[i], txt]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(x => x[1]).join(',') + ']';
        }
        return '[' + items.join(',') + ']';
    }
    if (value && typeof value === 'object') {
        return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
    }
    return JSON.stringify(value === undefined ? null : value);
}

const snapshotOf = () => canonical([state.people, state.debtors, state.deleted]);

// One full round: download, combine, upload if needed
async function syncNow() {
    if (!Sync.secret || session.status !== 'in') return;
    if (Sync.running) { Sync.again = true; return; }
    Sync.running = true;
    setSyncStatus('syncing');
    try {
        for (let attempt = 0; attempt < 5; attempt++) {
            const remote = await syncDownload();
            const before = snapshotOf();
            // The shared file's content, in the same normalized form this device uses
            const remoteText = remote.data ? canonical([
                JSON.parse(JSON.stringify(remote.data.people || [])).filter(p => p && typeof p === 'object').map(normalizePerson),
                JSON.parse(JSON.stringify(remote.data.debtors || [])).filter(d => d && typeof d === 'object').map(normalizeDebtor),
                remote.data.deleted || {}
            ]) : null;
            if (remote.data) {
                mergeData(remote.data.people || [], remote.data.debtors || [], remote.data.deleted || {}, true);
            }
            if (snapshotOf() !== before && !modalState && !isTypingNow()) render();
            if (remoteText === snapshotOf()) {
                Sync.sha = remote.sha;
                break;
            }
            const sha = await syncUpload(remote.sha);
            if (sha) {
                Sync.sha = sha;
                break;
            }
        }
        Sync.lastError = '';
        setSyncStatus('synced');
    } catch (e) {
        console.error('Sync failed', e);
        Sync.lastError = e.status === 401 || e.status === 403 ? 'auth' : 'net';
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
    } finally {
        Sync.running = false;
        if (Sync.again) {
            Sync.again = false;
            syncNow();
        }
    }
}

function isTypingNow() {
    const el = document.activeElement;
    return !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'));
}

// Called after every local save
function syncSoon() {
    if (!Sync.secret || session.status !== 'in') return;
    clearTimeout(Sync.pushTimer);
    Sync.pushTimer = setTimeout(syncNow, 1200);
}

function syncStart() {
    if (!Sync.secret) return;
    syncStop();
    syncNow();
    Sync.pollTimer = setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, SYNC_POLL_MS);
}

function syncStop() {
    clearInterval(Sync.pollTimer);
    clearTimeout(Sync.pushTimer);
    Sync.pollTimer = null;
    setSyncStatus('off');
}

function setSyncStatus(status) {
    Sync.status = status;
    const chip = document.getElementById('syncChip');
    if (chip) {
        chip.className = 'sync-chip ' + status;
        chip.title = t('sync_' + status) + (status === 'error' && Sync.lastError === 'auth' ? ' — ' + t('syncAuthProblem') : '');
        const label = chip.querySelector('.label');
        if (label) label.textContent = t('sync_' + status);
    }
}

function syncChipHTML() {
    if (!Sync.secret || session.status !== 'in') return '';
    return `<button class="sync-chip ${Sync.status}" id="syncChip" data-action="syncNow" title="${esc(t('sync_' + Sync.status))}">
        <i class="fa-solid fa-arrows-rotate"></i><span class="label">${t('sync_' + Sync.status)}</span></button>`;
}

window.addEventListener('online', () => syncNow());
window.addEventListener('offline', () => setSyncStatus('offline'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
