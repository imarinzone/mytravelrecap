/**
 * Browser Firebase Authentication module (Google sign-in via popup).
 * Fetches public Firebase web config from /api/auth/config and acquires
 * short-lived ID tokens on demand via user.getIdToken() — never stores tokens in localStorage.
 */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
    getAuth,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithPopup,
    signOut
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';

let authInstance = null;
let initPromise = null;
const listeners = new Set();
let currentUser = null;

function notifyListeners(user) {
    currentUser = user || null;
    listeners.forEach((cb) => {
        try {
            cb(currentUser);
        } catch (err) {
            console.error('Auth listener error:', err);
        }
    });
}

async function ensureAuth() {
    if (authInstance) return authInstance;
    if (initPromise) return initPromise;

    initPromise = (async () => {
        const res = await fetch('/api/auth/config', { cache: 'no-store' });
        if (!res.ok) {
            throw new Error('Could not load sign-in configuration.');
        }
        const config = await res.json();
        if (!config || !config.apiKey || !config.projectId) {
            throw new Error('Sign-in configuration is incomplete.');
        }
        const app = getApps().length ? getApp() : initializeApp(config);
        const auth = getAuth(app);
        authInstance = auth;
        onAuthStateChanged(auth, (user) => {
            notifyListeners(user);
        });
        await auth.authStateReady();
        notifyListeners(auth.currentUser);
        return auth;
    })();

    try {
        return await initPromise;
    } catch (err) {
        initPromise = null;
        throw err;
    }
}

async function signInWithGoogle() {
    const auth = await ensureAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    notifyListeners(credential.user);
    return credential.user;
}

async function logOut() {
    const auth = await ensureAuth();
    await signOut(auth);
    notifyListeners(null);
}

async function getIdToken(forceRefresh = false) {
    const auth = await ensureAuth();
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) return null;
    return user.getIdToken(forceRefresh);
}

async function authFetch(input, init = {}) {
    const token = await getIdToken(false);
    if (!token) {
        throw new Error('Please sign in with Google first.');
    }
    const headers = new Headers(init.headers || {});
    headers.set('Authorization', `Bearer ${token}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    return fetch(input, { ...init, headers });
}

async function optionalAuthFetch(input, init = {}) {
    let token = null;
    try {
        if (authInstance && authInstance.currentUser) {
            token = await authInstance.currentUser.getIdToken();
        } else if (initPromise) {
            await initPromise;
            if (authInstance && authInstance.currentUser) {
                token = await authInstance.currentUser.getIdToken();
            }
        }
    } catch {
        token = null;
    }
    const headers = new Headers(init.headers || {});
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(input, { ...init, headers });
}

function onAuthChange(callback) {
    if (typeof callback !== 'function') return () => {};
    listeners.add(callback);
    callback(currentUser);
    ensureAuth().catch(() => {});
    return () => listeners.delete(callback);
}

window.TravelAuth = {
    ensureAuth,
    signInWithGoogle,
    logOut,
    getUser: () => currentUser,
    getIdToken,
    authFetch,
    optionalAuthFetch,
    onAuthChange
};

// Warm up auth state quietly in the background
ensureAuth().catch(() => {});
