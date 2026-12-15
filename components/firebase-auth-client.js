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
const photoPrefListeners = new Set();
let currentUser = null;

const PHOTO_PREF_PREFIX = 'mytravelrecap_passport_photo_allow_v1:';
let cachedPhotoUid = null;
let cachedPhotoObjectUrl = null;
let cachedPhotoImage = null;
let cachedPhotoPromise = null;

function clearCachedProfilePhoto() {
    if (cachedPhotoObjectUrl) {
        try { URL.revokeObjectURL(cachedPhotoObjectUrl); } catch (_) { /* ignore */ }
    }
    cachedPhotoUid = null;
    cachedPhotoObjectUrl = null;
    cachedPhotoImage = null;
    cachedPhotoPromise = null;
}

function getPhotoPrefStorageKey(uid) {
    return `${PHOTO_PREF_PREFIX}${uid || 'guest'}`;
}

function getAllowProfilePhoto() {
    if (!currentUser || !currentUser.uid) return false;
    try {
        const stored = window.localStorage.getItem(getPhotoPrefStorageKey(currentUser.uid));
        if (stored === '0' || stored === 'false') return false;
        if (stored === '1' || stored === 'true') return true;
    } catch (_) {
        // Ignore storage restrictions
    }
    return Boolean(currentUser.photoURL);
}

function setAllowProfilePhoto(allowed) {
    if (!currentUser || !currentUser.uid) return false;
    const next = Boolean(allowed);
    try {
        window.localStorage.setItem(getPhotoPrefStorageKey(currentUser.uid), next ? '1' : '0');
    } catch (_) {
        // Ignore storage restrictions
    }
    if (!next) {
        clearCachedProfilePhoto();
    }
    photoPrefListeners.forEach((cb) => {
        try {
            cb(next, currentUser);
        } catch (err) {
            console.error('Photo preference listener error:', err);
        }
    });
    return next;
}

function onPhotoPrefChange(callback) {
    if (typeof callback !== 'function') return () => {};
    photoPrefListeners.add(callback);
    return () => photoPrefListeners.delete(callback);
}

function notifyListeners(user) {
    const prevUid = currentUser ? currentUser.uid : null;
    const nextUid = user ? user.uid : null;
    if (prevUid !== nextUid) {
        clearCachedProfilePhoto();
    }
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

async function signInWithGoogle(options = {}) {
    const auth = await ensureAuth();
    const provider = new GoogleAuthProvider();
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    notifyListeners(credential.user);
    if (options && typeof options.allowProfilePhoto === 'boolean') {
        setAllowProfilePhoto(options.allowProfilePhoto);
    }
    return credential.user;
}

async function logOut() {
    const auth = await ensureAuth();
    clearCachedProfilePhoto();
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

async function loadProfilePhotoImage() {
    if (typeof Image === 'undefined') return null;
    await ensureAuth().catch(() => null);
    const user = currentUser;
    if (!user || !user.uid || !user.photoURL || !getAllowProfilePhoto()) {
        return null;
    }
    if (
        cachedPhotoUid === user.uid &&
        cachedPhotoImage &&
        cachedPhotoImage.complete &&
        cachedPhotoImage.naturalWidth > 0
    ) {
        return cachedPhotoImage;
    }
    if (cachedPhotoUid === user.uid && cachedPhotoPromise) {
        return cachedPhotoPromise;
    }

    const requestUid = user.uid;
    cachedPhotoUid = requestUid;
    cachedPhotoPromise = (async () => {
        try {
            const res = await authFetch('/api/me/photo', { cache: 'no-store' });
            if (!res.ok) return null;
            const blob = await res.blob();
            if (!blob || !blob.size || !/^image\//i.test(blob.type)) return null;
            if (!currentUser || currentUser.uid !== requestUid || !getAllowProfilePhoto()) {
                return null;
            }
            const objectUrl = URL.createObjectURL(blob);
            const img = await new Promise((resolve) => {
                const el = new Image();
                el.decoding = 'async';
                el.onload = () => resolve(el);
                el.onerror = () => resolve(null);
                el.src = objectUrl;
            });
            if (!img || !currentUser || currentUser.uid !== requestUid || !getAllowProfilePhoto()) {
                try { URL.revokeObjectURL(objectUrl); } catch (_) { /* ignore */ }
                return null;
            }
            if (cachedPhotoObjectUrl && cachedPhotoObjectUrl !== objectUrl) {
                try { URL.revokeObjectURL(cachedPhotoObjectUrl); } catch (_) { /* ignore */ }
            }
            cachedPhotoObjectUrl = objectUrl;
            cachedPhotoImage = img;
            return img;
        } catch (_) {
            return null;
        } finally {
            if (cachedPhotoUid === requestUid) {
                cachedPhotoPromise = null;
            }
        }
    })();

    return cachedPhotoPromise;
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
    onAuthChange,
    getAllowProfilePhoto,
    setAllowProfilePhoto,
    onPhotoPrefChange,
    loadProfilePhotoImage
};

// Warm up auth state quietly in the background
ensureAuth().catch(() => {});
