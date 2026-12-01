import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { searchPatientsRanked } from '../services/patientStorage';
import {
  archiveReportToPatient,
  fetchMailPocketPdfDataUrl,
  analyzeMailPocketReport,
  snoozeMailPocketReport,
  formatReportDateFr,
  dataUrlToBlobUrl,
  extractIdentityFromReport
} from '../services/mailPocketService';

function formatBirthdateFr(bdate) {
  if (!bdate) return '';
  const m = String(bdate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(bdate);
}

export default function MailPocketConfirmModal({
  isOpen,
  queue = [],
  allPatients = [],
  doctorEmail = '',
  onArchived,
  onSnooze,
  onCreateNewPatient,
  onCloseAll
}) {
  const currentItem = queue[0] || null;
  const report = currentItem?.report || null;
  const match = currentItem?.match || null;

  const [manualSearch, setManualSearch] = useState('');
  const [archivingId, setArchivingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfDataUrl, setPdfDataUrl] = useState(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiText, setAiText] = useState('');
  const [analyzingAi, setAnalyzingAi] = useState(false);

  // Réinitialiser l'état visuel à chaque changement de bilan dans la file
  useEffect(() => {
    setManualSearch('');
    setArchivingId(null);
    setErrorMsg('');
    setShowPdfPreview(false);
    setLoadingPdf(false);
    setPdfDataUrl(report?.dataUrl || null);
    setShowAiPanel(false);
    setAiText(report?.aiInterpretation || '');
  }, [report?.id, report?.uid]);

  useEffect(() => {
    if (!pdfDataUrl) {
      setPdfBlobUrl(null);
      return;
    }
    const url = dataUrlToBlobUrl(pdfDataUrl);
    setPdfBlobUrl(url);
    return () => {
      if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    };
  }, [pdfDataUrl]);

  const manualCandidates = useMemo(() => {
    if (!manualSearch.trim()) return [];
    const suggestedIds = new Set((match?.candidates || []).map(c => String(c.patient.id)));
    return searchPatientsRanked(allPatients, manualSearch, 8).filter(
      p => !suggestedIds.has(String(p.id))
    );
  }, [manualSearch, allPatients, match]);

  if (!isOpen || !report) return null;

  const handleTogglePdf = async () => {
    if (showPdfPreview) {
      setShowPdfPreview(false);
      return;
    }
    setShowPdfPreview(true);
    if (pdfDataUrl) return;
    try {
      setLoadingPdf(true);
      setErrorMsg('');
      const url = await fetchMailPocketPdfDataUrl(report, doctorEmail);
      setPdfDataUrl(url);
    } catch (err) {
      setErrorMsg(`Aperçu PDF indisponible : ${err.message}`);
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleConfirmPatient = async (patient) => {
    if (!patient || archivingId) return;
    try {
      setArchivingId(String(patient.id));
      setErrorMsg('');
      const reportWithAi = aiText && !report.aiInterpretation ? { ...report, aiInterpretation: aiText } : report;
      const savedDoc = await archiveReportToPatient(reportWithAi, patient, doctorEmail, pdfDataUrl);
      onArchived?.(reportWithAi, patient, savedDoc);
    } catch (err) {
      setErrorMsg(err.message || "Erreur lors de l'archivage dans le dossier patient.");
    } finally {
      setArchivingId(null);
    }
  };

  const handleRunAi = async () => {
    if (analyzingAi || !report?.uid) return;
    try {
      setAnalyzingAi(true);
      setErrorMsg('');
      const text = await analyzeMailPocketReport(report.uid, doctorEmail);
      setAiText(text);
      setShowAiPanel(true);
    } catch (err) {
      setErrorMsg(`Analyse IA impossible : ${err.message}`);
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleCreatePatientClick = () => {
    const ext = extractIdentityFromReport(report);
    const parts = (ext.rawName || '').trim().split(/\s+/).filter(Boolean);
    const nomGuess = parts.length > 0 ? parts[0].toUpperCase() : '';
    const prenomGuess = parts.length > 1 ? parts.slice(1).join(' ') : '';
    onCreateNewPatient?.(report, {
      nom: nomGuess,
      prenom: prenomGuess,
      cin: ext.cin || '',
      birthdate: ext.birthdate || ''
    }, pdfDataUrl);
  };

  const candidates = match?.candidates || [];

  return createPortal(
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(2, 6, 23, 0.84)',
      backdropFilter: 'blur(8px)',
      zIndex: 100050,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '14px'
    }}>
      <div
        className="animate-fade-in"
        style={{
          width: '100%',
          maxWidth: showPdfPreview ? '980px' : '680px',
          maxHeight: '92vh',
          background: '#0f172a',
          border: '2px solid #38bdf8',
          borderRadius: '16px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: 'max-width 0.2s ease'
        }}
      >
        {/* En-tête médical #003399 */}
        <div style={{
          background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span style={{ fontSize: '1.45rem' }}>🔬</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.02rem' }}>
                Confirmation d&apos;attribution de Bilan (MailPocket Pro)
              </div>
              <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.78rem' }}>
                Vérification requise avant archivage dans le dossier patient
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {queue.length > 1 && (
              <span style={{
                background: 'rgba(15, 23, 42, 0.55)',
                color: '#38bdf8',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 700,
                border: '1px solid rgba(56, 189, 248, 0.45)'
              }}>
                1 / {queue.length} en attente
              </span>
            )}
            <button
              type="button"
              onClick={onCloseAll}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#fff',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 700
              }}
              title="Fermer temporairement"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Corps défilant */}
        <div style={{ padding: '18px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
          {/* Résumé du bilan reçu */}
          <div style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '14px 16px',
            border: '1px solid rgba(250, 204, 21, 0.35)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Identité figurant sur le bilan reçu
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                  {match?.extractedName || report.patientName || 'Patient non identifié'}
                </div>
              </div>
              <span style={{
                background: 'rgba(234, 179, 8, 0.16)',
                color: '#facc15',
                border: '1px solid rgba(234, 179, 8, 0.4)',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: 700
              }}>
                ⚠️ {match?.reason || 'Confirmation médecin requise'}
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '8px',
              marginTop: '10px',
              paddingTop: '10px',
              borderTop: '1px solid rgba(255,255,255,0.06)',
              fontSize: '0.8rem',
              color: '#cbd5e1'
            }}>
              <div>📧 <strong>Labo :</strong> {report.sender || 'Inconnu'}</div>
              <div>📅 <strong>Date :</strong> {formatReportDateFr(report.date) || '-'}</div>
              <div style={{ gridColumn: '1 / -1' }}>📄 <strong>Fichier :</strong> {report.pdfFileName || report.subject}</div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button
                type="button"
                onClick={handleTogglePdf}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: showPdfPreview ? '#0284c7' : 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: showPdfPreview ? '#fff' : '#38bdf8',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {showPdfPreview ? '👁️ Masquer le PDF' : '👁️ Aperçu du Bilan PDF'}
              </button>

              {aiText ? (
                <button
                  type="button"
                  onClick={() => setShowAiPanel(v => !v)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#34d399',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {showAiPanel ? '🧠 Masquer Synthèse IA' : '🧠 Lire Synthèse IA'}
                </button>
              ) : report.uid ? (
                <button
                  type="button"
                  onClick={handleRunAi}
                  disabled={analyzingAi}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: 'rgba(168, 85, 247, 0.15)',
                    border: '1px solid rgba(168, 85, 247, 0.4)',
                    color: '#d8b4fe',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: analyzingAi ? 'wait' : 'pointer'
                  }}
                >
                  {analyzingAi ? '⏳ Analyse IA...' : '🧠 Analyser par IA'}
                </button>
              ) : null}
            </div>

            {showAiPanel && aiText && (
              <div style={{
                marginTop: '10px',
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#0f172a',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#e2e8f0',
                fontSize: '0.8rem',
                whiteSpace: 'pre-wrap',
                maxHeight: '160px',
                overflowY: 'auto',
                lineHeight: 1.45
              }}>
                {aiText}
              </div>
            )}

            {showPdfPreview && (
              <div style={{
                marginTop: '10px',
                height: '300px',
                borderRadius: '8px',
                overflow: 'hidden',
                background: '#020617',
                border: '1px solid #334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {loadingPdf ? (
                  <div style={{ color: '#38bdf8', fontSize: '0.88rem' }}>⏳ Téléchargement sécurisé du PDF depuis le serveur labo...</div>
                ) : pdfBlobUrl ? (
                  <iframe
                    src={pdfBlobUrl}
                    title="Aperçu Bilan PDF"
                    style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
                  />
                ) : (
                  <div style={{ color: '#94a3b8', fontSize: '0.85rem', padding: '16px', textAlign: 'center' }}>
                    Aperçu PDF non disponible hors-ligne. Vous pouvez tout de même attribuer ou reporter ce bilan.
                  </div>
                )}
              </div>
            )}
          </div>

          {errorMsg && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
              color: '#fca5a5',
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 600
            }}>
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Patients candidats détectés */}
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
              {candidates.length > 0
                ? 'Ce bilan est-il pour l’un de ces patients ?'
                : 'Aucune correspondance directe trouvée — Sélectionnez le dossier cible :'}
            </div>

            {candidates.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {candidates.map(({ patient: pat, score, matchLabel }) => {
                  const isBusy = archivingId === String(pat.id);
                  return (
                    <div
                      key={pat.id}
                      style={{
                        background: '#1e293b',
                        border: score >= 85 ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ color: '#fff', fontSize: '0.94rem' }}>
                            {pat.civility ? `${pat.civility} ` : ''}{(pat.nom || '').toUpperCase()} {pat.prenom}
                          </strong>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: score >= 85 ? 'rgba(56, 189, 248, 0.18)' : 'rgba(234, 179, 8, 0.16)',
                            color: score >= 85 ? '#38bdf8' : '#facc15'
                          }}>
                            {matchLabel}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '3px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <span>📁 Fiche : <strong style={{ color: '#cbd5e1' }}>{pat.numfch || pat.id}</strong></span>
                          {pat.birthdate && <span>🎂 Né(e) : <strong style={{ color: '#cbd5e1' }}>{formatBirthdateFr(pat.birthdate)}</strong></span>}
                          {pat.cin && <span>🪪 CIN : <strong style={{ color: '#cbd5e1' }}>{pat.cin}</strong></span>}
                          {pat.telephone && <span>📞 {pat.telephone}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(archivingId)}
                        onClick={() => handleConfirmPatient(pat)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, #003399 0%, #0284c7 100%)',
                          border: 'none',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: archivingId ? 'wait' : 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {isBusy ? '⏳ Archivage...' : '✓ Confirmer & Archiver'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recherche manuelle dans toute la base patient */}
          <div style={{
            background: '#131d36',
            borderRadius: '10px',
            padding: '12px 14px',
            border: '1px solid rgba(255,255,255,0.06)'
          }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '6px' }}>
              🔍 Rechercher manuellement un autre dossier patient :
            </label>
            <input
              type="text"
              value={manualSearch}
              onChange={(e) => setManualSearch(e.target.value)}
              placeholder="Tapez nom, prénom, CIN, date de naissance (jj/mm/aaaa) ou N° fiche..."
              style={{
                width: '100%',
                padding: '8px 12px',
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '0.86rem'
              }}
            />

            {manualCandidates.length > 0 && (
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '190px', overflowY: 'auto' }}>
                {manualCandidates.map(pat => (
                  <div
                    key={pat.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '8px 10px',
                      background: '#0f172a',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.06)'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '0.86rem' }}>
                        {(pat.nom || '').toUpperCase()} {pat.prenom}
                      </div>
                      <div style={{ color: '#94a3b8', fontSize: '0.74rem' }}>
                        Fiche {pat.numfch || pat.id} {pat.birthdate ? `• Né(e) ${formatBirthdateFr(pat.birthdate)}` : ''} {pat.cin ? `• CIN ${pat.cin}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(archivingId)}
                      onClick={() => handleConfirmPatient(pat)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '7px',
                        background: '#0284c7',
                        border: 'none',
                        color: '#fff',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {archivingId === String(pat.id) ? '⏳...' : '✓ Archiver ici'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pied de modale */}
        <div style={{
          padding: '12px 20px',
          background: '#1e293b',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <button
            type="button"
            onClick={handleCreatePatientClick}
            disabled={Boolean(archivingId)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34d399',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            ➕ Créer un nouveau patient & Archiver
          </button>

          <button
            type="button"
            onClick={() => {
              snoozeMailPocketReport(report);
              onSnooze?.(report);
            }}
            disabled={Boolean(archivingId)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#cbd5e1',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            Classer plus tard →
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
