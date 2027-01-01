/**
 * Lightweight, standards-aligned in-memory IndexedDB shim for Node unit tests.
 * Supports multi-version upgrades, object stores, indexes, cursors, IDBKeyRange.only,
 * and atomic transaction rollback on abort().
 */

function makeDomList(getItems) {
  return {
    contains(name) {
      return getItems().includes(name);
    },
    get length() {
      return getItems().length;
    },
    [Symbol.iterator]() {
      return getItems()[Symbol.iterator]();
    },
  };
}

class MockIDBKeyRange {
  constructor(value) {
    this._only = value;
  }
  matches(candidate) {
    return candidate === this._only;
  }
  static only(value) {
    return new MockIDBKeyRange(value);
  }
}

function cloneRecord(val) {
  if (val === null || val === undefined || typeof val !== "object") return val;
  if (val instanceof Blob || val instanceof Uint8Array) return val;
  if (Array.isArray(val)) return val.map(cloneRecord);
  const out = {};
  for (const [k, v] of Object.entries(val)) {
    out[k] = cloneRecord(v);
  }
  return out;
}

class MockStoreData {
  constructor(name, keyPath) {
    this.name = name;
    this.keyPath = keyPath;
    this.records = new Map();
    this.indexes = new Map(); // name -> { keyPath, unique }
  }
  snapshot() {
    const mapCopy = new Map();
    for (const [k, v] of this.records.entries()) {
      mapCopy.set(k, cloneRecord(v));
    }
    return mapCopy;
  }
}

class MockIDBRequest {
  constructor(tx) {
    this._tx = tx;
    this.result = undefined;
    this.error = null;
    this.onsuccess = null;
    this.onerror = null;
  }
}

class MockIDBIndex {
  constructor(store, indexName, meta) {
    this._store = store;
    this.name = indexName;
    this.keyPath = meta.keyPath;
    this.unique = meta.unique;
  }

  _matchingEntries(query) {
    const entries = [];
    for (const [key, value] of this._store._data.records.entries()) {
      const idxVal = value ? value[this.keyPath] : undefined;
      if (query === undefined) {
        entries.push([key, value]);
      } else if (query instanceof MockIDBKeyRange) {
        if (query.matches(idxVal)) entries.push([key, value]);
      } else if (idxVal === query) {
        entries.push([key, value]);
      }
    }
    return entries;
  }

  get(query) {
    return this._store._tx._enqueue(() => {
      const matches = this._matchingEntries(query);
      return matches.length > 0 ? cloneRecord(matches[0][1]) : undefined;
    });
  }

  getKey(query) {
    return this._store._tx._enqueue(() => {
      const matches = this._matchingEntries(query);
      return matches.length > 0 ? matches[0][0] : undefined;
    });
  }

  getAll(query) {
    return this._store._tx._enqueue(() =>
      this._matchingEntries(query).map(([, value]) => cloneRecord(value))
    );
  }

  openCursor(query) {
    return this._store._openCursorWithEntries(() => this._matchingEntries(query));
  }
}

class MockIDBObjectStore {
  constructor(tx, data) {
    this._tx = tx;
    this._data = data;
    this.name = data.name;
    this.keyPath = data.keyPath;
    this.indexNames = makeDomList(() => Array.from(this._data.indexes.keys()));
  }

  createIndex(name, keyPath, options = {}) {
    this._data.indexes.set(name, {
      keyPath,
      unique: Boolean(options.unique),
    });
    return this.index(name);
  }

  index(name) {
    const meta = this._data.indexes.get(name);
    if (!meta) {
      throw new Error(`Index "${name}" does not exist on store "${this.name}"`);
    }
    return new MockIDBIndex(this, name, meta);
  }

  _checkUniqueConstraints(record, primaryKey) {
    for (const [, meta] of this._data.indexes.entries()) {
      if (!meta.unique) continue;
      const idxVal = record[meta.keyPath];
      for (const [existingKey, existingRecord] of this._data.records.entries()) {
        if (existingKey !== primaryKey && existingRecord[meta.keyPath] === idxVal) {
          const err = new Error(`ConstraintError on unique index ${meta.keyPath}`);
          err.name = "ConstraintError";
          throw err;
        }
      }
    }
  }

  add(record) {
    return this._tx._enqueue(() => {
      const key = record[this.keyPath];
      if (this._data.records.has(key)) {
        const err = new Error("ConstraintError: key already exists");
        err.name = "ConstraintError";
        throw err;
      }
      this._checkUniqueConstraints(record, key);
      this._data.records.set(key, cloneRecord(record));
      return key;
    });
  }

  put(record) {
    return this._tx._enqueue(() => {
      const key = record[this.keyPath];
      this._checkUniqueConstraints(record, key);
      this._data.records.set(key, cloneRecord(record));
      return key;
    });
  }

  get(key) {
    return this._tx._enqueue(() => {
      const rec = this._data.records.get(key);
      return rec !== undefined ? cloneRecord(rec) : undefined;
    });
  }

  getAll() {
    return this._tx._enqueue(() =>
      Array.from(this._data.records.values()).map(cloneRecord)
    );
  }

  delete(key) {
    return this._tx._enqueue(() => {
      this._data.records.delete(key);
      return undefined;
    });
  }

  _openCursorWithEntries(getEntries) {
    const req = new MockIDBRequest(this._tx);
    this._tx._pendingOps += 1;

    const entries = getEntries();
    let idx = 0;

    const advance = () => {
      if (this._tx._aborted) {
        this._tx._opDone();
        return;
      }
      if (idx >= entries.length) {
        req.result = null;
        if (req.onsuccess) req.onsuccess({ target: req });
        this._tx._opDone();
        return;
      }

      const [key, val] = entries[idx];
      idx += 1;
      const store = this;
      let continued = false;
      const cursor = {
        key,
        value: cloneRecord(val),
        update(updatedValue) {
          store._data.records.set(key, cloneRecord(updatedValue));
          return new MockIDBRequest(store._tx);
        },
        continue() {
          continued = true;
          queueMicrotask(advance);
        },
      };
      req.result = cursor;
      if (req.onsuccess) req.onsuccess({ target: req });
      if (!continued) {
        this._tx._opDone();
      }
    };

    queueMicrotask(advance);
    return req;
  }

  openCursor() {
    return this._openCursorWithEntries(() =>
      Array.from(this._data.records.entries())
    );
  }
}

class MockIDBTransaction {
  constructor(db, storeNames, mode) {
    this._db = db;
    this._storeNames = Array.isArray(storeNames) ? storeNames : [storeNames];
    this.mode = mode;
    this.error = null;
    this.oncomplete = null;
    this.onerror = null;
    this.onabort = null;
    this._aborted = false;
    this._finished = false;
    this._pendingOps = 0;
    this._snapshots = new Map();
    if (mode === "readwrite" || mode === "versionchange") {
      for (const name of this._storeNames) {
        const s = this._db._stores.get(name);
        if (s) this._snapshots.set(name, s.snapshot());
      }
    }
    this._scheduleCheck();
  }

  objectStore(name) {
    const data = this._db._stores.get(name);
    if (!data) {
      throw new Error(`Object store "${name}" does not exist`);
    }
    return new MockIDBObjectStore(this, data);
  }

  _enqueue(fn) {
    const req = new MockIDBRequest(this);
    this._pendingOps += 1;
    queueMicrotask(() => {
      if (this._aborted) {
        this._opDone();
        return;
      }
      try {
        req.result = fn();
        if (req.onsuccess) {
          req.onsuccess({ target: req });
        }
      } catch (err) {
        req.error = err;
        this.error = err;
        if (req.onerror) {
          req.onerror({ target: req });
        }
        this._rollback();
        if (!this._finished) {
          this._finished = true;
          if (this.onerror) this.onerror({ target: this });
        }
      } finally {
        this._opDone();
      }
    });
    return req;
  }

  _opDone() {
    this._pendingOps = Math.max(0, this._pendingOps - 1);
    this._scheduleCheck();
  }

  _scheduleCheck() {
    queueMicrotask(() => {
      if (this._finished || this._aborted || this._pendingOps > 0) return;
      this._finished = true;
      if (this.oncomplete) {
        this.oncomplete({ target: this });
      }
    });
  }

  _rollback() {
    this._aborted = true;
    for (const [name, snap] of this._snapshots.entries()) {
      const store = this._db._stores.get(name);
      if (store) {
        store.records = snap;
      }
    }
  }

  abort() {
    if (this._finished) return;
    this._rollback();
    this._finished = true;
    queueMicrotask(() => {
      if (this.onabort) this.onabort({ target: this });
    });
  }
}

class MockIDBDatabase {
  constructor(name, version, backingStores) {
    this.name = name;
    this.version = version;
    this._stores = backingStores;
    this.objectStoreNames = makeDomList(() => Array.from(this._stores.keys()));
    this.onversionchange = null;
    this.onclose = null;
  }

  createObjectStore(name, options = {}) {
    const data = new MockStoreData(name, options.keyPath);
    this._stores.set(name, data);
    return new MockIDBObjectStore(
      this._activeUpgradeTx ?? new MockIDBTransaction(this, [name], "versionchange"),
      data
    );
  }

  transaction(storeNames, mode = "readonly") {
    return new MockIDBTransaction(this, storeNames, mode);
  }

  close() {
    // No-op in mock
  }
}

class MockIDBFactory {
  constructor() {
    this._databases = new Map(); // name -> { version, stores: Map<string, MockStoreData> }
  }

  reset() {
    this._databases.clear();
  }

  open(name, requestedVersion) {
    const req = {
      result: null,
      error: null,
      transaction: null,
      onupgradeneeded: null,
      onsuccess: null,
      onerror: null,
      onblocked: null,
    };

    queueMicrotask(() => {
      let entry = this._databases.get(name);
      const oldVersion = entry ? entry.version : 0;
      const targetVersion = requestedVersion ?? (entry ? entry.version : 1);

      if (!entry) {
        entry = { version: 0, stores: new Map() };
        this._databases.set(name, entry);
      }

      const db = new MockIDBDatabase(name, targetVersion, entry.stores);
      req.result = db;

      if (targetVersion > oldVersion) {
        entry.version = targetVersion;
        const upgradeTx = new MockIDBTransaction(
          db,
          Array.from(entry.stores.keys()),
          "versionchange"
        );
        db._activeUpgradeTx = upgradeTx;
        req.transaction = upgradeTx;
        upgradeTx.oncomplete = () => {
          db._activeUpgradeTx = null;
          req.transaction = null;
          if (req.onsuccess) req.onsuccess({ target: req });
        };
        if (req.onupgradeneeded) {
          req.onupgradeneeded({
            target: req,
            oldVersion,
            newVersion: targetVersion,
          });
        }
      } else {
        if (req.onsuccess) req.onsuccess({ target: req });
      }
    });

    return req;
  }
}

module.exports = {
  MockIDBFactory,
  MockIDBKeyRange,
};
