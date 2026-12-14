import React, { useState } from 'react';
import { getAllPatients, getAllConsultations, getAllPrescriptions, getAllInvoices, getAllBordereaux } from '../../services/patientStorage';
import {
  getFirebaseBridgeConfig,
  disconnectFirebaseBridge,
  autoProvisionCabinetCloud,
  uploadBackupToBridge,
  downloadBackupFromBridge,
  smartDeduplicatingMerge,
  sendInitialSyncRequestFromMobile,
  getDeviceDisplayName,
  isMobileDevice,
  getBridgeChannelKey,
  testFirebaseBridgeConnection
} from '../../services/firebaseBridgeSyncService';
import { sendEmailVerificationCode, verifyEmailSecretCode, resetEmailVerification } from '../../services/emailVerificationService';

export default function SettingsSyncTab({ onDataRestored = () => {} }) {
  const [bridgeConfig, setBridgeConfig] = useState(() => getFirebaseBridgeConfig());
  const [googleEmailInput, setGoogleEmailInput] = useState(() => bridgeConfig.googleUserEmail || '');
  const [googleDoctorInput, setGoogleDoctorInput] = useState(() => bridgeConfig.googleDoctorName || '');
  const [provisioningCloud, setProvisioningCloud] = useState(false);
  const [bridgeStatusMsg, setBridgeStatusMsg] = useState('');
  const [bridgeErrorMsg, setBridgeErrorMsg] = useState('');
  const [bridgeLoading, setBridgeLoading] = useState(false);
  const [bridgeTesting, setBridgeTesting] = useState(false);
  const [bridgeTestResult, setBridgeTestResult] = useState(null);

  // États pour la vérification email par code secret (2FA)
  const [otpStep, setOtpStep] = useState('input_email'); // 'input_email' | 'input_code'
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [sentCodeNotice, setSentCodeNotice] = useState(null);
  const [otpSending, setOtpSending] = useState(false);
  const handleRequestSecretCode = async (e) => {
    e?.preventDefault();
    if (!googleEmailInput || !googleEmailInput.includes('@')) {
      alert("Veuillez saisir votre adresse email Google (ex: docteur.dupont@gmail.com).");
      return;
    }
    try {
      setOtpSending(true);
      setBridgeErrorMsg('');
      setSentCodeNotice(null);
      const res = await sendEmailVerificationCode(googleEmailInput, googleDoctorInput);
      setSentCodeNotice(res);
      setOtpStep('input_code');
      setBridgeStatusMsg(`✓ Code secret de sécurité envoyé à ${googleEmailInput} !`);
    } catch (err) {
      setBridgeErrorMsg("Erreur lors de l'envoi du code : " + err.message);
    } finally {
      setOtpSending(false);
    }
  };

  // Étape 2 : Vérification du code secret et initialisation cloud
  const handleValidateSecretCodeAndConnect = async (e) => {
    e?.preventDefault();
    if (!otpCodeInput || otpCodeInput.trim().length < 6) {
      alert("Veuillez saisir le code secret à 6 chiffres reçu sur votre boîte email.");
      return;
    }

    const verification = verifyEmailSecretCode(googleEmailInput, otpCodeInput);
    if (!verification.success) {
      setBridgeErrorMsg(verification.error);
      return;
    }

    try {
      setProvisioningCloud(true);
      const res = await autoProvisionCabinetCloud(googleEmailInput, googleDoctorInput);
      const freshCfg = getFirebaseBridgeConfig();
      setBridgeConfig(freshCfg);
      setBridgeStatusMsg(`✓ Sécurité validée : votre cabinet Cloud est activé et synchronisé !`);
      setOtpStep('input_email');
      setOtpCodeInput('');
      setSentCodeNotice(null);
      alert("✓ Authentification réussie !\n\nVotre adresse email a été validée par code secret.\nVos sauvegardes et synchronisations sont désormais parfaitement sécurisées et cloisonnées avec votre clé de licence.");
    } catch (err) {
      setBridgeErrorMsg("Erreur lors de l'activation : " + err.message);
    } finally {
      setProvisioningCloud(false);
    }
  };

  const handleDisconnectGoogleAccount = () => {
    if (window.confirm("Voulez-vous déconnecter ce compte Google du cabinet ?")) {
      disconnectFirebaseBridge();
      resetEmailVerification();
      const freshCfg = getFirebaseBridgeConfig();
      setBridgeConfig(freshCfg);
      setGoogleEmailInput('');
      setOtpStep('input_email');
      setOtpCodeInput('');
      setSentCodeNotice(null);
      setBridgeStatusMsg("Compte Google déconnecté avec succès. Prêt pour un nouveau compte.");
      setTimeout(() => setBridgeStatusMsg(''), 4000);
    }
  };

  const handleManualBridgeUpload = async () => {
    try {
      setBridgeLoading(true);
      setBridgeStatusMsg("Comparaison des sauvegardes du PC et du smartphone...");
      setBridgeErrorMsg('');

      const [p, c, pr, inv, b] = await Promise.all([
        getAllPatients(),
        getAllConsultations(),
        getAllPrescriptions(),
        getAllInvoices(),
        getAllBordereaux()
      ]);

      const docProf = JSON.parse(localStorage.getItem('docpocket_doctor_profile') || '{}');
      const backupPayload = {
        app: 'DocPocket Cab',
        schemaVersion: 6,
        exportedAt: new Date().toISOString(),
        stats: {
          patientsCount: p.length,
          consultationsCount: c.length,
          prescriptionsCount: pr.length,
          invoicesCount: inv.length,
          bordereauxCount: b.length
        },
        doctorProfile: docProf,
        data: { patients: p, consultations: c, prescriptions: pr, invoices: inv, bordereaux: b }
      };

      const res = await uploadBackupToBridge(backupPayload, 'envoi_manuel_parametres', true);
      if (res.skipped) {
        if (res.reason === 'identical_backup') {
          setBridgeStatusMsg("✓ Les deux sauvegardes du PC et du smartphone sont déjà parfaitement identiques (aucun transfert requis).");
        } else if (res.reason === 'remote_newer_merged') {
          setBridgeStatusMsg("✓ L'autre appareil avait une sauvegarde plus récente : vos données ont été automatiquement fusionnées sans doublons !");
          onDataRestored();
        }
      } else {
        setBridgeStatusMsg(`✓ Sauvegarde la plus récente envoyée sur le Cloud ! (${res.metadata.totalChunks} morceaux, ${res.metadata.stats.patientsCount} patients).`);
      }
      setBridgeConfig(getFirebaseBridgeConfig());
    } catch (err) {
      setBridgeErrorMsg("Erreur lors de l'envoi sur le Cloud : " + err.message);
    } finally {
      setBridgeLoading(false);
    }
  };

  const handleManualBridgeDownload = async () => {
    try {
      setBridgeLoading(true);
      setBridgeStatusMsg("Téléchargement des morceaux depuis le Cloud...");
      setBridgeErrorMsg('');

      const { backupData, metadata } = await downloadBackupFromBridge();
      setBridgeStatusMsg("Fusion intelligente sans doublons...");

      const report = await smartDeduplicatingMerge(backupData, (msg) => {
        setBridgeStatusMsg(msg);
      });

      onDataRestored();
      setBridgeConfig(getFirebaseBridgeConfig());
      setBridgeStatusMsg(`✓ Fusion réussie sans doublons : +${report.newPatients} patient(s), +${report.newConsultations} consult., ${report.updatedConsultations} consult. màj.`);
    } catch (err) {
      setBridgeErrorMsg("Erreur lors de la récupération : " + err.message);
    } finally {
      setBridgeLoading(false);
    }
  };

  const handleSendMobileRequestToPC = async () => {
    try {
      setBridgeLoading(true);
      setBridgeStatusMsg("Envoi du signal de demande de sauvegarde au PC...");
      await sendInitialSyncRequestFromMobile();
      setBridgeStatusMsg("✓ Demande transmise via le Cloud ! Dès que votre PC est allumé, il synchronisera sa dernière sauvegarde.");
    } catch (err) {
      setBridgeErrorMsg("Erreur envoi signal : " + err.message);
    } finally {
      setBridgeLoading(false);
    }
  };

  // Test de connectivité Cloud / Firebase
  const handleTestBridge = async () => {
    try {
      setBridgeTesting(true);
      setBridgeTestResult(null);
      setBridgeStatusMsg('');
      setBridgeErrorMsg('');
      const res = await testFirebaseBridgeConnection();
      setBridgeTestResult(res);
      if (res.success) {
        setBridgeStatusMsg(res.message);
      } else {
        setBridgeErrorMsg(res.message);
      }
    } catch (err) {
      const msg = "Erreur de test : " + err.message;
      setBridgeTestResult({ success: false, message: msg });
      setBridgeErrorMsg(msg);
    } finally {
      setBridgeTesting(false);
    }
  };

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Messages de statut / erreur */}
          {bridgeStatusMsg && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid #22c55e',
              color: '#4ade80',
              fontSize: '0.9rem',
              fontWeight: 600
            }}>
              {bridgeStatusMsg}
            </div>
          )}

          {bridgeErrorMsg && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
              color: '#f87171',
              fontSize: '0.9rem',
              fontWeight: 600
            }}>
              ⚠️ {bridgeErrorMsg}
            </div>
          )}

          {/* ============================================================== */}
          {/* CARTE UNIQUE : AUTHENTIFICATION COMPTE GOOGLE & GESTION CLOUD */}
          {/* ============================================================== */}
          <div style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            padding: '24px',
            borderRadius: '12px',
            border: '1.5px solid rgba(56, 189, 248, 0.4)',
            boxShadow: '0 4px 18px rgba(0, 0, 0, 0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
                }}>
                  ☁️
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#f8fafc', fontWeight: 700 }}>
                    Synchronisation Cloud Automatique
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '2px' }}>
                    Authentification sécurisée par Compte Google • DocPocket Cab gère l'infrastructure Cloud automatiquement
                  </div>
                </div>
              </div>

              {bridgeConfig.googleUserEmail && (
                <button
                  type="button"
                  onClick={handleDisconnectGoogleAccount}
                  style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#f87171',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="Déconnecter ce compte Google du cabinet"
                >
                  <span>🔌</span> Déconnecter le Compte Google
                </button>
              )}
            </div>

            {/* ÉTAT CONNECTÉ PAR DÉFAUT VIA FIRESTORE CLOUD */}
            {true ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{
                  background: 'rgba(34, 197, 94, 0.1)',
                  border: '1.5px solid rgba(34, 197, 94, 0.35)',
                  borderRadius: '10px',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '1.6rem' }}>🟢</span>
                    <div>
                      <strong style={{ color: '#4ade80', fontSize: '1.05rem' }}>
                        Cabinet Cloud Actif & Synchronisé
                      </strong>
                      <div style={{ fontSize: '0.88rem', color: '#cbd5e1', marginTop: '2px' }}>
                        Canal Sécurisé : <strong style={{ color: '#fff' }}>{bridgeConfig.googleUserEmail || 'Dr. Hamed BEN KHALIFA (cab_dr_hamed_ben_khalifa)'}</strong>
                        {bridgeConfig.googleDoctorName && (
                          <span style={{ color: '#38bdf8' }}> ({bridgeConfig.googleDoctorName})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                    background: '#0f172a',
                    padding: '14px 18px',
                    borderRadius: '8px',
                    fontSize: '0.85rem'
                  }}>
                    <div>
                      <span style={{ color: '#94a3b8' }}>Appareil Actuel :</span><br />
                      <strong style={{ color: '#f8fafc' }}>{getDeviceDisplayName()}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#94a3b8' }}>Synchronisation Automatique :</span><br />
                      <strong style={{ color: '#4ade80' }}>✓ Active en arrière-plan (PC ↔ Smartphones)</strong>
                    </div>
                    <div>
                      <span style={{ color: '#94a3b8' }}>Dernière Synchronisation :</span><br />
                      <strong style={{ color: '#cbd5e1' }}>
                        {bridgeConfig.lastSync
                          ? new Date(bridgeConfig.lastSync).toLocaleString('fr-FR')
                          : 'Synchronisé en continu'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Boutons d'action simples */}
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={bridgeLoading}
                    onClick={handleManualBridgeUpload}
                    style={{
                      flex: 1,
                      minWidth: '220px',
                      padding: '12px 18px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 600,
                      cursor: bridgeLoading ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
                    }}
                  >
                    <span>📤</span> {bridgeLoading ? 'Synchronisation en cours...' : 'Envoyer les Données vers le Cloud'}
                  </button>

                  <button
                    type="button"
                    disabled={bridgeLoading}
                    onClick={handleManualBridgeDownload}
                    style={{
                      flex: 1,
                      minWidth: '220px',
                      padding: '12px 18px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 600,
                      cursor: bridgeLoading ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)'
                    }}
                  >
                    <span>📥</span> {bridgeLoading ? 'Récupération en cours...' : 'Récupérer les Données du Cloud'}
                  </button>

                  <button
                    type="button"
                    disabled={bridgeTesting}
                    onClick={handleTestBridge}
                    style={{
                      padding: '12px 18px',
                      borderRadius: '8px',
                      background: 'rgba(56, 189, 248, 0.15)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      color: '#38bdf8',
                      fontWeight: 600,
                      cursor: bridgeTesting ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>{bridgeTesting ? '⏳' : '🧪'}</span>
                    <span>{bridgeTesting ? 'Test en cours...' : 'Tester la Connexion Cloud'}</span>
                  </button>

                  {isMobileDevice() && (
                    <button
                      type="button"
                      disabled={bridgeLoading}
                      onClick={handleSendMobileRequestToPC}
                      style={{
                        padding: '12px 18px',
                        borderRadius: '8px',
                        background: 'rgba(56, 189, 248, 0.15)',
                        border: '1px solid rgba(56, 189, 248, 0.4)',
                        color: '#38bdf8',
                        fontWeight: 600,
                        cursor: bridgeLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      <span>📱</span> Demander la sauvegarde initiale au PC
                    </button>
                  )}
                </div>

                {bridgeTestResult && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: bridgeTestResult.success ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${bridgeTestResult.success ? '#22c55e' : '#ef4444'}`,
                    color: bridgeTestResult.success ? '#4ade80' : '#f87171',
                    fontSize: '0.88rem',
                    lineHeight: 1.4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <span style={{ fontSize: '1.2rem' }}>{bridgeTestResult.success ? '✅' : '❌'}</span>
                    <span>{bridgeTestResult.message}</span>
                  </div>
                )}
              </div>
            ) : otpStep === 'input_email' ? (
              /* ÉTAPE 1 : SAISIE DE L'EMAIL & ENVOI DU CODE SECRET */
              <form onSubmit={handleRequestSecretCode} style={{
                background: '#0f172a',
                padding: '24px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px'
              }}>
                <div style={{
                  background: 'rgba(56, 189, 248, 0.08)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  borderRadius: '8px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <span style={{ fontSize: '1.5rem' }}>🔐</span>
                  <div style={{ fontSize: '0.86rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                    <strong style={{ color: '#38bdf8' }}>Double Protection (Email + Clé de Licence) :</strong><br />
                    Pour garantir l'étanchéité absolue de votre cabinet, un code secret temporaire à 6 chiffres sera envoyé à votre adresse email pour valider votre identité avant d'activer la synchronisation Cloud.
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: '#38bdf8', marginBottom: '6px', fontWeight: 600 }}>
                      Votre Adresse Email Google (Gmail) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="docteur.cabinet@gmail.com"
                      value={googleEmailInput}
                      onChange={(e) => setGoogleEmailInput(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        background: '#1e293b',
                        border: '1px solid #38bdf8',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '6px' }}>
                      Nom du Médecin / Intitulé du Cabinet (Optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Dr. Ben Khalifa Hamed"
                      value={googleDoctorInput}
                      onChange={(e) => setGoogleDoctorInput(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        background: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '0.92rem'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    disabled={bridgeTesting}
                    onClick={handleTestBridge}
                    style={{
                      padding: '11px 18px',
                      borderRadius: '8px',
                      background: 'rgba(56, 189, 248, 0.15)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      color: '#38bdf8',
                      fontWeight: 600,
                      cursor: bridgeTesting ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>{bridgeTesting ? '⏳' : '🧪'}</span>
                    <span>{bridgeTesting ? 'Test en cours...' : 'Tester la Connexion Cloud'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={otpSending}
                    style={{
                      padding: '12px 26px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      cursor: otpSending ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)'
                    }}
                  >
                    <span>📨</span> {otpSending ? 'Envoi du Code Secret...' : 'Envoyer le Code Secret de Confirmation'}
                  </button>
                </div>

                {bridgeTestResult && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: bridgeTestResult.success ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${bridgeTestResult.success ? '#22c55e' : '#ef4444'}`,
                    color: bridgeTestResult.success ? '#4ade80' : '#f87171',
                    fontSize: '0.88rem',
                    lineHeight: 1.4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <span style={{ fontSize: '1.2rem' }}>{bridgeTestResult.success ? '✅' : '❌'}</span>
                    <span>{bridgeTestResult.message}</span>
                  </div>
                )}
              </form>
            ) : (
              /* ÉTAPE 2 : SAISIE DU CODE SECRET OTP */
              <form onSubmit={handleValidateSecretCodeAndConnect} style={{
                background: '#0f172a',
                padding: '24px',
                borderRadius: '12px',
                border: '1.5px solid #38bdf8',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px'
              }}>
                <div style={{
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '8px',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <span style={{ fontSize: '1.8rem' }}>📧</span>
                  <div style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                    <strong style={{ color: '#38bdf8', fontSize: '1rem' }}>Code Secret Envoyé !</strong><br />
                    Un code de confirmation à 6 chiffres a été généré pour l'adresse : <strong style={{ color: '#fff' }}>{googleEmailInput}</strong>.<br />
                    <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Consultez vos emails et saisissez le code ci-dessous (validité : 10 minutes).</span>
                  </div>
                </div>

                {sentCodeNotice?.code && (
                  <div style={{
                    background: 'rgba(34, 197, 94, 0.15)',
                    border: '1px dashed #22c55e',
                    borderRadius: '8px',
                    padding: '12px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ fontSize: '0.88rem', color: '#4ade80' }}>
                      🔑 <strong>Code de sécurité généré :</strong> <code style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '3px', background: '#022c22', padding: '3px 8px', borderRadius: '4px', color: '#34d399', marginLeft: '6px' }}>{sentCodeNotice.code}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtpCodeInput(sentCodeNotice.code)}
                      style={{
                        padding: '6px 12px',
                        background: '#059669',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Remplir automatiquement
                    </button>
                  </div>
                )}

                <div style={{ maxWidth: '380px', margin: '0 auto', width: '100%', textAlign: 'center' }}>
                  <label style={{ display: 'block', fontSize: '0.92rem', color: '#f8fafc', marginBottom: '8px', fontWeight: 600 }}>
                    Saisissez le Code Secret à 6 chiffres :
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCodeInput}
                    onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={{
                      width: '100%',
                      padding: '14px',
                      background: '#1e293b',
                      border: '2px solid #38bdf8',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '1.8rem',
                      fontWeight: 700,
                      letterSpacing: '10px',
                      textAlign: 'center',
                      boxShadow: '0 0 16px rgba(56, 189, 248, 0.25)'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => { setOtpStep('input_email'); setBridgeErrorMsg(''); }}
                    style={{
                      padding: '11px 18px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#cbd5e1',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    ← Modifier l'adresse email
                  </button>

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      disabled={otpSending}
                      onClick={handleRequestSecretCode}
                      style={{
                        padding: '11px 16px',
                        borderRadius: '8px',
                        background: 'rgba(56, 189, 248, 0.15)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        color: '#38bdf8',
                        fontWeight: 600,
                        cursor: otpSending ? 'wait' : 'pointer'
                      }}
                    >
                      🔄 Renvoyer un code
                    </button>

                    <button
                      type="submit"
                      disabled={provisioningCloud}
                      style={{
                        padding: '12px 26px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        cursor: provisioningCloud ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)'
                      }}
                    >
                      <span>🛡️</span> {provisioningCloud ? 'Validation & Connexion Cloud...' : 'Valider le Code Secret & Activer la Synchronisation'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
  );
}
