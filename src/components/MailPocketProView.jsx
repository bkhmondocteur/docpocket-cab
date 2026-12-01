import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  getMailHistory,
  saveMailLog,
  getMailTemplates
} from '../services/toolsStorage';
import {
  fetchMailPocketConfig,
  saveMailPocketConfig,
  getLocalMailPocketConfig,
  fetchMailPocketWhitelist,
  addMailPocketWhitelist,
  deleteMailPocketWhitelist,
  fetchMailPocketReports,
  getCachedMailPocketReports,
  syncMailPocketEmails,
  fetchMailPocketPdfDataUrl,
  analyzeMailPocketReport,
  getMailPocketArchiveMap,
  getReportUniqueKey,
  matchReportToPatients,
  processIncomingMailPocketReports,
  formatReportDateFr,
  dataUrlToBlobUrl
} from '../services/mailPocketService';

function MailPocketProView({
  patient = null,
  allPatients = [],
  onNotify = () => {},
  onRequestConfirmReports = () => {},
  onOpenPatientDossier = null
}) {
  const [subTab, setSubTab] = useState('inbox'); // 'inbox' | 'compose' | 'whitelist' | 'settings'

  // --- Config & Whitelist ---
  const [config, setConfig] = useState(() => getLocalMailPocketConfig());
  const [savingConfig, setSavingConfig] = useState(false);
  const [showAppPassword, setShowAppPassword] = useState(false);
  const [whitelist, setWhitelist] = useState([]);
  const [loadingWhitelist, setLoadingWhitelist] = useState(false);
  const [newWlValue, setNewWlValue] = useState('');
  const [newWlType, setNewWlType] = useState('email');
  const [newWlDesc, setNewWlDesc] = useState('');

  // --- Bilans reçus & Archivage ---
  const [reports, setReports] = useState(() => getCachedMailPocketReports());
  const [archiveMap, setArchiveMap] = useState(() => getMailPocketArchiveMap());
  const [loadingReports, setLoadingReports] = useState(false);
  const [syncingImap, setSyncingImap] = useState(false);
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState('all'); // 'all' | 'pending' | 'archived'
  const [previewReport, setPreviewReport] = useState(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState(null);
  const [loadingPreviewPdf, setLoadingPreviewPdf] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [expandedAiId, setExpandedAiId] = useState(null);
  const localPdfInputRef = useRef(null);

  // --- Messagerie sortante (modèles existants préservés à 100%) ---
  const templates = useMemo(() => getMailTemplates(), []);
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?.id || 'bilan_bio');
  const [destinataireType, setDestinataireType] = useState('patient');
  const [destinataireEmail, setDestinataireEmail] = useState(patient?.email || '');
  const [destinataireNom, setDestinataireNom] = useState(patient ? `${patient.nom} ${patient.prenom}` : '');
  const [objet, setObjet] = useState('');
  const [corps, setCorps] = useState('');
  const [history, setHistory] = useState(() => getMailHistory());

  useEffect(() => {
    if (patient && destinataireType === 'patient') {
      setDestinataireEmail(patient.email || '');
      setDestinataireNom(`${patient.nom} ${patient.prenom}`);
    }
  }, [patient, destinataireType]);

  useEffect(() => {
    const tmpl = templates.find(t => t.id === selectedTemplateId);
    if (tmpl) {
      setObjet(tmpl.objet);
      setCorps(tmpl.corps);
    }
  }, [selectedTemplateId, templates]);

  // Chargement initial Cloud (Config, Bilans, Whitelist)
  useEffect(() => {
    let active = true;
    (async () => {
      const cfg = await fetchMailPocketConfig();
      if (!active) return;
      setConfig(cfg);
      setLoadingReports(true);
      try {
        const list = await fetchMailPocketReports(cfg.doctorEmail);
        if (active && Array.isArray(list)) {
          setReports(list);
        }
      } finally {
        if (active) setLoadingReports(false);
      }
      setLoadingWhitelist(true);
      try {
        const wl = await fetchMailPocketWhitelist(cfg.doctorEmail);
        if (active) setWhitelist(wl);
      } finally {
        if (active) setLoadingWhitelist(false);
      }
    })();

    const onMailUpdated = () => {
      setArchiveMap(getMailPocketArchiveMap());
    };
    window.addEventListener('docpocket_mailpocket_updated', onMailUpdated);
    return () => {
      active = false;
      window.removeEventListener('docpocket_mailpocket_updated', onMailUpdated);
    };
  }, []);

  useEffect(() => {
    if (!previewReport?.dataUrl) {
      setPreviewBlobUrl(null);
      return;
    }
    const url = dataUrlToBlobUrl(previewReport.dataUrl);
    setPreviewBlobUrl(url);
    return () => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [previewReport?.dataUrl]);

  const handleSyncImap = async () => {
    if (syncingImap) return;
    try {
      setSyncingImap(true);
      const res = await syncMailPocketEmails({
        doctorEmail: config.doctorEmail,
        doctorAppPassword: config.appPassword,
        imapServer: config.imapServer,
        imapPort: config.imapPort,
        page: 1,
        pageSize: 15
      });
      const updatedReports = Array.isArray(res.reports) && res.reports.length > 0
        ? res.reports
        : await fetchMailPocketReports(config.doctorEmail);
      setReports(updatedReports);

      // Rapprochement automatique des identités + popup si doute
      const result = await processIncomingMailPocketReports(updatedReports, allPatients, {
        doctorEmail: config.doctorEmail,
        includeHistoricalDoubts: true
      });
      setArchiveMap(getMailPocketArchiveMap());

      if (result.autoArchived.length > 0) {
        onNotify(`✓ ${result.autoArchived.length} bilan(s) archivé(s) automatiquement dans les dossiers patients`);
      } else {
        onNotify(res.message || 'Synchronisation MailPocket Pro terminée');
      }

      if (result.needsConfirmation.length > 0) {
        onRequestConfirmReports(result.needsConfirmation);
      }
    } catch (err) {
      alert(`Erreur de synchronisation IMAP :\n${err.message}`);
    } finally {
      setSyncingImap(false);
    }
  };

  const handleRefreshCloud = async () => {
    try {
      setLoadingReports(true);
      const list = await fetchMailPocketReports(config.doctorEmail);
      setReports(list);
      const result = await processIncomingMailPocketReports(list, allPatients, {
        doctorEmail: config.doctorEmail,
        includeHistoricalDoubts: false
      });
      setArchiveMap(getMailPocketArchiveMap());
      if (result.autoArchived.length > 0) {
        onNotify(`✓ ${result.autoArchived.length} bilan(s) archivé(s) automatiquement`);
      }
      if (result.needsConfirmation.length > 0) {
        onRequestConfirmReports(result.needsConfirmation);
      }
    } finally {
      setLoadingReports(false);
    }
  };

  const handleClassifyPending = async () => {
    const result = await processIncomingMailPocketReports(reports, allPatients, {
      doctorEmail: config.doctorEmail,
      includeHistoricalDoubts: true
    });
    setArchiveMap(getMailPocketArchiveMap());
    if (result.autoArchived.length > 0) {
      onNotify(`✓ ${result.autoArchived.length} bilan(s) classé(s) automatiquement`);
    }
    if (result.needsConfirmation.length > 0) {
      onRequestConfirmReports(result.needsConfirmation);
    } else if (result.autoArchived.length === 0) {
      onNotify('Tous les bilans reçus sont déjà archivés dans leurs dossiers patients');
    }
  };

  const handleOpenReportConfirm = (report) => {
    const match = matchReportToPatients(report, allPatients);
    onRequestConfirmReports([{ report, match }]);
  };

  const handleOpenPdfPreview = async (report) => {
    setPreviewReport({ ...report, dataUrl: report.dataUrl || null });
    if (report.dataUrl) return;
    try {
      setLoadingPreviewPdf(true);
      const dataUrl = await fetchMailPocketPdfDataUrl(report, config.doctorEmail);
      setPreviewReport({ ...report, dataUrl });
    } catch (err) {
      alert(`Impossible d'ouvrir le PDF : ${err.message}`);
      setPreviewReport(null);
    } finally {
      setLoadingPreviewPdf(false);
    }
  };

  const handleAnalyzeAi = async (report) => {
    if (!report.uid || analyzingId) return;
    try {
      setAnalyzingId(getReportUniqueKey(report));
      const text = await analyzeMailPocketReport(report.uid, config.doctorEmail);
      setReports(prev => prev.map(r => (getReportUniqueKey(r) === getReportUniqueKey(report) ? { ...r, aiInterpretation: text } : r)));
      setExpandedAiId(getReportUniqueKey(report));
      onNotify('✓ Analyse IA médicale générée');
    } catch (err) {
      alert(`Analyse IA impossible : ${err.message}`);
    } finally {
      setAnalyzingId(null);
    }
  };

  // Import manuel / test d'un bilan PDF local passant par le même pipeline de comparaison patient
  const handleLocalPdfUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const cleanName = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
      const syntheticReport = {
        id: `local_bilan_${Date.now()}`,
        uid: '',
        sender: 'Import Local / Laboratoire',
        subject: `Bilan biologique - ${cleanName}`,
        date: new Date().toISOString(),
        patientName: cleanName || 'Patient non identifié',
        pdfFileName: file.name,
        dataUrl,
        aiStatus: 'LOCAL'
      };

      setReports(prev => [syntheticReport, ...prev]);
      const result = await processIncomingMailPocketReports([syntheticReport], allPatients, {
        doctorEmail: config.doctorEmail,
        includeHistoricalDoubts: true
      });
      setArchiveMap(getMailPocketArchiveMap());

      if (result.autoArchived.length > 0) {
        const archived = result.autoArchived[0];
        onNotify(`✓ Bilan « ${file.name} » archivé automatiquement dans le dossier de ${archived.patient.nom} ${archived.patient.prenom}`);
      } else if (result.needsConfirmation.length > 0) {
        onRequestConfirmReports(result.needsConfirmation);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveConfig = async (e, andSync = false) => {
    if (e?.preventDefault) e.preventDefault();
    try {
      setSavingConfig(true);
      const saved = await saveMailPocketConfig(config);
      setConfig(saved);
      onNotify('✓ Configuration IMAP MailPocket Pro sauvegardée et synchronisée');
      const [wl, list] = await Promise.all([
        fetchMailPocketWhitelist(saved.doctorEmail).catch(() => []),
        fetchMailPocketReports(saved.doctorEmail).catch(() => [])
      ]);
      if (Array.isArray(wl)) setWhitelist(wl);
      if (Array.isArray(list)) setReports(list);
      if (andSync) {
        setSubTab('inbox');
        await handleSyncImap();
      }
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddWhitelist = async (e) => {
    e.preventDefault();
    if (!newWlValue.trim()) return;
    try {
      const entry = await addMailPocketWhitelist({
        doctorEmail: config.doctorEmail,
        value: newWlValue,
        type: newWlType,
        description: newWlDesc
      });
      setWhitelist(prev => [...prev, entry].sort((a, b) => a.value.localeCompare(b.value)));
      setNewWlValue('');
      setNewWlDesc('');
      onNotify(`✓ « ${entry.value} » ajouté à la Whitelist des laboratoires`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteWhitelist = async (entry) => {
    if (!window.confirm(`Retirer « ${entry.value} » de la Whitelist ?`)) return;
    const ok = await deleteMailPocketWhitelist(entry.id);
    if (ok) {
      setWhitelist(prev => prev.filter(item => item.id !== entry.id));
      onNotify('Entrée retirée de la Whitelist');
    }
  };

  const handleSendViaMailClient = () => {
    if (!destinataireEmail) {
      alert('Veuillez renseigner une adresse email valide.');
      return;
    }
    const mailtoUrl = `mailto:${encodeURIComponent(destinataireEmail)}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps)}`;
    window.open(mailtoUrl, '_blank');
    saveMailLog({
      destinataireEmail,
      destinataireNom,
      type: destinataireType,
      objet,
      corps: `${corps.slice(0, 150)}...`,
      patientId: patient?.id || null
    });
    setHistory(getMailHistory());
    onNotify('Email préparé et ouvert dans votre client de messagerie');
  };

  const handleCopyMessage = () => {
    const fullText = `À : ${destinataireEmail}\nObjet : ${objet}\n\n${corps}`;
    navigator.clipboard.writeText(fullText);
    onNotify("Texte de l'email copié dans le presse-papier");
  };

  const pendingCount = useMemo(
    () => reports.filter(r => !archiveMap[getReportUniqueKey(r)]).length,
    [reports, archiveMap]
  );

  const filteredReports = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    return reports.filter(r => {
      const key = getReportUniqueKey(r);
      const isArchived = Boolean(archiveMap[key]);
      if (inboxFilter === 'archived' && !isArchived) return false;
      if (inboxFilter === 'pending' && isArchived) return false;
      if (!q) return true;
      return (
        (r.patientName || '').toLowerCase().includes(q) ||
        (r.sender || '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q) ||
        (r.pdfFileName || '').toLowerCase().includes(q) ||
        (archiveMap[key]?.patientName || '').toLowerCase().includes(q)
      );
    });
  }, [reports, archiveMap, inboxSearch, inboxFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* En-tête unifié MailPocket Pro */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '16px 20px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#f8fafc', fontWeight: 700 }}>
              📬 MailPocket Pro — Bilans Labo & Messagerie
            </h2>
            <span style={{
              background: 'rgba(0, 51, 153, 0.5)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#38bdf8',
              fontSize: '0.74rem',
              padding: '2px 9px',
              borderRadius: '999px',
              fontWeight: 700
            }}>
              Rapprochement Patient Auto
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
            Réception des bilans biologiques, comparaison automatique aux dossiers patients & archivage local sécurisé
          </div>
        </div>

        {/* Sous-onglets MailPocket Pro */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'inbox', label: `📥 Bilans Reçus (${reports.length})`, badge: pendingCount },
            { id: 'compose', label: '✉️ Envoyer / Confrères' },
            { id: 'whitelist', label: `🔬 Emails Autorisés (${whitelist.length})` },
            { id: 'settings', label: '⚙️ Config IMAP' }
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: subTab === t.id ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                background: subTab === t.id ? 'rgba(0, 51, 153, 0.45)' : 'rgba(15, 23, 42, 0.7)',
                color: subTab === t.id ? '#38bdf8' : '#cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span style={{
                  background: '#eab308',
                  color: '#0f172a',
                  borderRadius: '999px',
                  padding: '1px 6px',
                  fontSize: '0.7rem',
                  fontWeight: 800
                }}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ONGLET 1 : RÉCEPTION BILANS & ARCHIVAGE AUTOMATIQUE                   */}
      {/* ===================================================================== */}
      {subTab === 'inbox' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {(!config.doctorEmail || !config.appPassword || whitelist.length === 0) && (
            <div style={{
              background: 'rgba(0, 51, 153, 0.25)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <div style={{ fontSize: '0.84rem', color: '#e2e8f0' }}>
                {!config.doctorEmail || !config.appPassword
                  ? '🔐 Configurez votre adresse e-mail et votre mot de passe d’application IMAP pour recevoir vos bilans.'
                  : '🔬 Ajoutez les adresses e-mail autorisées (laboratoires, confrères) pour filtrer les courriers médicaux.'}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {(!config.doctorEmail || !config.appPassword) && (
                  <button
                    type="button"
                    onClick={() => setSubTab('settings')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      background: '#003399',
                      border: '1px solid #60a5fa',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer'
                    }}
                  >
                    ⚙️ Saisir Email & Mot de passe App
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('whitelist')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    color: '#38bdf8',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: 'pointer'
                  }}
                >
                  🔬 Emails Autorisés ({whitelist.length})
                </button>
              </div>
            </div>
          )}

          {/* Barre d'actions Réception */}
          <div style={{
            background: '#131d36',
            borderRadius: '12px',
            padding: '14px 16px',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleSyncImap}
                disabled={syncingImap}
                style={{
                  padding: '8px 15px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.83rem',
                  cursor: syncingImap ? 'wait' : 'pointer',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
                }}
              >
                {syncingImap ? '⏳ Synchronisation IMAP...' : '🔄 Synchroniser Boîte Mail'}
              </button>

              <button
                type="button"
                onClick={handleClassifyPending}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  background: pendingCount > 0 ? 'rgba(234, 179, 8, 0.16)' : 'rgba(16, 185, 129, 0.15)',
                  border: `1px solid ${pendingCount > 0 ? 'rgba(234, 179, 8, 0.45)' : 'rgba(16, 185, 129, 0.4)'}`,
                  color: pendingCount > 0 ? '#facc15' : '#34d399',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {pendingCount > 0 ? `🤖 Classer ${pendingCount} bilan(s) en attente` : '✓ Tout est classé'}
              </button>

              <button
                type="button"
                onClick={() => localPdfInputRef.current?.click()}
                style={{
                  padding: '8px 13px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#e2e8f0',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
                title="Importer un fichier bilan PDF local et lancer la comparaison patient"
              >
                📄 Importer Bilan PDF
              </button>
              <input
                ref={localPdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleLocalPdfUpload}
                style={{ display: 'none' }}
              />

              <button
                type="button"
                onClick={handleRefreshCloud}
                disabled={loadingReports}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  background: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  color: '#38bdf8',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                {loadingReports ? '⏳' : '↻ Actualiser'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={inboxFilter}
                onChange={(e) => setInboxFilter(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  color: '#e2e8f0',
                  fontSize: '0.8rem'
                }}
              >
                <option value="all">Tous ({reports.length})</option>
                <option value="pending">⚠️ À confirmer ({pendingCount})</option>
                <option value="archived">✓ Archivés ({reports.length - pendingCount})</option>
              </select>

              <input
                type="text"
                value={inboxSearch}
                onChange={(e) => setInboxSearch(e.target.value)}
                placeholder="🔍 Filtrer patient, labo..."
                style={{
                  padding: '7px 12px',
                  borderRadius: '8px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  color: '#fff',
                  fontSize: '0.82rem',
                  width: '210px'
                }}
              />
            </div>
          </div>

          {/* Liste des bilans reçus */}
          {loadingReports && reports.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', background: '#1e293b', borderRadius: '12px' }}>
              ⏳ Récupération des bilans MailPocket Pro...
            </div>
          ) : filteredReports.length === 0 ? (
            <div style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: '#94a3b8',
              background: '#1e293b',
              borderRadius: '12px',
              border: '1px dashed rgba(255,255,255,0.1)'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📬</div>
              <div style={{ fontWeight: 600, color: '#f8fafc' }}>Aucun bilan à afficher</div>
              <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>
                Cliquez sur « Synchroniser Boîte Mail » ou importez un PDF pour comparer l&apos;identité patient et archiver.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredReports.map((rep) => {
                const key = getReportUniqueKey(rep);
                const arch = archiveMap[key];
                const isAiExpanded = expandedAiId === key;
                const matchPreview = !arch ? matchReportToPatients(rep, allPatients) : null;

                return (
                  <div
                    key={key}
                    style={{
                      background: '#1e293b',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      border: arch
                        ? '1px solid rgba(16, 185, 129, 0.35)'
                        : '1.5px solid rgba(234, 179, 8, 0.45)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ color: '#f8fafc', fontSize: '0.98rem' }}>
                            {rep.patientName || 'Patient non identifié'}
                          </strong>
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                            • {formatReportDateFr(rep.date)}
                          </span>
                          {arch ? (
                            <span style={{
                              background: 'rgba(16, 185, 129, 0.16)',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                              color: '#34d399',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px'
                            }}>
                              ✓ Archivé : {arch.patientName} {arch.numfch ? `(${arch.numfch})` : ''}
                            </span>
                          ) : (
                            <span style={{
                              background: 'rgba(234, 179, 8, 0.16)',
                              border: '1px solid rgba(234, 179, 8, 0.4)',
                              color: '#facc15',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px'
                            }}>
                              ⚠️ {matchPreview?.reason || 'À confirmer'}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: '4px' }}>
                          📧 {rep.sender || 'Laboratoire'} — <span style={{ color: '#94a3b8' }}>{rep.pdfFileName || rep.subject}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenPdfPreview(rep)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '7px',
                            background: 'rgba(56, 189, 248, 0.14)',
                            border: '1px solid rgba(56, 189, 248, 0.35)',
                            color: '#38bdf8',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          👁️ PDF
                        </button>

                        {rep.aiInterpretation ? (
                          <button
                            type="button"
                            onClick={() => setExpandedAiId(isAiExpanded ? null : key)}
                            style={{
                              padding: '6px 11px',
                              borderRadius: '7px',
                              background: 'rgba(16, 185, 129, 0.14)',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              color: '#34d399',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {isAiExpanded ? '🧠 Masquer IA' : '🧠 Synthèse IA'}
                          </button>
                        ) : rep.uid ? (
                          <button
                            type="button"
                            onClick={() => handleAnalyzeAi(rep)}
                            disabled={analyzingId === key}
                            style={{
                              padding: '6px 11px',
                              borderRadius: '7px',
                              background: 'rgba(168, 85, 247, 0.14)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#d8b4fe',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: analyzingId === key ? 'wait' : 'pointer'
                            }}
                          >
                            {analyzingId === key ? '⏳...' : '🧠 Analyse IA'}
                          </button>
                        ) : null}

                        {arch && onOpenPatientDossier && (
                          <button
                            type="button"
                            onClick={() => {
                              const targetPat = allPatients.find(p => String(p.id) === String(arch.patientId));
                              if (targetPat) onOpenPatientDossier(targetPat);
                            }}
                            style={{
                              padding: '6px 11px',
                              borderRadius: '7px',
                              background: 'rgba(255,255,255,0.08)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              color: '#f8fafc',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            📁 Dossier
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenReportConfirm(rep)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '7px',
                            background: arch
                              ? 'rgba(255,255,255,0.06)'
                              : 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
                            border: 'none',
                            color: '#fff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {arch ? '🔁 Ré-attribuer' : '✓ Confirmer & Archiver'}
                        </button>
                      </div>
                    </div>

                    {isAiExpanded && rep.aiInterpretation && (
                      <div style={{
                        background: '#0f172a',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        color: '#e2e8f0',
                        fontSize: '0.8rem',
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.5
                      }}>
                        {rep.aiInterpretation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* ONGLET 2 : MESSAGERIE & LIAISON CONFRÈRES (EXISTANT PRÉSERVÉ)         */}
      {/* ===================================================================== */}
      {subTab === 'compose' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            flexWrap: 'wrap'
          }}>
            <button
              type="button"
              onClick={handleCopyMessage}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#cbd5e1',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              📋 Copier le Message
            </button>
            <button
              type="button"
              onClick={handleSendViaMailClient}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              🚀 Envoyer (Client Messagerie)
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            <div style={{
              background: '#131d36',
              borderRadius: '12px',
              padding: '20px',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                {['patient', 'confrere', 'labo'].map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDestinataireType(type)}
                    style={{
                      flex: 1,
                      padding: '7px',
                      borderRadius: '6px',
                      border: 'none',
                      background: destinataireType === type ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                      color: destinataireType === type ? '#38bdf8' : '#94a3b8',
                      fontSize: '0.8rem',
                      fontWeight: destinataireType === type ? 700 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    {type === 'patient' ? '👤 Patient' : type === 'confrere' ? '👨‍⚕️ Confrère Spécialiste' : '🔬 Laboratoire'}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                    Nom du destinataire :
                  </label>
                  <input
                    type="text"
                    value={destinataireNom}
                    onChange={(e) => setDestinataireNom(e.target.value)}
                    placeholder="Ex: M. BEN SALAH / Dr. TRABELSI"
                    style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                    Adresse Email :
                  </label>
                  <input
                    type="email"
                    required
                    value={destinataireEmail}
                    onChange={(e) => setDestinataireEmail(e.target.value)}
                    placeholder="exemple@email.com"
                    style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Modèle Pré-rempli :
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                >
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.titre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Objet du message :
                </label>
                <input
                  type="text"
                  value={objet}
                  onChange={(e) => setObjet(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Corps de la communication médicale :
                </label>
                <textarea
                  rows={8}
                  value={corps}
                  onChange={(e) => setCorps(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    fontFamily: 'inherit',
                    resize: 'vertical'
                  }}
                />
              </div>
            </div>

            <div style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '20px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 700, color: '#f8fafc' }}>
                🕒 Historique des Communications MailPocket ({history.length})
              </h3>
              <div style={{ flex: 1, overflowY: 'auto', maxHeight: '380px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {history.length === 0 ? (
                  <div style={{ padding: '30px 10px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                    Aucun email envoyé pour le moment.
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
                        <strong style={{ color: '#38bdf8' }}>{h.destinataireNom || h.destinataireEmail}</strong>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          {new Date(h.date).toLocaleDateString('fr-FR')} {new Date(h.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div style={{ color: '#cbd5e1', fontWeight: 600, marginTop: '2px' }}>{h.objet}</div>
                      <div style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '2px' }}>{h.destinataireEmail}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ONGLET 3 : WHITELIST DES LABORATOIRES AUTORISÉS                       */}
      {/* ===================================================================== */}
      {subTab === 'whitelist' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <form
            onSubmit={handleAddWhitelist}
            style={{
              background: '#131d36',
              borderRadius: '12px',
              padding: '16px',
              border: '1px solid rgba(255,255,255,0.06)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
              alignItems: 'end'
            }}
          >
            <div>
              <label style={{ fontSize: '0.76rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Type :
              </label>
              <select
                value={newWlType}
                onChange={(e) => setNewWlType(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.84rem' }}
              >
                <option value="email">Adresse E-mail exacte</option>
                <option value="domain">Domaine complet (@labo.tn)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                E-mail ou domaine laboratoire :
              </label>
              <input
                type="text"
                required
                value={newWlValue}
                onChange={(e) => setNewWlValue(e.target.value)}
                placeholder={newWlType === 'domain' ? 'labo-mahdia.tn' : 'resultats@labo.tn'}
                style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontSize: '0.84rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Nom / Libellé du laboratoire :
              </label>
              <input
                type="text"
                value={newWlDesc}
                onChange={(e) => setNewWlDesc(e.target.value)}
                placeholder="Ex: Labo Analyses El Jem"
                style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.84rem' }}
              />
            </div>

            <button
              type="submit"
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              ➕ Autoriser ce Labo
            </button>
          </form>

          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.96rem', color: '#f8fafc' }}>
              🔬 Expéditeurs autorisés ({whitelist.length})
            </h3>
            {loadingWhitelist ? (
              <div style={{ color: '#94a3b8', fontSize: '0.84rem' }}>Chargement de la Whitelist Cloud...</div>
            ) : whitelist.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: '0.84rem' }}>Aucun laboratoire configuré pour l&apos;instant.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {whitelist.map(w => (
                  <div
                    key={w.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: '#0f172a',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.06)'
                    }}
                  >
                    <div>
                      <strong style={{ color: '#38bdf8', fontSize: '0.88rem' }}>{w.value}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        {w.type === 'domain' ? 'Domaine' : 'E-mail'} {w.description ? `• ${w.description}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteWhitelist(w)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        background: 'rgba(239, 68, 68, 0.14)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#f87171',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ONGLET 4 : CONFIGURATION MESSAGERIE IMAP                              */}
      {/* ===================================================================== */}
      {subTab === 'settings' && (
        <form
          onSubmit={handleSaveConfig}
          style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '640px'
          }}
        >
          <h3 style={{ margin: 0, color: '#f8fafc', fontSize: '1rem' }}>
            ⚙️ Identifiants Messagerie & Réception Automatique
          </h3>
          <div>
            <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              Adresse E-mail de réception des bilans :
            </label>
            <input
              type="email"
              required
              value={config.doctorEmail || ''}
              onChange={(e) => {
                const val = e.target.value;
                const lower = val.toLowerCase();
                let nextServer = config.imapServer || 'imap.mail.yahoo.com';
                if (lower.includes('@gmail.')) nextServer = 'imap.gmail.com';
                else if (lower.includes('@yahoo.') || lower.includes('@ymail.')) nextServer = 'imap.mail.yahoo.com';
                else if (lower.includes('@outlook.') || lower.includes('@hotmail.') || lower.includes('@live.')) nextServer = 'outlook.office365.com';
                setConfig(prev => ({ ...prev, doctorEmail: val, imapServer: nextServer }));
              }}
              placeholder="bkhmondocteur@yahoo.com"
              style={{ width: '100%', padding: '9px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontSize: '0.88rem' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              Mot de passe d&apos;application IMAP (Yahoo / Gmail / Outlook) :
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type={showAppPassword ? 'text' : 'password'}
                value={config.appPassword || ''}
                onChange={(e) => setConfig(prev => ({ ...prev, appPassword: e.target.value }))}
                placeholder="Mot de passe d'application généré (16 caractères)"
                style={{ flex: 1, padding: '9px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.88rem' }}
              />
              <button
                type="button"
                onClick={() => setShowAppPassword(v => !v)}
                style={{
                  padding: '0 12px',
                  borderRadius: '8px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  color: '#cbd5e1',
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
                title={showAppPassword ? 'Masquer' : 'Afficher'}
              >
                {showAppPassword ? '🙈' : '👁️'}
              </button>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '4px' }}>
              Utilisez un mot de passe d&apos;application (sécurité Yahoo / Google à 2 facteurs), jamais votre mot de passe principal.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Serveur IMAP :
              </label>
              <input
                type="text"
                value={config.imapServer || 'imap.mail.yahoo.com'}
                onChange={(e) => setConfig(prev => ({ ...prev, imapServer: e.target.value }))}
                style={{ width: '100%', padding: '9px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.88rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Port TLS :
              </label>
              <input
                type="number"
                value={config.imapPort || 993}
                onChange={(e) => setConfig(prev => ({ ...prev, imapPort: e.target.value }))}
                style={{ width: '100%', padding: '9px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.88rem' }}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#cbd5e1', fontSize: '0.84rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={config.autoPollEnabled !== false}
              onChange={(e) => setConfig(prev => ({ ...prev, autoPollEnabled: e.target.checked }))}
              style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
            />
            <span>Vérifier automatiquement les nouveaux bilans en arrière-plan et proposer l&apos;archivage patient</span>
          </label>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={savingConfig}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: savingConfig ? 'wait' : 'pointer'
              }}
            >
              {savingConfig ? '⏳ Enregistrement...' : '💾 Enregistrer & Synchroniser Cloud'}
            </button>

            <button
              type="button"
              disabled={savingConfig || syncingImap || !config.doctorEmail}
              onClick={() => handleSaveConfig(null, true)}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.45)',
                color: '#34d399',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: savingConfig || syncingImap ? 'wait' : 'pointer'
              }}
            >
              🔄 Enregistrer & Relever mes Courriers
            </button>
          </div>
        </form>
      )}

      {/* Modale Aperçu PDF Plein Écran */}
      {previewReport && createPortal(
        <div
          onClick={() => setPreviewReport(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.9)',
            backdropFilter: 'blur(8px)',
            zIndex: 100060,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '940px',
              height: '88vh',
              background: '#1e293b',
              border: '1.5px solid #38bdf8',
              borderRadius: '14px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div style={{
              background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
              padding: '12px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ color: '#fff', fontWeight: 700 }}>
                📄 {previewReport.patientName || previewReport.pdfFileName} — {previewReport.sender}
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕ Fermer
              </button>
            </div>
            <div style={{ flex: 1, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {loadingPreviewPdf ? (
                <div style={{ color: '#38bdf8', fontSize: '0.92rem' }}>⏳ Chargement du document PDF...</div>
              ) : previewBlobUrl ? (
                <iframe
                  src={previewBlobUrl}
                  title="Aperçu Bilan MailPocket Pro"
                  style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
                />
              ) : (
                <div style={{ color: '#94a3b8' }}>PDF indisponible.</div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default React.memo(MailPocketProView);
