// IndexedDB Storage Adapter complet pour PWA / Mode Hors-Ligne
import { getActiveDBName, getActivePractitionerId, getActivePractitioner } from './practitionerService';

const DB_VERSION = 7; // Montée de version pour Certificats & Attestations Médicales (Bloc 6)

const STORE_PATIENTS = 'patients';
const STORE_WAITING = 'waiting_room';
const STORE_AGENDA = 'agenda';
const STORE_CONSULTATIONS = 'consultations';
const STORE_PRESCRIPTIONS = 'prescriptions';
const STORE_INVOICES = 'invoices';
const STORE_BORDEREAUX = 'cnam_bordereaux';
const STORE_CERTIFICATES = 'certificates';

// ==============================================================
// CACHE MÉMOIRE L1 RÉACTIF & HELPERS INDEXES INDEXEDDB
// Cloisonné strictement par base praticien (activeDbName)
// ==============================================================
const l1Cache = {
  dbName: null,
  patients: null,
  patientsById: null,
  consultations: null,
  consultationsByPatient: new Map(),
  prescriptions: null,
  prescriptionsByPatient: new Map(),
  invoices: null,
  invoicesByPatient: new Map(),
  certificates: null,
  certificatesByPatient: new Map(),
  bordereaux: null,
  appointments: null,
  appointmentsByDate: new Map(),
  waitingByDate: new Map(),
  inflight: {
    patients: null,
    consultations: null,
    prescriptions: null,
    invoices: null,
    certificates: null,
    bordereaux: null,
    appointments: null
  },
  versions: {
    patients: 0,
    consultations: 0,
    prescriptions: 0,
    invoices: 0,
    certificates: 0,
    bordereaux: 0,
    appointments: 0,
    waiting: 0
  }
};

function resetAllCaches(newDbName = getActiveDBName()) {
  l1Cache.dbName = newDbName;
  l1Cache.patients = null;
  l1Cache.patientsById = null;
  l1Cache.consultations = null;
  l1Cache.consultationsByPatient.clear();
  l1Cache.prescriptions = null;
  l1Cache.prescriptionsByPatient.clear();
  l1Cache.invoices = null;
  l1Cache.invoicesByPatient.clear();
  l1Cache.certificates = null;
  l1Cache.certificatesByPatient.clear();
  l1Cache.bordereaux = null;
  l1Cache.appointments = null;
  l1Cache.appointmentsByDate.clear();
  l1Cache.waitingByDate.clear();
  for (const k of Object.keys(l1Cache.inflight)) {
    l1Cache.inflight[k] = null;
  }
  for (const k of Object.keys(l1Cache.versions)) {
    l1Cache.versions[k]++;
  }
}

function ensureCacheContext() {
  const activeDb = getActiveDBName();
  if (l1Cache.dbName !== activeDb) {
    resetAllCaches(activeDb);
  }
}

function invalidateCacheScope(scope = 'all') {
  ensureCacheContext();
  switch (scope) {
    case 'patients':
      l1Cache.patients = null;
      l1Cache.patientsById = null;
      l1Cache.inflight.patients = null;
      l1Cache.versions.patients++;
      break;
    case 'consultations':
      l1Cache.consultations = null;
      l1Cache.consultationsByPatient.clear();
      l1Cache.inflight.consultations = null;
      l1Cache.versions.consultations++;
      break;
    case 'prescriptions':
      l1Cache.prescriptions = null;
      l1Cache.prescriptionsByPatient.clear();
      l1Cache.inflight.prescriptions = null;
      l1Cache.versions.prescriptions++;
      break;
    case 'invoices':
      l1Cache.invoices = null;
      l1Cache.invoicesByPatient.clear();
      l1Cache.inflight.invoices = null;
      l1Cache.versions.invoices++;
      break;
    case 'certificates':
      l1Cache.certificates = null;
      l1Cache.certificatesByPatient.clear();
      l1Cache.inflight.certificates = null;
      l1Cache.versions.certificates++;
      break;
    case 'bordereaux':
      l1Cache.bordereaux = null;
      l1Cache.inflight.bordereaux = null;
      l1Cache.versions.bordereaux++;
      break;
    case 'appointments':
      l1Cache.appointments = null;
      l1Cache.appointmentsByDate.clear();
      l1Cache.inflight.appointments = null;
      l1Cache.versions.appointments++;
      break;
    case 'waiting':
      l1Cache.waitingByDate.clear();
      l1Cache.versions.waiting++;
      break;
    case 'all':
    default:
      resetAllCaches(getActiveDBName());
      break;
  }
}

export function clearStorageCache() {
  resetAllCaches(getActiveDBName());
}

/**
 * Interroge un objectStore via son index 'patientId' en gérant de manière transparente
 * les clés historiques Number et String sans balayage complet de la table.
 */
function queryStoreByPatientId(store, patientId) {
  return new Promise((resolve, reject) => {
    if (patientId === undefined || patientId === null || patientId === '') {
      resolve([]);
      return;
    }

    if (!store.indexNames || !store.indexNames.contains('patientId')) {
      const req = store.getAll();
      req.onsuccess = () => {
        const pid = String(patientId);
        resolve((req.result || []).filter(item => String(item.patientId) === pid));
      };
      req.onerror = () => reject(req.error);
      return;
    }

    const index = store.index('patientId');
    const strKey = String(patientId);
    const numKey = Number(patientId);
    const hasDistinctNumKey = !Number.isNaN(numKey) && String(numKey) === strKey.trim();

    if (!hasDistinctNumKey) {
      const req = index.getAll(strKey);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
      return;
    }

    let strResults = null;
    let numResults = null;
    let settled = false;

    const tryFinish = () => {
      if (settled || strResults === null || numResults === null) return;
      settled = true;
      if (numResults.length === 0) return resolve(strResults);
      if (strResults.length === 0) return resolve(numResults);
      const merged = new Map();
      for (const item of numResults) merged.set(item.id, item);
      for (const item of strResults) merged.set(item.id, item);
      resolve(Array.from(merged.values()));
    };

    const reqStr = index.getAll(strKey);
    reqStr.onsuccess = () => { strResults = reqStr.result || []; tryFinish(); };
    reqStr.onerror = () => { if (!settled) { settled = true; reject(reqStr.error); } };

    const reqNum = index.getAll(numKey);
    reqNum.onsuccess = () => { numResults = reqNum.result || []; tryFinish(); };
    reqNum.onerror = () => { if (!settled) { settled = true; reject(reqNum.error); } };
  });
}

function queryStoreByIndexKey(store, indexName, keyValue, fallbackFilter) {
  return new Promise((resolve, reject) => {
    if (store.indexNames && store.indexNames.contains(indexName)) {
      const req = store.index(indexName).getAll(keyValue);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
      return;
    }
    const req = store.getAll();
    req.onsuccess = () => {
      const all = req.result || [];
      resolve(fallbackFilter ? all.filter(fallbackFilter) : all);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getAllCachedStore({ storeName, cacheKey, sortFn = null, checkExists = false }) {
  ensureCacheContext();
  if (l1Cache[cacheKey]) {
    return [...l1Cache[cacheKey]];
  }
  if (l1Cache.inflight[cacheKey]) {
    const list = await l1Cache.inflight[cacheKey];
    return [...list];
  }

  const capturedDb = l1Cache.dbName;
  const capturedVersion = l1Cache.versions[cacheKey];

  const promise = (async () => {
    const db = await openDB();
    if (checkExists && !db.objectStoreNames.contains(storeName)) {
      return [];
    }
    const list = await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    if (sortFn) list.sort(sortFn);
    if (l1Cache.dbName === capturedDb && l1Cache.versions[cacheKey] === capturedVersion) {
      l1Cache[cacheKey] = list;
    }
    return list;
  })();

  l1Cache.inflight[cacheKey] = promise;
  try {
    const result = await promise;
    return [...result];
  } finally {
    if (l1Cache.inflight[cacheKey] === promise) {
      l1Cache.inflight[cacheKey] = null;
    }
  }
}

async function getByPatientCachedStore({
  storeName,
  cacheKey,
  byPatientMap,
  patientId,
  sortFn = null,
  filterFn = null,
  checkExists = false
}) {
  ensureCacheContext();
  const pid = String(patientId);

  if (l1Cache[cacheKey]) {
    const filtered = l1Cache[cacheKey].filter(item => String(item.patientId) === pid && (!filterFn || filterFn(item)));
    if (sortFn) filtered.sort(sortFn);
    return filtered;
  }

  if (byPatientMap.has(pid)) {
    return [...byPatientMap.get(pid)];
  }

  const capturedDb = l1Cache.dbName;
  const capturedVersion = l1Cache.versions[cacheKey];
  const db = await openDB();

  if (checkExists && !db.objectStoreNames.contains(storeName)) {
    return [];
  }

  const rawList = await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    queryStoreByPatientId(store, patientId).then(resolve, reject);
  });

  const filtered = filterFn ? rawList.filter(filterFn) : rawList;
  if (sortFn) filtered.sort(sortFn);

  if (l1Cache.dbName === capturedDb && l1Cache.versions[cacheKey] === capturedVersion) {
    byPatientMap.set(pid, filtered);
  }
  return [...filtered];
}

// ==============================================================
// SYSTÈME DE NOTIFICATION DES MODIFICATIONS (AUTO-BACKUP HOOK)
// ==============================================================
const dataChangeListeners = new Set();
let isSyncImporting = false;

export function setSyncImporting(active) {
  isSyncImporting = Boolean(active);
}

function getTombstoneStorageKey(suffix) {
  const pid = getActivePractitionerId();
  return pid && pid !== 'default' ? `${suffix}_${pid}` : suffix;
}

function buildCompactPatientRef(p) {
  if (!p) return null;
  return {
    id: Number(p.id) || String(p.id),
    numfch: String(p.numfch || '').trim(),
    nom: String(p.nom || '').trim(),
    prenom: String(p.prenom || '').trim(),
    birthdate: String(p.birthdate || '').trim(),
    cin: String(p.cin || '').trim()
  };
}

export function getSyncTombstones() {
  try {
    const raw = localStorage.getItem(getTombstoneStorageKey('docpocket_sync_tombstones_v1'));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function recordSyncTombstone(op) {
  if (!op || !op.opId) return op;
  try {
    const key = getTombstoneStorageKey('docpocket_sync_tombstones_v1');
    const list = getSyncTombstones().filter(item => item && item.opId !== op.opId);
    list.unshift(op);
    if (list.length > 500) list.length = 500;
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  return op;
}

export function getAppliedTombstoneIds() {
  try {
    const raw = localStorage.getItem(getTombstoneStorageKey('docpocket_applied_tombstones_v1'));
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function markTombstoneApplied(opId) {
  if (!opId) return;
  try {
    const key = getTombstoneStorageKey('docpocket_applied_tombstones_v1');
    const arr = Array.from(getAppliedTombstoneIds());
    if (!arr.includes(opId)) {
      arr.unshift(opId);
      if (arr.length > 1000) arr.length = 1000;
      localStorage.setItem(key, JSON.stringify(arr));
    }
  } catch {}
}

export function onDataChange(listener) {
  dataChangeListeners.add(listener);
  return () => dataChangeListeners.delete(listener);
}

function invalidateCacheForAction(action) {
  if (!action) {
    invalidateCacheScope('all');
    return;
  }
  if (action.includes('patient') && action !== 'merge_patients' && action !== 'patient_bundle_merged') {
    invalidateCacheScope('patients');
  } else if (action.includes('waiting')) {
    invalidateCacheScope('waiting');
  } else if (action.includes('appointment')) {
    invalidateCacheScope('appointments');
  } else if (action.includes('consultation')) {
    invalidateCacheScope('consultations');
    invalidateCacheScope('patients');
  } else if (action.includes('prescription')) {
    invalidateCacheScope('prescriptions');
  } else if (action.includes('invoice')) {
    invalidateCacheScope('invoices');
    if (action === 'delete_invoice') invalidateCacheScope('bordereaux');
  } else if (action.includes('bordereau')) {
    invalidateCacheScope('bordereaux');
    invalidateCacheScope('invoices');
  } else if (action.includes('certificate')) {
    invalidateCacheScope('certificates');
  } else if (!action.includes('document')) {
    invalidateCacheScope('all');
  }
}

export function notifyDataChanged(action, details = {}) {
  invalidateCacheForAction(action);
  if (isSyncImporting) return; // Mode silencieux haute performance pendant la synchronisation par lots
  try {
    localStorage.setItem('docpocket_last_local_write', String(Date.now()));
  } catch (e) {
    // Silencieux
  }
  for (const listener of dataChangeListeners) {
    try {
      listener({ action, details, timestamp: Date.now() });
    } catch (e) {
      console.warn("Erreur notification changement base:", e);
    }
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    // Récupération dynamique du nom de base pour le praticien actif
    // (Praticien 'primary' -> 'DocPocketCabinetDB', autre -> 'DocPocketCabinetDB_<id>')
    const dbName = getActiveDBName();
    const request = indexedDB.open(dbName, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Store Patients
      if (!db.objectStoreNames.contains(STORE_PATIENTS)) {
        const store = db.createObjectStore(STORE_PATIENTS, { keyPath: 'id', autoIncrement: true });
        store.createIndex('fullname', 'fullname', { unique: false });
        store.createIndex('telephone', 'telephone', { unique: false });
        store.createIndex('cnamid', 'cnamid', { unique: false });
        store.createIndex('cin', 'cin', { unique: false });
        store.createIndex('numfch', 'numfch', { unique: false });
      }

      // Store Salle d'Attente (Bloc 2)
      if (!db.objectStoreNames.contains(STORE_WAITING)) {
        const waitingStore = db.createObjectStore(STORE_WAITING, { keyPath: 'id', autoIncrement: true });
        waitingStore.createIndex('patientId', 'patientId', { unique: false });
        waitingStore.createIndex('date', 'date', { unique: false });
        waitingStore.createIndex('status', 'status', { unique: false });
      }

      // Store Agenda / RDV (Bloc 2)
      if (!db.objectStoreNames.contains(STORE_AGENDA)) {
        const agendaStore = db.createObjectStore(STORE_AGENDA, { keyPath: 'id', autoIncrement: true });
        agendaStore.createIndex('patientId', 'patientId', { unique: false });
        agendaStore.createIndex('rdvDate', 'rdvDate', { unique: false });
      }

      // Store Consultations Médicales (Bloc 3)
      if (!db.objectStoreNames.contains(STORE_CONSULTATIONS)) {
        const consultStore = db.createObjectStore(STORE_CONSULTATIONS, { keyPath: 'id', autoIncrement: true });
        consultStore.createIndex('patientId', 'patientId', { unique: false });
        consultStore.createIndex('date', 'date', { unique: false });
      }

      // Store Prescriptions & Ordonnances Médicales (Bloc 4)
      if (!db.objectStoreNames.contains(STORE_PRESCRIPTIONS)) {
        const presStore = db.createObjectStore(STORE_PRESCRIPTIONS, { keyPath: 'id', autoIncrement: true });
        presStore.createIndex('patientId', 'patientId', { unique: false });
        presStore.createIndex('date', 'date', { unique: false });
        presStore.createIndex('type', 'type', { unique: false });
      }

      // Store Facturation & Quittances d'Honoraires (Bloc 5)
      if (!db.objectStoreNames.contains(STORE_INVOICES)) {
        const invoiceStore = db.createObjectStore(STORE_INVOICES, { keyPath: 'id', autoIncrement: true });
        invoiceStore.createIndex('patientId', 'patientId', { unique: false });
        invoiceStore.createIndex('date', 'date', { unique: false });
        invoiceStore.createIndex('modeReglement', 'modeReglement', { unique: false });
        invoiceStore.createIndex('statutBordereau', 'statutBordereau', { unique: false });
        invoiceStore.createIndex('bordereauId', 'bordereauId', { unique: false });
      }

      // Store Bordereaux CNAM Tiers-Payant (Bloc 5)
      if (!db.objectStoreNames.contains(STORE_BORDEREAUX)) {
        const bordStore = db.createObjectStore(STORE_BORDEREAUX, { keyPath: 'id', autoIncrement: true });
        bordStore.createIndex('numBordereau', 'numBordereau', { unique: false });
        bordStore.createIndex('dateCreation', 'dateCreation', { unique: false });
        bordStore.createIndex('statut', 'statut', { unique: false });
      }

      // Store Certificats & Attestations Médicales (Bloc 6)
      if (!db.objectStoreNames.contains(STORE_CERTIFICATES)) {
        const certStore = db.createObjectStore(STORE_CERTIFICATES, { keyPath: 'id', autoIncrement: true });
        certStore.createIndex('patientId', 'patientId', { unique: false });
        certStore.createIndex('date', 'date', { unique: false });
        certStore.createIndex('type', 'type', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Données types initiales (aucune donnée fictive)
const INITIAL_PATIENTS = [];

// -------------------------------------------------------------
// UTILITAIRES DE NORMALISATION ÉTAT CIVIL & CIVICITÉ
// -------------------------------------------------------------
export function normalizeMaritalStatus(val) {
  if (!val) return 'Célibataire';
  const v = String(val).toLowerCase().trim();
  if (v.includes('mari')) return 'Marié(e)';
  if (v.includes('divorc')) return 'Divorcé(e)';
  if (v.includes('veuf') || v.includes('veuv')) return 'Veuf(ve)';
  if (v.includes('celib')) return 'Célibataire';
  return val;
}

export function sanitizeCivility(civility, gender, etat_civil) {
  const c = String(civility || '').trim();
  const lower = c.toLowerCase();
  if (lower.includes('mari') || lower.includes('celib') || lower.includes('veuf') || lower.includes('divorc') || !c) {
    if (gender === 'F') {
      return etat_civil === 'Célibataire' ? 'Mlle' : 'Mme';
    }
    return 'M.';
  }
  return c;
}

export function sanitizePatientRecord(p) {
  if (!p) return p;
  const clone = { ...p };
  const civLower = String(clone.civility || '').toLowerCase();
  
  // Si civility contenait la situation matrimoniale (ex: "Marie(e)", "Celibataire")
  if (civLower.includes('mari') || civLower.includes('celib') || civLower.includes('veuf') || civLower.includes('divorc')) {
    if (!clone.etat_civil || clone.etat_civil === 'Célibataire') {
      clone.etat_civil = normalizeMaritalStatus(clone.civility);
    }
    clone.civility = sanitizeCivility(clone.civility, clone.gender, clone.etat_civil);
  } else if (!clone.etat_civil) {
    clone.etat_civil = 'Célibataire';
  }

  // S'assurer que le nom et prénom sont bien formattés
  if (clone.nom) {
    clone.nom = clone.nom.trim().toUpperCase();
  }
  if (clone.prenom) {
    clone.prenom = clone.prenom.trim();
  }
  clone.fullname = `${clone.nom || ''} ${clone.prenom || ''}`.trim();
  return clone;
}

// -------------------------------------------------------------
// RECHERCHE LIBRE, SENSIBLE & CLASSÉE PAR PERTINENCE DU BLOC PATIENTS
// (Nom, Prénom ou l'un d'eux, Date de naissance, N° CIN, N° de Fiche, Tél)
// -------------------------------------------------------------
function normalizeSearchText(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_'’.,/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

const patientSearchIndexCache = new WeakMap();

function getPatientSearchIndex(p) {
  if (p && typeof p === 'object') {
    const cached = patientSearchIndexCache.get(p);
    if (cached) return cached;
  }

  const nomNorm = normalizeSearchText(p.nom || '');
  const prenomNorm = normalizeSearchText(p.prenom || '');
  const fullnameNorm = `${nomNorm} ${prenomNorm}`.trim();
  const reverseFullname = `${prenomNorm} ${nomNorm}`.trim();
  const compactFull = fullnameNorm.replace(/\s+/g, '');
  const compactReverse = reverseFullname.replace(/\s+/g, '');
  const nameWords = fullnameNorm ? fullnameNorm.split(' ') : [];

  const numFicheRaw = (p.numfch || '').toLowerCase();
  const numFicheNorm = normalizeSearchText(p.numfch || '');
  const numFicheDigits = numFicheNorm.replace(/\D/g, '');
  const idStr = String(p.id || '');
  const cinStr = (p.cin || '').toLowerCase().replace(/\s/g, '');
  const telStr = (p.telephone || '').replace(/\s/g, '');
  const cnamStr = (p.cnamid || '').toLowerCase().replace(/\s/g, '');
  const etatCivilNorm = normalizeSearchText(p.etat_civil || '');

  const bdate = p.birthdate || p.date_naissance || '';
  let frDate = '';
  let cleanB = '';
  if (bdate) {
    const parts = bdate.split(/[-/]/);
    if (parts.length === 3) {
      frDate = parts[0].length === 4
        ? `${parts[2]}/${parts[1]}/${parts[0]}`
        : `${parts[0]}/${parts[1]}/${parts[2]}`;
    }
    cleanB = bdate.replace(/[^\d]/g, '');
  }

  const idx = {
    nomNorm,
    prenomNorm,
    fullnameNorm,
    reverseFullname,
    compactFull,
    compactReverse,
    nameWords,
    numFicheRaw,
    numFicheNorm,
    numFicheDigits,
    idStr,
    cinStr,
    telStr,
    cnamStr,
    etatCivilNorm,
    bdateLower: bdate ? bdate.toLowerCase() : '',
    frDate,
    frDateDash: frDate ? frDate.replace(/\//g, '-') : '',
    cleanB,
    combined: `${fullnameNorm} ${numFicheNorm} ${cinStr} ${telStr} ${cnamStr} ${bdate ? bdate.toLowerCase() : ''} ${frDate} ${cleanB}`
  };

  if (p && typeof p === 'object') {
    patientSearchIndexCache.set(p, idx);
  }
  return idx;
}

export function scorePatientSearchMatch(p, search) {
  if (!search || !search.trim()) return 1;
  const rawQ = search.trim().toLowerCase();
  const qNorm = normalizeSearchText(rawQ);
  const compactQ = qNorm.replace(/\s+/g, '');
  const digitsOnlyQ = rawQ.replace(/\D/g, '');

  const idx = getPatientSearchIndex(p);
  const {
    nomNorm,
    prenomNorm,
    fullnameNorm,
    reverseFullname,
    compactFull,
    compactReverse,
    nameWords,
    numFicheRaw,
    numFicheNorm,
    idStr,
    cinStr,
    telStr,
    cnamStr,
    frDate,
    cleanB
  } = idx;

  // 1. Correspondances prioritaires Nom / Prénom (exact, début de champ, début de mot)
  if (qNorm) {
    if (nomNorm === qNorm || prenomNorm === qNorm || fullnameNorm === qNorm || reverseFullname === qNorm) {
      return 1200;
    }
    if (nomNorm.startsWith(qNorm) || prenomNorm.startsWith(qNorm)) {
      return 1000;
    }
    if (fullnameNorm.startsWith(qNorm) || reverseFullname.startsWith(qNorm)) {
      return 900;
    }
  }

  // 2. Début d'un mot composant le nom ou le prénom (ex: 'salah' -> 'BEN SALAH', 'ali' -> 'BEN ALI')
  if (qNorm && nameWords.some(w => w.startsWith(qNorm))) {
    return 750;
  }

  // 3. Numéro de fiche / ID dossier / CIN / Téléphone
  if (
    idStr === rawQ ||
    (digitsOnlyQ && idStr === digitsOnlyQ) ||
    (cinStr && (cinStr.startsWith(rawQ) || (digitsOnlyQ && cinStr.startsWith(digitsOnlyQ)))) ||
    (numFicheRaw && (numFicheRaw.startsWith(rawQ) || numFicheNorm.startsWith(qNorm))) ||
    (telStr && digitsOnlyQ && telStr.startsWith(digitsOnlyQ))
  ) {
    return 650;
  }

  // 4. Recherche multi-mots dans n'importe quel ordre (ex: 'ben kh', 'hamed ben', 'ali 1980')
  const tokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];
  if (tokens.length > 1) {
    if (tokens.every(tok => nameWords.some(w => w.startsWith(tok)))) {
      return 850;
    }
    if (tokens.every(tok => idx.combined.includes(tok))) {
      return 500;
    }
  }

  // 6. Noms composés saisis sans espace (ex: 'bensalah' <-> 'BEN SALAH')
  if (compactQ.length >= 2 && (compactFull.includes(compactQ) || compactReverse.includes(compactQ))) {
    return compactFull.startsWith(compactQ) || compactReverse.startsWith(compactQ) ? 700 : 350;
  }

  // 6. Sous-chaîne générale sur tous les critères
  const compactRawQ = rawQ.replace(/\s+/g, '');
  if (
    (qNorm && (
      nomNorm.includes(qNorm) ||
      prenomNorm.includes(qNorm) ||
      fullnameNorm.includes(qNorm) ||
      reverseFullname.includes(qNorm) ||
      numFicheNorm.includes(qNorm)
    )) ||
    (numFicheRaw && numFicheRaw.includes(rawQ)) ||
    (digitsOnlyQ && idx.numFicheDigits.includes(digitsOnlyQ)) ||
    (cinStr && (cinStr.includes(rawQ) || (digitsOnlyQ && cinStr.includes(digitsOnlyQ)))) ||
    (idx.bdateLower && (
      idx.bdateLower.includes(rawQ) ||
      frDate.includes(rawQ) ||
      idx.frDateDash.includes(rawQ) ||
      (digitsOnlyQ.length >= 2 && cleanB.includes(digitsOnlyQ))
    )) ||
    (telStr && telStr.includes(compactRawQ)) ||
    (cnamStr && cnamStr.includes(compactRawQ)) ||
    (idx.etatCivilNorm && idx.etatCivilNorm.includes(qNorm))
  ) {
    return 200;
  }

  return 0;
}

export function matchPatientFreeSearch(p, search) {
  return scorePatientSearchMatch(p, search) > 0;
}

export function searchPatientsRanked(patientsList = [], search = '', limit = null) {
  if (!Array.isArray(patientsList) || patientsList.length === 0) return [];
  if (!search || !search.trim()) {
    return limit ? patientsList.slice(0, limit) : [...patientsList];
  }

  const scored = [];
  for (let i = 0; i < patientsList.length; i++) {
    const p = patientsList[i];
    const score = scorePatientSearchMatch(p, search);
    if (score > 0) {
      scored.push({ p, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const nomA = a.p.nom || '';
    const nomB = b.p.nom || '';
    if (nomA !== nomB) return nomA.localeCompare(nomB);
    return (a.p.prenom || '').localeCompare(b.p.prenom || '');
  });

  const max = limit && limit > 0 ? Math.min(limit, scored.length) : scored.length;
  const result = new Array(max);
  for (let i = 0; i < max; i++) {
    result[i] = scored[i].p;
  }
  return result;
}

// -------------------------------------------------------------
// PATIENTS CRUD
// -------------------------------------------------------------
const DEMO_PATIENT_NUMFCHS = ['F-2026-001', 'F-2026-002', 'F-2026-003'];
const DEMO_PATIENT_NAMES = ['BEN SALAH MOHAMED', 'TRABELSI FATMA', 'GHARBI YASSINE'];

export async function getAllPatients(search = '') {
  ensureCacheContext();

  if (l1Cache.patients) {
    if (search.trim() !== '') {
      return l1Cache.patients.filter(p => matchPatientFreeSearch(p, search));
    }
    return [...l1Cache.patients];
  }

  let promise = l1Cache.inflight.patients;
  if (!promise) {
    const capturedDb = l1Cache.dbName;
    const capturedVersion = l1Cache.versions.patients;

    promise = (async () => {
      const db = await openDB();
      let rawPatients = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_PATIENTS, 'readonly');
        const store = tx.objectStore(STORE_PATIENTS);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });

      // Purge automatique de tout dossier fictif résiduel
      const isDemoPatient = (p) =>
        DEMO_PATIENT_NUMFCHS.includes(p.numfch) ||
        DEMO_PATIENT_NAMES.includes((p.fullname || '').trim().toUpperCase());

      if (rawPatients.some(isDemoPatient)) {
        const demoIds = rawPatients.filter(isDemoPatient).map(p => p.id).filter(Boolean);
        if (demoIds.length > 0) {
          await new Promise((resolve) => {
            const wTx = db.transaction(STORE_PATIENTS, 'readwrite');
            const wStore = wTx.objectStore(STORE_PATIENTS);
            demoIds.forEach(id => wStore.delete(id));
            wTx.oncomplete = () => resolve();
            wTx.onerror = () => resolve();
          });
        }
        rawPatients = rawPatients.filter(p => !isDemoPatient(p));
      }

      if (!rawPatients || rawPatients.length === 0) {
        if (l1Cache.dbName === capturedDb && l1Cache.versions.patients === capturedVersion) {
          l1Cache.patients = [];
          l1Cache.patientsById = new Map();
        }
        return [];
      }

      // Assainir tous les dossiers patients (séparation civilité et état civil)
      const patients = rawPatients.map(sanitizePatientRecord);
      patients.sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));

      if (l1Cache.dbName === capturedDb && l1Cache.versions.patients === capturedVersion) {
        l1Cache.patients = patients;
        l1Cache.patientsById = new Map(patients.map(p => [String(p.id), p]));
      }
      return patients;
    })();

    l1Cache.inflight.patients = promise;
  }

  let patients;
  try {
    patients = await promise;
  } finally {
    if (l1Cache.inflight.patients === promise) {
      l1Cache.inflight.patients = null;
    }
  }

  if (search.trim() !== '') {
    return patients.filter(p => matchPatientFreeSearch(p, search));
  }
  return [...patients];
}

export async function getPatientById(id) {
  if (id === undefined || id === null || id === '') return null;
  ensureCacheContext();
  if (l1Cache.patientsById) {
    const cached = l1Cache.patientsById.get(String(id));
    return cached ? { ...cached } : null;
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, 'readonly');
    const store = tx.objectStore(STORE_PATIENTS);
    const request = store.get(Number(id));

    request.onsuccess = () => {
      if (request.result) {
        resolve(sanitizePatientRecord(request.result));
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function seedPatients() {
  return true;
}

/**
 * Vérifie si la liste de patients correspond aux données de démonstration initiales
 */
export function isDemoDatabase(patients) {
  if (!patients || patients.length === 0) return true;
  if (patients.length <= 3) {
    const demoNames = ['BEN SALAH', 'TRABELSI', 'GHARBI'];
    return patients.every(p => demoNames.includes((p.nom || '').trim().toUpperCase()));
  }
  return false;
}

/**
 * Nettoie les données de démonstration pour laisser place aux vraies données synchronisées
 */
export async function clearDemoDataIfPresent() {
  try {
    const db = await openDB();
    const patients = await getAllPatients();
    if (isDemoDatabase(patients)) {
      localStorage.setItem('docpocket_suppress_seed', 'true');
      const tx = db.transaction([STORE_PATIENTS, STORE_INVOICES], 'readwrite');
      tx.objectStore(STORE_PATIENTS).clear();
      tx.objectStore(STORE_INVOICES).clear();
      await new Promise((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      invalidateCacheScope('patients');
      invalidateCacheScope('invoices');
      return true;
    }
  } catch (err) {
    console.warn("Erreur clearDemoDataIfPresent:", err);
  }
  return false;
}

export async function savePatient(patient) {
  const db = await openDB();
  const sanitized = sanitizePatientRecord(patient);
  const patientData = {
    ...sanitized,
    fullname: `${sanitized.nom || ''} ${sanitized.prenom || ''}`.trim(),
    updatedAt: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, 'readwrite');
    const store = tx.objectStore(STORE_PATIENTS);
    let request;

    if (patientData.id !== undefined && patientData.id !== null) {
      request = store.put(patientData);
    } else {
      delete patientData.id;
      patientData.createdAt = new Date().toISOString();
      if (!patientData.derniere_visite) {
        patientData.derniere_visite = new Date().toISOString().split('T')[0];
      }
      request = store.add(patientData);
    }

    request.onsuccess = () => {
      const savedPat = { ...patientData, id: patientData.id || request.result };
      notifyDataChanged('save_patient', { id: request.result, data: savedPat });
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deletePatientById(id) {
  const db = await openDB();
  let deletedRef = { id: Number(id) };
  let deleteOp = null;

  try {
    const existing = await new Promise((res) => {
      const rTx = db.transaction(STORE_PATIENTS, 'readonly');
      const gReq = rTx.objectStore(STORE_PATIENTS).get(Number(id));
      gReq.onsuccess = () => res(gReq.result || null);
      gReq.onerror = () => res(null);
    });
    if (existing) {
      deletedRef = buildCompactPatientRef(existing);
    }
  } catch {}

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PATIENTS, 'readwrite');
    const store = tx.objectStore(STORE_PATIENTS);
    const request = store.delete(Number(id));

    request.onsuccess = () => {
      if (!isSyncImporting) {
        deleteOp = recordSyncTombstone({
          opId: `del_${Date.now()}_${id}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'delete_patient',
          timestamp: Date.now(),
          patient: deletedRef
        });
      }
      notifyDataChanged('delete_patient', { id, data: deletedRef, deleteOp });
      resolve(true);
    };
    request.onerror = () => reject(request.error);
  });
}

// -------------------------------------------------------------
// DÉTECTION DE DOUBLONS & FUSION DE DOSSIERS PATIENTS
// -------------------------------------------------------------
export function normalizeStrForMatch(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Recherche tous les doublons potentiels de patients dans la base locale
 * Critère principal : Même Nom + Prénom + Date de naissance
 * Critère secondaire : Même N° CIN ou N° CNAM identique
 */
export async function findDuplicatePatients() {
  const allPatients = await getAllPatients();
  const groupsMap = new Map();

  for (const p of allPatients) {
    const nomClean = normalizeStrForMatch(p.nom);
    const prenomClean = normalizeStrForMatch(p.prenom);
    const birthClean = (p.birthdate || '').trim();
    const cinClean = (p.cin || '').trim();

    // 1. Règle clé : Nom + Prénom identiques ET Date de naissance identique
    if (nomClean && prenomClean && birthClean) {
      const key = `identity:${nomClean}|${prenomClean}|${birthClean}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          reason: `Même Identité & Date de Naissance (${p.nom.toUpperCase()} ${p.prenom} • ${birthClean})`,
          patients: []
        });
      }
      groupsMap.get(key).patients.push(p);
    } else if (cinClean && cinClean.length >= 7) {
      // 2. Règle alternative : Même CIN (si date de naissance non renseignée)
      const key = `cin:${cinClean}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          reason: `Même Numéro de CIN (${cinClean})`,
          patients: []
        });
      }
      // Éviter d'ajouter plusieurs fois le même patient
      if (!groupsMap.get(key).patients.some(item => item.id === p.id)) {
        groupsMap.get(key).patients.push(p);
      }
    }
  }

  // Ne garder que les groupes contenant au moins 2 dossiers distincts
  const duplicates = [];
  for (const [key, group] of groupsMap.entries()) {
    if (group.patients.length > 1) {
      // Dédupliquer par ID
      const uniquePatients = Array.from(new Map(group.patients.map(p => [p.id, p])).values());
      if (uniquePatients.length > 1) {
        duplicates.push({
          key,
          reason: group.reason,
          patients: uniquePatients
        });
      }
    }
  }

  return duplicates;
}

/**
 * Fusionne un ou plusieurs dossiers sources secondaires vers un dossier cible principal
 * Rapproche toutes les consultations, ordonnances, factures et antécédents vers la fiche cible
 */
export async function mergePatients(targetPatientId, sourcePatientIds = []) {
  if (!targetPatientId || !sourcePatientIds || sourcePatientIds.length === 0) {
    throw new Error("Paramètres de fusion invalides.");
  }

  const db = await openDB();
  const allPatients = await getAllPatients();

  const targetPatient = allPatients.find(p => String(p.id) === String(targetPatientId));
  if (!targetPatient) throw new Error("Dossier principal cible introuvable.");

  const sourcePatients = allPatients.filter(p => sourcePatientIds.map(String).includes(String(p.id)) && String(p.id) !== String(targetPatientId));
  if (sourcePatients.length === 0) throw new Error("Aucun dossier secondaire à fusionner.");

  // 1. Fusionner les informations démographiques et médicales
  const updatedTarget = { ...targetPatient };

  for (const src of sourcePatients) {
    // Compléter les champs vides depuis le dossier secondaire
    if (!updatedTarget.telephone && src.telephone) updatedTarget.telephone = src.telephone;
    if (!updatedTarget.cin && src.cin) updatedTarget.cin = src.cin;
    if (!updatedTarget.cnamid && src.cnamid) updatedTarget.cnamid = src.cnamid;
    if ((!updatedTarget.caisse || updatedTarget.caisse === 'Sans Caisse') && src.caisse) updatedTarget.caisse = src.caisse;
    if (!updatedTarget.apci && src.apci) {
      updatedTarget.apci = src.apci;
      updatedTarget.apciLabel = src.apciLabel;
    }
    if (!updatedTarget.city && src.city) updatedTarget.city = src.city;
    if (!updatedTarget.adress && src.adress) updatedTarget.adress = src.adress;
    if (!updatedTarget.birthdate && src.birthdate) updatedTarget.birthdate = src.birthdate;
    if (!updatedTarget.quality && src.quality) updatedTarget.quality = src.quality;
    if (!updatedTarget.filiere && src.filiere) updatedTarget.filiere = src.filiere;
    if (!updatedTarget.etat_civil && src.etat_civil) updatedTarget.etat_civil = src.etat_civil;

    // Fusion intelligente des allergies
    if (src.allergies && src.allergies.trim()) {
      if (!updatedTarget.allergies || !updatedTarget.allergies.trim()) {
        updatedTarget.allergies = src.allergies.trim();
      } else if (!updatedTarget.allergies.toLowerCase().includes(src.allergies.toLowerCase().trim())) {
        updatedTarget.allergies = `${updatedTarget.allergies} ; ${src.allergies.trim()}`;
      }
    }

    // Fusion intelligente des antécédents médicaux
    if (src.atcd_medicaux && src.atcd_medicaux.trim()) {
      if (!updatedTarget.atcd_medicaux || !updatedTarget.atcd_medicaux.trim()) {
        updatedTarget.atcd_medicaux = src.atcd_medicaux.trim();
      } else if (!updatedTarget.atcd_medicaux.includes(src.atcd_medicaux.trim())) {
        updatedTarget.atcd_medicaux = `${updatedTarget.atcd_medicaux}\n[Fusion dossier ${src.numfch || src.id}] : ${src.atcd_medicaux.trim()}`;
      }
    }

    // Fusion antécédents chirurgicaux
    if (src.atcd_chirurgicaux && src.atcd_chirurgicaux.trim()) {
      if (!updatedTarget.atcd_chirurgicaux || !updatedTarget.atcd_chirurgicaux.trim()) {
        updatedTarget.atcd_chirurgicaux = src.atcd_chirurgicaux.trim();
      } else if (!updatedTarget.atcd_chirurgicaux.includes(src.atcd_chirurgicaux.trim())) {
        updatedTarget.atcd_chirurgicaux = `${updatedTarget.atcd_chirurgicaux}\n${src.atcd_chirurgicaux.trim()}`;
      }
    }

    // Fusion antécédents familiaux
    if (src.atcd_familiaux && src.atcd_familiaux.trim()) {
      if (!updatedTarget.atcd_familiaux || !updatedTarget.atcd_familiaux.trim()) {
        updatedTarget.atcd_familiaux = src.atcd_familiaux.trim();
      } else if (!updatedTarget.atcd_familiaux.includes(src.atcd_familiaux.trim())) {
        updatedTarget.atcd_familiaux = `${updatedTarget.atcd_familiaux}\n${src.atcd_familiaux.trim()}`;
      }
    }

    // Dernière visite (garder la plus récente)
    if (src.derniere_visite && (!updatedTarget.derniere_visite || src.derniere_visite > updatedTarget.derniere_visite)) {
      updatedTarget.derniere_visite = src.derniere_visite;
    }
  }

  const srcIds = sourcePatients.map(p => String(p.id));

  // 2. Cascade : Rattachement de toutes les consultations
  let consultsMoved = 0;
  const txConsults = db.transaction(STORE_CONSULTATIONS, 'readwrite');
  const storeConsults = txConsults.objectStore(STORE_CONSULTATIONS);
  const allConsults = await new Promise((res, rej) => {
    const r = storeConsults.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
  for (const c of allConsults) {
    if (srcIds.includes(String(c.patientId))) {
      c.patientId = targetPatient.id;
      c.patientName = targetPatient.fullname;
      storeConsults.put(c);
      consultsMoved++;
    }
  }
  await new Promise(res => { txConsults.oncomplete = res; });

  // 3. Cascade : Rattachement de toutes les ordonnances
  let prescsMoved = 0;
  const txPrescs = db.transaction(STORE_PRESCRIPTIONS, 'readwrite');
  const storePrescs = txPrescs.objectStore(STORE_PRESCRIPTIONS);
  const allPrescs = await new Promise((res, rej) => {
    const r = storePrescs.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
  for (const p of allPrescs) {
    if (srcIds.includes(String(p.patientId))) {
      p.patientId = targetPatient.id;
      p.patientName = targetPatient.fullname;
      storePrescs.put(p);
      prescsMoved++;
    }
  }
  await new Promise(res => { txPrescs.oncomplete = res; });

  // 4. Cascade : Rattachement de toutes les quittances et factures
  let invoicesMoved = 0;
  const txInvoices = db.transaction(STORE_INVOICES, 'readwrite');
  const storeInvoices = txInvoices.objectStore(STORE_INVOICES);
  const allInvoices = await new Promise((res, rej) => {
    const r = storeInvoices.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
  for (const inv of allInvoices) {
    if (srcIds.includes(String(inv.patientId))) {
      inv.patientId = targetPatient.id;
      inv.patientName = targetPatient.fullname;
      storeInvoices.put(inv);
      invoicesMoved++;
    }
  }
  await new Promise(res => { txInvoices.oncomplete = res; });

  // 5. Cascade : Salle d'attente
  let waitingMoved = 0;
  const txWaiting = db.transaction(STORE_WAITING, 'readwrite');
  const storeWaiting = txWaiting.objectStore(STORE_WAITING);
  const allWaiting = await new Promise((res, rej) => {
    const r = storeWaiting.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
  for (const w of allWaiting) {
    if (srcIds.includes(String(w.patientId))) {
      w.patientId = targetPatient.id;
      w.patientName = targetPatient.fullname;
      storeWaiting.put(w);
      waitingMoved++;
    }
  }
  await new Promise(res => { txWaiting.oncomplete = res; });

  // 6. Cascade : Agenda & Rendez-vous
  let agendaMoved = 0;
  const txAgenda = db.transaction(STORE_AGENDA, 'readwrite');
  const storeAgenda = txAgenda.objectStore(STORE_AGENDA);
  const allAgenda = await new Promise((res, rej) => {
    const r = storeAgenda.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
  for (const a of allAgenda) {
    if (srcIds.includes(String(a.patientId))) {
      a.patientId = targetPatient.id;
      a.patientName = targetPatient.fullname;
      storeAgenda.put(a);
      agendaMoved++;
    }
  }
  await new Promise(res => { txAgenda.oncomplete = res; });

  // 7. Supprimer les dossiers secondaires et sauvegarder la fiche cible
  updatedTarget.updatedAt = new Date().toISOString();
  const txPatients = db.transaction(STORE_PATIENTS, 'readwrite');
  const storePatients = txPatients.objectStore(STORE_PATIENTS);
  for (const src of sourcePatients) {
    storePatients.delete(Number(src.id));
  }
  storePatients.put(updatedTarget);
  await new Promise(res => { txPatients.oncomplete = res; });

  let mergeOp = null;
  if (!isSyncImporting) {
    mergeOp = recordSyncTombstone({
      opId: `merge_${Date.now()}_${targetPatientId}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'merge_patients',
      timestamp: Date.now(),
      target: buildCompactPatientRef(updatedTarget),
      sources: sourcePatients.map(buildCompactPatientRef)
    });
  }

  notifyDataChanged('merge_patients', {
    targetId: targetPatientId,
    sourceIds: sourcePatientIds,
    targetPatient: updatedTarget,
    sourcePatients,
    mergeOp
  });

  return {
    targetPatient: updatedTarget,
    mergedCount: sourcePatients.length,
    consultsMoved,
    prescsMoved,
    invoicesMoved,
    waitingMoved,
    agendaMoved
  };
}

/**
 * Fusionne plusieurs groupes de doublons en masse (traitement par lots)
 */
export async function mergeMultipleDuplicateGroups(groupsToMerge = [], onProgress = null) {
  let totalPatientsMerged = 0;
  let totalConsults = 0;
  let totalPrescs = 0;
  let totalInvoices = 0;
  let processedCount = 0;

  for (let i = 0; i < groupsToMerge.length; i++) {
    const item = groupsToMerge[i];
    if (onProgress) {
      onProgress({ current: i + 1, total: groupsToMerge.length, item });
    }
    try {
      const res = await mergePatients(item.targetId, item.sourceIds);
      totalPatientsMerged += res.mergedCount || 0;
      totalConsults += res.consultsMoved || 0;
      totalPrescs += res.prescsMoved || 0;
      totalInvoices += res.invoicesMoved || 0;
      processedCount++;
    } catch (err) {
      console.warn(`Erreur fusion groupe ${i}:`, err);
    }
  }

  return {
    success: true,
    processedCount,
    totalPatientsMerged,
    totalConsults,
    totalPrescs,
    totalInvoices
  };
}

// -------------------------------------------------------------
// SALLE D'ATTENTE (WAITING ROOM)
// -------------------------------------------------------------
export async function getTodayWaitingList(targetDate = null) {
  ensureCacheContext();
  const dateStr = targetDate || new Date().toISOString().split('T')[0];

  if (l1Cache.waitingByDate.has(dateStr)) {
    return [...l1Cache.waitingByDate.get(dateStr)];
  }

  const capturedDb = l1Cache.dbName;
  const capturedVersion = l1Cache.versions.waiting;
  const db = await openDB();

  const todayList = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WAITING, 'readonly');
    const store = tx.objectStore(STORE_WAITING);
    queryStoreByIndexKey(store, 'date', dateStr, item => item.date === dateStr)
      .then((list) => {
        const sorted = [...list].sort((a, b) => (a.order || 0) - (b.order || 0));
        resolve(sorted);
      }, reject);
  });

  if (l1Cache.dbName === capturedDb && l1Cache.versions.waiting === capturedVersion) {
    l1Cache.waitingByDate.set(dateStr, todayList);
  }
  return [...todayList];
}

export async function addToWaitingRoom(patient, motif = '', isUrgent = false) {
  const db = await openDB();
  const dateStr = new Date().toISOString().split('T')[0];
  const now = new Date();
  const arrivalTime = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const currentList = await getTodayWaitingList(dateStr);
  const nextOrder = currentList.length + 1;

  const entry = {
    patientId: patient.id,
    patientName: `${patient.nom} ${patient.prenom}`,
    numfch: patient.numfch || '',
    telephone: patient.telephone || '',
    caisse: patient.caisse || '',
    apci: patient.apci || '',
    date: dateStr,
    arrivalTime: arrivalTime,
    timestamp: now.getTime(),
    order: nextOrder,
    motif: motif || 'Consultation standard',
    isUrgent: Boolean(isUrgent),
    status: 'waiting' // 'waiting' | 'in_consultation' | 'finished'
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WAITING, 'readwrite');
    const store = tx.objectStore(STORE_WAITING);
    const request = store.add(entry);

    request.onsuccess = () => {
      notifyDataChanged('add_waiting', { id: request.result });
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function updateWaitingStatus(id, newStatus) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WAITING, 'readwrite');
    const store = tx.objectStore(STORE_WAITING);
    const getReq = store.get(Number(id));

    getReq.onsuccess = () => {
      const item = getReq.result;
      if (!item) return reject(new Error('Entrée non trouvée'));
      item.status = newStatus;
      if (newStatus === 'in_consultation') {
        item.consultAt = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      } else if (newStatus === 'finished') {
        item.finishedAt = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      }

      const updateReq = store.put(item);
      updateReq.onsuccess = () => {
        notifyDataChanged('update_waiting', { id, status: newStatus });
        resolve(item);
      };
      updateReq.onerror = () => reject(updateReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

export async function removeFromWaitingRoom(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WAITING, 'readwrite');
    const store = tx.objectStore(STORE_WAITING);
    const request = store.delete(Number(id));

    request.onsuccess = () => {
      notifyDataChanged('remove_waiting', { id });
      resolve(true);
    };
    request.onerror = () => reject(request.error);
  });
}

// -------------------------------------------------------------
// BLOC 2 : AGENDA & RENDEZ-VOUS
// -------------------------------------------------------------
export async function getAppointments(targetDate = null) {
  ensureCacheContext();
  const sortByTime = (a, b) => (a.rdvTime || '').localeCompare(b.rdvTime || '');

  if (targetDate) {
    if (l1Cache.appointments) {
      return l1Cache.appointments.filter(a => a.rdvDate === targetDate);
    }
    if (l1Cache.appointmentsByDate.has(targetDate)) {
      return [...l1Cache.appointmentsByDate.get(targetDate)];
    }

    const capturedDb = l1Cache.dbName;
    const capturedVersion = l1Cache.versions.appointments;
    const db = await openDB();
    const list = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AGENDA, 'readonly');
      const store = tx.objectStore(STORE_AGENDA);
      queryStoreByIndexKey(store, 'rdvDate', targetDate, a => a.rdvDate === targetDate)
        .then(res => {
          const sorted = [...res].sort(sortByTime);
          resolve(sorted);
        }, reject);
    });

    if (l1Cache.dbName === capturedDb && l1Cache.versions.appointments === capturedVersion) {
      l1Cache.appointmentsByDate.set(targetDate, list);
    }
    return [...list];
  }

  return getAllCachedStore({
    storeName: STORE_AGENDA,
    cacheKey: 'appointments',
    sortFn: sortByTime
  });
}

export async function saveAppointment(appointment) {
  const db = await openDB();
  const item = {
    ...appointment,
    updatedAt: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AGENDA, 'readwrite');
    const store = tx.objectStore(STORE_AGENDA);
    let request;

    if (item.id !== undefined && item.id !== null) {
      request = store.put(item);
    } else {
      delete item.id;
      item.createdAt = new Date().toISOString();
      item.isDone = false;
      request = store.add(item);
    }

    request.onsuccess = () => {
      const savedAppt = { ...item, id: item.id || request.result };
      notifyDataChanged('save_appointment', { id: request.result, data: savedAppt });
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deleteAppointment(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AGENDA, 'readwrite');
    const store = tx.objectStore(STORE_AGENDA);
    const request = store.delete(Number(id));

    request.onsuccess = () => {
      notifyDataChanged('delete_appointment', { id, data: { id: Number(id) } });
      resolve(true);
    };
    request.onerror = () => reject(request.error);
  });
}

// -------------------------------------------------------------
// BLOC 3 : CONSULTATIONS MÉDICALES & CONSTANTES
// -------------------------------------------------------------
const sortByDateDesc = (a, b) => new Date(b.date || 0) - new Date(a.date || 0);

export async function getAllConsultations() {
  return getAllCachedStore({
    storeName: STORE_CONSULTATIONS,
    cacheKey: 'consultations',
    sortFn: sortByDateDesc
  });
}

export async function getConsultationsByPatient(patientId) {
  return getByPatientCachedStore({
    storeName: STORE_CONSULTATIONS,
    cacheKey: 'consultations',
    byPatientMap: l1Cache.consultationsByPatient,
    patientId,
    sortFn: sortByDateDesc
  });
}

export async function saveConsultation(consultation) {
  const db = await openDB();
  const item = {
    ...consultation,
    updatedAt: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CONSULTATIONS, 'readwrite');
    const store = tx.objectStore(STORE_CONSULTATIONS);
    let request;

    if (item.id !== undefined && item.id !== null) {
      request = store.put(item);
    } else {
      delete item.id;
      item.createdAt = new Date().toISOString();
      request = store.add(item);
    }

    request.onsuccess = async () => {
      const consultId = request.result;

      // Mettre à jour la date de dernière visite du patient
      try {
        const pTx = db.transaction(STORE_PATIENTS, 'readwrite');
        const pStore = pTx.objectStore(STORE_PATIENTS);
        const pReq = pStore.get(Number(item.patientId));
        pReq.onsuccess = () => {
          const pat = pReq.result;
          if (pat) {
            pat.derniere_visite = item.date || new Date().toISOString().split('T')[0];
            pStore.put(pat);
          }
        };
        pTx.oncomplete = () => {
          invalidateCacheScope('patients');
        };
      } catch (e) {
        console.warn("Mise à jour dernière visite patient:", e);
      }

      const savedConsult = { ...item, id: consultId };
      notifyDataChanged('save_consultation', { id: consultId, patientId: item.patientId, data: savedConsult });
      resolve(consultId);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deleteConsultationById(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CONSULTATIONS, 'readwrite');
    const store = tx.objectStore(STORE_CONSULTATIONS);
    const key = (typeof id === 'number' || (!isNaN(Number(id)) && String(id).trim() !== '')) ? Number(id) : id;
    const request = store.delete(key);

    request.onsuccess = () => {
      notifyDataChanged('delete_consultation', { id, data: { id: key } });
      resolve(true);
    };
    request.onerror = () => reject(request.error);
  });
}

// ==========================================
// STORE PRESCRIPTIONS & ORDONNANCES (Bloc 4)
// ==========================================

export async function getAllPrescriptions() {
  return getAllCachedStore({
    storeName: STORE_PRESCRIPTIONS,
    cacheKey: 'prescriptions',
    sortFn: sortByDateDesc
  });
}

export async function getPrescriptionsByPatient(patientId) {
  return getByPatientCachedStore({
    storeName: STORE_PRESCRIPTIONS,
    cacheKey: 'prescriptions',
    byPatientMap: l1Cache.prescriptionsByPatient,
    patientId,
    sortFn: sortByDateDesc
  });
}

export async function savePrescription(prescription) {
  const db = await openDB();
  const item = {
    ...prescription,
    updatedAt: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PRESCRIPTIONS, 'readwrite');
    const store = tx.objectStore(STORE_PRESCRIPTIONS);
    let request;

    if (item.id !== undefined && item.id !== null) {
      request = store.put(item);
    } else {
      delete item.id;
      item.createdAt = new Date().toISOString();
      request = store.add(item);
    }

    request.onsuccess = () => {
      const savedPresc = { ...item, id: item.id || request.result };
      notifyDataChanged('save_prescription', { id: request.result, data: savedPresc });
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deletePrescriptionById(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PRESCRIPTIONS, 'readwrite');
    const store = tx.objectStore(STORE_PRESCRIPTIONS);
    const request = store.delete(Number(id));

    request.onsuccess = () => {
      notifyDataChanged('delete_prescription', { id, data: { id: Number(id) } });
      resolve(true);
    };
    request.onerror = () => reject(request.error);
  });
}

// ==============================================================
// STORE FACTURATION, HONORAIRES & QUITTANCES (Bloc 5)
// ==============================================================

/**
 * Récupère les bilans financiers historiques stockés localement et de façon étanche
 * pour le praticien actuellement connecté.
 */
export function getHistoricalFinancialReports() {
  try {
    const practitionerId = getActivePractitionerId() || 'primary';
    const key = `docpocket_financial_reports_${practitionerId}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Erreur lecture bilans financiers locaux:", e);
  }
  return { monthlyReports: [], yearlySummaries: {} };
}

/**
 * Importe un fichier d'archives financières personnelles (JSON) exclusivement
 * dans la base locale (IndexedDB + LocalStorage) du praticien sans aucun partage externe.
 */
export async function importPersonalFinancialArchive(archiveData) {
  if (!archiveData) throw new Error("Fichier d'archives invalide ou vide.");

  const practitionerId = getActivePractitionerId() || 'primary';
  const reports = archiveData.financialReports || { monthlyReports: [], yearlySummaries: {} };
  const invoices = Array.isArray(archiveData.invoices) ? archiveData.invoices : [];

  // 1. Sauvegarder les bilans mensuels & annuels dans le stockage local du praticien
  const key = `docpocket_financial_reports_${practitionerId}`;
  localStorage.setItem(key, JSON.stringify(reports));

  // 2. Insérer les quittances historiques dans l'IndexedDB locale du praticien
  if (invoices.length > 0) {
    const db = await openDB();
    const tx = db.transaction(STORE_INVOICES, 'readwrite');
    const store = tx.objectStore(STORE_INVOICES);

    // Récupérer les IDs existants pour éviter tout doublon
    const existingReq = store.getAll();
    await new Promise((resolve, reject) => {
      existingReq.onsuccess = () => resolve();
      existingReq.onerror = () => reject(existingReq.error);
    });
    const existingIds = new Set((existingReq.result || []).map(i => String(i.id)));

    for (const inv of invoices) {
      if (!existingIds.has(String(inv.id))) {
        store.put(inv);
      }
    }

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  notifyDataChanged('invoices', { action: 'import_archive', countInvoices: invoices.length });

  return {
    success: true,
    countMonths: (reports.monthlyReports || []).length,
    countInvoices: invoices.length
  };
}

/**
 * Réinitialise les bilans financiers historiques du praticien
 */
export function clearPersonalFinancialArchive() {
  const practitionerId = getActivePractitionerId() || 'primary';
  const key = `docpocket_financial_reports_${practitionerId}`;
  localStorage.removeItem(key);
  notifyDataChanged('invoices', { action: 'clear_archive' });
}

const DEMO_INVOICE_NAMES = ['BEN SALAH MOHAMED', 'TRABELSI FATMA', 'GHARBI YASSINE'];
const DEMO_INVOICE_NUMS = ['FAC-2026-001', 'FAC-2026-002', 'FAC-2026-003'];
const isRealInvoice = (inv) =>
  !DEMO_INVOICE_NUMS.includes(inv.numFacture) &&
  !DEMO_INVOICE_NAMES.includes((inv.patientName || '').trim().toUpperCase());

export async function getAllInvoices() {
  ensureCacheContext();

  if (l1Cache.invoices) {
    return [...l1Cache.invoices];
  }
  if (l1Cache.inflight.invoices) {
    const list = await l1Cache.inflight.invoices;
    return [...list];
  }

  const capturedDb = l1Cache.dbName;
  const capturedVersion = l1Cache.versions.invoices;

  const promise = (async () => {
    const db = await openDB();
    let list = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_INVOICES, 'readonly');
      const store = tx.objectStore(STORE_INVOICES);
      const getAllRequest = store.getAll();
      getAllRequest.onsuccess = () => resolve(getAllRequest.result || []);
      getAllRequest.onerror = () => reject(getAllRequest.error);
    });

    if (list.some(inv => !isRealInvoice(inv))) {
      const demoIds = list.filter(inv => !isRealInvoice(inv)).map(inv => inv.id).filter(Boolean);
      if (demoIds.length > 0) {
        await new Promise((resolve) => {
          const wTx = db.transaction(STORE_INVOICES, 'readwrite');
          const wStore = wTx.objectStore(STORE_INVOICES);
          demoIds.forEach(id => wStore.delete(id));
          wTx.oncomplete = () => resolve();
          wTx.onerror = () => resolve();
        });
      }
      list = list.filter(isRealInvoice);
    }

    list.sort(sortByDateDesc);
    if (l1Cache.dbName === capturedDb && l1Cache.versions.invoices === capturedVersion) {
      l1Cache.invoices = list;
    }
    return list;
  })();

  l1Cache.inflight.invoices = promise;
  try {
    const result = await promise;
    return [...result];
  } finally {
    if (l1Cache.inflight.invoices === promise) {
      l1Cache.inflight.invoices = null;
    }
  }
}

export async function getInvoicesByPatient(patientId) {
  return getByPatientCachedStore({
    storeName: STORE_INVOICES,
    cacheKey: 'invoices',
    byPatientMap: l1Cache.invoicesByPatient,
    patientId,
    sortFn: sortByDateDesc,
    filterFn: isRealInvoice
  });
}

export async function getPendingCnamInvoices() {
  const all = await getAllInvoices();
  return all.filter(inv => 
    (inv.modeReglement === 'cnam_mo' || inv.modeReglement === 'cnam_apci') &&
    inv.statutBordereau === 'en_attente' &&
    Number(inv.partCnam) > 0
  );
}

export async function saveInvoice(invoice) {
  const db = await openDB();
  const item = {
    ...invoice,
    updatedAt: new Date().toISOString()
  };

  if (!item.numFacture) {
    const count = await getInvoicesCount();
    const year = new Date().getFullYear();
    const seq = String(count + 1).padStart(4, '0');
    item.numFacture = `FAC-${year}-${seq}`;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_INVOICES, 'readwrite');
    const store = tx.objectStore(STORE_INVOICES);
    let request;

    if (item.id !== undefined && item.id !== null) {
      request = store.put(item);
    } else {
      delete item.id;
      item.createdAt = item.createdAt || new Date().toISOString();
      request = store.add(item);
    }

    request.onsuccess = () => {
      const savedInv = { ...item, id: item.id || request.result };
      notifyDataChanged('save_invoice', { id: request.result, data: savedInv });
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deleteInvoiceById(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_INVOICES, STORE_BORDEREAUX], 'readwrite');
    const invStore = tx.objectStore(STORE_INVOICES);
    const bordStore = tx.objectStore(STORE_BORDEREAUX);

    const getReq = invStore.get(Number(id));
    getReq.onsuccess = () => {
      const invoice = getReq.result;
      if (!invoice) {
        invStore.delete(Number(id));
        return;
      }

      // Si la facture était attachée à un bordereau CNAM, mettre à jour le bordereau
      if (invoice.bordereauId) {
        const bReq = bordStore.get(Number(invoice.bordereauId));
        bReq.onsuccess = () => {
          const bord = bReq.result;
          if (bord) {
            bord.facturesIds = (bord.facturesIds || []).filter(fid => Number(fid) !== Number(id));
            bord.lignes = (bord.lignes || []).filter(l => Number(l.factureId) !== Number(id));
            bord.totalFactures = (bord.facturesIds || []).length;
            bord.totalActes = (bord.lignes || []).length;
            bord.montantTotalGlobal = (bord.lignes || []).reduce((acc, l) => acc + (Number(l.montantGlobal) || 0), 0);
            bord.montantTotalPatient = (bord.lignes || []).reduce((acc, l) => acc + (Number(l.partPatient) || 0), 0);
            bord.montantTotalCnam = (bord.lignes || []).reduce((acc, l) => acc + (Number(l.partCnam) || 0), 0);
            bordStore.put(bord);
          }
        };
      }

      // Supprimer définitivement la facture
      invStore.delete(Number(id));
    };

    tx.oncomplete = () => {
      notifyDataChanged('delete_invoice', { id, data: { id: Number(id) } });
      resolve(true);
    };
    tx.onerror = () => reject(tx.error);
  });
}

async function getInvoicesCount() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_INVOICES, 'readonly');
    const store = tx.objectStore(STORE_INVOICES);
    const req = store.count();
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror = () => reject(req.error);
  });
}

// ==============================================================
// STORE BORDEREAUX CNAM TIERS-PAYANT (Bloc 5)
// ==============================================================

async function loadHistoricalBordereaux() {
  try {
    const mod = await import('../data/historicalBordereaux.json');
    const data = mod?.default ?? mod;
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn("Chargement différé bordereaux historiques:", e);
    return [];
  }
}

export function parseCnamBordereauTxt(content, fileName = 'medecins.txt') {
  const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) throw new Error("Le fichier est vide.");
  const header = lines[0];
  if (!header.startsWith("401")) {
    throw new Error("Format non reconnu : la première ligne doit être un en-tête CNAM débutant par '401'.");
  }

  function formatDate(yyyymmdd) {
    if (!yyyymmdd || yyyymmdd.length !== 8) return "";
    return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
  }

  const rawDateStr = header.slice(13, 21);
  const rawDebut = header.slice(21, 29);
  const rawFin = header.slice(29, 37);
  const medCode = header.slice(45, 57).trim() || "010002763183";
  const nbActes = parseInt(header.slice(57, 62), 10) || (lines.length - 1);
  const totalGlobal = (parseInt(header.slice(62, 72), 10) || 0) / 1000;
  const totalPatient = (parseInt(header.slice(72, 82), 10) || 0) / 1000;
  const totalCnam = (parseInt(header.slice(82, 92), 10) || 0) / 1000;

  const dateCreation = formatDate(rawDateStr);
  const periodeDebut = formatDate(rawDebut);
  const periodeFin = formatDate(rawFin);

  const savedProfile = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem('docpocket_doctor_profile') || '{}') : {};
  const docNom = savedProfile.nom ? `Dr. ${savedProfile.nom}` : 'Dr. Hamed BEN KHALIFA';

  const lignes = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith("200")) continue;
    const cnamId = line.slice(6, 16).trim();
    const patientName = line.slice(22, 82).trim();
    const birth = formatDate(line.slice(82, 90));
    const rawActeDate = line.slice(102, 110);
    const acteDate = formatDate(rawActeDate);
    const mttGlobal = (parseInt(line.slice(110, 120), 10) || 0) / 1000;
    const partPatient = (parseInt(line.slice(130, 140), 10) || 0) / 1000;
    const partCnam = (parseInt(line.slice(140, 150), 10) || 0) / 1000;
    const rawApci = line.slice(150).trim();
    const apciCode = rawApci && parseInt(rawApci, 10) > 0 ? String(parseInt(rawApci, 10)).padStart(2, "0") : "";

    lignes.push({
      numOrdre: i,
      factureId: `ARCH-${dateCreation}-${i}`,
      date: acteDate || dateCreation,
      patientName,
      cnamId,
      birthDate: birth,
      quality: "Assuré(e)",
      apci: apciCode ? `APCI ${apciCode}` : "",
      codeActe: "C",
      nomActe: apciCode ? `Consultation APCI ${apciCode}` : "Consultation Médecine Générale",
      montantGlobal: mttGlobal,
      partPatient,
      partCnam
    });
  }

  const fileBase = fileName.replace(/\.txt$/i, "");
  const numBordereau = `BORD-CNAM-${fileBase.replace(/^medecins-/, "")}`;

  return {
    numBordereau,
    sourceFile: fileName,
    dateCreation,
    periodeDebut,
    periodeFin,
    medecinNom: docNom,
    medecinCnamId: medCode,
    caisse: "CNSS / CNRPS",
    typeBordereau: "Télétransmission CNAM",
    facturesIds: [],
    lignes,
    totalFactures: lignes.length,
    totalActes: lignes.length,
    montantTotalGlobal: totalGlobal || lignes.reduce((a, b) => a + b.montantGlobal, 0),
    montantTotalPatient: totalPatient || lignes.reduce((a, b) => a + b.partPatient, 0),
    montantTotalCnam: totalCnam || lignes.reduce((a, b) => a + b.partCnam, 0),
    statut: "regle",
    dateDepot: dateCreation,
    dateReglement: dateCreation,
    referenceVirement: "Virement CNAM Télétransmission",
    observations: `Archive historique CNAM (${fileName})`
  };
}

export async function getAllBordereaux() {
  ensureCacheContext();

  if (l1Cache.bordereaux) {
    return [...l1Cache.bordereaux];
  }
  if (l1Cache.inflight.bordereaux) {
    const cached = await l1Cache.inflight.bordereaux;
    return [...cached];
  }

  const capturedDb = l1Cache.dbName;
  const capturedVersion = l1Cache.versions.bordereaux;

  const promise = (async () => {
    try {
      const db = await openDB();
      const storedList = await new Promise((resolve) => {
        const tx = db.transaction(STORE_BORDEREAUX, 'readonly');
        const req = tx.objectStore(STORE_BORDEREAUX).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });

      const isPrimary = getActivePractitionerId() === 'primary';
      const hasDemo = storedList.some(b => b.medecinNom === 'Dr. MEDECIN Cabinet');

      // Pour le praticien principal ('primary' / Dr. Hamed BEN KHALIFA), injecter les 35 archives historiques si la base est neuve
      if (isPrimary && (storedList.length < 5 || hasDemo)) {
        const historicalList = await loadHistoricalBordereaux();
        const cleanExisting = storedList.filter(b => b.medecinNom !== 'Dr. MEDECIN Cabinet');
        const existingNums = new Set(cleanExisting.map(b => b.numBordereau));
        const toAddList = [];

        historicalList.forEach(hb => {
          if (!existingNums.has(hb.numBordereau)) {
            const item = { ...hb };
            delete item.id;
            toAddList.push(item);
          }
        });

        // Écriture asynchrone sécurisée dans IndexedDB
        if (toAddList.length > 0 || hasDemo) {
          setTimeout(async () => {
            try {
              const writeTx = db.transaction(STORE_BORDEREAUX, 'readwrite');
              const writeStore = writeTx.objectStore(STORE_BORDEREAUX);
              storedList.filter(b => b.medecinNom === 'Dr. MEDECIN Cabinet').forEach(b => {
                if (b.id) writeStore.delete(b.id);
              });
              toAddList.forEach(item => writeStore.add(item));
              writeTx.oncomplete = () => invalidateCacheScope('bordereaux');
            } catch (err) {
              console.warn("Écriture en tâche de fond des bordereaux:", err);
            }
          }, 10);
        }

        const merged = [...cleanExisting, ...toAddList];
        merged.sort((a, b) => new Date(b.dateCreation || 0) - new Date(a.dateCreation || 0));
        const result = merged.length > 0 ? merged : historicalList;
        if (l1Cache.dbName === capturedDb && l1Cache.versions.bordereaux === capturedVersion) {
          l1Cache.bordereaux = result;
        }
        return result;
      }

      storedList.sort((a, b) => new Date(b.dateCreation || 0) - new Date(a.dateCreation || 0));
      if (l1Cache.dbName === capturedDb && l1Cache.versions.bordereaux === capturedVersion) {
        l1Cache.bordereaux = storedList;
      }
      return storedList;
    } catch (err) {
      console.error("Erreur getAllBordereaux:", err);
      return getActivePractitionerId() === 'primary' ? await loadHistoricalBordereaux() : [];
    }
  })();

  l1Cache.inflight.bordereaux = promise;
  try {
    const res = await promise;
    return [...res];
  } finally {
    if (l1Cache.inflight.bordereaux === promise) {
      l1Cache.inflight.bordereaux = null;
    }
  }
}

export async function getBordereauById(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BORDEREAUX, 'readonly');
    const store = tx.objectStore(STORE_BORDEREAUX);
    const req = store.get(Number(id));
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveBordereau(bordereau) {
  const db = await openDB();
  const item = {
    ...bordereau,
    updatedAt: new Date().toISOString()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_BORDEREAUX, STORE_INVOICES], 'readwrite');
    const bordStore = tx.objectStore(STORE_BORDEREAUX);
    const invStore = tx.objectStore(STORE_INVOICES);

    let bordRequest;
    if (item.id !== undefined && item.id !== null) {
      bordRequest = bordStore.put(item);
    } else {
      delete item.id;
      item.createdAt = item.createdAt || new Date().toISOString();
      bordRequest = bordStore.add(item);
    }

    bordRequest.onsuccess = () => {
      const savedBordId = bordRequest.result || item.id;

      // Mettre à jour le statut des factures incluses dans ce bordereau
      if (Array.isArray(item.facturesIds) && item.facturesIds.length > 0) {
        item.facturesIds.forEach(facId => {
          const fReq = invStore.get(Number(facId));
          fReq.onsuccess = () => {
            const fac = fReq.result;
            if (fac) {
              fac.statutBordereau = 'inclus_bordereau';
              fac.bordereauId = savedBordId;
              invStore.put(fac);
            }
          };
        });
      }

      notifyDataChanged('save_bordereau', { id: savedBordId });
      resolve(savedBordId);
    };

    bordRequest.onerror = () => reject(bordRequest.error);
  });
}

export async function deleteBordereauById(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_BORDEREAUX, STORE_INVOICES], 'readwrite');
    const bordStore = tx.objectStore(STORE_BORDEREAUX);
    const invStore = tx.objectStore(STORE_INVOICES);

    // D'abord libérer les factures associées
    const invAllReq = invStore.getAll();
    invAllReq.onsuccess = () => {
      const invoices = invAllReq.result || [];
      invoices.forEach(inv => {
        if (Number(inv.bordereauId) === Number(id)) {
          inv.statutBordereau = 'en_attente';
          inv.bordereauId = null;
          invStore.put(inv);
        }
      });

      // Supprimer le bordereau
      const delReq = bordStore.delete(Number(id));
      delReq.onsuccess = () => {
        notifyDataChanged('delete_bordereau', { id });
        resolve(true);
      };
      delReq.onerror = () => reject(delReq.error);
    };

    invAllReq.onerror = () => reject(invAllReq.error);
  });
}

// ==========================================
// Gestion des Consultations en Attente de Règlement
// ==========================================

export async function checkConsultationHasInvoice(consultationId) {
  if (!consultationId) return false;
  try {
    const invoices = await getAllInvoices();
    return invoices.some(inv => String(inv.consultationId) === String(consultationId));
  } catch (e) {
    return false;
  }
}

function getUnsettledStorageKey() {
  const activeId = getActivePractitionerId();
  return (!activeId || activeId === 'primary')
    ? 'docpocket_unsettled_consultation'
    : `docpocket_unsettled_consultation_${activeId}`;
}

export function getUnsettledConsultation() {
  try {
    const raw = localStorage.getItem(getUnsettledStorageKey());
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function setUnsettledConsultation(data) {
  try {
    const key = getUnsettledStorageKey();
    if (!data) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch (e) {}
}

export function clearUnsettledConsultation() {
  try {
    localStorage.removeItem(getUnsettledStorageKey());
  } catch (e) {}
}

// ==============================================================
// GESTION DES CERTIFICATS & ATTESTATIONS MÉDICALES (BLOC 6)
// ==============================================================
const sortCertsDesc = (a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt);

export async function getAllCertificates() {
  return getAllCachedStore({
    storeName: STORE_CERTIFICATES,
    cacheKey: 'certificates',
    checkExists: true
  });
}

export async function getCertificatesByPatient(patientId) {
  return getByPatientCachedStore({
    storeName: STORE_CERTIFICATES,
    cacheKey: 'certificates',
    byPatientMap: l1Cache.certificatesByPatient,
    patientId,
    sortFn: sortCertsDesc,
    checkExists: true
  });
}

export async function saveCertificate(cert) {
  const db = await openDB();
  const item = {
    ...cert,
    updatedAt: new Date().toISOString()
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CERTIFICATES, 'readwrite');
    const store = tx.objectStore(STORE_CERTIFICATES);
    let req;
    if (item.id) {
      req = store.put(item);
    } else {
      item.createdAt = item.createdAt || new Date().toISOString();
      req = store.add(item);
    }
    req.onsuccess = () => {
      const saved = { ...item, id: item.id || req.result };
      notifyDataChanged('save_certificate', { id: saved.id, data: saved });
      resolve(saved);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCertificate(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CERTIFICATES, 'readwrite');
    const store = tx.objectStore(STORE_CERTIFICATES);
    const req = store.delete(Number(id) || id);
    req.onsuccess = () => {
      notifyDataChanged('delete_certificate', { id, data: { id: Number(id) || id } });
      resolve(true);
    };
    req.onerror = () => reject(req.error);
  });
}

// ==============================================================
// 8. SYNCHRONISATION GRANULAIRE : BUNDLE PAR PATIENT (ULTRA-FLUIDE)
// ==============================================================

/**
 * Récupère le bundle médical complet d'un unique patient (patient + consultations
 * + ordonnances + quittances + certificats + rdv) pour synchronisation atomique et granulaire.
 */
export async function getPatientFullBundle(patientId) {
  if (!patientId) return null;
  const numId = Number(patientId) || patientId;
  const [patient, consultations, prescriptions, invoices, certificates, allAppts] = await Promise.all([
    getPatientById(numId),
    getConsultationsByPatient(numId),
    getPrescriptionsByPatient(numId),
    getInvoicesByPatient(numId),
    getCertificatesByPatient(numId),
    getAppointments(null).catch(() => [])
  ]);

  if (!patient) return null;

  const patientAppts = (allAppts || []).filter(a =>
    String(a.patientId) === String(numId) ||
    (a.patientName && patient.fullname && a.patientName.trim().toUpperCase() === patient.fullname.trim().toUpperCase())
  );

  return {
    patientId: String(patient.id),
    patient,
    consultations: consultations || [],
    prescriptions: prescriptions || [],
    invoices: invoices || [],
    certificates: certificates || [],
    appointments: patientAppts || [],
    updatedAt: Date.now()
  };
}

/**
 * Fusionne en local le bundle reçu d'un unique patient sans jamais toucher aux autres patients.
 */
export async function applyIncomingPatientBundle(bundle) {
  if (!bundle || !bundle.patient) return false;

  setSyncImporting(true);
  try {
    const { patient, consultations = [], prescriptions = [], invoices = [], certificates = [], appointments = [] } = bundle;

    // 1. Recherche ou correspondance avec le dossier patient local
    const localPatients = await getAllPatients();
    const bCin = (patient.cin || '').trim().toUpperCase();
    const bKey = `${(patient.nom || '').trim().toUpperCase()}|${(patient.prenom || '').trim().toUpperCase()}|${patient.birthdate || ''}`;

    let matchedLocal = null;
    if (bCin) {
      matchedLocal = localPatients.find(p => p.cin && p.cin.trim().toUpperCase() === bCin);
    }
    if (!matchedLocal && patient.nom && patient.prenom) {
      matchedLocal = localPatients.find(p => {
        const k = `${(p.nom || '').trim().toUpperCase()}|${(p.prenom || '').trim().toUpperCase()}|${p.birthdate || ''}`;
        return k === bKey;
      });
    }
    if (!matchedLocal && patient.id) {
      matchedLocal = localPatients.find(p => String(p.id) === String(patient.id));
    }

    let localPatientId;
    if (matchedLocal) {
      localPatientId = matchedLocal.id;
      const isBundleNewer = !matchedLocal.updatedAt || !patient.updatedAt ||
        new Date(patient.updatedAt).getTime() >= new Date(matchedLocal.updatedAt).getTime();

      const mergedPatient = isBundleNewer ? {
        ...matchedLocal,
        ...patient,
        id: matchedLocal.id
      } : {
        ...matchedLocal,
        telephone: patient.telephone || matchedLocal.telephone,
        adress: patient.adress || matchedLocal.adress,
        city: patient.city || matchedLocal.city,
        cnamid: patient.cnamid || matchedLocal.cnamid,
        caisse: patient.caisse || matchedLocal.caisse,
        filiere: patient.filiere || matchedLocal.filiere,
        apci: patient.apci || matchedLocal.apci,
        apciLabel: patient.apciLabel || matchedLocal.apciLabel,
        allergies: patient.allergies || matchedLocal.allergies,
        atcd_medicaux: patient.atcd_medicaux || matchedLocal.atcd_medicaux,
        atcd_chirurgicaux: patient.atcd_chirurgicaux || matchedLocal.atcd_chirurgicaux,
        atcd_familiaux: patient.atcd_familiaux || matchedLocal.atcd_familiaux,
        derniere_visite: patient.derniere_visite || matchedLocal.derniere_visite
      };
      await savePatient(mergedPatient);
    } else {
      const newPat = { ...patient };
      delete newPat.id;
      localPatientId = await savePatient(newPat);
    }

    // 2. Fusion des consultations du patient
    const localConsults = await getConsultationsByPatient(localPatientId);
    const consultLookup = new Map();
    for (const c of localConsults) {
      consultLookup.set(String(c.id), c);
      consultLookup.set(`${c.date}_${(c.heure || '').slice(0, 5)}`, c);
    }
    for (const inc of consultations) {
      const sig = `${inc.date}_${(inc.heure || '').slice(0, 5)}`;
      const existing = consultLookup.get(String(inc.id)) || consultLookup.get(sig);
      if (existing) {
        const isIncNewer = !existing.updatedAt || !inc.updatedAt ||
          new Date(inc.updatedAt).getTime() >= new Date(existing.updatedAt).getTime();
        if (isIncNewer) {
          await saveConsultation({
            ...existing,
            ...inc,
            id: existing.id,
            patientId: localPatientId
          });
        }
      } else {
        const toSave = { ...inc, patientId: localPatientId };
        delete toSave.id;
        await saveConsultation(toSave);
      }
    }

    // 3. Fusion des ordonnances
    const localPrescs = await getPrescriptionsByPatient(localPatientId);
    const prescLookup = new Set(localPrescs.map(p => `${p.date}_${(p.items || []).map(i => i.nom).join('|')}`));
    for (const inp of prescriptions) {
      const key = `${inp.date}_${(inp.items || []).map(i => i.nom).join('|')}`;
      if (!prescLookup.has(key)) {
        const toSave = { ...inp, patientId: localPatientId };
        delete toSave.id;
        await savePrescription(toSave);
        prescLookup.add(key);
      }
    }

    // 4. Fusion des quittances et factures
    const localInvs = await getInvoicesByPatient(localPatientId);
    const invLookup = new Set(localInvs.map(i => i.numFacture || `${i.date}_${i.totalGlobal}`));
    for (const ini of invoices) {
      const key = ini.numFacture || `${ini.date}_${ini.totalGlobal}`;
      if (!invLookup.has(key)) {
        const toSave = { ...ini, patientId: localPatientId };
        delete toSave.id;
        await saveInvoice(toSave);
        invLookup.add(key);
      }
    }

    // 5. Fusion des certificats médicaux
    const localCerts = await getCertificatesByPatient(localPatientId);
    const certLookup = new Set(localCerts.map(c => `${c.date}_${c.title}`));
    for (const inc of certificates) {
      const key = `${inc.date}_${inc.title}`;
      if (!certLookup.has(key)) {
        const toSave = { ...inc, patientId: localPatientId };
        delete toSave.id;
        await saveCertificate(toSave);
        certLookup.add(key);
      }
    }

    // 6. Fusion des rendez-vous rattachés à ce patient
    if (appointments && appointments.length > 0) {
      const localAppts = await getAppointments(null);
      const apptLookup = new Set(localAppts.map(a => `${a.rdvDate}_${a.rdvTime}`));
      for (const ina of appointments) {
        const key = `${ina.rdvDate}_${ina.rdvTime}`;
        if (!apptLookup.has(key)) {
          const toSave = { ...ina, patientId: localPatientId };
          delete toSave.id;
          await saveAppointment(toSave);
          apptLookup.add(key);
        }
      }
    }

    return true;
  } finally {
    setSyncImporting(false);
    notifyDataChanged('patient_bundle_merged', { patientId: bundle.patientId });
  }
}

// ==============================================================
// 9. STOCKAGE LOCAL DÉDIÉ DES DOCUMENTS LOURDS (DOCUMENTS & SCANS)
// Isolés dans DocPocketFilesDB pour ne jamais alourdir les index
// ==============================================================

const FILES_DB_NAME = 'DocPocketFilesDB';
const FILES_DB_VERSION = 1;
const STORE_DOCUMENTS = 'patient_documents';

function openFilesDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FILES_DB_NAME, FILES_DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_DOCUMENTS)) {
        const store = db.createObjectStore(STORE_DOCUMENTS, { keyPath: 'id' });
        store.createIndex('patientId', 'patientId', { unique: false });
        store.createIndex('date', 'date', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Enregistre un document clinique / résultat d'analyse / radio dans la base locale
 */
export async function savePatientDocument(doc) {
  const db = await openFilesDB();
  const item = {
    id: doc.id || `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    patientId: String(doc.patientId),
    name: doc.name || 'Document médical',
    type: doc.type || 'image/jpeg',
    date: doc.date || new Date().toISOString().slice(0, 10),
    dataUrl: doc.dataUrl,
    ...(doc.source ? { source: doc.source } : {}),
    ...(doc.sender ? { sender: doc.sender } : {}),
    ...(doc.subject ? { subject: doc.subject } : {}),
    ...(doc.reportId ? { reportId: doc.reportId } : {}),
    ...(doc.aiInterpretation ? { aiInterpretation: doc.aiInterpretation } : {}),
    createdAt: doc.createdAt || new Date().toISOString()
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
    const store = tx.objectStore(STORE_DOCUMENTS);
    const req = store.put(item);
    req.onsuccess = () => {
      if (!isSyncImporting) {
        notifyDataChanged('save_document', { id: item.id, data: item });
      }
      resolve(item);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Récupère tous les documents cliniques et examens d'un patient
 */
export async function getPatientDocuments(patientId) {
  if (!patientId) return [];
  const db = await openFilesDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
    const store = tx.objectStore(STORE_DOCUMENTS);
    const index = store.index('patientId');
    const req = index.getAll(String(patientId));
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Supprime un document clinique local
 */
export async function deletePatientDocument(docId) {
  const db = await openFilesDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
    const store = tx.objectStore(STORE_DOCUMENTS);
    const req = store.delete(docId);
    req.onsuccess = () => {
      notifyDataChanged('delete_document', { id: docId });
      resolve(true);
    };
    req.onerror = () => reject(req.error);
  });
}
