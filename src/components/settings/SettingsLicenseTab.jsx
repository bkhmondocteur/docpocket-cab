import React, { useState } from 'react';
import {
  getLicenseStatus,
  upgradeLicenseKey,
  verifyLicenseKey,
  computeDoctorSerial,
  revokeLicense,
  getDoctorPinConfig,
  setDoctorPinCode,
  removeDoctorPinCode,
  getActiveLicensePartitionId,
  isMasterInstallation,
  switchToMasterInstallation
} from '../../services/licenseService';
import { getActivePractitioner } from '../../services/practitionerService';

export default function SettingsLicenseTab() {
  const [licenseState, setLicenseState] = useState(() => getLicenseStatus());
  const [newKeyInput, setNewKeyInput] = useState('');
  const [activateMsg, setActivateMsg] = useState(null);
  const [pinConfig, setPinConfig] = useState(() => getDoctorPinConfig());
  const [settingsPinInput, setSettingsPinInput] = useState('');
  const [settingsPinMsg, setSettingsPinMsg] = useState('');
  const [activePractitioner] = useState(() => getActivePractitioner());

  return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          {/* Carte 1 : Statut de la Licence Logicielle */}
          <div style={{
            background: '#1e293b',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '12px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.6rem' }}>🔐</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>Licence Logicielle</h3>
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Protection du cabinet médical</span>
                </div>
              </div>

              <span style={{
                color: licenseState.isLicensed ? '#4ade80' : '#f87171',
                fontWeight: 700,
                background: licenseState.isLicensed ? 'rgba(74, 222, 128, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                border: `1px solid ${licenseState.isLicensed ? '#22c55e' : '#ef4444'}`,
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.8rem'
              }}>
                {licenseState.isLicensed ? '● Active' : '● Verrouillée'}
              </span>
            </div>

            <div style={{
              background: '#0f172a',
              padding: '16px',
              borderRadius: '10px',
              border: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '0.88rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Type de Licence :</span>
                <strong style={{ color: '#38bdf8' }}>{licenseState.name || 'Licence Commerciale Officielle'}</strong>
              </div>

              {/* CLÉ DE LICENCE STRICTEMENT MASQUÉE POUR LA CONFIDENTIALITÉ */}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Clé Active :</span>
                <code style={{ color: '#94a3b8', fontWeight: 600, fontSize: '0.82rem' }}>
                  ••••••••••••••••••••••••• (Masquée pour sécurité)
                </code>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Appareils Autorisés :</span>
                <strong style={{ color: '#a855f7' }}>
                  {licenseState.maxDevices ? `${licenseState.maxDevices} appareil(s) (PC & Smartphones)` : '3 appareils'}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#94a3b8' }}>Espace / Partition :</span>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: isMasterInstallation() ? 'rgba(56, 189, 248, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  color: isMasterInstallation() ? '#38bdf8' : '#34d399',
                  border: `1px solid ${isMasterInstallation() ? 'rgba(56, 189, 248, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`
                }}>
                  {isMasterInstallation() ? '🏛️ Cabinet Maître (Dr. Hamed BEN KHALIFA)' : `🩺 Cabinet Confrère (${getActiveLicensePartitionId()})`}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Expiration :</span>
                <strong style={{ color: '#f8fafc' }}>{licenseState.expiryDate || '31/12/2026'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Temps Restant :</span>
                <strong style={{ color: '#4ade80' }}>
                  {licenseState.daysRemaining !== undefined
                    ? (typeof licenseState.daysRemaining === 'number' ? `${licenseState.daysRemaining} jours restants` : licenseState.daysRemaining)
                    : 'Valide'}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm("Voulez-vous verrouiller DocPocket Cab ? L'écran de demande de clé sera affiché.")) {
                  revokeLicense();
                  window.location.reload();
                }
              }}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <span>🔒</span> Verrouiller le Cabinet (Changer de Clé)
            </button>

            {!isMasterInstallation() && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Revenir immédiatement au Cabinet Principal Maître (Dr. Hamed BEN KHALIFA) avec tous vos patients originaux ?")) {
                    switchToMasterInstallation();
                    window.location.reload();
                  }
                }}
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <span>🏛️</span> Revenir au Cabinet Principal (Dr. Hamed BEN KHALIFA)
              </button>
            )}
          </div>

          {/* Carte 2 : Mettre à Niveau ou Changer de Clé de Licence */}
          {(() => {
            const currentDoc = activePractitioner || getActivePractitioner();
            const docNom = currentDoc?.nom || '';
            const docPrenom = currentDoc?.prenom || '';
            const docOrdre = currentDoc?.ordreId || currentDoc?.cnamId || '';
            const currentDoctorSerial = computeDoctorSerial(docNom, docPrenom, docOrdre);

            const cleanKey = (newKeyInput || '').trim().toUpperCase();
            const proKeyMatch = cleanKey.match(/^DPCAB-(\d{2})-(\d{8})-([A-F0-9]{4})-([A-F0-9]{4})$/);
            const inputDevCount = proKeyMatch ? parseInt(proKeyMatch[1], 10) : null;
            const inputExpiry = proKeyMatch ? `${proKeyMatch[2].slice(0, 4)}-${proKeyMatch[2].slice(4, 6)}-${proKeyMatch[2].slice(6, 8)}` : null;
            const inputSerial = proKeyMatch ? proKeyMatch[3] : null;
            const isSerialMatching = inputSerial && currentDoctorSerial && (inputSerial.toUpperCase() === currentDoctorSerial.toUpperCase());

            const handleUpgradeKey = () => {
              if (!cleanKey) {
                setActivateMsg({ type: 'error', text: 'Veuillez saisir votre nouvelle clé de licence.' });
                return;
              }

              // 1. Vérification cryptographique
              const verification = verifyLicenseKey(cleanKey);
              if (!verification.valid) {
                setActivateMsg({ type: 'error', text: verification.error || 'Clé de licence invalide.' });
                return;
              }

              // 2. Vérification de correspondance de la signature praticien
              if (proKeyMatch && !isMasterInstallation()) {
                const keySerial = proKeyMatch[3];
                if (keySerial.toUpperCase() !== currentDoctorSerial.toUpperCase()) {
                  const proceed = window.confirm(
                    `⚠️ Concordance d'Identité Médecin :\n\n` +
                    `Cette clé a été générée avec la signature (${keySerial}) alors que votre cabinet actuel a la signature (${currentDoctorSerial}).\n\n` +
                    `Voulez-vous tout de même appliquer cette clé à votre cabinet actuel ?\n` +
                    `Votre base de données patients et votre code PIN resteront intégralement conservés.`
                  );
                  if (!proceed) return;
                }
              }

              // 3. Application de la mise à niveau avec garantie de persistance BDD et PIN
              const res = upgradeLicenseKey(cleanKey);
              if (res.success) {
                setActivateMsg({
                  type: 'success',
                  text: `✓ Félicitations ! Votre licence a été mise à niveau (${res.details.newDevices} appareil(s)). Votre base de données patients et votre code PIN sont intégralement conservés.`
                });
                setLicenseState(getLicenseStatus());
                setNewKeyInput('');

                alert(
                  `✓ Félicitations ! Votre licence a été mise à niveau avec succès !\n\n` +
                  `• Appareils autorisés : ${res.details.newDevices === 99 ? 'Illimité' : res.details.newDevices + ' poste(s) (PC & Mobiles)'}\n` +
                  `• Expiration : ${res.details.expiryDate}\n` +
                  `• Base de données patients : 100% conservée intacte\n` +
                  `• Code PIN de sécurité : Inchangé et actif`
                );

                window.location.reload();
              } else {
                setActivateMsg({ type: 'error', text: res.error });
              }
            };

            return (
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '12px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.6rem' }}>🔄</span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                      Changer ou Mettre à Niveau la Licence
                    </h3>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      Extension de postes (ex: 1 poste PC ➔ 3 postes avec smartphone) ou renouvellement
                    </span>
                  </div>
                </div>

                {/* Encadré d'identité du médecin & garantie de persistance */}
                <div style={{
                  background: '#0f172a',
                  borderRadius: '10px',
                  padding: '14px',
                  border: '1px solid #334155',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '0.84rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                    <span style={{ color: '#94a3b8' }}>Médecin Titulaire :</span>
                    <strong style={{ color: '#f8fafc' }}>
                      {currentDoc?.titre || 'Dr.'} {docNom || 'BEN KHALIFA'} {docPrenom || 'Hamed'}
                    </strong>
                  </div>

                  {docOrdre && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>N° d'Ordre des Médecins :</span>
                      <strong style={{ color: '#38bdf8' }}>{docOrdre}</strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8' }}>Signature Unique Cabinet :</span>
                    <span style={{
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#c084fc',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(168, 85, 247, 0.3)'
                    }}>
                      {currentDoctorSerial}
                    </span>
                  </div>

                  <div style={{
                    marginTop: '6px',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    background: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.25)',
                    color: '#4ade80',
                    fontSize: '0.78rem',
                    lineHeight: 1.45
                  }}>
                    🛡️ <strong>Garantie de Continuité :</strong> Toute nouvelle clé saisie ici conserve <strong>100% de votre base de données patients</strong> existante et <strong>votre code PIN de sécurité</strong> reste inchangé.
                  </div>
                </div>

                {/* Saisie de la clé */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600 }}>
                    Saisissez la Nouvelle Clé de Licence :
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="Ex: DPCAB-03-20271231-XXXX-XXXX"
                      value={newKeyInput}
                      onChange={(e) => {
                        setNewKeyInput(e.target.value.toUpperCase());
                        setActivateMsg(null);
                      }}
                      style={{
                        flex: 1,
                        padding: '11px 12px',
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#facc15',
                        fontSize: '0.85rem',
                        letterSpacing: '1px',
                        fontFamily: 'monospace'
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleUpgradeKey}
                      style={{
                        padding: '11px 18px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                        border: 'none',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Mettre à Niveau
                    </button>
                  </div>
                </div>

                {/* Prévisualisation dynamique des capacités de la nouvelle clé */}
                {proKeyMatch && (
                  <div style={{
                    background: '#091122',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '0.82rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>Appareils inclus :</span>
                      <strong style={{ color: inputDevCount > 1 ? '#4ade80' : '#fbbf24' }}>
                        {inputDevCount === 99 ? 'Illimité' : `${inputDevCount} poste(s) (${inputDevCount > 1 ? 'PC + Smartphones autorisés' : 'PC uniquement'})`}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>Nouvelle Expiration :</span>
                      <strong style={{ color: '#38bdf8' }}>{inputExpiry}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#94a3b8' }}>Concordance Médecin :</span>
                      <span style={{
                        color: isSerialMatching ? '#4ade80' : '#facc15',
                        fontWeight: 700,
                        fontSize: '0.78rem'
                      }}>
                        {isSerialMatching ? '✓ Signature Conforme' : `Signature ${inputSerial}`}
                      </span>
                    </div>
                  </div>
                )}

                {activateMsg && (
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    background: activateMsg.type === 'success' ? 'rgba(74, 222, 128, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${activateMsg.type === 'success' ? '#22c55e' : '#ef4444'}`,
                    color: activateMsg.type === 'success' ? '#4ade80' : '#fca5a5'
                  }}>
                    {activateMsg.text}
                  </div>
                )}

                <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.45 }}>
                  Pour obtenir une clé avec extension de postes (ex: passer de 1 poste PC à 3 postes avec smartphone) ou prolonger votre abonnement, contactez directement votre éditeur.
                </div>
              </div>
            );
          })()}

          {/* Carte 3 : Sécurité & Code PIN d'Accès Praticien */}
          <div style={{
            background: '#1e293b',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '12px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.6rem' }}>🛡️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>Code PIN de Sécurité</h3>
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Protection confidentielle des dossiers patients</span>
                </div>
              </div>

              <span style={{
                color: pinConfig.hasPin ? '#4ade80' : '#94a3b8',
                fontWeight: 600,
                fontSize: '0.8rem',
                background: pinConfig.hasPin ? 'rgba(74, 222, 128, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                padding: '3px 10px',
                borderRadius: '20px',
                border: `1px solid ${pinConfig.hasPin ? '#22c55e' : '#475569'}`
              }}>
                {pinConfig.hasPin ? '● PIN Actif' : 'Non configuré'}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.84rem', color: '#94a3b8', lineHeight: 1.45 }}>
              Le code PIN protège l'accès à l'application. En cas de 3 saisies erronées consécutives, l'application est automatiquement bloquée et nécessite la clé de licence pour être réouverte.
            </p>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="password"
                maxLength={8}
                placeholder="Nouveau Code PIN (4 chiffres ou plus)"
                value={settingsPinInput}
                onChange={(e) => setSettingsPinInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#facc15',
                  fontSize: '1rem',
                  fontWeight: 700,
                  letterSpacing: '4px',
                  textAlign: 'center'
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!settingsPinInput || settingsPinInput.trim().length < 4) {
                    alert("Le code PIN doit comporter au moins 4 chiffres.");
                    return;
                  }
                  const res = setDoctorPinCode(settingsPinInput.trim());
                  if (res.success) {
                    setPinConfig(getDoctorPinConfig());
                    setSettingsPinInput('');
                    setSettingsPinMsg("✓ Code PIN enregistré avec succès !");
                    setTimeout(() => setSettingsPinMsg(''), 4000);
                  }
                }}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Enregistrer
              </button>
            </div>

            {settingsPinMsg && (
              <div style={{ color: '#4ade80', fontSize: '0.82rem', fontWeight: 600 }}>
                {settingsPinMsg}
              </div>
            )}

            {pinConfig.hasPin && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Voulez-vous désactiver la protection par code PIN ?")) {
                    removeDoctorPinCode();
                    setPinConfig(getDoctorPinConfig());
                  }
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#f87171',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  textDecoration: 'underline'
                }}
              >
                Désactiver la protection par code PIN
              </button>
            )}
          </div>
        </div>
  );
}
