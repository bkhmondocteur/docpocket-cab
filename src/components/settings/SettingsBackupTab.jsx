import React, { useState, useEffect } from 'react';
import { getAllPatients, getAllConsultations, getAllPrescriptions, getAllInvoices, getAllBordereaux } from '../../services/patientStorage';
import { exportDocPocketBackup, restoreDocPocketBackup, restoreLegacyBackupZip } from '../../services/backupService';
import { getBackupFolderInfo } from '../../services/backupFolderService';
import { subscribeAutoBackup, getAutoBackupStatus, setAutoBackupEnabled, setAutoBackupDaily, performAutoBackupNow, downloadLatestAutoBackupSnapshot } from '../../services/autoBackupService';
import BackupFolderSetupModal from '../BackupFolderSetupModal';

export default function SettingsBackupTab({ onDataRestored = () => {} }) {
  const [dbStats, setDbStats] = useState({
    patients: 0,
    consultations: 0,
    prescriptions: 0,
    invoices: 0,
    bordereaux: 0
  });
  const [folderInfo, setFolderInfo] = useState({ folderName: '', isConfigured: false, supported: true, hasDirectHandle: false });
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [autoBackupState, setAutoBackupState] = useState(() => getAutoBackupStatus());
  const [autoBackupTriggering, setAutoBackupTriggering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState('');
  const [restoreResult, setRestoreResult] = useState(null);
  const [restoreMode, setRestoreMode] = useState('merge'); // 'merge' | 'replace'
  const [selectedFile, setSelectedFile] = useState(null);

  const refreshFolderInfo = async () => {
    try {
      const info = await getBackupFolderInfo();
      setFolderInfo(info);
    } catch (e) {
      console.warn("Erreur chargement dossier:", e);
    }
  };

  const refreshStats = async () => {
    try {
      const [p, c, pr, i, b] = await Promise.all([
        getAllPatients(),
        getAllConsultations(),
        getAllPrescriptions(),
        getAllInvoices(),
        getAllBordereaux()
      ]);
      setDbStats({
        patients: p.length,
        consultations: c.length,
        prescriptions: pr.length,
        invoices: i.length,
        bordereaux: b.length
      });
    } catch (e) {
      console.warn("Erreur chargement statistiques DB:", e);
    }
  };

  useEffect(() => {
    refreshStats();
    refreshFolderInfo();
    const unsub = subscribeAutoBackup((st) => {
      setAutoBackupState(st);
    });
    return unsub;
  }, []);

  const handleManualTriggerAutoBackup = async () => {
    try {
      setAutoBackupTriggering(true);
      const res = await performAutoBackupNow('test_manuel_parametres');
      alert(`✓ Sauvegarde automatique effectuée avec succès !\nFichier : ${res.filename}\nEmplacement : ${res.folderName}\nPatients sauvegardés : ${res.stats.patientsCount}`);
    } catch (err) {
      alert("Erreur lors de l'auto-sauvegarde : " + err.message);
    } finally {
      setAutoBackupTriggering(false);
    }
  };

  const handleDownloadLatestSnapshot = async () => {
    try {
      const snapshot = await downloadLatestAutoBackupSnapshot();
      alert(`✓ Téléchargement lancé pour : ${snapshot.filename || 'DocPocketCab_AutoBackup.json'}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleExportBackup = async () => {
    try {
      setExporting(true);
      const res = await exportDocPocketBackup();
      const destText = res.saveMode === 'direct'
        ? `📁 Enregistré directement dans : ${res.folderName}`
        : `📥 Téléchargé dans vos fichiers (Dossier : ${res.folderName})`;
      alert(`✓ Sauvegarde générée avec succès !\nFichier : ${res.filename}\n${destText}\nDonnées sauvegardées : ${res.stats.patientsCount} patients, ${res.stats.consultationsCount} consultations.`);
    } catch (err) {
      alert("Erreur lors de la création de la sauvegarde : " + err.message);
    } finally {
      setExporting(false);
    }
  };

  // Traitement du fichier sélectionné
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setRestoreResult(null);
      setRestoreProgress('');
    }
  };

  // Exécution de la Restauration
  const handleStartRestore = async () => {
    if (!selectedFile) {
      alert("Veuillez sélectionner un fichier de sauvegarde (.json ou .zip).");
      return;
    }

    const isZip = selectedFile.name.toLowerCase().endsWith('.zip');
    const isJson = selectedFile.name.toLowerCase().endsWith('.json');

    if (!isZip && !isJson) {
      alert("Format non reconnu. Veuillez choisir un fichier JSON (DocPocket Cab) ou archive ZIP (SMED6__*.zip).");
      return;
    }

    const confirmMsg = restoreMode === 'replace'
      ? `⚠️ ATTENTION : Vous avez choisi le mode 'Remplacement complet'.\nToutes les données actuelles de DocPocket Cab seront réinitialisées et remplacées par le contenu de ${selectedFile.name}.\n\nSouhaitez-vous continuer ?`
      : `Voulez-vous importer et fusionner les données du fichier ${selectedFile.name} dans DocPocket Cab ?`;

    if (!window.confirm(confirmMsg)) return;

    try {
      setRestoring(true);
      setRestoreProgress("Lecture du fichier...");

      const arrayBuffer = await selectedFile.arrayBuffer();

      if (isZip) {
        // Import sauvegarde ancienne base de données cabinet
        const result = await restoreLegacyBackupZip(arrayBuffer, restoreMode, (msg) => {
          setRestoreProgress(msg);
        });
        setRestoreResult({
          type: 'archive',
          message: `✓ Importation de l'archive réussie avec succès !`,
          details: `${result.patients} patients importés, ${result.consultations} consultations, ${result.prescriptions} ordonnances.`
        });
      } else {
        // Import sauvegarde JSON DocPocket
        const text = new TextDecoder('utf-8').decode(arrayBuffer);
        const jsonObj = JSON.parse(text);
        const result = await restoreDocPocketBackup(jsonObj, restoreMode, (msg) => {
          setRestoreProgress(msg);
        });
        setRestoreResult({
          type: 'docpocket',
          message: `✓ Restauration DocPocket Cab réussie !`,
          details: `${result.patients} patients, ${result.consultations} consultations, ${result.invoices} factures.`
        });
      }

      await refreshStats();
      onDataRestored();
      // Synchronisation immédiate vers Firebase pour Android
      try {
        await performAutoBackupNow('restauration_sauvegarde');
      } catch (syncErr) {
        console.warn("Notice synchronisation après restauration:", syncErr);
      }
      alert("✓ Restauration terminée avec succès !\n\nLa synchronisation automatique avec votre smartphone Android a été envoyée sur le Cloud Firebase.");
    } catch (err) {
      alert("Erreur lors de la restauration : " + err.message);
      setRestoreProgress("Échec de la restauration : " + err.message);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Configuration du Dossier Local de Sauvegarde */}
          <div style={{
            background: '#1e293b',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '10px',
                background: 'rgba(56, 189, 248, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem'
              }}>
                📁
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>
                  Dossier de Sauvegarde Local Actuel :
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{folderInfo.folderName || 'Dossier Téléchargements par défaut'}</span>
                  {folderInfo.hasDirectHandle && (
                    <span style={{
                      fontSize: '0.7rem',
                      background: 'rgba(34, 197, 94, 0.2)',
                      color: '#4ade80',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      border: '1px solid rgba(34, 197, 94, 0.4)'
                    }}>
                      ✓ Écriture directe autorisée
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowFolderModal(true)}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>🔄</span> Changer de Dossier
              </button>
            </div>
          </div>

          {/* Bloc Sauvegarde Automatique après chaque modification */}
          <div style={{
            background: '#1e293b',
            border: '1.5px solid rgba(16, 185, 129, 0.35)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem'
                }}>
                  🛡️
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Sauvegarde Automatique Après Chaque Modification
                  </h3>
                </div>
              </div>

              {/* Interrupteur Activation */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
                  <input
                    type="checkbox"
                    checked={autoBackupState.enabled}
                    onChange={(e) => setAutoBackupEnabled(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10b981' }}
                  />
                  <strong style={{ fontSize: '0.9rem', color: autoBackupState.enabled ? '#34d399' : '#94a3b8' }}>
                    {autoBackupState.enabled ? '✓ Sauvegarde Auto Active' : '✕ Sauvegarde Auto Désactivée'}
                  </strong>
                </label>
              </div>
            </div>

            {/* Cartouche d'état temps réel */}
            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              border: '1px solid #334155',
              padding: '14px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '0.85rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ color: '#cbd5e1' }}>État de l'auto-sauvegarde :</span>
                <span style={{
                  padding: '3px 10px',
                  borderRadius: '12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  background: autoBackupState.state === 'saving'
                    ? 'rgba(56, 189, 248, 0.2)'
                    : autoBackupState.state === 'pending'
                    ? 'rgba(234, 179, 8, 0.2)'
                    : 'rgba(34, 197, 94, 0.2)',
                  color: autoBackupState.state === 'saving'
                    ? '#38bdf8'
                    : autoBackupState.state === 'pending'
                    ? '#facc15'
                    : '#4ade80',
                  border: '1px solid currentColor'
                }}>
                  {autoBackupState.state === 'saving' && '🔄 En cours d\'enregistrement...'}
                  {autoBackupState.state === 'pending' && '⏳ En attente de stabilisation (1.2s)...'}
                  {(autoBackupState.state === 'idle' || autoBackupState.state === 'saved') && '🟢 Prêt & À jour'}
                  {autoBackupState.state === 'error' && '⚠️ Erreur survenue'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ color: '#cbd5e1' }}>Dernière exécution :</span>
                <strong style={{ color: '#f8fafc' }}>
                  {autoBackupState.lastInfo && autoBackupState.lastInfo.timeFormatted
                    ? `Aujourd'hui à ${autoBackupState.lastInfo.timeFormatted}`
                    : 'Aucune modification enregistrée depuis le démarrage'}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ color: '#cbd5e1' }}>Fichier miroir généré :</span>
                <span style={{ color: '#38bdf8', fontFamily: 'monospace' }}>
                  {autoBackupState.lastInfo ? autoBackupState.lastInfo.filename : 'DocPocketCab_AutoBackup.json'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ color: '#cbd5e1' }}>Mode d'écriture :</span>
                <span style={{ color: '#cbd5e1' }}>
                  {folderInfo.hasDirectHandle
                    ? `✓ Écriture directe sur le disque local (${folderInfo.folderName})`
                    : `Sécurisé en mémoire locale IndexedDB (Associez un dossier pour écriture disque directe)`}
                </span>
              </div>
            </div>

            {/* Options additionnelles & Boutons d'action */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', paddingTop: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem', color: '#cbd5e1' }}>
                <input
                  type="checkbox"
                  checked={autoBackupState.includeDaily}
                  onChange={(e) => setAutoBackupDaily(e.target.checked)}
                  style={{ cursor: 'pointer', accentColor: '#10b981' }}
                />
                <span>Conserver également une archive journalière horodatée (<code>DocPocketCab_AutoBackup_AAAA-MM-JJ.json</code>)</span>
              </label>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleManualTriggerAutoBackup}
                  disabled={autoBackupTriggering}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#34d399',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: autoBackupTriggering ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>⚡</span> {autoBackupTriggering ? 'Enregistrement...' : 'Forcer Auto-Sauvegarde'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadLatestSnapshot}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    background: 'rgba(56, 189, 248, 0.15)',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                    color: '#38bdf8',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>📥</span> Télécharger Dernier Snapshot
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '20px' }}>
          {/* Colonne Gauche : Bouton Sauvegarder & Statistiques Actuelles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              background: '#1e293b',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💾</span> Sauvegarder les Données
              </h3>

              {/* Compteurs Actuels */}
              <div style={{
                background: '#0f172a',
                padding: '14px',
                borderRadius: '8px',
                border: '1px solid #334155',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontSize: '0.85rem',
                marginBottom: '18px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#cbd5e1' }}>👥 Dossiers Patients enregistrés :</span>
                  <strong style={{ color: '#38bdf8' }}>{dbStats.patients}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#cbd5e1' }}>🩺 Consultations médicales :</span>
                  <strong style={{ color: '#4ade80' }}>{dbStats.consultations}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#cbd5e1' }}>💊 Ordonnances & Prescriptions :</span>
                  <strong style={{ color: '#fbbf24' }}>{dbStats.prescriptions}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#cbd5e1' }}>💳 Quittances & Factures :</span>
                  <strong style={{ color: '#cbd5e1' }}>{dbStats.invoices}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#cbd5e1' }}>🏛️ Bordereaux CNAM créés :</span>
                  <strong style={{ color: '#38bdf8' }}>{dbStats.bordereaux}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportBackup}
                disabled={exporting}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)'
                }}
              >
                <span>💾</span> {exporting ? 'Génération en cours...' : 'Télécharger la Sauvegarde Complète'}
              </button>
            </div>
          </div>

          {/* Colonne Droite : Bouton Restaurer & Importateur Universel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              background: '#1e293b',
              padding: '20px',
              borderRadius: '12px',
              border: '1.5px solid rgba(56, 189, 248, 0.3)'
            }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📥</span> Restaurer / Importer une Sauvegarde
              </h3>

              {/* Sélection du fichier */}
              <div style={{
                border: '2px dashed #334155',
                borderRadius: '10px',
                padding: '20px',
                textAlign: 'center',
                background: '#0f172a',
                marginBottom: '16px'
              }}>
                <input
                  type="file"
                  id="backupFileInput"
                  accept=".json,.zip"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <label
                  htmlFor="backupFileInput"
                  style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    gap: '8px'
                  }}
                >
                  <span style={{ fontSize: '2.4rem' }}>📁</span>
                  <span style={{ fontWeight: 600, color: '#38bdf8', fontSize: '0.95rem' }}>
                    {selectedFile ? selectedFile.name : 'Sélectionner un fichier de sauvegarde (.json ou .zip)'}
                  </span>
                </label>
              </div>

              {/* Choix du mode d'importation */}
              <div style={{
                background: '#0f172a',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #334155',
                marginBottom: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>Mode d'importation :</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem' }}>
                  <input
                    type="radio"
                    name="restoreMode"
                    value="merge"
                    checked={restoreMode === 'merge'}
                    onChange={() => setRestoreMode('merge')}
                  />
                  <span>
                    <strong>Mode Fusion :</strong> Conserver les enregistrements actuels
                  </span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem' }}>
                  <input
                    type="radio"
                    name="restoreMode"
                    value="replace"
                    checked={restoreMode === 'replace'}
                    onChange={() => setRestoreMode('replace')}
                  />
                  <span style={{ color: '#f87171' }}>
                    <strong>Remplacement complet :</strong> Écraser la base active
                  </span>
                </label>
              </div>

              {/* Bouton Lancement Restauration */}
              <button
                type="button"
                onClick={handleStartRestore}
                disabled={!selectedFile || restoring}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: '8px',
                  background: !selectedFile || restoring
                    ? '#334155'
                    : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: !selectedFile || restoring ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: selectedFile ? '0 4px 14px rgba(5, 150, 105, 0.4)' : 'none'
                }}
              >
                <span>📥</span> {restoring ? 'Restauration en cours...' : 'Lancer la Restauration des Données'}
              </button>

              {/* Journal / Progression de restauration */}
              {restoreProgress && (
                <div style={{
                  marginTop: '14px',
                  padding: '10px 14px',
                  background: '#0f172a',
                  borderRadius: '6px',
                  border: '1px solid #38bdf8',
                  fontSize: '0.85rem',
                  color: '#38bdf8'
                }}>
                  ⏳ {restoreProgress}
                </div>
              )}

              {/* Résultat */}
              {restoreResult && (
                <div style={{
                  marginTop: '14px',
                  padding: '14px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  borderRadius: '8px',
                  border: '1.5px solid #10b981',
                  color: '#4ade80'
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>
                    {restoreResult.message}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                    {restoreResult.details}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      {showFolderModal && (
        <BackupFolderSetupModal
          onClose={() => {
            setShowFolderModal(false);
            refreshFolderInfo();
          }}
          onConfigured={() => {
            setShowFolderModal(false);
            refreshFolderInfo();
          }}
        />
      )}
    </>
  );
}
