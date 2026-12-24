const DB_NAME = "AgentHouseTownDB";
const DB_VERSION = 1;
const STORE_NAME = "state";

export class BrowserMindStore {
  constructor(key = "unreal_town_minds_v1") {
    this.key = key;
    this._mem = new Map();
    this._dbPromise = null;
  }

  _openDb() {
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    if (!this._dbPromise) {
      this._dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return this._dbPromise;
  }

  async save(data) {
    const json = JSON.stringify(data);
    this._mem.set(this.key, json);
    const db = await this._openDb();
    if (db) {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(json, this.key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    }
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(this.key, json);
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  async load() {
    const db = await this._openDb();
    if (db) {
      const raw = await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, "readonly");
          const req = tx.objectStore(STORE_NAME).get(this.key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
    }
    if (typeof localStorage !== "undefined") {
      try {
        const raw = localStorage.getItem(this.key);
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    if (this._mem.has(this.key)) {
      return JSON.parse(this._mem.get(this.key));
    }
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Per-being tabula storage: one record per resident ("tabula:<id>"), kept in its own object store.
// Adding the store bumps the DB version; the original "state" store and save()/load() are untouched.
// ---------------------------------------------------------------------------------------------
const TABULA_STORE = "tabulas";
const TABULA_DB_VERSION = 2;

export class BrowserTabulaStore {
  constructor(prefix = "tabula:") {
    this.prefix = prefix;
    this._mem = new Map();
    this._dbPromise = null;
  }

  _openDb() {
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    if (!this._dbPromise) {
      this._dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, TABULA_DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
            if (!db.objectStoreNames.contains(TABULA_STORE)) db.createObjectStore(TABULA_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
          req.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return this._dbPromise;
  }

  _key(id) { return this.prefix + String(id || "").toLowerCase().trim(); }

  async saveTabula(id, data) {
    if (!id) return false;
    const key = this._key(id);
    const json = JSON.stringify({ ...(data || {}), tabulaId: (data && data.tabulaId) || String(id).toLowerCase(), savedAt: new Date().toISOString() });
    this._mem.set(key, json);
    const db = await this._openDb();
    if (db && db.objectStoreNames.contains(TABULA_STORE)) {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(TABULA_STORE, "readwrite");
          tx.objectStore(TABULA_STORE).put(json, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch { resolve(false); }
      });
    }
    if (typeof localStorage !== "undefined") {
      try { localStorage.setItem(this._key(id) + ":" + key, json); } catch {}
    }
    return true;
  }

  async loadTabula(id) {
    if (!id) return null;
    const key = this._key(id);
    const db = await this._openDb();
    if (db && db.objectStoreNames.contains(TABULA_STORE)) {
      const raw = await new Promise((resolve) => {
        try {
          const tx = db.transaction(TABULA_STORE, "readonly");
          const req = tx.objectStore(TABULA_STORE).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
      if (raw) { try { return JSON.parse(raw); } catch { return null; } }
    }
    if (typeof localStorage !== "undefined") {
      try { const raw = localStorage.getItem(this._key(id) + ":" + key); if (raw) return JSON.parse(raw); } catch {}
    }
    if (this._mem.has(key)) { try { return JSON.parse(this._mem.get(key)); } catch { return null; } }
    return null;
  }

  async loadAllTabulas() {
    const out = {};
    const db = await this._openDb();
    if (db && db.objectStoreNames.contains(TABULA_STORE)) {
      const rows = await new Promise((resolve) => {
        try {
          const tx = db.transaction(TABULA_STORE, "readonly");
          const store = tx.objectStore(TABULA_STORE);
          const keysReq = store.getAllKeys();
          const valsReq = store.getAll();
          tx.oncomplete = () => resolve({ keys: keysReq.result || [], vals: valsReq.result || [] });
          tx.onerror = () => resolve({ keys: [], vals: [] });
        } catch { resolve({ keys: [], vals: [] }); }
      });
      rows.keys.forEach((k, i) => {
        if (!String(k).startsWith(this.prefix)) return;
        try { out[String(k).slice(this.prefix.length)] = JSON.parse(rows.vals[i]); } catch {}
      });
    }
    for (const [k, v] of this._mem.entries()) {
      const id = k.slice(this.prefix.length);
      if (!out[id]) { try { out[id] = JSON.parse(v); } catch {} }
    }
    return out;
  }

  async deleteTabula(id) {
    const key = this._key(id);
    this._mem.delete(key);
    const db = await this._openDb();
    if (db && db.objectStoreNames.contains(TABULA_STORE)) {
      await new Promise((resolve) => {
        try { const tx = db.transaction(TABULA_STORE, "readwrite"); tx.objectStore(TABULA_STORE).delete(key); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); } catch { resolve(); }
      });
    }
    return true;
  }
}

// Convenience methods on the original store class (same behaviour, delegated).
const _tabulaStores = new WeakMap();
function tabulaStoreFor(store) {
  if (!_tabulaStores.has(store)) _tabulaStores.set(store, new BrowserTabulaStore());
  return _tabulaStores.get(store);
}
BrowserMindStore.prototype.saveTabula = function (id, data) { return tabulaStoreFor(this).saveTabula(id, data); };
BrowserMindStore.prototype.loadTabula = function (id) { return tabulaStoreFor(this).loadTabula(id); };
BrowserMindStore.prototype.loadAllTabulas = function () { return tabulaStoreFor(this).loadAllTabulas(); };
BrowserMindStore.prototype.deleteTabula = function (id) { return tabulaStoreFor(this).deleteTabula(id); };
