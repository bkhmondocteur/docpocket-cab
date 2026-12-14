import React, { useState, useMemo } from 'react';
import { saveMapaRecord, generateSampleMapaReadings } from '../../services/toolsStorage';

// ============================================================================
// 1. MODULE DOCPOCKET MAPA (HOLTER TENSIONNEL 24H)
// ============================================================================
function DocPocketMapaModule({ patient, onNotify }) {
  const [readings, setReadings] = useState(() => generateSampleMapaReadings('dipper_normal'));
  const [indication, setIndication] = useState('Suspicion HTA essentielle');
  const [traitement, setTraitement] = useState('Aucun (diagnostic initial)');
  const [dayStart, setDayStart] = useState('07:00');
  const [dayEnd, setDayEnd] = useState('22:00');
  const [newReading, setNewReading] = useState({
    time: '12:00',
    pas: 130,
    pad: 80,
    fc: 75,
    act: 'Activité normale'
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Séparation Diurne / Nocturne
  const { dayReadings, nightReadings } = useMemo(() => {
    const day = [];
    const night = [];
    readings.forEach(r => {
      const t = r.time;
      if (t >= dayStart && t < dayEnd) {
        day.push(r);
      } else {
        night.push(r);
      }
    });
    return { dayReadings: day, nightReadings: night };
  }, [readings, dayStart, dayEnd]);

  // Calculs statistiques
  const stats = useMemo(() => {
    const calcMean = (arr, key) => {
      if (!arr.length) return 0;
      const sum = arr.reduce((acc, curr) => acc + Number(curr[key] || 0), 0);
      return Math.round(sum / arr.length);
    };

    // 24h
    const mean24PAS = calcMean(readings, 'pas');
    const mean24PAD = calcMean(readings, 'pad');
    const mean24FC = calcMean(readings, 'fc');
    const mean24PAM = Math.round(mean24PAD + (mean24PAS - mean24PAD) / 3);
    const mean24PP = mean24PAS - mean24PAD;

    // Jour
    const meanDayPAS = calcMean(dayReadings, 'pas');
    const meanDayPAD = calcMean(dayReadings, 'pad');
    const dayOverPAS = dayReadings.filter(r => r.pas > 135).length;
    const dayChargePAS = dayReadings.length ? Math.round((dayOverPAS / dayReadings.length) * 100) : 0;

    // Nuit
    const meanNightPAS = calcMean(nightReadings, 'pas');
    const meanNightPAD = calcMean(nightReadings, 'pad');
    const nightOverPAS = nightReadings.filter(r => r.pas > 120).length;
    const nightChargePAS = nightReadings.length ? Math.round((nightOverPAS / nightReadings.length) * 100) : 0;

    // Baisse Nocturne (Dipping %)
    let dippingPercent = 0;
    if (meanDayPAS > 0) {
      dippingPercent = Math.round(((meanDayPAS - meanNightPAS) / meanDayPAS) * 100 * 10) / 10;
    }

    let dippingStatus = 'Dipper Normal (10 - 20%)';
    let dippingColor = '#10b981';
    let dippingSeverity = 'Physiologique';

    if (dippingPercent >= 10 && dippingPercent <= 20) {
      dippingStatus = 'Dipper Normal (10% à 20%)';
      dippingColor = '#10b981';
      dippingSeverity = 'Baisse nocturne physiologique préservée';
    } else if (dippingPercent >= 0 && dippingPercent < 10) {
      dippingStatus = 'Non-Dipper (< 10%)';
      dippingColor = '#f59e0b';
      dippingSeverity = 'Absence de baisse nocturne (Risque cardiovasculaire accru)';
    } else if (dippingPercent < 0) {
      dippingStatus = 'Riser / Inversé (< 0%)';
      dippingColor = '#ef4444';
      dippingSeverity = 'PA nocturne supérieure au jour (Très haut risque d\'AVC et insuffisance cardiaque)';
    } else if (dippingPercent > 20) {
      dippingStatus = 'Extreme Dipper (> 20%)';
      dippingColor = '#0284c7';
      dippingSeverity = 'Baisse nocturne excessive (Risque d\'hypoperfusion et d\'ischémie)';
    }

    // Diagnostic ESH/ESC
    let diagnostic = 'Normotension artérielle ambulatoire';
    let diagColor = '#10b981';

    const isGlobalHigh = mean24PAS >= 130 || mean24PAD >= 80;
    const isDayHigh = meanDayPAS >= 135 || meanDayPAD >= 85;
    const isNightHigh = meanNightPAS >= 120 || meanNightPAD >= 70;

    if (isGlobalHigh || isDayHigh || isNightHigh) {
      if (isDayHigh && !isNightHigh) {
        diagnostic = 'HTA Diurne isolée (Normotension nocturne)';
        diagColor = '#f59e0b';
      } else if (!isDayHigh && isNightHigh) {
        diagnostic = 'HTA Nocturne isolée (Risque élevé d\'atteinte des organes cibles)';
        diagColor = '#ef4444';
      } else {
        diagnostic = 'HTA Globale confirmée (Jour & Nuit non contrôlées)';
        diagColor = '#ef4444';
      }
    }

    return {
      mean24PAS, mean24PAD, mean24PAM, mean24FC, mean24PP,
      meanDayPAS, meanDayPAD, dayChargePAS,
      meanNightPAS, meanNightPAD, nightChargePAS,
      dippingPercent, dippingStatus, dippingColor, dippingSeverity,
      diagnostic, diagColor
    };
  }, [readings, dayReadings, nightReadings]);

  const handleAddReading = (e) => {
    e.preventDefault();
    const item = {
      time: newReading.time,
      pas: parseInt(newReading.pas, 10),
      pad: parseInt(newReading.pad, 10),
      fc: parseInt(newReading.fc, 10),
      act: newReading.act || 'Mesure'
    };
    const updated = [...readings, item].sort((a, b) => a.time.localeCompare(b.time));
    setReadings(updated);
    setShowAddForm(false);
    onNotify('Mesure tensionnelle ajoutée');
  };

  const handleDeleteReading = (index) => {
    const updated = readings.filter((_, i) => i !== index);
    setReadings(updated);
    onNotify('Mesure supprimée');
  };

  const handleSaveToPatientRecord = () => {
    const record = {
      patientId: patient ? patient.id : null,
      patientName: patient ? `${patient.nom} ${patient.prenom}` : 'Anonyme',
      date: new Date().toISOString(),
      indication,
      traitement,
      stats,
      readingsCount: readings.length,
      diagnostic: stats.diagnostic
    };
    saveMapaRecord(record);
    onNotify('Examen MAPA 24h sauvegardé avec succès dans l\'historique du cabinet');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* En-tête & Actions Rapides */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '18px 22px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#f8fafc', fontWeight: 700 }}>
              DocPocket Mapa - Holter Tensionnel 24h
            </h2>
            <span style={{
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '6px',
              fontWeight: 600
            }}>
              Recommandations ESH / ESC
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
            Patient : <strong style={{ color: '#fff' }}>{patient ? `${patient.nom} ${patient.prenom}` : 'Aucun (Sélectionnez en haut)'}</strong>
            {patient && ` • Âge : ${patient.age || '55'} ans • Matricule CNAM : ${patient.matriculeCnam || 'Non renseigné'}`}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            onClick={() => setReadings(generateSampleMapaReadings('dipper_normal'))}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            ⚡ Tracé Dipper Normal
          </button>
          <button
            onClick={() => setReadings(generateSampleMapaReadings('non_dipper'))}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#fbbf24',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            ⚡ Tracé Non-Dipper
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#38bdf8',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            ➕ Ajouter Mesure
          </button>
          <button
            onClick={handleSaveToPatientRecord}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
            }}
          >
            💾 Enregistrer
          </button>
          <button
            onClick={() => setShowPrintPreview(!showPrintPreview)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: '#334155',
              border: 'none',
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            🖨️ {showPrintPreview ? 'Masquer Compte-Rendu' : 'Imprimer Compte-Rendu'}
          </button>
        </div>
      </div>

      {/* Paramètres de l'Examen MAPA */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '14px',
        background: '#131d36',
        padding: '16px 20px',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Motif / Indication de la MAPA :
          </label>
          <input
            type="text"
            value={indication}
            onChange={(e) => setIndication(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              background: '#0f172a',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '0.85rem'
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Traitement Antihypertenseur en cours :
          </label>
          <input
            type="text"
            value={traitement}
            onChange={(e) => setTraitement(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              background: '#0f172a',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '0.85rem'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
              Début Journée :
            </label>
            <input
              type="time"
              value={dayStart}
              onChange={(e) => setDayStart(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
              Début Nuit :
            </label>
            <input
              type="time"
              value={dayEnd}
              onChange={(e) => setDayEnd(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            />
          </div>
        </div>
      </div>

      {/* Modal Ajout Mesure Manuelle */}
      {showAddForm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.7)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <form
            onSubmit={handleAddReading}
            style={{
              background: '#0f172a',
              border: '1.5px solid #38bdf8',
              borderRadius: '14px',
              padding: '24px',
              width: '100%',
              maxWidth: '420px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.8)'
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
              ➕ Ajouter une mesure tensionnelle
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Heure :</label>
                <input
                  type="time"
                  required
                  value={newReading.time}
                  onChange={(e) => setNewReading({ ...newReading, time: e.target.value })}
                  style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Pouls (bpm) :</label>
                <input
                  type="number"
                  min="30"
                  max="220"
                  required
                  value={newReading.fc}
                  onChange={(e) => setNewReading({ ...newReading, fc: e.target.value })}
                  style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8' }}>PAS (Systolique mmHg) :</label>
                <input
                  type="number"
                  min="60"
                  max="280"
                  required
                  value={newReading.pas}
                  onChange={(e) => setNewReading({ ...newReading, pas: e.target.value })}
                  style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f87171', fontWeight: 700 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8' }}>PAD (Diastolique mmHg) :</label>
                <input
                  type="number"
                  min="30"
                  max="180"
                  required
                  value={newReading.pad}
                  onChange={(e) => setNewReading({ ...newReading, pad: e.target.value })}
                  style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#38bdf8', fontWeight: 700 }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Activité / Contexte :</label>
              <input
                type="text"
                placeholder="Ex: Repos, Travail, Sommeil, Repas..."
                value={newReading.act}
                onChange={(e) => setNewReading({ ...newReading, act: e.target.value })}
                style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                style={{ padding: '8px 14px', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                Annuler
              </button>
              <button
                type="submit"
                style={{ padding: '8px 18px', background: '#0284c7', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Enregistrer la mesure
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4 Cartes KPI Synthèse Clinique */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '14px'
      }}>
        {/* Moyenne 24H */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            Moyenne 24h (Norme &lt; 130/80)
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: stats.mean24PAS >= 130 || stats.mean24PAD >= 80 ? '#f87171' : '#34d399', margin: '6px 0 2px' }}>
            {stats.mean24PAS} / {stats.mean24PAD} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#94a3b8' }}>mmHg</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
            PAM : <strong>{stats.mean24PAM} mmHg</strong> • Pouls : <strong>{stats.mean24FC} bpm</strong>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
            Pression Pulsée (PP) : <strong style={{ color: stats.mean24PP > 50 ? '#f59e0b' : '#34d399' }}>{stats.mean24PP} mmHg</strong>
          </div>
        </div>

        {/* Moyenne Diurne */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            Période Jour (Norme &lt; 135/85)
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: stats.meanDayPAS >= 135 || stats.meanDayPAD >= 85 ? '#f87171' : '#34d399', margin: '6px 0 2px' }}>
            {stats.meanDayPAS} / {stats.meanDayPAD} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#94a3b8' }}>mmHg</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
            Charge diurne &gt; 135/85 : <strong style={{ color: stats.dayChargePAS > 20 ? '#f59e0b' : '#34d399' }}>{stats.dayChargePAS} %</strong>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
            {dayReadings.length} mesures enregistrées
          </div>
        </div>

        {/* Moyenne Nocturne */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            Période Nuit (Norme &lt; 120/70)
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: stats.meanNightPAS >= 120 || stats.meanNightPAD >= 70 ? '#f87171' : '#34d399', margin: '6px 0 2px' }}>
            {stats.meanNightPAS} / {stats.meanNightPAD} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#94a3b8' }}>mmHg</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
            Charge nocturne &gt; 120/70 : <strong style={{ color: stats.nightChargePAS > 20 ? '#f59e0b' : '#34d399' }}>{stats.nightChargePAS} %</strong>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
            {nightReadings.length} mesures enregistrées
          </div>
        </div>

        {/* Profil Dipping */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            Baisse Nocturne (Dipping)
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: stats.dippingColor, margin: '6px 0 2px' }}>
            {stats.dippingPercent > 0 ? `-${stats.dippingPercent}%` : `+${Math.abs(stats.dippingPercent)}%`}
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: stats.dippingColor }}>
            {stats.dippingStatus}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
            {stats.dippingSeverity}
          </div>
        </div>
      </div>

      {/* Bannière de Conclusion Diagnostique */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.8)',
        borderLeft: `5px solid ${stats.diagColor}`,
        borderRadius: '10px',
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>
            Conclusion Clinique Automatisée
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: stats.diagColor, marginTop: '2px' }}>
            {stats.diagnostic}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: '4px' }}>
            Profil rythmique : <strong>{stats.dippingStatus}</strong> • Charge globale : <strong>{stats.dayChargePAS}% (jour) / {stats.nightChargePAS}% (nuit)</strong>.
          </div>
        </div>
        <div style={{
          padding: '6px 14px',
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.06)',
          fontSize: '0.8rem',
          color: '#94a3b8'
        }}>
          Total : <strong style={{ color: '#fff' }}>{readings.length} mesures</strong> valides
        </div>
      </div>

      {/* Graphique Chronologique 24h (Tracé SVG) */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '18px 20px',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#f8fafc' }}>
            📈 Tracé Chronologique des Mesures sur 24 Heures
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.78rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '3px', background: '#ef4444', display: 'inline-block' }}></span>
              PAS (Systolique)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '3px', background: '#38bdf8', display: 'inline-block' }}></span>
              PAD (Diastolique)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '3px', background: '#10b981', display: 'inline-block' }}></span>
              FC (Pouls bpm)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f59e0b' }}>
              - - - Seuils ESH (135/85 & 120/70)
            </span>
          </div>
        </div>

        {/* Zone SVG Graphique */}
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox="0 0 900 240" style={{ width: '100%', height: '240px', background: '#0f172a', borderRadius: '8px' }}>
            {/* Lignes de grille horizontales (50, 100, 150, 200 mmHg) */}
            {[50, 100, 150, 200].map(val => {
              const y = 220 - (val / 220) * 190;
              return (
                <g key={val}>
                  <line x1="45" y1={y} x2="880" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x="10" y={y + 4} fill="#64748b" fontSize="10" fontFamily="monospace">{val}</text>
                </g>
              );
            })}

            {/* Ligne seuil Diurne PAS (135) et PAD (85) */}
            {(() => {
              const y135 = 220 - (135 / 220) * 190;
              const y85 = 220 - (85 / 220) * 190;
              return (
                <>
                  <line x1="45" y1={y135} x2="880" y2={y135} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity="0.4" />
                  <line x1="45" y1={y85} x2="880" y2={y85} stroke="#38bdf8" strokeDasharray="4 4" strokeOpacity="0.4" />
                </>
              );
            })()}

            {/* Points et Courbes des mesures */}
            {readings.length > 1 && (() => {
              const width = 835;
              const step = width / (readings.length - 1);

              const pointsPAS = readings.map((r, i) => `${45 + i * step},${220 - (r.pas / 220) * 190}`).join(' ');
              const pointsPAD = readings.map((r, i) => `${45 + i * step},${220 - (r.pad / 220) * 190}`).join(' ');
              const pointsFC = readings.map((r, i) => `${45 + i * step},${220 - (r.fc / 220) * 190}`).join(' ');

              return (
                <>
                  {/* Courbe PAS */}
                  <polyline fill="none" stroke="#ef4444" strokeWidth="2.5" points={pointsPAS} />
                  {/* Courbe PAD */}
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" points={pointsPAD} />
                  {/* Courbe FC */}
                  <polyline fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="2 2" points={pointsFC} />

                  {/* Points et tooltips */}
                  {readings.map((r, i) => {
                    const x = 45 + i * step;
                    const yPAS = 220 - (r.pas / 220) * 190;
                    const yPAD = 220 - (r.pad / 220) * 190;
                    return (
                      <g key={i}>
                        <circle cx={x} cy={yPAS} r="4" fill="#ef4444" />
                        <circle cx={x} cy={yPAD} r="4" fill="#38bdf8" />
                        {i % Math.max(1, Math.floor(readings.length / 10)) === 0 && (
                          <text x={x} y="235" fill="#94a3b8" fontSize="9" textAnchor="middle">{r.time}</text>
                        )}
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Compte-Rendu Imprimable Officiel (affiché à la demande) */}
      {showPrintPreview && (
        <div style={{
          background: '#fff',
          color: '#0f172a',
          borderRadius: '12px',
          padding: '30px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
          border: '1px solid #cbd5e1'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0284c7', paddingBottom: '16px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#0369a1' }}>
                CABINET MÉDICAL - Dr. Hamed BEN KHALIFA
              </h2>
              <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '2px' }}>
                Médecine Générale & Pratique Médicale • Tél : 71 000 000
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                RAPPORT D'ENREGISTREMENT M.A.P.A. 24H
              </div>
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                Date de l'examen : {new Date().toLocaleDateString('fr-FR')}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', margin: '20px 0', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
            <div>
              <strong>Patient(e) :</strong> {patient ? `${patient.nom} ${patient.prenom}` : 'Non spécifié'}<br />
              <strong>Âge :</strong> {patient?.age || '55'} ans • <strong>Sexe :</strong> {patient?.sexe || 'M'}<br />
              <strong>Identifiant :</strong> {patient?.matriculeCnam || 'N/A'}
            </div>
            <div>
              <strong>Indication :</strong> {indication}<br />
              <strong>Traitement :</strong> {traitement}<br />
              <strong>Période d'analyse :</strong> 24 heures ({readings.length} mesures valides)
            </div>
          </div>

          <div style={{ margin: '20px 0' }}>
            <h4 style={{ margin: '0 0 10px', color: '#0369a1' }}>RÉSULTATS STATISTIQUES</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: '#e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Période</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Moyenne PAS / PAD (mmHg)</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Normes Recommandées</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Charge Tensionnelle</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}><strong>Période Globale (24h)</strong></td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>{stats.mean24PAS} / {stats.mean24PAD} mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>&lt; 130 / 80 mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>PAM : {stats.mean24PAM} mmHg</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}><strong>Période Diurne (Jour)</strong></td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>{stats.meanDayPAS} / {stats.meanDayPAD} mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>&lt; 135 / 85 mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>{stats.dayChargePAS} % des mesures</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}><strong>Période Nocturne (Nuit)</strong></td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>{stats.meanNightPAS} / {stats.meanNightPAD} mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>&lt; 120 / 70 mmHg</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>{stats.nightChargePAS} % des mesures</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ margin: '20px 0', padding: '14px', background: '#f1f5f9', borderRadius: '8px' }}>
            <h4 style={{ margin: '0 0 6px', color: '#0f172a' }}>CONCLUSION & CONDUITE À TENIR</h4>
            <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5 }}>
              <strong>Diagnostic : </strong>{stats.diagnostic}.<br />
              <strong>Profil nycthéméral : </strong>{stats.dippingStatus} ({stats.dippingSeverity}).<br />
              <strong>Pression Pulsée moyenne : </strong>{stats.mean24PP} mmHg {stats.mean24PP > 50 ? '(Indice de rigidité artérielle augmenté)' : '(Dans les limites de la normale)'}.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Signature et Cachet du Médecin :</div>
              <div style={{ marginTop: '40px', fontWeight: 700, fontSize: '0.95rem' }}>Dr. Hamed BEN KHALIFA</div>
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={() => window.print()}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                background: '#0284c7',
                color: '#fff',
                border: 'none',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Imprimer cette fiche d'examen
            </button>
          </div>
        </div>
      )}

      {/* Tableau détaillé des mesures */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden'
      }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>
            📋 Liste Horodatée des Relevés ({readings.length})
          </h3>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            Cliquez sur ✕ pour retirer un artefact de mesure
          </span>
        </div>

        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#0f172a', color: '#94a3b8' }}>
                <th style={{ padding: '10px 14px' }}>Heure</th>
                <th style={{ padding: '10px 14px' }}>Période</th>
                <th style={{ padding: '10px 14px' }}>PAS (mmHg)</th>
                <th style={{ padding: '10px 14px' }}>PAD (mmHg)</th>
                <th style={{ padding: '10px 14px' }}>Pouls</th>
                <th style={{ padding: '10px 14px' }}>Activité / Contexte</th>
                <th style={{ padding: '10px 14px', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((r, idx) => {
                const isNight = r.time < dayStart || r.time >= dayEnd;
                const isHigh = isNight ? (r.pas > 120 || r.pad > 70) : (r.pas > 135 || r.pad > 85);
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: isNight ? 'rgba(15, 23, 42, 0.5)' : 'transparent' }}>
                    <td style={{ padding: '8px 14px', fontWeight: 600 }}>{r.time}</td>
                    <td style={{ padding: '8px 14px' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        background: isNight ? 'rgba(99, 102, 241, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        color: isNight ? '#818cf8' : '#fbbf24'
                      }}>
                        {isNight ? '🌙 Nuit' : '☀️ Jour'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 14px', color: isHigh ? '#f87171' : '#34d399', fontWeight: 700 }}>
                      {r.pas}
                    </td>
                    <td style={{ padding: '8px 14px', color: isHigh ? '#f87171' : '#38bdf8', fontWeight: 700 }}>
                      {r.pad}
                    </td>
                    <td style={{ padding: '8px 14px', color: '#cbd5e1' }}>{r.fc} bpm</td>
                    <td style={{ padding: '8px 14px', color: '#94a3b8' }}>{r.act}</td>
                    <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleDeleteReading(idx)}
                        style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.85rem' }}
                        title="Supprimer la mesure"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default DocPocketMapaModule;
