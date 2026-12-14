import React, { useState, useEffect, useMemo } from 'react';
import { getSmsHistory, saveSmsLog, DEFAULT_SMS_TEMPLATES } from '../../services/toolsStorage';
import {
  getSmsLicenseStatus,
  activateSmsLicense,
  deactivateSmsLicense,
  generateMobileSmsTrialKey,
  getLastGeneratedTrialKey
} from '../../services/smsLicenseService';
import {
  getTransmittedAppointmentsQueue,
  markAppointmentSmsSent,
  testGatewayConnection,
  getGatewayUrl,
  setGatewayUrl,
  fetchDoctorDeviceStatus,
  fetchCloudAppointments,
  triggerInstantSmsPush,
  checkAndSyncCloudLicense,
  deleteCloudAppointment,
  purgeSentCloudAppointments,
  CLOUD_CONFIG
} from '../../services/smsGatewayService';

// ============================================================================
// 3. MODULE DOCPOCKET SMS RDV (RAPPELS DE RENDEZ-VOUS & PASSERELLE MOBILE)
// ============================================================================
function DocPocketSmsModule({ patient, allPatients, onNotify }) {
  // Gestion de la licence dédiée DocPocket SMS RDV
  const [smsLicense, setSmsLicense] = useState(() => getSmsLicenseStatus());
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseError, setLicenseError] = useState('');
  const [licenseSuccess, setLicenseSuccess] = useState('');

  // Clé d'essai 2 mois & Signal Cloud Firebase
  const [trialInfo, setTrialInfo] = useState(() => getLastGeneratedTrialKey());
  const [doctorNameInput, setDoctorNameInput] = useState(() => {
    const last = getLastGeneratedTrialKey();
    if (last && last.doctorName) return last.doctorName;
    return 'DR HAMED BEN KHALIFA';
  });
  const [copiedKey, setCopiedKey] = useState(false);
  const [checkingSignal, setCheckingSignal] = useState(false);
  const [cloudSignalStatus, setCloudSignalStatus] = useState(null);

  // Sous-onglet du module : 'queue' (file d'attente reçue) | 'direct' (envoi personnalisé) | 'history' (journal) | 'settings' (passerelle)
  const [activeSubTab, setActiveSubTab] = useState('queue');

  // Passerelle locale & Cloud
  const [gatewayOnline, setGatewayOnline] = useState(false);
  const [gatewayUrl, setGatewayUrlState] = useState(getGatewayUrl());
  const [isEditingGateway, setIsEditingGateway] = useState(false);

  // Données Cloud Firebase (docpocket-rdv) & Smartphone Android (Infinix)
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [cloudAppointments, setCloudAppointments] = useState([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [instantSending, setInstantSending] = useState(false);
  const [purgingCloud, setPurgingCloud] = useState(false);
  const [autoPurgeSent, setAutoPurgeSent] = useState(() => localStorage.getItem('docpocket_sms_autopurge') === 'true');

  // File d'attente des RDV transmis depuis DocPocket Cab
  const [transmittedQueue, setTransmittedQueue] = useState(() => getTransmittedAppointmentsQueue());

  // Formulaire d'envoi direct
  const [telephone, setTelephone] = useState(patient?.telephone || '');
  const [nom, setNom] = useState(patient ? `${patient.nom} ${patient.prenom}` : '');
  const [dateRdv, setDateRdv] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [heureRdv, setHeureRdv] = useState('10:00');
  const [langue, setLangue] = useState('fr'); // 'fr' | 'ar' | 'en'
  const [history, setHistory] = useState(() => getSmsHistory());

  // Chargement optimisé des données Cloud Firestore (docpocket-rdv) & Smartphone
  const loadCloudData = async (force = false) => {
    setLoadingCloud(true);
    try {
      const [dev, appts, syncRes] = await Promise.all([
        fetchDoctorDeviceStatus(force),
        fetchCloudAppointments(),
        checkAndSyncCloudLicense()
      ]);
      setDeviceInfo(dev);
      setCloudAppointments(appts || []);
      setGatewayOnline(Boolean(dev?.connected || dev?.fcmToken));
      if (syncRes?.autoActivated) {
        setSmsLicense(getSmsLicenseStatus());
        onNotify(`✓ Signal Firebase reçu : Activé sur ${syncRes.deviceModel} -> DocPocket Cab activé !`);
      }

      // Auto-nettoyage éphémère si actif : purge en arrière-plan les instructions exécutées par la SIM
      if (localStorage.getItem('docpocket_sms_autopurge') === 'true' && appts?.length > 0) {
        const sentItems = appts.filter(a => a.smsEnvoye === true);
        if (sentItems.length > 0) {
          purgeSentCloudAppointments(sentItems).then(res => {
            if (res.purged > 0) {
              console.log(`✓ Pont éphémère auto-nettoyé : ${res.purged} RDV traité(s) supprimé(s) du Cloud docpocket-rdv`);
            }
          });
        }
      }
    } catch (e) {
      console.warn("Erreur chargement Cloud DocPocket SMS RDV:", e);
    } finally {
      setLoadingCloud(false);
    }
  };

  useEffect(() => {
    loadCloudData();
    // Rafraîchissement périodique léger uniquement si la fenêtre est active
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadCloudData();
    }, 45000);
    return () => clearInterval(interval);
  }, []);

  // Déclencher un envoi immédiat via push vers le smartphone Infinix
  const handleTriggerInstantPush = async (item) => {
    setInstantSending(true);
    try {
      const res = await triggerInstantSmsPush(item);
      if (res.success) {
        onNotify('✓ Signal de réveil envoyé à votre smartphone Infinix ! SMS en cours d\'envoi.');
        setTimeout(() => loadCloudData(true), 2500);
      } else {
        alert("Erreur transmission push : " + (res.error || res.message || 'Erreur inconnue'));
      }
    } catch (e) {
      alert("Erreur : " + e.message);
    } finally {
      setInstantSending(false);
    }
  };

  // Bascule du mode auto-nettoyage éphémère
  const handleToggleAutoPurge = () => {
    const nextVal = !autoPurgeSent;
    setAutoPurgeSent(nextVal);
    localStorage.setItem('docpocket_sms_autopurge', String(nextVal));
    if (nextVal) {
      onNotify('✓ Nettoyage éphémère automatique activé (0 Mo Cloud)');
    } else {
      onNotify('Nettoyage éphémère automatique désactivé');
    }
  };

  // Purge manuelle des rendez-vous traités
  const handlePurgeSentCloud = async () => {
    const sentCount = cloudAppointments.filter(a => a.smsEnvoye).length;
    if (sentCount === 0) {
      onNotify('Aucun SMS traité à purger du Cloud.');
      return;
    }
    setPurgingCloud(true);
    try {
      const res = await purgeSentCloudAppointments(cloudAppointments);
      if (res.purged > 0) {
        onNotify(`✓ Pont éphémère nettoyé : ${res.purged} instruction(s) purgée(s) du Cloud (0 Mo restant).`);
        await loadCloudData(true);
      } else {
        onNotify('Aucun élément purgé.');
      }
    } catch (e) {
      alert("Erreur purge Cloud : " + e.message);
    } finally {
      setPurgingCloud(false);
    }
  };

  // Suppression unitaire d'un document Firestore
  const handleDeleteCloudDoc = async (docId, patientName) => {
    if (!window.confirm(`Retirer l'instruction Cloud pour ${patientName || 'ce rendez-vous'} ?\n\n(L'historique et la fiche patient restent intégralement conservés en local)`)) {
      return;
    }
    try {
      const ok = await deleteCloudAppointment(docId);
      if (ok) {
        onNotify('✓ Instruction retirée du Cloud');
        await loadCloudData(true);
      } else {
        alert("Impossible de retirer ce document du Cloud.");
      }
    } catch (e) {
      alert("Erreur suppression : " + e.message);
    }
  };

  // Écoute de l'état de la licence et de la file d'attente
  useEffect(() => {
    const handleLicenseChange = () => {
      setSmsLicense(getSmsLicenseStatus());
    };
    const handleQueueChange = (e) => {
      setTransmittedQueue(e.detail || getTransmittedAppointmentsQueue());
    };

    window.addEventListener('docpocket_sms_license_changed', handleLicenseChange);
    window.addEventListener('docpocket_sms_queue_updated', handleQueueChange);

    return () => {
      window.removeEventListener('docpocket_sms_license_changed', handleLicenseChange);
      window.removeEventListener('docpocket_sms_queue_updated', handleQueueChange);
    };
  }, []);

  // Vérification de la passerelle smartphone
  const checkGateway = async () => {
    const online = await testGatewayConnection();
    setGatewayOnline(online);
  };

  useEffect(() => {
    if (patient) {
      setNom(`${patient.nom} ${patient.prenom}`);
      setTelephone(patient.telephone || '');
    }
  }, [patient]);

  // Activation de la licence
  const handleActivate = (keyToUse = null) => {
    setLicenseError('');
    setLicenseSuccess('');
    const key = (keyToUse || licenseInput || '').trim().toUpperCase();
    if (!key) {
      setLicenseError('Veuillez saisir votre clé de licence DocPocket SMS RDV.');
      return;
    }
    const res = activateSmsLicense(key);
    if (res.valid) {
      setSmsLicense(getSmsLicenseStatus());
      setLicenseSuccess('✓ DocPocket SMS RDV activé avec succès ! Synchronisation mobile active.');
      setLicenseInput('');
      onNotify('✓ Licence DocPocket SMS RDV activée');
    } else {
      setLicenseError(res.error || 'Clé de licence invalide.');
    }
  };

  // Désactivation de la licence
  const handleDeactivate = () => {
    if (window.confirm("Êtes-vous sûr de vouloir désactiver DocPocket SMS RDV sur ce poste ?\n\nLes rendez-vous ne seront plus transmis automatiquement à votre smartphone.")) {
      deactivateSmsLicense();
      setSmsLicense(getSmsLicenseStatus());
      onNotify('DocPocket SMS RDV désactivé');
    }
  };

  // Générer la clé d'essai 2 mois pour smartphone Android
  const handleGenerateTrial = () => {
    const cleanName = (doctorNameInput || 'DR HAMED BEN KHALIFA').trim().toUpperCase();
    const info = generateMobileSmsTrialKey(cleanName, 60);
    setTrialInfo(info);
    setCopiedKey(false);
    onNotify('✓ Clé test 2 mois générée pour le smartphone Android !');
  };

  // Copier la clé pour le mobile
  const handleCopyMobileKey = () => {
    if (trialInfo?.mobileKey) {
      navigator.clipboard.writeText(trialInfo.mobileKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 3000);
      onNotify('✓ Clé mobile copiée dans le presse-papiers');
    }
  };

  // Activer la clé test sur DocPocket Cab
  const handleActivateTrialOnCab = () => {
    if (trialInfo?.mobileKey) {
      handleActivate(trialInfo.mobileKey);
    } else {
      handleActivate('DPSMS-TRIAL-2M');
    }
  };

  // Vérifier manuellement le signal d'activation Cloud émis par le smartphone Android
  const handleCheckSignal = async () => {
    setCheckingSignal(true);
    setCloudSignalStatus(null);
    try {
      const res = await checkAndSyncCloudLicense();
      if (res?.autoActivated) {
        setSmsLicense(getSmsLicenseStatus());
        setLicenseSuccess(`✓ Signal Firebase détecté : Activé sur ${res.deviceModel || 'smartphone'} (${res.doctorName}) ! DocPocket Cab est maintenant activé.`);
        onNotify(`✓ DocPocket SMS RDV activé via le signal Firebase de votre smartphone !`);
      } else if (res?.alreadyActive) {
        setCloudSignalStatus({ active: true, message: `✓ Passerelle active et synchronisée avec votre smartphone (${res.deviceModel || 'Infinix'})` });
        onNotify(`✓ Signal vérifié : Passerelle active`);
      } else {
        setCloudSignalStatus({ active: false, message: res?.reason || "En attente du signal d'activation sur le smartphone." });
      }
    } catch (e) {
      setCloudSignalStatus({ active: false, message: "Erreur vérification signal : " + e.message });
    } finally {
      setCheckingSignal(false);
    }
  };

  // Génération du texte de SMS
  const generateSmsBody = (patientName, rdvD, rdvH, lang = 'fr') => {
    const tmpl = DEFAULT_SMS_TEMPLATES[lang] || DEFAULT_SMS_TEMPLATES.fr;
    const dateFormatted = new Date(rdvD).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return tmpl
      .replace('{nom}', patientName || 'Cher Patient')
      .replace('{date}', dateFormatted)
      .replace('{heure}', rdvH);
  };

  const messageText = useMemo(() => {
    return generateSmsBody(nom, dateRdv, heureRdv, langue);
  }, [langue, nom, dateRdv, heureRdv]);

  const handleSendViaMobileSms = () => {
    if (!telephone) {
      alert('Veuillez saisir un numéro de téléphone portable valide.');
      return;
    }
    const cleanPhone = telephone.replace(/\s+/g, '');
    const smsUri = `sms:${cleanPhone}?body=${encodeURIComponent(messageText)}`;
    window.open(smsUri, '_self');

    const log = {
      nom,
      telephone: cleanPhone,
      dateRdv,
      heureRdv,
      langue,
      message: messageText
    };
    saveSmsLog(log);
    setHistory(getSmsHistory());
    onNotify('Rappel SMS préparé et ouvert dans l\'application Messages');
  };

  const handleCopySms = () => {
    navigator.clipboard.writeText(messageText);
    onNotify('Texte du rappel SMS copié');
  };

  // Envoyer un SMS depuis la file d'attente
  const handleSendQueuedSms = (item) => {
    const phone = item.patientPhone || item.telephone;
    const name = item.patientName || item.nomPatient || 'Patient';
    if (!phone) {
      alert("Ce rendez-vous ne comporte pas de numéro de téléphone pour le patient.");
      return;
    }
    const cleanPhone = phone.replace(/\s+/g, '');
    const body = item.texteSms || generateSmsBody(name, item.dateRdv, item.heureRdv, item.language || 'fr');
    const smsUri = `sms:${cleanPhone}?body=${encodeURIComponent(body)}`;
    window.open(smsUri, '_self');

    markAppointmentSmsSent(item.id || item.localId);
    setTransmittedQueue(getTransmittedAppointmentsQueue());

    saveSmsLog({
      nom: name,
      telephone: cleanPhone,
      dateRdv: item.dateRdv,
      heureRdv: item.heureRdv,
      langue: item.language || 'fr',
      message: body,
      source: 'DocPocket Cab (Transmis auto)'
    });
    setHistory(getSmsHistory());
    onNotify(`Rappel SMS ouvert pour ${name}`);
  };

  const handleCopyQueuedSms = (item) => {
    const name = item.patientName || item.nomPatient || 'Patient';
    const body = item.texteSms || generateSmsBody(name, item.dateRdv, item.heureRdv, item.language || 'fr');
    navigator.clipboard.writeText(body);
    onNotify(`Texte SMS copié pour ${name}`);
  };

  // Fusion intelligente des rendez-vous Cloud Firestore et de la file locale
  const mergedAppointments = useMemo(() => {
    const list = [...cloudAppointments];
    const seenKeys = new Set(
      list.map(a => `${(a.patientPhone || a.telephone || '').replace(/\s+/g, '')}_${a.dateRdv}_${a.heureRdv}`)
    );
    for (const q of transmittedQueue) {
      const cleanPhone = (q.telephone || '').replace(/\s+/g, '');
      const key = `${cleanPhone}_${q.dateRdv}_${q.heureRdv}`;
      if (!seenKeys.has(key)) {
        list.push({
          id: q.id || `local_${q.dateRdv}_${q.heureRdv}`,
          patientName: q.nomPatient,
          patientPhone: q.telephone,
          dateRdv: q.dateRdv,
          heureRdv: q.heureRdv,
          smsEnvoye: Boolean(q.smsSent),
          reminderTimestamp: q.timestamp,
          texteSms: q.notes || '',
          source: 'local_queue'
        });
      }
    }
    return list;
  }, [cloudAppointments, transmittedQueue]);

  // --------------------------------------------------------------------------
  // CAS 1 : MODULE NON ACTIVÉ -> BANNIÈRE & FORMULAIRE DE VERROUILLAGE
  // --------------------------------------------------------------------------
  if (!smsLicense.isLicensed) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* En-tête de verrouillage */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
          borderRadius: '14px',
          padding: '24px',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '1.6rem' }}>💬</span>
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#f8fafc', fontWeight: 700 }}>
                DocPocket SMS RDV - Passerelle & Rappels de Rendez-vous
              </h2>
              <span style={{
                background: 'rgba(245, 158, 11, 0.15)',
                color: '#fbbf24',
                fontSize: '0.74rem',
                padding: '3px 10px',
                borderRadius: '6px',
                fontWeight: 700,
                border: '1px solid rgba(245, 158, 11, 0.3)'
              }}>
                🔒 Module Non Activé
              </span>
            </div>
            <div style={{ fontSize: '0.86rem', color: '#cbd5e1', marginTop: '8px', maxWidth: '780px', lineHeight: 1.5 }}>
              DocPocket SMS RDV permet la transmission automatique des rendez-vous fixés dans <strong>DocPocket Cab</strong> vers votre smartphone et l'envoi de rappels SMS 48h avant aux patients. Ce module requiert sa propre clé de licence dédiée.
            </div>
          </div>
        </div>

        {/* Carte d'Activation Principale */}
        <div style={{
          background: '#0f172a',
          borderRadius: '14px',
          padding: '28px',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
          maxWidth: '720px',
          margin: '0 auto',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '2px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.8rem',
              margin: '0 auto 12px'
            }}>
              🔑
            </div>
            <h3 style={{ margin: 0, fontSize: '1.18rem', color: '#f8fafc', fontWeight: 700 }}>
              Activation de DocPocket SMS RDV
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
              Entrez votre clé de licence pour déverrouiller la passerelle et la transmission des RDV
            </p>
          </div>

          {licenseError && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid #ef4444',
              color: '#fca5a5',
              fontSize: '0.85rem',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>⛔</span> {licenseError}
            </div>
          )}

          {licenseSuccess && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(34, 197, 94, 0.12)',
              border: '1px solid #22c55e',
              color: '#86efac',
              fontSize: '0.85rem',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>✓</span> {licenseSuccess}
            </div>
          )}

          {/* SECTION 1 : GÉNÉRATEUR DE CLÉ TEST (2 MOIS) POUR SMARTPHONE ANDROID & DOCPOCKET CAB */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(217, 119, 6, 0.08) 0%, rgba(245, 158, 11, 0.03) 100%)',
            border: '1.5px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.4rem' }}>🎁</span>
                <strong style={{ color: '#fbbf24', fontSize: '1.02rem' }}>
                  Générateur de Clé Test (2 Mois Gratuits)
                </strong>
              </div>
              <span style={{ fontSize: '0.72rem', background: 'rgba(245, 158, 11, 0.2)', color: '#fde68a', padding: '3px 8px', borderRadius: '4px', fontWeight: 700 }}>
                Mobile Android & PC
              </span>
            </div>

            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              Générez une clé d'essai gratuit de <strong>60 jours (2 mois)</strong> que vous pouvez saisir directement sur l'application <strong>DocPocket SMS RDV</strong> installée sur votre smartphone.
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>
                  Nom du Médecin (tel que saisi sur votre smartphone) :
                </label>
                <input
                  type="text"
                  value={doctorNameInput}
                  onChange={(e) => setDoctorNameInput(e.target.value)}
                  placeholder="Ex: DR HAMED BEN KHALIFA"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    background: '#1e293b',
                    border: '1px solid #475569',
                    color: '#f8fafc',
                    fontSize: '0.9rem',
                    fontWeight: 600
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateTrial}
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  boxShadow: '0 3px 10px rgba(217, 119, 6, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>🔑</span> Générer la Clé Test 2 Mois
              </button>
            </div>

            {trialInfo && (
              <div style={{
                background: '#090d16',
                border: '1px solid #38bdf8',
                borderRadius: '10px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                marginTop: '4px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
                    Clé de Licence Test (2 Mois) :
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#4ade80', fontWeight: 600 }}>
                    ✓ Valable 60 jours jusqu'au {trialInfo.expiryDate}
                  </span>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#1e293b',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #334155',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ fontFamily: 'monospace', fontSize: '1.2rem', color: '#38bdf8', fontWeight: 700, letterSpacing: '1px' }}>
                    {trialInfo.mobileKey}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={handleCopyMobileKey}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '6px',
                        background: copiedKey ? '#22c55e' : '#0284c7',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      {copiedKey ? '✓ Copié !' : '📋 Copier la clé'}
                    </button>
                    <button
                      type="button"
                      onClick={handleActivateTrialOnCab}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '6px',
                        background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                      title="Active directement cette clé sur DocPocket Cab"
                    >
                      ⚡ Activer sur ce Cab
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.45, background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '6px' }}>
                  <strong style={{ color: '#fbbf24' }}>Mode d'emploi Smartphone :</strong>
                  <ol style={{ marginLeft: '16px', marginTop: '4px' }}>
                    <li>Ouvrez l'application <strong>DocPocket SMS RDV</strong> sur votre smartphone.</li>
                    <li>Saisissez le nom : <strong style={{ color: '#fff' }}>{trialInfo.doctorName}</strong></li>
                    <li>Collez la clé : <strong style={{ color: '#38bdf8' }}>{trialInfo.mobileKey}</strong></li>
                    <li>Touchez <strong>Activer</strong>. Dès l'activation, un signal Cloud activera aussi automatiquement ce poste !</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2 : SIGNAL CLOUD FIREBASE (ACTIVATION AUTOMATIQUE DEPUIS ANDROID) */}
          <div style={{
            background: 'rgba(56, 189, 248, 0.05)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '12px',
            padding: '18px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>📡</span>
                <strong style={{ color: '#38bdf8', fontSize: '0.95rem' }}>
                  Signal Cloud Firebase (Détection Mobile)
                </strong>
              </div>
              <button
                type="button"
                onClick={handleCheckSignal}
                disabled={checkingSignal}
                style={{
                  padding: '6px 14px',
                  borderRadius: '6px',
                  background: checkingSignal ? '#475569' : 'rgba(56, 189, 248, 0.2)',
                  color: '#38bdf8',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: checkingSignal ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>{checkingSignal ? '⏳' : '🔄'}</span>
                {checkingSignal ? 'Vérification...' : 'Vérifier signal Firebase'}
              </button>
            </div>

            <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
              Dès que vous activez <strong>DocPocket SMS RDV sur votre smartphone</strong> (que ce soit avec la clé test ou une licence achetée), un signal est transmis en direct via Firebase pour déverrouiller automatiquement DocPocket Cab.
            </div>

            {deviceInfo && (
              <div style={{
                fontSize: '0.78rem',
                color: '#94a3b8',
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                background: 'rgba(0,0,0,0.25)',
                padding: '8px 12px',
                borderRadius: '6px'
              }}>
                <span>Terminal : <strong style={{ color: '#fff' }}>{deviceInfo.deviceModel}</strong></span>
                <span>Médecin : <strong style={{ color: '#fff' }}>{deviceInfo.doctorName}</strong></span>
                <span>Statut : <strong style={{ color: (deviceInfo.isLicensed || deviceInfo.fcmToken) ? '#4ade80' : '#fbbf24' }}>{(deviceInfo.isLicensed || deviceInfo.fcmToken) ? 'Connecté' : 'En attente'}</strong></span>
              </div>
            )}

            {cloudSignalStatus && (
              <div style={{
                fontSize: '0.82rem',
                padding: '8px 12px',
                borderRadius: '6px',
                background: cloudSignalStatus.active ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                color: cloudSignalStatus.active ? '#86efac' : '#fde68a',
                border: `1px solid ${cloudSignalStatus.active ? '#22c55e' : '#f59e0b'}`
              }}>
                {cloudSignalStatus.message}
              </div>
            )}
          </div>

          {/* SECTION 3 : SAISIE MANUELLE DE LICENCE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                Ou saisissez manuellement votre clé de licence DocPocket SMS RDV :
              </label>
              <input
                type="text"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value.toUpperCase())}
                placeholder="Ex: XXXX-XXXX-XXXX-XXXX ou DPSMS-03-20271231-XXXX-XXXX"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  color: '#38bdf8',
                  fontSize: '0.98rem',
                  fontWeight: 600,
                  fontFamily: 'monospace',
                  letterSpacing: '0.5px'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleActivate()}
                style={{
                  flex: 1,
                  padding: '12px 20px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)'
                }}
              >
                ⚡ Activer DocPocket SMS RDV
              </button>
              <button
                type="button"
                onClick={() => handleActivate('DPSMS-TRIAL-2M')}
                style={{
                  padding: '12px 18px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#fbbf24',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                title="Activer la version d'évaluation 2 mois (60 jours) sans engagement"
              >
                🎁 Essai Gratuit 2 Mois
              </button>
            </div>

            {/* Note d'activation automatique sur smartphone */}
            <div style={{
              marginTop: '12px',
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.06)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              fontSize: '0.8rem',
              color: '#94a3b8',
              lineHeight: 1.45
            }}>
              <strong style={{ color: '#38bdf8' }}>📱 Activation Mobile Automatique :</strong> Dès que vous activez la licence sur ce PC, elle est synchronisée automatiquement sur votre smartphone via le pont sécurisé. Vous n'aurez pas besoin de la ressaisir sur mobile.
            </div>

            <div style={{
              marginTop: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(100, 116, 139, 0.1)',
              fontSize: '0.78rem',
              color: '#64748b'
            }}>
              ℹ️ Tant que la licence n'est pas activée, vos rendez-vous pris dans l'Agenda restent enregistrés <strong>dans DocPocket Cab uniquement</strong>, garantissant une étanchéité complète.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // CAS 2 : MODULE ACTIVÉ -> PANNEAU COMPLET AVEC GESTION & FILE D'ATTENTE
  // --------------------------------------------------------------------------
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Barre d'état de licence et passerelle Smartphone */}
      <div style={{
        background: '#131d36',
        borderRadius: '14px',
        padding: '18px 22px',
        border: '1px solid rgba(34, 197, 94, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.25)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#f8fafc', fontWeight: 700 }}>
              DocPocket SMS RDV - Passerelle Active
            </h2>
            <span style={{
              background: 'rgba(34, 197, 94, 0.15)',
              color: '#4ade80',
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '6px',
              fontWeight: 700,
              border: '1px solid rgba(34, 197, 94, 0.3)'
            }}>
              ✓ Licence Active ({smsLicense.daysRemaining === 'Illimité' ? 'À vie' : `${smsLicense.daysRemaining} jours restants`})
            </span>
            <span style={{
              background: (deviceInfo?.connected || gatewayOnline) ? 'rgba(34, 197, 94, 0.15)' : 'rgba(56, 189, 248, 0.15)',
              color: (deviceInfo?.connected || gatewayOnline) ? '#4ade80' : '#38bdf8',
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '6px',
              fontWeight: 600,
              border: '1px solid rgba(56, 189, 248, 0.3)'
            }}>
              📱 {deviceInfo?.deviceModel || 'INFINIX Infinix X6726B'} (Android {deviceInfo?.androidVersion || '15'}) • {deviceInfo?.fcmToken ? 'Connecté & En veille' : 'Passerelle Prête'}
            </span>
            <span style={{
              background: 'rgba(168, 85, 247, 0.15)',
              color: '#c084fc',
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '6px',
              fontWeight: 600
            }}>
              👨‍⚕️ {deviceInfo?.doctorName || CLOUD_CONFIG.defaultDoctorName}
            </span>
            <span style={{
              background: 'rgba(59, 130, 246, 0.15)',
              color: '#60a5fa',
              fontSize: '0.74rem',
              padding: '3px 10px',
              borderRadius: '6px',
              fontWeight: 600
            }}>
              ☁️ Firebase {CLOUD_CONFIG.projectId}
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '6px' }}>
            Transmission automatique active : chaque rendez-vous fixé dans l'Agenda est synchronisé avec votre smartphone pour un envoi SMS automatique via votre carte SIM.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={loadCloudData}
            disabled={loadingCloud}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#38bdf8',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: loadingCloud ? 'not-allowed' : 'pointer'
            }}
            title="Rafraîchir les statuts Cloud et smartphone"
          >
            {loadingCloud ? '⏳ Actualisation...' : '🔄 Actualiser Cloud'}
          </button>
          <button
            type="button"
            onClick={() => setIsEditingGateway(!isEditingGateway)}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              color: '#cbd5e1',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            ⚙️ Réglages
          </button>
          <button
            type="button"
            onClick={handleDeactivate}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Désactiver
          </button>
        </div>
      </div>

      {/* Édition URL Passerelle si demandée */}
      {isEditingGateway && (
        <div style={{
          background: '#0f172a',
          padding: '14px 18px',
          borderRadius: '10px',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <label style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>URL Passerelle Locale (Secours Wi-Fi Cabinet) :</label>
          <input
            type="text"
            value={gatewayUrl}
            onChange={(e) => setGatewayUrlState(e.target.value)}
            style={{
              flex: 1,
              minWidth: '240px',
              padding: '6px 12px',
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '6px',
              color: '#38bdf8',
              fontSize: '0.85rem'
            }}
          />
          <button
            type="button"
            onClick={async () => {
              setGatewayUrl(gatewayUrl);
              await checkGateway();
              setIsEditingGateway(false);
              onNotify('Paramètres passerelle enregistrés');
            }}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              background: '#0284c7',
              color: '#fff',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Enregistrer
          </button>
        </div>
      )}

      {/* Barre d'onglets internes du module */}
      <div style={{
        display: 'flex',
        gap: '6px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        paddingBottom: '4px'
      }}>
        <button
          type="button"
          onClick={() => setActiveSubTab('queue')}
          style={{
            padding: '9px 16px',
            border: 'none',
            borderRadius: '8px 8px 0 0',
            background: activeSubTab === 'queue' ? '#1e293b' : 'transparent',
            color: activeSubTab === 'queue' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeSubTab === 'queue' ? 700 : 500,
            fontSize: '0.86rem',
            cursor: 'pointer',
            borderBottom: activeSubTab === 'queue' ? '2px solid #38bdf8' : '2px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>📥</span>
          <span>Rendez-vous Transmis & Cloud ({mergedAppointments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('direct')}
          style={{
            padding: '9px 16px',
            border: 'none',
            borderRadius: '8px 8px 0 0',
            background: activeSubTab === 'direct' ? '#1e293b' : 'transparent',
            color: activeSubTab === 'direct' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeSubTab === 'direct' ? 700 : 500,
            fontSize: '0.86rem',
            cursor: 'pointer',
            borderBottom: activeSubTab === 'direct' ? '2px solid #38bdf8' : '2px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>✍️</span>
          <span>Envoi Manuel / Test SIM Direct</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('history')}
          style={{
            padding: '9px 16px',
            border: 'none',
            borderRadius: '8px 8px 0 0',
            background: activeSubTab === 'history' ? '#1e293b' : 'transparent',
            color: activeSubTab === 'history' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeSubTab === 'history' ? 700 : 500,
            fontSize: '0.86rem',
            cursor: 'pointer',
            borderBottom: activeSubTab === 'history' ? '2px solid #38bdf8' : '2px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>🕒</span>
          <span>Journal SMS ({history.length})</span>
        </button>
      </div>

      {/* CONTENU SOUS-ONGLET 1 : FILE D'ATTENTE & CLOUD RDV (PONT ÉPHÉMÈRE) */}
      {activeSubTab === 'queue' && (
        <div style={{
          background: '#131d36',
          borderRadius: '12px',
          padding: '20px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          {/* Bannière récapitulative passerelle Infinix & Pont Éphémère */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '10px',
            padding: '16px 18px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ fontSize: '2.2rem' }}>📱</div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.96rem', fontWeight: 700, color: '#f8fafc' }}>
                    Passerelle SIM : {deviceInfo?.deviceModel || 'INFINIX Infinix X6726B'} (Android {deviceInfo?.androidVersion || '15'})
                  </span>
                  <span style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'rgba(56, 189, 248, 0.15)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    fontWeight: 600
                  }}>
                    ⚡ Pont Éphémère (0 Mo Cloud)
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                  Médecin : <strong style={{ color: '#38bdf8' }}>{deviceInfo?.doctorName || CLOUD_CONFIG.defaultDoctorName}</strong> • Cloud Firebase : <span style={{ color: '#4ade80' }}>docpocket-rdv (En ligne)</span> • Vercel Cron : <span style={{ color: '#4ade80' }}>Prêt</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleToggleAutoPurge}
                style={{
                  padding: '7px 12px',
                  borderRadius: '6px',
                  background: autoPurgeSent ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.06)',
                  border: autoPurgeSent ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.15)',
                  color: autoPurgeSent ? '#4ade80' : '#cbd5e1',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                title="Supprime automatiquement du Cloud chaque SMS une fois exécuté par le smartphone afin de garder 0 Mo de stockage"
              >
                <span>{autoPurgeSent ? '⚡' : '⚪'}</span>
                <span>Auto-purge : {autoPurgeSent ? 'Active (0 Mo)' : 'Inactif'}</span>
              </button>

              {cloudAppointments.some(a => a.smsEnvoye) && (
                <button
                  type="button"
                  onClick={handlePurgeSentCloud}
                  disabled={purgingCloud}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '6px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#f87171',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: purgingCloud ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="Nettoyer les instructions déjà expédiées par SMS du Cloud pour libérer les quotas Firebase"
                >
                  <span>{purgingCloud ? '⏳' : '🧹'}</span>
                  <span>{purgingCloud ? 'Nettoyage...' : `Purger traités (${cloudAppointments.filter(a => a.smsEnvoye).length})`}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => loadCloudData(true)}
                disabled={loadingCloud}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#38bdf8',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: loadingCloud ? 'not-allowed' : 'pointer'
                }}
              >
                {loadingCloud ? '⏳ Synchronisation...' : '🔄 Actualiser'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', color: '#f8fafc', fontWeight: 700 }}>
                📥 Instructions RDV Transmises au Smartphone (Pont Éphémère)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                L'historique complet reste sauvegardé localement. Le Cloud transmet uniquement les ordres d'envoi à exécuter par votre téléphone.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.78rem' }}>
              <span style={{ color: '#fbbf24' }}>
                En transit : <strong>{cloudAppointments.filter(a => !a.smsEnvoye).length}</strong>
              </span>
              <span style={{ color: '#94a3b8' }}>|</span>
              <span style={{ color: '#4ade80' }}>
                Exécutés : <strong>{cloudAppointments.filter(a => a.smsEnvoye).length}</strong>
              </span>
              <span style={{ color: '#94a3b8' }}>|</span>
              <span style={{ color: '#38bdf8' }}>
                Total affiché : <strong>{mergedAppointments.length}</strong>
              </span>
            </div>
          </div>

          {mergedAppointments.length === 0 ? (
            <div style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '0.88rem',
              background: '#0f172a',
              borderRadius: '10px',
              border: '1px dashed #334155'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📅</div>
              <strong>Aucun rendez-vous dans la file du pont éphémère.</strong>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '6px' }}>
                Lorsque vous créez un rendez-vous dans l'Agenda de DocPocket Cab avec l'option rappel cochée, l'instruction d'envoi est transmise ici et exécutée par la SIM de votre smartphone !
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {mergedAppointments.map((item, idx) => {
                const patientName = item.patientName || item.nomPatient || 'Patient';
                const phone = item.patientPhone || item.telephone || '';
                const isSent = Boolean(item.smsEnvoye || item.smsSent);
                const reminderDateStr = item.reminderTimestamp ? new Date(item.reminderTimestamp).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;

                return (
                  <div
                    key={item.id || item.localId || idx}
                    style={{
                      padding: '14px 18px',
                      borderRadius: '10px',
                      background: '#0f172a',
                      border: isSent ? '1px solid rgba(34, 197, 94, 0.2)' : '1px solid rgba(245, 158, 11, 0.25)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#38bdf8', fontSize: '0.96rem' }}>{patientName}</strong>
                        <span style={{
                          fontSize: '0.72rem',
                          padding: '3px 9px',
                          borderRadius: '5px',
                          background: isSent ? 'rgba(34, 197, 94, 0.2)' : 'rgba(245, 158, 11, 0.15)',
                          color: isSent ? '#4ade80' : '#fbbf24',
                          fontWeight: 700,
                          border: isSent ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(245, 158, 11, 0.3)'
                        }}>
                          {isSent ? `✓ Expédié par carte SIM (${deviceInfo?.deviceModel?.includes('Infinix') ? 'Infinix' : 'Smartphone'})` : '⏳ En attente d\'exécution SIM (Pont Éphémère)'}
                        </span>
                        {item.source === 'docpocket_cab' && (
                          <span style={{ fontSize: '0.68rem', color: '#94a3b8', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px' }}>
                            DocPocket Cab
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '5px' }}>
                        RDV : <strong style={{ color: '#fff' }}>{item.dateRdv} à {item.heureRdv}</strong> • N° Portable : <strong style={{ color: '#38bdf8' }}>{phone || 'Non renseigné'}</strong>
                      </div>
                      {reminderDateStr && !isSent && (
                        <div style={{ fontSize: '0.74rem', color: '#fbbf24', marginTop: '3px' }}>
                          ⏰ Échéance du rappel SMS : {reminderDateStr}
                        </div>
                      )}
                      {item.texteSms && (
                        <div style={{
                          fontSize: '0.76rem',
                          color: '#94a3b8',
                          marginTop: '4px',
                          fontStyle: 'italic',
                          maxWidth: '650px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          "{item.texteSms}"
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      {!isSent && (
                        <button
                          type="button"
                          onClick={() => handleTriggerInstantPush(item)}
                          disabled={instantSending || !phone}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '6px',
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            border: 'none',
                            color: '#fff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: (instantSending || !phone) ? 'not-allowed' : 'pointer',
                            opacity: (instantSending || !phone) ? 0.6 : 1,
                            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          title="Réveiller le smartphone et envoyer immédiatement le SMS via la carte SIM"
                        >
                          ⚡ Déclencher Envoi Immédiat (SIM)
                        </button>
                      )}

                      {item.id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCloudDoc(item.id, patientName)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            color: '#f87171',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                          title="Supprimer cette instruction du Cloud Firestore pour préserver les quotas (l'historique local reste intact)"
                        >
                          🗑️ Retirer du Cloud
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyQueuedSms(item)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: 'none',
                          color: '#cbd5e1',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        📋 Copier
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendQueuedSms(item)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '6px',
                          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                          border: 'none',
                          color: '#fff',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(2, 132, 199, 0.35)'
                        }}
                        title="Ouvrir dans l'application SMS du système"
                      >
                        📱 App SMS
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CONTENU SOUS-ONGLET 2 : ENVOI MANUEL / PERSONNALISÉ */}
      {activeSubTab === 'direct' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px'
        }}>
          {/* Formulaire de configuration du rappel */}
          <div style={{
            background: '#131d36',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Nom du Patient :
                </label>
                <input
                  type="text"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ex: Mohamed BEN SALAH"
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  N° Téléphone Portable :
                </label>
                <input
                  type="tel"
                  required
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="Ex: 98 123 456"
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontSize: '0.85rem', fontWeight: 600 }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Date du Rendez-Vous :
                </label>
                <input
                  type="date"
                  value={dateRdv}
                  onChange={(e) => setDateRdv(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Heure du Rendez-Vous :
                </label>
                <input
                  type="time"
                  value={heureRdv}
                  onChange={(e) => setHeureRdv(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                Langue du Message SMS :
              </label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setLangue('fr')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: 'none',
                    background: langue === 'fr' ? '#0284c7' : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    fontWeight: langue === 'fr' ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  🇫🇷 Français
                </button>
                <button
                  type="button"
                  onClick={() => setLangue('ar')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: 'none',
                    background: langue === 'ar' ? '#0284c7' : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    fontWeight: langue === 'ar' ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  🇹🇳 Arabe (عربي)
                </button>
                <button
                  type="button"
                  onClick={() => setLangue('en')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: 'none',
                    background: langue === 'en' ? '#0284c7' : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    fontWeight: langue === 'en' ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  🇬🇧 English
                </button>
              </div>
            </div>

            {/* Aperçu Cadre Smartphone */}
            <div>
              <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                Aperçu du SMS transmis :
              </label>
              <div style={{
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '16px',
                position: 'relative'
              }}>
                <div style={{
                  background: '#1e293b',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  borderLeft: '4px solid #38bdf8',
                  fontSize: '0.88rem',
                  lineHeight: 1.5,
                  color: '#f8fafc',
                  direction: langue === 'ar' ? 'rtl' : 'ltr',
                  textAlign: langue === 'ar' ? 'right' : 'left'
                }}>
                  {messageText}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '0.72rem', color: '#64748b' }}>
                  <span>Longueur : {messageText.length} caractères</span>
                  <span>Segments : {Math.ceil(messageText.length / 160)} SMS</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleTriggerInstantPush({
                  nomPatient: nom,
                  telephone,
                  dateRdv,
                  heureRdv,
                  texteSms: messageText,
                  language: langue
                })}
                disabled={instantSending || !telephone}
                style={{
                  flex: '1 1 100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  color: '#fff',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: (instantSending || !telephone) ? 'not-allowed' : 'pointer',
                  opacity: (instantSending || !telephone) ? 0.6 : 1,
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                title="Transmet l'ordre en direct à votre smartphone Infinix pour envoi immédiat par sa carte SIM"
              >
                {instantSending ? '⏳ Transmission du signal en cours...' : '⚡ Expédier via mon Smartphone Infinix (SIM Direct)'}
              </button>
              <button
                type="button"
                onClick={handleCopySms}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.08)',
                  border: 'none',
                  color: '#cbd5e1',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                📋 Copier SMS
              </button>
              <button
                type="button"
                onClick={handleSendViaMobileSms}
                style={{
                  flex: 1.4,
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  border: 'none',
                  color: '#fff',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
                }}
              >
                📱 App SMS Mobile
              </button>
            </div>
          </div>

          {/* Guide et informations de fonctionnement */}
          <div style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#f8fafc' }}>
              ℹ️ Fonctionnement de DocPocket SMS RDV
            </h3>
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6 }}>
              <li><strong>Automatique :</strong> Tout rendez-vous fixé dans l'Agenda de DocPocket Cab est transmis en temps réel dans l'onglet « Rendez-vous Reçus ».</li>
              <li><strong>Rappels 48h :</strong> La passerelle prépare les notifications à l'avance et alerte le patient à la date optimale.</li>
              <li><strong>Zero surcoût :</strong> Utilise le forfait SMS inclus de votre smartphone Android / iOS via la liaison passerelle.</li>
              <li><strong>Multilingue :</strong> Prise en charge native des textes en Arabe littéraire (avec orientation RTL), Français et Anglais.</li>
            </ul>
          </div>
        </div>
      )}

      {/* CONTENU SOUS-ONGLET 3 : JOURNAL DES SMS ENVOYÉS */}
      {activeSubTab === 'history' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '20px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 700, color: '#f8fafc' }}>
            🕒 Journal des Rappels SMS ({history.length})
          </h3>

          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '420px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {history.length === 0 ? (
              <div style={{ padding: '30px 10px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                Aucun rappel SMS envoyé récemment.
              </div>
            ) : (
              history.map((h, i) => (
                <div key={i} style={{
                  padding: '12px',
                  borderRadius: '8px',
                  background: '#0f172a',
                  border: '1px solid rgba(255,255,255,0.05)',
                  fontSize: '0.8rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: '#38bdf8' }}>{h.nom}</strong>
                    <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      {new Date(h.date).toLocaleDateString('fr-FR')} {new Date(h.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div style={{ color: '#cbd5e1', marginTop: '3px' }}>
                    RDV : <strong>{h.dateRdv} à {h.heureRdv}</strong> • Tél : {h.telephone}
                  </div>
                  {h.source && (
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                      Source : {h.source}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DocPocketSmsModule;
