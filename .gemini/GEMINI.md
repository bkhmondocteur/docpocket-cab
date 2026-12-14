# DocPocket Cab — Règles Projet Antigravity

## Règle Impérative de Contexte
Ne jamais scanner tout le projet : lire uniquement les fichiers explicitement mentionnés ou strictement liés à la tâche, et toujours résumer les sorties de terminal.
- Toujours cibler avec `Select-String` puis `read_file` borné (`StartLine` / `EndLine`, ≤ 150 lignes).
- Ne jamais ouvrir `src/data/*.json`, `bridge_store.json`, `patient_id.sql`, `package-lock.json` ni `dist/`.

## Stack Technique
- **Frontend :** React 19.2 (`^19.2.7`), Vite 8 (`^8.1.1`), SPA PWA déployée sur `gh-pages`.
- **Desktop :** Electron (`electron/main.js`, `electron/database.js`, `sql.js` `^1.14.1`).
- **Stockage Local :** Offline-first IndexedDB (`DocPocketDB` + `DocPocketFilesDB` pour PDF/images).
- **Cloud & Ponts :**
  - Projet `docpocket-rdv` : Cloud Firestore (`bridge_sync`, `rendezvous`, `devices`) + RTDB SSE `EventSource` (`bridge_signals/$room`).
  - SMS RDV : API Vercel `docpocket-sms-rdv.vercel.app` -> RTDB -> Android SIM.
  - MailPocket Pro : API Vercel `mailpocket-pro.vercel.app` + Firestore `mailpocket-pro-1d774`.
- **Qualité :** `.\node_modules\.bin\oxlint --quiet` et `npm run build` (`vite build`).

## Carte Rapide des Dossiers
- `src/App.jsx` : Shell principal, navigation, Keep-Alive clinique, modales globales, veille MailPocket.
- `src/components/` : Vues et modales (`PatientDetail`, `ConsultationView`, `PrescriptionView`, `BillingView`, `OutilsView`, `SettingsView`, `MailPocketProView`, `MailPocketConfirmModal`, etc.).
- `src/services/` : Logique métier (`patientStorage.js`, `firebaseBridgeSyncService.js`, `autoBackupService.js`, `mailPocketService.js`, `smsGatewayService.js`, `licenseService.js`, générateurs PDF/CNAM).
- `src/constants/` : Constantes cliniques et barèmes (`medicalConstants.js`).
- `src/pages/`, `src/styles/`, `src/data/` : Pages annexes, styles et tables statiques (exclues du contexte).
- `electron/`, `public/` : Wrapper desktop Electron et assets PWA.
- `firestore.rules`, `database.rules.json` : Règles Firebase de `docpocket-rdv`.

## Invariants Métier Stricts
- Couleur identitaire `#003399` ; format de date `jj/mm/aaaa` (insertion auto des `/`).
- Conserver `package.json` à la version `"1.0.1"` sauf demande explicite.
- PDF/examens patients : stockage 100 % local en IndexedDB (jamais envoyés en stockage cloud permanent).
- Ne jamais modifier `downloads/` ni commiter de binaires `.exe`/`.apk`/`.zip`.
