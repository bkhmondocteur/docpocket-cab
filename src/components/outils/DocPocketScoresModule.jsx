import React, { useState, useMemo } from 'react';
import { saveScoreRecord } from '../../services/toolsStorage';

// ============================================================================
// 4. MODULE DOCPOCKET SCORES (CALCULATEURS CLINIQUES)
// ============================================================================
function DocPocketScoresModule({ patient, patientAge, onNotify }) {
  const [selectedScore, setSelectedScore] = useState('chads_vasc'); // 'chads_vasc' | 'has_bled' | 'cockcroft' | 'wells_ep' | 'findrisc' | 'imc'

  // État Score CHA2DS2-VASc
  const [chadsState, setChadsState] = useState({
    c: false, // Insuffisance cardiaque (1)
    h: true,  // HTA (1)
    a2: patientAge >= 75, // Âge >= 75 (2)
    d: false, // Diabète (1)
    s2: false, // AVC / AIT antérieur (2)
    v: false, // Maladie vasculaire (1)
    a: patientAge >= 65 && patientAge < 75, // Âge 65-74 (1)
    sc: patient?.sexe === 'F' // Sexe Féminin (1)
  });

  // État Score HAS-BLED
  const [hasBledState, setHasBledState] = useState({
    h: true, // HTA non contrôlée PAS > 160 (1)
    a_renale: false, // Insuffisance rénale (1)
    a_hepatique: false, // Insuffisance hépatique (1)
    s: false, // AVC antérieur (1)
    b: false, // Saignement majeur (1)
    l: false, // INR labile (1)
    e: patientAge > 65, // Âge > 65 ans (1)
    d_medicaments: false, // Antiagrégants / AINS (1)
    d_alcool: false // Consommation alcool (1)
  });

  // État Clairance Cockcroft-Gault & DFG
  const [cockcroftState, setCockcroftState] = useState({
    poids: patient?.poids || 70,
    creatinine: 90, // µmol/L
    sexe: patient?.sexe === 'F' ? 'F' : 'M',
    age: patientAge
  });

  // État Score Wells Embolie Pulmonaire
  const [wellsState, setWellsState] = useState({
    signes_tvp: false, // 3 pts
    ep_probable: false, // 3 pts (Diagnostic alternatif moins probable)
    fc_100: false, // 1.5 pts (FC > 100)
    immobilisation: false, // 1.5 pts (Chirurgie ou alitement)
    atcd_mtev: false, // 1.5 pts (Antécédent TVP ou EP)
    hemoptysie: false, // 1 pt
    cancer: false // 1 pt (Actif ou traité < 6 mois)
  });

  // État FINDRISC (Risque diabète T2)
  const [findriscState, setFindriscState] = useState({
    agePoints: patientAge < 45 ? 0 : patientAge <= 54 ? 2 : patientAge <= 64 ? 3 : 4,
    imcPoints: 1, // <25: 0, 25-30: 1, >30: 3
    taillePoints: 0, // Tour de taille
    activitePoints: 0, // 30 min/jour: 0, non: 2
    legumesPoints: 0, // Quotidien: 0, non: 1
    htaPoints: 2, // Antihypertenseurs: 2, non: 0
    glycemiePoints: 0, // Hyperglycémie passée: 5, non: 0
    famillePoints: 0 // Non: 0, 2e degré: 3, 1er degré: 5
  });

  // État IMC & Surface corporelle
  const [imcState, setImcState] = useState({
    taille: patient?.taille || 170, // cm
    poids: patient?.poids || 75 // kg
  });

  // Calculs des scores
  const scoreResults = useMemo(() => {
    // 1. CHA2DS2-VASc
    let chadsTotal = 0;
    if (chadsState.c) chadsTotal += 1;
    if (chadsState.h) chadsTotal += 1;
    if (chadsState.a2) chadsTotal += 2;
    if (chadsState.d) chadsTotal += 1;
    if (chadsState.s2) chadsTotal += 2;
    if (chadsState.v) chadsTotal += 1;
    if (chadsState.a) chadsTotal += 1;
    if (chadsState.sc) chadsTotal += 1;

    let chadsRisk = 'Faible (0 homme / 1 femme)';
    let chadsReco = 'Aucun traitement antithrombotique nécessaire (Recommandation ESC Classe I)';
    let chadsColor = '#10b981';

    const seuilHomme = 1;
    const seuilFemme = 2;
    const isFemale = chadsState.sc;

    if ((!isFemale && chadsTotal === 1) || (isFemale && chadsTotal === 2)) {
      chadsRisk = 'Intermédiaire (Risque modéré d\'AVC)';
      chadsReco = 'Anticoagulation orale (AOD privilégié) à considérer selon le profil clinique (Classe IIa)';
      chadsColor = '#f59e0b';
    } else if ((!isFemale && chadsTotal >= 2) || (isFemale && chadsTotal >= 3)) {
      chadsRisk = 'Élevé (Indication formelle d\'anticoagulation)';
      chadsReco = 'Anticoagulation orale au long cours fortement recommandée : AOD (Apixaban, Rivaroxaban, Dabigatran) ou AVK (Classe I, Niveau A)';
      chadsColor = '#ef4444';
    }

    // 2. HAS-BLED
    let hasBledTotal = 0;
    Object.values(hasBledState).forEach(val => { if (val) hasBledTotal += 1; });
    let hasBledRisk = hasBledTotal >= 3 ? 'Risque Hémorragique Élevé (Score ≥ 3)' : 'Risque Hémorragique Faible à Modéré';
    let hasBledColor = hasBledTotal >= 3 ? '#ef4444' : '#10b981';
    let hasBledReco = hasBledTotal >= 3
      ? 'Surveillance rapprochée requise, corriger les facteurs de risque hémorragiques modifiables (PA, INR labile, alcool, AINS).'
      : 'Prise en charge standard sous anticoagulants.';

    // 3. Cockcroft-Gault
    const p = parseFloat(cockcroftState.poids) || 70;
    const a = parseFloat(cockcroftState.age) || 55;
    const creat = parseFloat(cockcroftState.creatinine) || 90; // µmol/L
    let clcr = 0;
    if (creat > 0) {
      // Formule en µmol/L : [(140 - âge) * Poids (kg) * k] / Créatinine (µmol/L)
      // k = 1.23 pour homme, 1.04 pour femme
      const k = cockcroftState.sexe === 'F' ? 1.04 : 1.23;
      clcr = Math.round(((140 - a) * p * k) / creat);
    }
    let stadeMRC = 'Fonction rénale normale (Clairance ≥ 90 ml/min)';
    let stadeColor = '#10b981';
    if (clcr < 15) {
      stadeMRC = 'Stade 5 : Insuffisance rénale terminale (< 15 ml/min)';
      stadeColor = '#ef4444';
    } else if (clcr < 30) {
      stadeMRC = 'Stade 4 : Insuffisance rénale sévère (15-29 ml/min) - Adaptation posologique urgente';
      stadeColor = '#ef4444';
    } else if (clcr < 60) {
      stadeMRC = 'Stade 3 : Insuffisance rénale modérée (30-59 ml/min) - Adapter doses (Metformine, AOD)';
      stadeColor = '#f59e0b';
    } else if (clcr < 90) {
      stadeMRC = 'Stade 2 : Baisse légère de la filtration (60-89 ml/min)';
      stadeColor = '#38bdf8';
    }

    // 4. Wells EP
    let wellsTotal = 0;
    if (wellsState.signes_tvp) wellsTotal += 3;
    if (wellsState.ep_probable) wellsTotal += 3;
    if (wellsState.fc_100) wellsTotal += 1.5;
    if (wellsState.immobilisation) wellsTotal += 1.5;
    if (wellsState.atcd_mtev) wellsTotal += 1.5;
    if (wellsState.hemoptysie) wellsTotal += 1;
    if (wellsState.cancer) wellsTotal += 1;

    let wellsCat = 'Probabilité clinique faible (Score < 2)';
    let wellsReco = 'Dosage des D-dimères en première intention (Haute valeur prédictive négative)';
    let wellsColor = '#10b981';
    if (wellsTotal > 6) {
      wellsCat = 'Probabilité clinique forte (Score > 6)';
      wellsReco = 'Angioscanner thoracique en urgence sans attendre les D-dimères';
      wellsColor = '#ef4444';
    } else if (wellsTotal >= 2) {
      wellsCat = 'Probabilité clinique intermédiaire (Score 2 - 6)';
      wellsReco = 'Dosage des D-dimères ou Angioscanner selon le contexte';
      wellsColor = '#f59e0b';
    }

    // 5. FINDRISC
    let findriscTotal = 0;
    Object.values(findriscState).forEach(val => { findriscTotal += Number(val || 0); });
    let findriscRisk = 'Risque très faible (< 1%)';
    let findriscColor = '#10b981';
    if (findriscTotal >= 20) {
      findriscRisk = 'Risque Très Élevé (1 personne sur 2 développera un diabète)';
      findriscColor = '#ef4444';
    } else if (findriscTotal >= 15) {
      findriscRisk = 'Risque Élevé (33% de probabilité à 10 ans)';
      findriscColor = '#ef4444';
    } else if (findriscTotal >= 12) {
      findriscRisk = 'Risque Modéré (17% de probabilité à 10 ans)';
      findriscColor = '#f59e0b';
    } else if (findriscTotal >= 7) {
      findriscRisk = 'Risque Légèrement Élevé (4% de probabilité)';
      findriscColor = '#38bdf8';
    }

    // 6. IMC
    const tailleM = (parseFloat(imcState.taille) || 170) / 100;
    const poidsKg = parseFloat(imcState.poids) || 70;
    const imc = tailleM > 0 ? Math.round((poidsKg / (tailleM * tailleM)) * 10) / 10 : 0;
    // Surface corporelle formule Mosteller : racine(poids * taille / 3600)
    const bsa = Math.round(Math.sqrt((poidsKg * (parseFloat(imcState.taille) || 170)) / 3600) * 100) / 100;

    let imcClass = 'Poids normal (IMC 18.5 - 24.9)';
    let imcColor = '#10b981';
    if (imc < 18.5) {
      imcClass = 'Insuffisance pondérale / Maigreur (IMC < 18.5)';
      imcColor = '#38bdf8';
    } else if (imc >= 40) {
      imcClass = 'Obésité morbide / Classe III (IMC ≥ 40)';
      imcColor = '#ef4444';
    } else if (imc >= 35) {
      imcClass = 'Obésité sévère / Classe II (IMC 35 - 39.9)';
      imcColor = '#ef4444';
    } else if (imc >= 30) {
      imcClass = 'Obésité modérée / Classe I (IMC 30 - 34.9)';
      imcColor = '#f59e0b';
    } else if (imc >= 25) {
      imcClass = 'Surpoids (IMC 25 - 29.9)';
      imcColor = '#f59e0b';
    }

    return {
      chadsTotal, chadsRisk, chadsReco, chadsColor,
      hasBledTotal, hasBledRisk, hasBledReco, hasBledColor,
      clcr, stadeMRC, stadeColor,
      wellsTotal, wellsCat, wellsReco, wellsColor,
      findriscTotal, findriscRisk, findriscColor,
      imc, bsa, imcClass, imcColor
    };
  }, [chadsState, hasBledState, cockcroftState, wellsState, findriscState, imcState]);

  const handleCopyScoreToClipboard = (scoreName, summaryText) => {
    navigator.clipboard.writeText(summaryText);
    onNotify(`Score ${scoreName} copié pour la consultation`);
  };

  const handleSaveScore = (scoreName, value, interp) => {
    saveScoreRecord({
      patientId: patient?.id || null,
      patientName: patient ? `${patient.nom} ${patient.prenom}` : 'Anonyme',
      score: scoreName,
      valeur: value,
      interpretation: interp
    });
    onNotify(`Score ${scoreName} enregistré dans l'historique`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* En-tête du module Scores */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '18px 22px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#f8fafc', fontWeight: 700 }}>
              DocPocket Scores - Calculateurs Médicaux & Aide à la Décision
            </h2>
            <span style={{
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '6px',
              fontWeight: 600
            }}>
              Scores Cliniques Validiés
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
            Calculs automatisés pré-remplis pour : <strong style={{ color: '#fff' }}>{patient ? `${patient.nom} ${patient.prenom} (${patientAge} ans)` : 'Sélectionnez un patient'}</strong>
          </div>
        </div>
      </div>

      {/* Barre de sélection du score à calculer */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        background: '#131d36',
        padding: '12px',
        borderRadius: '10px',
        border: '1px solid rgba(255,255,255,0.05)'
      }}>
        {[
          { id: 'chads_vasc', icon: '🫀', title: 'CHA₂DS₂-VASc (AVC & FA)' },
          { id: 'has_bled', icon: '🩸', title: 'HAS-BLED (Saignement)' },
          { id: 'cockcroft', icon: '🧪', title: 'Clairance Cockcroft / DFG' },
          { id: 'wells_ep', icon: '🫁', title: 'Wells (Embolie Pulmonaire)' },
          { id: 'findrisc', icon: '🩺', title: 'FINDRISC (Diabète T2)' },
          { id: 'imc', icon: '⚖️', title: 'IMC & Surface Corporelle' }
        ].map(s => (
          <button
            key={s.id}
            onClick={() => setSelectedScore(s.id)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: 'none',
              background: selectedScore === s.id ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'rgba(255,255,255,0.06)',
              color: selectedScore === s.id ? '#fff' : '#94a3b8',
              fontWeight: selectedScore === s.id ? 700 : 500,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: selectedScore === s.id ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
            }}
          >
            <span>{s.icon}</span>
            <span>{s.title}</span>
          </button>
        ))}
      </div>

      {/* Contenu dynamique du score sélectionné */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '24px',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        {/* 1. SCORE CHA2DS2-VASc */}
        {selectedScore === 'chads_vasc' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Score CHA₂DS₂-VASc (Fibrillation Atriale & Risque Thromboembolique)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Évalue le risque annuel d'AVC ischémique chez les patients en ACFA selon les recommandations ESC.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('CHA2DS2-VASc', `Score CHA2DS2-VASc = ${scoreResults.chadsTotal} (${scoreResults.chadsRisk}). Recommandation : ${scoreResults.chadsReco}`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('CHA2DS2-VASc', scoreResults.chadsTotal, scoreResults.chadsRisk)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            {/* Checklist des critères */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
              {[
                { key: 'c', label: 'C - Insuffisance cardiaque congestive (FEVG ≤ 40%) (+1 pt)' },
                { key: 'h', label: 'H - Hypertension artérielle traitée ou non (+1 pt)' },
                { key: 'a2', label: 'A₂ - Âge ≥ 75 ans (+2 pts)' },
                { key: 'd', label: 'D - Diabète sucré (+1 pt)' },
                { key: 's2', label: 'S₂ - Antécédent d\'AVC, AIT ou embolie systémique (+2 pts)' },
                { key: 'v', label: 'V - Maladie vasculaire (Infarctus, AOMI, plaques aortiques) (+1 pt)' },
                { key: 'a', label: 'A - Âge entre 65 et 74 ans (+1 pt)' },
                { key: 'sc', label: 'Sc - Sexe Féminin (+1 pt)' }
              ].map(item => (
                <label
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: chadsState[item.key] ? 'rgba(56, 189, 248, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                    border: chadsState[item.key] ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.05)',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={chadsState[item.key]}
                    onChange={(e) => setChadsState({ ...chadsState, [item.key]: e.target.checked })}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            {/* Résultat & Recommandation */}
            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.chadsColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: 800, color: scoreResults.chadsColor }}>
                  {scoreResults.chadsTotal} / 9
                </span>
                <span style={{ fontSize: '1.1rem', fontWeight: 700, color: scoreResults.chadsColor }}>
                  Risque Thromboembolique : {scoreResults.chadsRisk}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                <strong>Recommandation Thérapeutique (ESC) : </strong>{scoreResults.chadsReco}
              </div>
            </div>
          </div>
        )}

        {/* 2. SCORE HAS-BLED */}
        {selectedScore === 'has_bled' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Score HAS-BLED (Risque Hémorragique sous Anticoagulant)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Identifie les patients sous anticoagulants nécessitant une surveillance attentive.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('HAS-BLED', `Score HAS-BLED = ${scoreResults.hasBledTotal} (${scoreResults.hasBledRisk}). ${scoreResults.hasBledReco}`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('HAS-BLED', scoreResults.hasBledTotal, scoreResults.hasBledRisk)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
              {[
                { key: 'h', label: 'H - Hypertension artérielle non contrôlée (PAS > 160) (+1)' },
                { key: 'a_renale', label: 'A - Atteinte rénale (Dialyse, transplantation, Cr > 200 µmol) (+1)' },
                { key: 'a_hepatique', label: 'A - Atteinte hépatique (Cirrhose ou Bilirubine > 2x) (+1)' },
                { key: 's', label: 'S - Antécédent d\'AVC (Stroke) (+1)' },
                { key: 'b', label: 'B - Saignement majeur ou prédisposition hémorragique (+1)' },
                { key: 'l', label: 'L - Labile INR (Temps dans la cible thérapeutique < 60%) (+1)' },
                { key: 'e', label: 'E - Âge > 65 ans (Elderly) (+1)' },
                { key: 'd_medicaments', label: 'D - Médicaments prédisposant (Antiagrégants, AINS) (+1)' },
                { key: 'd_alcool', label: 'D - Consommation d\'alcool excessive (≥ 8 verres/sem) (+1)' }
              ].map(item => (
                <label
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: hasBledState[item.key] ? 'rgba(239, 68, 68, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                    border: hasBledState[item.key] ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.05)',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={hasBledState[item.key]}
                    onChange={(e) => setHasBledState({ ...hasBledState, [item.key]: e.target.checked })}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.hasBledColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: 800, color: scoreResults.hasBledColor }}>
                  {scoreResults.hasBledTotal} / 9
                </span>
                <span style={{ fontSize: '1.1rem', fontWeight: 700, color: scoreResults.hasBledColor }}>
                  {scoreResults.hasBledRisk}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                {scoreResults.hasBledReco}
              </div>
            </div>
          </div>
        )}

        {/* 3. CLAIRANCE COCKCROFT-GAULT */}
        {selectedScore === 'cockcroft' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Calculateur de Clairance Rénale (Cockcroft-Gault & DFG)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Essentiel pour l'adaptation posologique des médicaments à élimination rénale (Metformine, AOD, Antibiotiques).
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('Clairance Rénale', `Clairance Cockcroft-Gault = ${scoreResults.clcr} ml/min (${scoreResults.stadeMRC})`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('Clairance Cockcroft', `${scoreResults.clcr} ml/min`, scoreResults.stadeMRC)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Sexe :</label>
                <select
                  value={cockcroftState.sexe}
                  onChange={(e) => setCockcroftState({ ...cockcroftState, sexe: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                >
                  <option value="M">Homme (Facteur k = 1.23)</option>
                  <option value="F">Femme (Facteur k = 1.04)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Âge (ans) :</label>
                <input
                  type="number"
                  value={cockcroftState.age}
                  onChange={(e) => setCockcroftState({ ...cockcroftState, age: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Poids Réel (kg) :</label>
                <input
                  type="number"
                  value={cockcroftState.poids}
                  onChange={(e) => setCockcroftState({ ...cockcroftState, poids: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Créatininémie (µmol/L) :</label>
                <input
                  type="number"
                  value={cockcroftState.creatinine}
                  onChange={(e) => setCockcroftState({ ...cockcroftState, creatinine: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontWeight: 700 }}
                />
              </div>
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.stadeColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: scoreResults.stadeColor }}>
                  {scoreResults.clcr} <span style={{ fontSize: '1rem', fontWeight: 500 }}>ml/min</span>
                </span>
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: scoreResults.stadeColor }}>
                  {scoreResults.stadeMRC}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 4. SCORE WELLS EP */}
        {selectedScore === 'wells_ep' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Score de Wells (Embolie Pulmonaire)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Stratifie la probabilité clinique pré-test d'embolie pulmonaire pour guider la stratégie diagnostique.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('Wells EP', `Score Wells EP = ${scoreResults.wellsTotal} (${scoreResults.wellsCat}). Conduite : ${scoreResults.wellsReco}`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('Wells EP', scoreResults.wellsTotal, scoreResults.wellsCat)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
              {[
                { key: 'signes_tvp', label: 'Signes cliniques de TVP (œdème unilatéral, douleur mollet) (+3 pts)' },
                { key: 'ep_probable', label: 'Diagnostic alternatif moins probable que l\'EP (+3 pts)' },
                { key: 'fc_100', label: 'Fréquence cardiaque > 100 bpm (+1.5 pt)' },
                { key: 'immobilisation', label: 'Immobilisation récente (≥ 3 j) ou chirurgie (< 4 sem) (+1.5 pt)' },
                { key: 'atcd_mtev', label: 'Antécédent personnel de TVP ou d\'EP (+1.5 pt)' },
                { key: 'hemoptysie', label: 'Hémoptysie (+1 pt)' },
                { key: 'cancer', label: 'Cancer actif ou traité dans les 6 derniers mois (+1 pt)' }
              ].map(item => (
                <label
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: wellsState[item.key] ? 'rgba(239, 68, 68, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                    border: wellsState[item.key] ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.05)',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={wellsState[item.key]}
                    onChange={(e) => setWellsState({ ...wellsState, [item.key]: e.target.checked })}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.wellsColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: 800, color: scoreResults.wellsColor }}>
                  {scoreResults.wellsTotal} pts
                </span>
                <span style={{ fontSize: '1.1rem', fontWeight: 700, color: scoreResults.wellsColor }}>
                  {scoreResults.wellsCat}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
                <strong>Stratégie Diagnostique Recommandée : </strong>{scoreResults.wellsReco}
              </div>
            </div>
          </div>
        )}

        {/* 5. FINDRISC */}
        {selectedScore === 'findrisc' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Score FINDRISC (Dépistage du Risque de Diabète de Type 2 à 10 ans)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Outil validé par l'OMS et l'IDF pour repérer les sujets à haut risque de diabète méconnu ou futur.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('FINDRISC', `Score FINDRISC = ${scoreResults.findriscTotal} pts (${scoreResults.findriscRisk})`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('FINDRISC', `${scoreResults.findriscTotal} pts`, scoreResults.findriscRisk)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Tranche d'Âge :</label>
                <select
                  value={findriscState.agePoints}
                  onChange={(e) => setFindriscState({ ...findriscState, agePoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Moins de 45 ans (0 pt)</option>
                  <option value={2}>45 à 54 ans (2 pts)</option>
                  <option value={3}>55 à 64 ans (3 pts)</option>
                  <option value={4}>Plus de 64 ans (4 pts)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Activité physique ≥ 30 min/j :</label>
                <select
                  value={findriscState.activitePoints}
                  onChange={(e) => setFindriscState({ ...findriscState, activitePoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Oui (0 pt)</option>
                  <option value={2}>Non (2 pts)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Consommation Quotidienne Légumes/Fruits :</label>
                <select
                  value={findriscState.legumesPoints}
                  onChange={(e) => setFindriscState({ ...findriscState, legumesPoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Tous les jours (0 pt)</option>
                  <option value={1}>Pas tous les jours (1 pt)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Traitement Antihypertenseur :</label>
                <select
                  value={findriscState.htaPoints}
                  onChange={(e) => setFindriscState({ ...findriscState, htaPoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Non (0 pt)</option>
                  <option value={2}>Oui, régulièrement (2 pts)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Antécédent d'Hyperglycémie passée :</label>
                <select
                  value={findriscState.glycemiePoints}
                  onChange={(e) => setFindriscState({ ...findriscState, glycemiePoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Non (0 pt)</option>
                  <option value={5}>Oui (Grossesse ou bilan) (5 pts)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Antécédents Familiaux de Diabète :</label>
                <select
                  value={findriscState.famillePoints}
                  onChange={(e) => setFindriscState({ ...findriscState, famillePoints: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                >
                  <option value={0}>Aucun (0 pt)</option>
                  <option value={3}>Famille 2e degré (grands-parents, oncles) (3 pts)</option>
                  <option value={5}>Famille 1er degré (parents, fratrie, enfants) (5 pts)</option>
                </select>
              </div>
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.findriscColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: scoreResults.findriscColor }}>
                  {scoreResults.findriscTotal} pts
                </span>
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: scoreResults.findriscColor }}>
                  {scoreResults.findriscRisk}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 6. IMC & SURFACE CORPORELLE */}
        {selectedScore === 'imc' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                  Calculateur d'IMC (Indice de Masse Corporelle) & Surface Corporelle
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  Classification OMS et formule de Mosteller pour l'indexation thérapeutique.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleCopyScoreToClipboard('IMC', `IMC = ${scoreResults.imc} kg/m² (${scoreResults.imcClass}) • Surface corporelle = ${scoreResults.bsa} m²`)}
                  style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  📋 Copier
                </button>
                <button
                  onClick={() => handleSaveScore('IMC', `${scoreResults.imc} kg/m²`, scoreResults.imcClass)}
                  style={{ padding: '6px 12px', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  💾 Enregistrer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Taille (cm) :
                </label>
                <input
                  type="number"
                  min="50"
                  max="250"
                  value={imcState.taille}
                  onChange={(e) => setImcState({ ...imcState, taille: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.95rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Poids (kg) :
                </label>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={imcState.poids}
                  onChange={(e) => setImcState({ ...imcState, poids: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#38bdf8', fontSize: '0.95rem', fontWeight: 700 }}
                />
              </div>
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '10px',
              padding: '18px',
              borderLeft: `5px solid ${scoreResults.imcColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ fontSize: '2.2rem', fontWeight: 800, color: scoreResults.imcColor }}>
                  {scoreResults.imc} <span style={{ fontSize: '1rem', fontWeight: 500 }}>kg/m²</span>
                </span>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: scoreResults.imcColor }}>
                    {scoreResults.imcClass}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginTop: '2px' }}>
                    Surface corporelle (Mosteller) : <strong>{scoreResults.bsa} m²</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DocPocketScoresModule;
