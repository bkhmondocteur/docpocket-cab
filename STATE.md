# STATE — DocPocket Cab (`v1.0.1`)

## Objectif Actuel
Maintien, tests terrain et évolutions modulaires de DocPocket Cab avec contexte Antigravity optimisé (`.geminiignore` + `.gemini/GEMINI.md` actifs).

## État Déployé & Vérifié (26/12/2026)
- **PWA Live :** `https://bkhmondocteur.github.io/docpocket-cab/` (synchronisé avec `main` et `gh-pages`).
- **Impression Avec / Sans En-tête (Papier vierge vs Pré-imprimé A5/A4) :**
  - Sélecteur direct **Avec en-tête / Pré-imprimé** ajouté dans `PrintPreviewModal.jsx`, `ExamPrescriptionModal.jsx`, `PrescriptionView.jsx`, `CertificateModal.jsx` et les barres d'impression `prescriptionReportGenerator.js` / `certificateReportGenerator.js` avec persistance (`docpocket_active_hide_header`).
- **Ordonnances Médicaments, Biologie & Imagerie (0 doublon + CNAM/Consignes) :**
  - Persistance idempotente (`src/services/prescriptionPersistenceHelper.js`) sur `ExamPrescriptionModal.jsx` & `PrescriptionView.jsx` : 1 seul enregistrement même après 100 aperçus/impressions, mise à jour in-situ sur modification, correction du bug `loadPatientConsultations` dans `ConsultationView.jsx`.
  - Demandes bio/imagerie enrichies : sélection multi-types d'examens (`examTypes`), Renseignement clinique, Consignes, et prise en charge (`normale`, `cnam_mo`, `cnam_apci`) imprimées via `prescriptionReportGenerator.js` et affichées via `PatientDetail.jsx`.
- **Découpage modulaire achevé (0 erreur `oxlint` & `vite build` OK) :**
  - `OutilsView.jsx` (354 L) → `src/components/outils/` (`DocPocketMapaModule`, `DocPocketSmsModule`, `DocPocketScoresModule`, `DocPocketAddictoModule`).
  - `SettingsView.jsx` (190 L) → `src/components/settings/` (`SettingsBackupTab`, `SettingsSyncTab`, `SettingsLicenseTab`, `SettingsPractitionersTab`, `SettingsPrescriptionTab`, `SettingsThemesTab`, `SettingsAboutTab`).
  - `BillingView.jsx` (340 L) → `src/components/billing/` (`BillingEncaissementTab`, `BillingBordereauxCnamTab`, `BillingJournalCaisseTab`).
- **MailPocket Pro & Synchro Firebase :** Config IMAP + whitelist + popup doute (`8748614`), règles `docpocket-rdv` sans expiration, RTDB `EventSource` 0-polling, et propagation des fusions de doublons `syncTombstones` (`b4c4129`).

## Fichiers Clés
- `src/App.jsx` (3513 L) — orchestrateur principal & modales globales.
- `src/services/patientStorage.js` (2341 L) — IndexedDB, cache L1, fusions & `syncTombstones`.
- `src/services/firebaseBridgeSyncService.js` (2192 L) — pont Firestore REST + RTDB SSE + `applyIncomingTombstones`.
- `src/services/mailPocketService.js` (814 L) — IMAP/Cloud MailPocket Pro & matching patient.

## Dettes Connues (Priorité Basse / Moyenne)
- Recompiler les binaires `downloads/DocPocket-Cab-Setup.exe` et `.apk` (datés du `26/11/2026`).
- Aligner les URLs Cloud de `confreresDirectoryService.js` (lignes 276 & 351).
- Nettoyer le retour anticipé avant hooks dans `PatientDetail.jsx`.
- Prévoir Auth / App Check avant commercialisation multi-cabinets.

## Prochaine Étape
Ouvrir une nouvelle session propre sur `DocPocket Cabinet\MedwinWeb` en pointant `@STATE.md` et utiliser **Flash** par défaut pour toute retouche ciblée.
