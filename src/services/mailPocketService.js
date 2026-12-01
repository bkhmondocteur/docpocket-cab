/**
 * DocPocket Cab - Service MailPocket Pro Intégré
 * Passerelle complète vers MailPocket Pro (Réception IMAP, Whitelist, PDF, Analyse IA Gemini)
 * + Moteur intelligent de rapprochement d'identité patient & archivage automatique local.
 */

import { savePatientDocument } from './patientStorage';
import { getActivePractitionerId } from './practitionerService';
import { getActiveLicensePartitionId } from './licenseService';

export const MAILPOCKET_API_BASE = 'https://mailpocket-pro.vercel.app/api';
const MAILPOCKET_FIREBASE_PROJECT = 'mailpocket-pro-1d774';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${MAILPOCKET_FIREBASE_PROJECT}/databases/(default)/documents`;

const STORAGE_CONFIG_KEY = 'docpocket_mailpocket_config_v1';
const STORAGE_REPORTS_CACHE_KEY = 'docpocket_mailpocket_reports_cache_v1';
const STORAGE_ARCHIVED_MAP_KEY = 'docpocket_mailpocket_archived_map_v1';
const STORAGE_SNOOZED_KEY = 'docpocket_mailpocket_snoozed_v1';
const STORAGE_INIT_TS_KEY = 'docpocket_mailpocket_init_ts_v1';

function getScopedKey(baseKey) {
  const partition = getActiveLicensePartitionId ? getActiveLicensePartitionId() : 'primary';
  const activeId = getActivePractitionerId ? getActivePractitionerId() : 'primary';
  if (partition === 'primary' && (!activeId || activeId === 'primary')) return baseKey;
  const cleanPart = partition.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanId = (activeId || 'primary').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${baseKey}_${cleanPart}_${cleanId}`;
}

export function emitMailPocketUpdate(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('docpocket_mailpocket_updated', { detail }));
  }
}

export function getReportUniqueKey(report) {
  if (!report) return '';
  return String(report.id || report.uid || `${report.date || ''}_${report.pdfFileName || ''}`);
}

export function formatReportDateFr(isoOrDateStr) {
  if (!isoOrDateStr) return '';
  const d = new Date(isoOrDateStr);
  if (Number.isNaN(d.getTime())) {
    const m = String(isoOrDateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return String(isoOrDateStr).slice(0, 10);
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatReportIsoDate(isoOrDateStr) {
  if (!isoOrDateStr) return new Date().toISOString().slice(0, 10);
  const d = new Date(isoOrDateStr);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

// ============================================================================
// 1. CONFIGURATION MESSAGERIE & WHITELIST CLOUD (FIRESTORE MAILPOCKET PRO)
// ============================================================================

export function getLocalMailPocketConfig() {
  try {
    const raw = localStorage.getItem(getScopedKey(STORAGE_CONFIG_KEY));
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    doctorEmail: 'bkhmondocteur@yahoo.com',
    appPassword: '',
    imapServer: 'imap.mail.yahoo.com',
    imapPort: 993,
    autoPollEnabled: true
  };
}

export function saveLocalMailPocketConfig(cfg) {
  try {
    const current = getLocalMailPocketConfig();
    const merged = { ...current, ...cfg };
    localStorage.setItem(getScopedKey(STORAGE_CONFIG_KEY), JSON.stringify(merged));
    return merged;
  } catch (e) {
    return cfg;
  }
}

export async function fetchMailPocketConfig() {
  const local = getLocalMailPocketConfig();
  try {
    const res = await fetch(`${FIRESTORE_BASE}/doctor_settings/mail_config`);
    if (res.ok) {
      const doc = await res.json();
      const f = doc.fields || {};
      const cloudCfg = {
        ...local,
        doctorEmail: f.doctorEmail?.stringValue || local.doctorEmail || 'bkhmondocteur@yahoo.com',
        appPassword: f.appPassword?.stringValue || local.appPassword || '',
        imapServer: f.imapServer?.stringValue || local.imapServer || 'imap.mail.yahoo.com',
        imapPort: parseInt(f.imapPort?.integerValue || f.imapPort?.stringValue || local.imapPort || '993', 10)
      };
      saveLocalMailPocketConfig(cloudCfg);
      return cloudCfg;
    }
  } catch (e) {
    console.warn('[MailPocket] Lecture configuration Cloud ignorée (mode local):', e.message);
  }
  return local;
}

export async function saveMailPocketConfig(cfg) {
  const savedLocal = saveLocalMailPocketConfig(cfg);
  try {
    const body = {
      fields: {
        doctorEmail: { stringValue: (savedLocal.doctorEmail || '').trim().toLowerCase() },
        appPassword: { stringValue: (savedLocal.appPassword || '').trim() },
        imapServer: { stringValue: (savedLocal.imapServer || 'imap.mail.yahoo.com').trim() },
        imapPort: { integerValue: String(parseInt(savedLocal.imapPort || 993, 10)) },
        updatedAt: { timestampValue: new Date().toISOString() }
      }
    };
    const updateMask = 'updateMask.fieldPaths=doctorEmail&updateMask.fieldPaths=appPassword&updateMask.fieldPaths=imapServer&updateMask.fieldPaths=imapPort&updateMask.fieldPaths=updatedAt';
    await fetch(`${FIRESTORE_BASE}/doctor_settings/mail_config?${updateMask}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch (e) {
    console.warn('[MailPocket] Sauvegarde Cloud config différée:', e.message);
  }
  return savedLocal;
}

export async function fetchMailPocketWhitelist(doctorEmail) {
  const cleanDoctor = (doctorEmail || '').trim().toLowerCase();
  try {
    const res = await fetch(`${FIRESTORE_BASE}/whitelists?pageSize=200`);
    if (!res.ok) return [];
    const data = await res.json();
    const docs = Array.isArray(data.documents) ? data.documents : [];
    return docs
      .map(doc => {
        const f = doc.fields || {};
        return {
          id: doc.name.split('/').pop(),
          value: f.value?.stringValue || '',
          type: f.type?.stringValue || 'email',
          description: f.description?.stringValue || '',
          ownerEmail: (f.ownerEmail?.stringValue || '').trim().toLowerCase()
        };
      })
      .filter(entry => entry.value && (!cleanDoctor || !entry.ownerEmail || entry.ownerEmail === cleanDoctor))
      .sort((a, b) => a.value.localeCompare(b.value));
  } catch (e) {
    console.warn('[MailPocket] Erreur lecture Whitelist:', e.message);
    return [];
  }
}

export async function addMailPocketWhitelist({ doctorEmail, value, type = 'email', description = '' }) {
  const cleanVal = (value || '').trim().toLowerCase();
  const cleanDoc = (doctorEmail || 'bkhmondocteur@yahoo.com').trim().toLowerCase();
  if (!cleanVal) throw new Error("L'adresse e-mail ou le domaine est requis.");

  const existing = await fetchMailPocketWhitelist(cleanDoc);
  if (existing.some(e => e.value.toLowerCase() === cleanVal)) {
    throw new Error(`L'adresse « ${cleanVal} » est déjà autorisée dans la Whitelist.`);
  }

  const res = await fetch(`${FIRESTORE_BASE}/whitelists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        ownerEmail: { stringValue: cleanDoc },
        value: { stringValue: cleanVal },
        type: { stringValue: type },
        description: { stringValue: description || 'Laboratoire partenaire' },
        createdAt: { timestampValue: new Date().toISOString() }
      }
    })
  });
  if (!res.ok) {
    throw new Error(`Erreur ajout Whitelist (${res.status})`);
  }
  const created = await res.json();
  return {
    id: created.name?.split('/').pop() || String(Date.now()),
    value: cleanVal,
    type,
    description: description || 'Laboratoire partenaire',
    ownerEmail: cleanDoc
  };
}

export async function deleteMailPocketWhitelist(docId) {
  if (!docId) return false;
  const res = await fetch(`${FIRESTORE_BASE}/whitelists/${encodeURIComponent(docId)}`, {
    method: 'DELETE'
  });
  return res.ok;
}

// ============================================================================
// 2. RÉCEPTION DES BILANS, SYNCHRONISATION IMAP, PDF & ANALYSE IA
// ============================================================================

export function getCachedMailPocketReports() {
  try {
    const raw = localStorage.getItem(getScopedKey(STORAGE_REPORTS_CACHE_KEY));
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveCachedMailPocketReports(reports) {
  try {
    // Ne pas stocker pdfBase64 lourd dans localStorage pour préserver le quota
    const lean = (reports || []).slice(0, 150).map(r => {
      const copy = { ...r };
      delete copy.pdfBase64;
      return copy;
    });
    localStorage.setItem(getScopedKey(STORAGE_REPORTS_CACHE_KEY), JSON.stringify(lean));
  } catch (e) {}
}

export async function fetchMailPocketReports(doctorEmail = '') {
  const email = (doctorEmail || getLocalMailPocketConfig().doctorEmail || 'bkhmondocteur@yahoo.com').trim().toLowerCase();

  // 1. Appel passerelle officielle Vercel MailPocket Pro
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `${MAILPOCKET_API_BASE}/reports?doctorEmail=${encodeURIComponent(email)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data?.success && Array.isArray(data.reports)) {
        saveCachedMailPocketReports(data.reports);
        return data.reports;
      }
    }
  } catch (e) {
    console.warn('[MailPocket] API /reports indisponible, repli Firestore:', e.message);
  }

  // 2. Fallback direct Cloud Firestore REST
  try {
    const res = await fetch(`${FIRESTORE_BASE}/medical_reports?pageSize=150`);
    if (res.ok) {
      const data = await res.json();
      const docs = Array.isArray(data.documents) ? data.documents : [];
      const list = docs
        .map(doc => {
          const f = doc.fields || {};
          return {
            id: doc.name.split('/').pop(),
            uid: f.uid?.stringValue || '',
            sender: f.sender?.stringValue || 'Inconnu',
            subject: f.subject?.stringValue || 'Sans objet',
            date: f.date?.stringValue || new Date().toISOString(),
            patientName: f.patientName?.stringValue || 'Patient',
            patientCode: f.patientCode?.stringValue || 'PAT_UNKNOWN',
            pdfFileName: f.pdfFileName?.stringValue || 'bilan.pdf',
            pdfBase64: f.pdfBase64?.stringValue || '',
            aiStatus: f.aiStatus?.stringValue || 'COMPLETED',
            aiInterpretation: f.aiInterpretation?.stringValue || '',
            extractedAt: f.extractedAt?.stringValue || '',
            ownerEmail: f.ownerEmail?.stringValue || ''
          };
        })
        .filter(r => !email || !r.ownerEmail || r.ownerEmail.toLowerCase().trim() === email)
        .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));

      if (list.length > 0) {
        saveCachedMailPocketReports(list);
        return list;
      }
    }
  } catch (e) {}

  return getCachedMailPocketReports();
}

export async function syncMailPocketEmails({
  doctorEmail,
  doctorAppPassword,
  imapServer,
  imapPort = 993,
  page = 1,
  pageSize = 15
} = {}) {
  const cfg = getLocalMailPocketConfig();
  const payload = {
    doctorEmail: (doctorEmail || cfg.doctorEmail || '').trim(),
    ...(doctorAppPassword || cfg.appPassword ? { doctorAppPassword: (doctorAppPassword || cfg.appPassword).trim() } : {}),
    imapServer: (imapServer || cfg.imapServer || 'imap.mail.yahoo.com').trim(),
    imapPort: parseInt(imapPort || cfg.imapPort || 993, 10),
    page,
    pageSize
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 85000);
  let res;
  try {
    res = await fetch(`${MAILPOCKET_API_BASE}/reports/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }

  let data = {};
  try {
    data = await res.json();
  } catch (e) {}

  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Échec synchronisation IMAP (HTTP ${res.status})`);
  }

  if (Array.isArray(data.reports)) {
    saveCachedMailPocketReports(data.reports);
  }

  return data;
}

function uint8ArrayToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

function normalizePdfBytesToDataUrl(rawBytes) {
  if (!rawBytes || rawBytes.length < 5) return null;

  // Vérifier signature %PDF-
  let pdfStart = -1;
  const searchLimit = Math.min(rawBytes.length - 5, 2048);
  for (let i = 0; i <= searchLimit; i++) {
    if (
      rawBytes[i] === 0x25 &&
      rawBytes[i + 1] === 0x50 &&
      rawBytes[i + 2] === 0x44 &&
      rawBytes[i + 3] === 0x46 &&
      rawBytes[i + 4] === 0x2D
    ) {
      pdfStart = i;
      break;
    }
  }

  if (pdfStart >= 0) {
    const cleanBytes = pdfStart === 0 ? rawBytes : rawBytes.subarray(pdfStart);
    if (cleanBytes.length >= 100) {
      return `data:application/pdf;base64,${uint8ArrayToBase64(cleanBytes)}`;
    }
  }

  // Fallback si la réponse est déjà un JSON { pdfBase64 } ou base64 JVBERi0
  try {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(rawBytes).trim();
    if (text.startsWith('{') && text.includes('pdfBase64')) {
      const parsed = JSON.parse(text);
      if (parsed?.pdfBase64) {
        const cleanB64 = String(parsed.pdfBase64).replace(/\s+/g, '');
        if (cleanB64.length > 50) return `data:application/pdf;base64,${cleanB64}`;
      }
    }
    const cleanTextB64 = text.replace(/\s+/g, '');
    if (cleanTextB64.includes('JVBERi0')) {
      const idx = cleanTextB64.indexOf('JVBERi0');
      return `data:application/pdf;base64,${cleanTextB64.slice(idx)}`;
    }
  } catch (e) {}

  return null;
}

export async function fetchMailPocketPdfDataUrl(report, doctorEmail = '') {
  if (!report) throw new Error('Rapport invalide');

  // 1. Si déjà présent en DataURL ou Base64 sur le rapport
  if (report.dataUrl && String(report.dataUrl).startsWith('data:application/pdf')) {
    return report.dataUrl;
  }
  if (report.pdfBase64 && String(report.pdfBase64).trim().length > 50) {
    const cleanB64 = String(report.pdfBase64).trim().replace(/^data:application\/pdf;base64,/, '');
    return `data:application/pdf;base64,${cleanB64}`;
  }

  // 2. Téléchargement en direct depuis la passerelle PDF IMAP Vercel
  const email = (doctorEmail || getLocalMailPocketConfig().doctorEmail || 'bkhmondocteur@yahoo.com').trim().toLowerCase();
  const targetUid = String(report.uid || '').trim() || String(report.id || '').trim();
  if (!targetUid) throw new Error('Identifiant PDF manquant');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(
      `${MAILPOCKET_API_BASE}/reports/pdf?uid=${encodeURIComponent(targetUid)}&doctorEmail=${encodeURIComponent(email)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!res.ok) {
      let errMsg = `Impossible de télécharger le PDF (HTTP ${res.status})`;
      try {
        const errJson = await res.json();
        if (errJson?.error) errMsg = errJson.error;
      } catch (e) {}
      throw new Error(errMsg);
    }

    const buffer = await res.arrayBuffer();
    const dataUrl = normalizePdfBytesToDataUrl(new Uint8Array(buffer));
    if (!dataUrl) {
      throw new Error("Le fichier reçu n'est pas un document PDF valide.");
    }
    return dataUrl;
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

export async function analyzeMailPocketReport(uid, doctorEmail = '') {
  const email = (doctorEmail || getLocalMailPocketConfig().doctorEmail || 'bkhmondocteur@yahoo.com').trim().toLowerCase();
  const res = await fetch(
    `${MAILPOCKET_API_BASE}/reports/analyze?uid=${encodeURIComponent(String(uid))}&doctorEmail=${encodeURIComponent(email)}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' } }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Échec de l'analyse IA (HTTP ${res.status})`);
  }
  return data.aiInterpretation || '';
}

export function dataUrlToBlobUrl(dataUrl) {
  if (!dataUrl) return null;
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return dataUrl;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
    const binaryStr = atob(parts[1]);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch (e) {
    return dataUrl;
  }
}

// ============================================================================
// 3. MOTEUR DE RAPPROCHEMENT D'IDENTITÉ PATIENT (AUTO vs DOUTE / CONFIRMATION)
// ============================================================================

const CIVILITY_AND_NOISE_WORDS = new Set([
  'm', 'mr', 'mme', 'mlle', 'monsieur', 'madame', 'mademoiselle', 'dr', 'docteur',
  'pr', 'professeur', 'enfant', 'bebe', 'bb', 'nouveau', 'ne', 'nee', 'ep', 'epouse',
  'veuve', 'vve', 'ben', 'bint', 'patient', 'patiente', 'inconnu', 'inconnue',
  'bilan', 'biologie', 'biologique', 'analyse', 'analyses', 'resultat', 'resultats',
  'compte', 'rendu', 'cr', 'laboratoire', 'labo', 'medical', 'medicale', 'pdf', 'scan',
  'urgent', 'confidentiel', 'copie', 'du', 'de', 'des', 'la', 'le', 'les', 'pour', 'par'
]);

// Particules fréquentes de noms tunisiens/maghrébins conservées pour distinguer BEN SALAH de SALAH
const NAME_PARTICLES = new Set(['ben', 'el', 'al', 'abdel', 'abd', 'bou', 'ait', 'ou']);

function normalizeIdentityStr(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_'’.,/\\()\[\]:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;
  if (Math.abs(la - lb) > 2) return 99;

  const prev = new Array(lb + 1);
  const curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= lb; j++) prev[j] = curr[j];
  }
  return prev[lb];
}

function expandTokenAbbreviation(tok) {
  if (tok === 'med' || tok === 'moh' || tok === 'mohd') return 'mohamed';
  if (tok === 'b') return 'ben';
  return tok;
}

export function extractIdentityFromReport(report) {
  if (!report) return { rawName: '', tokens: [], coreTokens: [], cin: '', birthdate: '' };

  const rawNameField = String(report.patientName || '').trim();
  const isGenericName = /^(patient(?:\s+non\s+identifi[ée])?|inconnu|inconnue|pat_unknown|sans\s+nom)$/i.test(rawNameField);

  let workingSource = !isGenericName && rawNameField.length >= 2 ? rawNameField : '';

  if (!workingSource && report.subject) {
    workingSource = String(report.subject)
      .replace(/^(?:Fwd?|Re|Tr)\s*:\s*/gi, '')
      .replace(/^(?:R[ée]sultats?|Comptes?\s+rendus?|Bilans?|Dossiers?|Analyses?)\s*(?:d['’]analyses?|biologiques?|m[ée]dicales?)?\s*(?:de|du|d['’]|pour)?\s*/gi, '')
      .replace(/^(?:Patient(?:e)?\s*[:\-]?\s*)/gi, '')
      .trim();
  }

  if (!workingSource && report.pdfFileName) {
    workingSource = String(report.pdfFileName)
      .replace(/\.pdf$/i, '')
      .replace(/_\d{4,}$/, '')
      .replace(/[_-]+/g, ' ')
      .trim();
  }

  const fullTextBlob = `${rawNameField} ${report.subject || ''} ${report.pdfFileName || ''}`;
  const cinMatch = fullTextBlob.match(/\b(\d{8})\b/);
  const dateMatch = fullTextBlob.match(/\b(\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{4}-\d{2}-\d{2})\b/);

  const normalized = normalizeIdentityStr(workingSource);
  const allRawTokens = normalized.split(' ').filter(Boolean);

  // Garder les particules ('ben', 'el', ...) car elles font partie du nom, tout en retirant les civilités/bruit
  const tokens = allRawTokens.filter(tok => {
    if (/^\d+$/.test(tok)) return false;
    if (NAME_PARTICLES.has(tok)) return true;
    return !CIVILITY_AND_NOISE_WORDS.has(tok);
  });

  // Tokens significatifs (>= 2 lettres, hors particules isolées)
  const coreTokens = tokens.filter(tok => tok.length >= 2 && !NAME_PARTICLES.has(tok));

  // Détecter la présence d'un qualificatif marital ("ep", "epouse", "nee")
  const hasMaritalMention = allRawTokens.some(t => t === 'ep' || t === 'epouse' || t === 'nee');

  return {
    rawName: workingSource,
    tokens,
    coreTokens,
    hasMaritalMention,
    cin: cinMatch ? cinMatch[1] : '',
    birthdate: dateMatch ? dateMatch[1] : ''
  };
}

function getPatientNameTokens(p) {
  const nom = normalizeIdentityStr(p.nom || '');
  const prenom = normalizeIdentityStr(p.prenom || '');
  const tokens = `${nom} ${prenom}`.split(' ').filter(Boolean);
  const coreTokens = tokens.filter(t => t.length >= 2 && !NAME_PARTICLES.has(t));
  const compactNomPrenom = `${nom}${prenom}`.replace(/\s+/g, '');
  const compactPrenomNom = `${prenom}${nom}`.replace(/\s+/g, '');
  return { nom, prenom, tokens, coreTokens, compactNomPrenom, compactPrenomNom };
}

function formatDateFrIfIso(bdate) {
  if (!bdate) return '';
  const m = String(bdate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(bdate);
}

/**
 * Compare l'identité d'un bilan reçu à tous les patients de la base locale.
 * Retourne :
 *  - status: 'auto_matched' (1 seule correspondance exacte sans aucun doute)
 *           | 'needs_confirmation' (doute, homonyme, orthographe proche, partiel ou inconnu)
 *  - patient: le patient retenu si 'auto_matched'
 *  - reason: explication claire affichée au médecin dans la popup
 *  - candidates: liste triée des patients candidats [{ patient, score, matchLabel }]
 */
export function matchReportToPatients(report, allPatients = []) {
  const extracted = extractIdentityFromReport(report);
  const patientsList = Array.isArray(allPatients) ? allPatients : [];

  if (patientsList.length === 0) {
    return {
      status: 'needs_confirmation',
      patient: null,
      confidence: 0,
      reason: 'Aucun patient enregistré dans la base locale.',
      extractedName: extracted.rawName || report?.patientName || 'Inconnu',
      candidates: []
    };
  }

  // Si aucune identité exploitable n'a pu être extraite
  if (extracted.tokens.length === 0 && !extracted.cin) {
    return {
      status: 'needs_confirmation',
      patient: null,
      confidence: 0,
      reason: 'Nom du patient non détecté automatiquement sur ce bilan.',
      extractedName: report?.patientName || report?.pdfFileName || 'Patient non identifié',
      candidates: []
    };
  }

  const repSorted = [...extracted.tokens].sort().join('|');
  const repCompact = extracted.tokens.join('');
  const scoredCandidates = [];

  for (const p of patientsList) {
    const pInfo = getPatientNameTokens(p);
    if (pInfo.tokens.length === 0) continue;

    let score = 0;
    let matchLabel = '';

    // 1. Concordance directe de CIN si détecté dans le mail/PDF
    if (extracted.cin && p.cin && p.cin.replace(/\s+/g, '') === extracted.cin) {
      score = 100;
      matchLabel = `CIN identique (${extracted.cin})`;
    }

    // 2. Concordance stricte de tous les mots (ordre libre : NOM Prénom === Prénom NOM)
    if (score < 100 && extracted.tokens.length >= 2) {
      const pSorted = [...pInfo.tokens].sort().join('|');
      if (repSorted === pSorted || repCompact === pInfo.compactNomPrenom || repCompact === pInfo.compactPrenomNom) {
        score = extracted.hasMaritalMention ? 88 : 100;
        matchLabel = extracted.hasMaritalMention ? 'Nom marital mentionné (à vérifier)' : 'Identité exacte';
      }
    }

    // 3. Concordance avec tolérance sur abréviations ("Med" <-> "Mohamed") ou faute de frappe (Levenshtein <= 1)
    if (score === 0 && extracted.coreTokens.length >= 1 && pInfo.coreTokens.length >= 1) {
      let exactCoreMatches = 0;
      let fuzzyCoreMatches = 0;

      for (const rt of extracted.coreTokens) {
        const expandedRt = expandTokenAbbreviation(rt);
        let bestForTok = 0;
        for (const pt of pInfo.coreTokens) {
          if (rt === pt) {
            bestForTok = Math.max(bestForTok, 2);
          } else if (expandedRt === pt || expandTokenAbbreviation(pt) === expandedRt) {
            bestForTok = Math.max(bestForTok, 1); // Abréviation
          } else if (rt.length >= 4 && pt.length >= 4 && levenshteinDistance(rt, pt) === 1) {
            bestForTok = Math.max(bestForTok, 1); // Faute de frappe 1 lettre
          }
        }
        if (bestForTok === 2) exactCoreMatches++;
        else if (bestForTok === 1) fuzzyCoreMatches++;
      }

      const totalCoreMatched = exactCoreMatches + fuzzyCoreMatches;
      const minRequired = Math.min(extracted.coreTokens.length, pInfo.coreTokens.length);
      const maxCore = Math.max(extracted.coreTokens.length, pInfo.coreTokens.length);

      if (totalCoreMatched === maxCore && maxCore >= 2 && fuzzyCoreMatches > 0) {
        // Ex: "MOHAMMED BEN SALAH" vs "MOHAMED BEN SALAH" ou "MED TRABELSI" vs "MOHAMED TRABELSI"
        score = 84;
        matchLabel = 'Orthographe ou abréviation proche';
      } else if (totalCoreMatched === maxCore && maxCore >= 2) {
        // Ex: "BEN SALAH MOHAMED" vs "SALAH MOHAMED" (particule nominale différente)
        score = 86;
        matchLabel = 'Particule nominale différente (à confirmer)';
      } else if (totalCoreMatched >= 2 && totalCoreMatched === minRequired && maxCore > minRequired) {
        // Ex: "TRABELSI FATMA EP GHARBI" vs "TRABELSI FATMA"
        score = 82;
        matchLabel = 'Correspondance avec nom composé/marital';
      } else if (exactCoreMatches === 1 && extracted.coreTokens.length === 1) {
        // Le bilan ne donne qu'un seul mot (ex: "TRABELSI")
        score = 62;
        matchLabel = 'Nom partiel (prénom manquant sur le bilan)';
      } else if (totalCoreMatched >= 1 && pInfo.coreTokens.some(pt => extracted.coreTokens.includes(pt))) {
        score = 52;
        matchLabel = 'Nom de famille ou prénom similaire';
      }
    }

    // Bonus léger si la date de naissance extraite correspond
    if (score > 0 && extracted.birthdate && p.birthdate) {
      const repB = extracted.birthdate;
      const patBFr = formatDateFrIfIso(p.birthdate);
      if (repB === p.birthdate || repB === patBFr || repB.replace(/-/g, '/') === patBFr) {
        score = Math.min(100, score + 15);
        matchLabel = matchLabel ? `${matchLabel} + Date naiss.` : 'Date de naissance identique';
      }
    }

    if (score >= 50) {
      scoredCandidates.push({
        patient: p,
        score,
        matchLabel
      });
    }
  }

  scoredCandidates.sort((a, b) => b.score - a.score);
  const topCandidates = scoredCandidates.slice(0, 6);

  if (topCandidates.length === 0) {
    return {
      status: 'needs_confirmation',
      patient: null,
      confidence: 0,
      reason: `Aucun dossier correspondant trouvé pour « ${extracted.rawName || report?.patientName || 'Inconnu'} ».`,
      extractedName: extracted.rawName || report?.patientName || 'Inconnu',
      candidates: []
    };
  }

  const best = topCandidates[0];
  const second = topCandidates[1];

  // Auto-attribution UNIQUEMENT si correspondance exacte (>= 95) ET aucun autre candidat proche / homonyme
  const hasHomonymOrCloseCompetitor = Boolean(second && second.score >= 80);

  if (best.score >= 95 && !hasHomonymOrCloseCompetitor) {
    return {
      status: 'auto_matched',
      patient: best.patient,
      confidence: best.score,
      reason: best.matchLabel || 'Identité exacte sans ambiguïté',
      extractedName: extracted.rawName || `${best.patient.nom} ${best.patient.prenom}`,
      candidates: topCandidates
    };
  }

  let doubtReason = best.matchLabel || 'Correspondance partielle à confirmer';
  if (best.score >= 95 && hasHomonymOrCloseCompetitor) {
    doubtReason = `Homonyme ou dossier très proche détecté (${topCandidates.filter(c => c.score >= 80).length} patients possibles)`;
  }

  return {
    status: 'needs_confirmation',
    patient: null,
    confidence: best.score,
    reason: doubtReason,
    extractedName: extracted.rawName || report?.patientName || 'Inconnu',
    candidates: topCandidates
  };
}

// ============================================================================
// 4. REGISTRE D'ARCHIVAGE LOCAL & PIPELINE AUTOMATIQUE BILAN -> DOSSIER
// ============================================================================

export function getMailPocketArchiveMap() {
  try {
    const raw = localStorage.getItem(getScopedKey(STORAGE_ARCHIVED_MAP_KEY));
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

export function setMailPocketReportArchived(report, patient, docId) {
  try {
    const key = getReportUniqueKey(report);
    if (!key) return;
    const map = getMailPocketArchiveMap();
    map[key] = {
      reportKey: key,
      patientId: String(patient.id),
      patientName: `${patient.nom || ''} ${patient.prenom || ''}`.trim(),
      numfch: patient.numfch || '',
      docId,
      archivedAt: new Date().toISOString()
    };
    localStorage.setItem(getScopedKey(STORAGE_ARCHIVED_MAP_KEY), JSON.stringify(map));
    emitMailPocketUpdate({ type: 'archived', reportKey: key, patientId: patient.id });
  } catch (e) {}
}

export function getSnoozedReportKeys() {
  try {
    const raw = localStorage.getItem(getScopedKey(STORAGE_SNOOZED_KEY));
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
}

export function snoozeMailPocketReport(report) {
  try {
    const key = getReportUniqueKey(report);
    if (!key) return;
    const set = getSnoozedReportKeys();
    set.add(key);
    localStorage.setItem(getScopedKey(STORAGE_SNOOZED_KEY), JSON.stringify(Array.from(set)));
    emitMailPocketUpdate({ type: 'snoozed', reportKey: key });
  } catch (e) {}
}

export async function archiveReportToPatient(report, patient, doctorEmail = '', preloadedPdfDataUrl = null) {
  if (!report || !patient || !patient.id) {
    throw new Error('Patient ou bilan manquant pour archivage.');
  }

  const pdfDataUrl = preloadedPdfDataUrl || await fetchMailPocketPdfDataUrl(report, doctorEmail);
  const dateStr = formatReportIsoDate(report.date);
  const baseTitle = report.pdfFileName && report.pdfFileName !== 'bilan.pdf'
    ? report.pdfFileName
    : (report.subject || `Bilan biologique (${formatReportDateFr(report.date)})`);

  const docName = baseTitle.toLowerCase().endsWith('.pdf') ? baseTitle : `${baseTitle}.pdf`;

  const savedDoc = await savePatientDocument({
    patientId: String(patient.id),
    name: `Bilan Labo — ${docName}`,
    type: 'application/pdf',
    date: dateStr,
    dataUrl: pdfDataUrl,
    source: 'mailpocket_pro',
    sender: report.sender || 'Laboratoire',
    subject: report.subject || '',
    reportId: getReportUniqueKey(report),
    aiInterpretation: report.aiInterpretation || ''
  });

  setMailPocketReportArchived(report, patient, savedDoc.id);
  return savedDoc;
}

/**
 * Traite un lot de bilans reçus :
 * - Archive automatiquement les correspondances exactes et uniques dans le dossier patient.
 * - Retourne la liste des bilans douteux/ambigus nécessitant confirmation du médecin.
 */
export async function processIncomingMailPocketReports(reports = [], allPatients = [], {
  doctorEmail = '',
  includeHistoricalDoubts = false
} = {}) {
  const archiveMap = getMailPocketArchiveMap();
  const snoozedSet = getSnoozedReportKeys();

  const initKey = getScopedKey(STORAGE_INIT_TS_KEY);
  let initTs = 0;
  try {
    const rawTs = localStorage.getItem(initKey);
    if (rawTs) {
      initTs = parseInt(rawTs, 10) || 0;
    } else {
      // Au tout premier lancement, on fixe le seuil à 48h en arrière pour ne pas inonder de vieux bilans déjà traités
      initTs = Date.now() - 48 * 3600 * 1000;
      localStorage.setItem(initKey, String(initTs));
    }
  } catch (e) {}

  const autoArchived = [];
  const needsConfirmation = [];
  const skippedErrors = [];

  for (const report of reports) {
    const key = getReportUniqueKey(report);
    if (!key || archiveMap[key]) continue;

    const match = matchReportToPatients(report, allPatients);

    if (match.status === 'auto_matched' && match.patient) {
      try {
        const savedDoc = await archiveReportToPatient(report, match.patient, doctorEmail);
        autoArchived.push({ report, patient: match.patient, doc: savedDoc, reason: match.reason });
      } catch (err) {
        console.warn(`[MailPocket] Archivage auto différé pour ${key}:`, err.message);
        skippedErrors.push({ report, error: err.message });
      }
      continue;
    }

    // Pour les cas douteux / ambigus : déclencher la popup si récent, synchro manuelle, ou non reporté
    const reportTime = new Date(report.date || 0).getTime() || Date.now();
    const isEligibleForPopup = includeHistoricalDoubts || (!snoozedSet.has(key) && reportTime >= initTs);

    if (isEligibleForPopup) {
      needsConfirmation.push({
        report,
        match
      });
    }
  }

  return {
    autoArchived,
    needsConfirmation,
    skippedErrors
  };
}
