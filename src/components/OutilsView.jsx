import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';

const DocPocketMapaModule = lazy(() => import('./outils/DocPocketMapaModule'));
const MailPocketProView = lazy(() => import('./MailPocketProView'));
const DocPocketSmsModule = lazy(() => import('./outils/DocPocketSmsModule'));
const DocPocketScoresModule = lazy(() => import('./outils/DocPocketScoresModule'));
const DocPocketAddictoModule = lazy(() => import('./outils/DocPocketAddictoModule'));

function OutilsView({
  initialTool = 'mapa',
  onToolChange = () => {},
  currentPatient = null,
  allPatients = [],
  onOpenConsultation = () => {},
  onRequestConfirmReports = null,
  onOpenPatientDossier = null
}) {
  const [activeTool, setActiveTool] = useState(initialTool); // 'mapa' | 'mail' | 'sms' | 'scores'
  const [selectedPatientId, setSelectedPatientId] = useState(currentPatient ? String(currentPatient.id) : '');
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (initialTool) {
      setActiveTool(initialTool);
    }
  }, [initialTool]);

  const handleToolSwitch = (tool) => {
    setActiveTool(tool);
    onToolChange(tool);
  };

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Patient actif résolu
  const activePatient = useMemo(() => {
    if (!selectedPatientId) return currentPatient || null;
    return allPatients.find(p => String(p.id) === String(selectedPatientId)) || currentPatient || null;
  }, [selectedPatientId, allPatients, currentPatient]);

  // Âge calculé du patient actif
  const patientAge = useMemo(() => {
    if (!activePatient || !activePatient.dateNaissance) return 55;
    try {
      const birth = new Date(activePatient.dateNaissance);
      const diff = Date.now() - birth.getTime();
      const ageDate = new Date(diff);
      return Math.abs(ageDate.getUTCFullYear() - 1970) || 55;
    } catch (e) {
      return 55;
    }
  }, [activePatient]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      background: '#0b1329',
      color: '#f8fafc'
    }}>
      {/* Toast Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: 99999,
          background: notification.type === 'success' ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' : '#dc2626',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: '10px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.9rem',
          fontWeight: 600,
          border: '1px solid rgba(255,255,255,0.2)',
          animation: 'fadeIn 0.25s ease'
        }}>
          <span>{notification.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Barre Supérieure du Module Outils */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        background: '#0f172a',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.4rem',
            boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
          }}>
            🛠️
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc' }}>
                Outils Médicaux
              </h1>
              <span style={{
                background: 'rgba(56, 189, 248, 0.15)',
                color: '#38bdf8',
                padding: '3px 8px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 600
              }}>
                DocPocket Suite
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              Modules d'aide au diagnostic, cardiologie, communication & calculs cliniques
            </div>
          </div>
        </div>

        {/* Sélecteur de patient transversal */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Patient lié :</span>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              background: '#1e293b',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#f8fafc',
              fontSize: '0.85rem',
              fontWeight: 500,
              maxWidth: '260px'
            }}
          >
            <option value="">-- Aucun patient sélectionné --</option>
            {allPatients.map(p => (
              <option key={p.id} value={p.id}>
                {p.nom} {p.prenom} {p.telephone ? `(${p.telephone})` : ''}
              </option>
            ))}
          </select>

          {activePatient && (
            <button
              onClick={() => onOpenConsultation(activePatient)}
              title="Ouvrir la consultation de ce patient"
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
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
              <span>🩺</span> Consultation
            </button>
          )}
        </div>
      </div>

      {/* Onglets des 4 Outils */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        background: '#0f172a',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '0 20px',
        overflowX: 'auto',
        flexShrink: 0,
        gap: '8px'
      }}>
        <button
          onClick={() => handleToolSwitch('mapa')}
          style={{
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTool === 'mapa' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTool === 'mapa' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeTool === 'mapa' ? 700 : 500,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '1.15rem' }}>🩺</span>
          <span>DocPocket Mapa</span>
        </button>

        <button
          onClick={() => handleToolSwitch('mail')}
          style={{
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTool === 'mail' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTool === 'mail' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeTool === 'mail' ? 700 : 500,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '1.15rem' }}>✉️</span>
          <span>MailPocket Pro</span>
        </button>

        <button
          onClick={() => handleToolSwitch('sms')}
          style={{
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTool === 'sms' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTool === 'sms' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeTool === 'sms' ? 700 : 500,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '1.15rem' }}>💬</span>
          <span>DocPocket SMS RDV</span>
        </button>

        <button
          onClick={() => handleToolSwitch('scores')}
          style={{
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTool === 'scores' ? '3px solid #38bdf8' : '3px solid transparent',
            color: activeTool === 'scores' ? '#38bdf8' : '#94a3b8',
            fontWeight: activeTool === 'scores' ? 700 : 500,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '1.15rem' }}>🧮</span>
          <span>DocPocket Scores</span>
        </button>

        <button
          onClick={() => handleToolSwitch('addicto')}
          style={{
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTool === 'addicto' ? '3px solid #10b981' : '3px solid transparent',
            color: activeTool === 'addicto' ? '#10b981' : '#94a3b8',
            fontWeight: activeTool === 'addicto' ? 700 : 500,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '1.15rem' }}>🌿</span>
          <span>DocPocket Addicto</span>
        </button>
      </div>

      {/* Contenu Défilable du sous-module sélectionné */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        <Suspense fallback={<div style={{ padding: '24px', color: '#94a3b8' }}>Chargement du module clinique...</div>}>
          {activeTool === 'mapa' && (
            <DocPocketMapaModule
              patient={activePatient}
              onNotify={showNotification}
            />
          )}

          {activeTool === 'mail' && (
            <MailPocketProView
              patient={activePatient}
              allPatients={allPatients}
              onNotify={showNotification}
              onRequestConfirmReports={onRequestConfirmReports}
              onOpenPatientDossier={onOpenPatientDossier}
            />
          )}

          {activeTool === 'sms' && (
            <DocPocketSmsModule
              patient={activePatient}
              allPatients={allPatients}
              onNotify={showNotification}
            />
          )}

          {activeTool === 'scores' && (
            <DocPocketScoresModule
              patient={activePatient}
              patientAge={patientAge}
              onNotify={showNotification}
            />
          )}

          {activeTool === 'addicto' && (
            <DocPocketAddictoModule
              patient={activePatient}
              onNotify={showNotification}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}

export default React.memo(OutilsView);
