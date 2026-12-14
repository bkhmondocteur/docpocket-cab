import React, { useState, useEffect, useMemo } from 'react';
import { getAddictoHistory, saveAddictoRecord, deleteAddictoRecord } from '../../services/toolsStorage';

// ============================================================================
// 5. MODULE DOCPOCKET ADDICTO (SCORES D'ADDICTIONS & ÉVALUATIONS CLINIQUES)
// ============================================================================
function DocPocketAddictoModule({ patient, onNotify }) {
  const [activeTest, setActiveTest] = useState('fagerstrom'); // 'fagerstrom' | 'audit' | 'deta' | 'cast' | 'prochaska'
  const [history, setHistory] = useState(() => getAddictoHistory(patient?.id));

  useEffect(() => {
    setHistory(getAddictoHistory(patient?.id));
  }, [patient]);

  // 1. FAGERSTRÖM (Tabac)
  const FAGERSTROM_QUESTIONS = [
    {
      q: "1. Combien de temps après votre réveil fumez-vous votre première cigarette ?",
      options: [
        { label: "Dans les 5 minutes", points: 3 },
        { label: "De 6 à 30 minutes", points: 2 },
        { label: "De 31 à 60 minutes", points: 1 },
        { label: "Après 60 minutes", points: 0 }
      ]
    },
    {
      q: "2. Trouvez-vous difficile de ne pas fumer dans les endroits où c'est interdit ?",
      options: [
        { label: "Oui", points: 1 },
        { label: "Non", points: 0 }
      ]
    },
    {
      q: "3. À quelle cigarette de la journée vous serait-il le plus difficile de renoncer ?",
      options: [
        { label: "La première du matin", points: 1 },
        { label: "N'importe quelle autre", points: 0 }
      ]
    },
    {
      q: "4. Combien de cigarettes fumez-vous par jour en moyenne ?",
      options: [
        { label: "10 ou moins", points: 0 },
        { label: "11 à 20 cigarettes", points: 1 },
        { label: "21 à 30 cigarettes", points: 2 },
        { label: "31 cigarettes ou plus", points: 3 }
      ]
    },
    {
      q: "5. Fumez-vous à un rythme plus soutenu le matin que l'après-midi ?",
      options: [
        { label: "Oui", points: 1 },
        { label: "Non", points: 0 }
      ]
    },
    {
      q: "6. Fumez-vous lorsque vous êtes malade et alité(e) presque toute la journée ?",
      options: [
        { label: "Oui", points: 1 },
        { label: "Non", points: 0 }
      ]
    }
  ];

  const [fagerstromAnswers, setFagerstromAnswers] = useState([2, 1, 1, 1, 1, 0]);

  const fagerstromScore = useMemo(() => {
    return fagerstromAnswers.reduce((sum, val) => sum + val, 0);
  }, [fagerstromAnswers]);

  const fagerstromResult = useMemo(() => {
    let niveau = 'Dépendance faible';
    let couleur = '#34d399';
    let reco = 'Accompagnement comportemental, TNS oraux à la demande selon besoin.';
    if (fagerstromScore >= 7) {
      niveau = 'Dépendance forte à très forte';
      couleur = '#ef4444';
      reco = 'Indication formelle d\'un traitement de substitution nicotinique combiné (Patch transdermique 21 mg/24h + forme orale rapide gommes/pastilles). Suivi médical rapproché.';
    } else if (fagerstromScore >= 5) {
      niveau = 'Dépendance moyenne';
      couleur = '#f59e0b';
      reco = 'Substituts nicotiniques recommandés (Patch 14 ou 21 mg/24h selon la consommation).';
    } else if (fagerstromScore <= 2) {
      niveau = 'Pas ou très peu de dépendance physique';
      couleur = '#38bdf8';
      reco = 'Dépendance comportementale prédominante. Soutien psychologique et conseils de modification des habitudes.';
    }
    return { score: fagerstromScore, niveau, couleur, reco };
  }, [fagerstromScore]);

  // 2. AUDIT (Alcool OMS)
  const AUDIT_QUESTIONS = [
    {
      q: "1. À quelle fréquence vous arrive-t-il de consommer des boissons alcoolisées ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "1 fois par mois ou moins", points: 1 },
        { label: "2 à 4 fois par mois", points: 2 },
        { label: "2 à 3 fois par semaine", points: 3 },
        { label: "4 fois ou plus par semaine", points: 4 }
      ]
    },
    {
      q: "2. Combien de verres standard buvez-vous un jour typique où vous consommez de l'alcool ?",
      options: [
        { label: "1 ou 2 verres", points: 0 },
        { label: "3 ou 4 verres", points: 1 },
        { label: "5 ou 6 verres", points: 2 },
        { label: "7 à 9 verres", points: 3 },
        { label: "10 verres ou plus", points: 4 }
      ]
    },
    {
      q: "3. À quelle fréquence buvez-vous six verres ou plus en une même occasion (Binge drinking) ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "4. Au cours de l'année écoulée, avez-vous constaté que vous n'étiez plus capable de vous arrêter de boire ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "5. Avez-vous manqué à vos obligations habituelles à cause de votre consommation d'alcool ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "6. Avez-vous eu besoin d'un verre le matin à jeun pour vous remettre en route après avoir bu ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "7. Avez-vous eu un sentiment de culpabilité ou de remords après avoir bu ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "8. Avez-vous été incapable de vous rappeler ce qui s'était passé la nuit précédente ?",
      options: [
        { label: "Jamais", points: 0 },
        { label: "Moins d'une fois par mois", points: 1 },
        { label: "Une fois par mois", points: 2 },
        { label: "Une fois par semaine", points: 3 },
        { label: "Chaque jour ou presque", points: 4 }
      ]
    },
    {
      q: "9. Vous êtes-vous blessé(e) ou quelqu'un a-t-il été blessé parce que vous aviez bu ?",
      options: [
        { label: "Non", points: 0 },
        { label: "Oui, mais pas au cours de l'année", points: 2 },
        { label: "Oui, au cours de l'année écoulée", points: 4 }
      ]
    },
    {
      q: "10. Un proche ou un médecin s'est-il inquiété de votre consommation et vous a-t-il conseillé de réduire ?",
      options: [
        { label: "Non", points: 0 },
        { label: "Oui, mais pas au cours de l'année", points: 2 },
        { label: "Oui, au cours de l'année écoulée", points: 4 }
      ]
    }
  ];

  const [auditAnswers, setAuditAnswers] = useState([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);

  const auditScore = useMemo(() => {
    return auditAnswers.reduce((sum, val) => sum + val, 0);
  }, [auditAnswers]);

  const auditCScore = useMemo(() => {
    return (auditAnswers[0] || 0) + (auditAnswers[1] || 0) + (auditAnswers[2] || 0);
  }, [auditAnswers]);

  const auditResult = useMemo(() => {
    let niveau = 'Consommation à faible risque';
    let couleur = '#34d399';
    let reco = 'Poursuivre les recommandations OMS (maximum 2 verres standard par jour, et pas tous les jours).';
    if (auditScore >= 13) {
      niveau = 'Dépendance alcoolique probable (Usage très nocif)';
      couleur = '#ef4444';
      reco = 'Évaluation addictologique approfondie requise. Proposer un bilan biologique hépatique (Gamma-GT, VGM, Transaminases) et envisager un sevrage médicalisé accompagné.';
    } else if (auditScore >= 7) {
      niveau = 'Consommation à risque / Usage nocif';
      couleur = '#f59e0b';
      reco = 'Intervention brève recommandée. Définir des objectifs de réduction concertés et proposer un carnet de suivi.';
    }
    return { score: auditScore, auditC: auditCScore, niveau, couleur, reco };
  }, [auditScore, auditCScore]);

  // 3. DETA / CAGE (Alcool rapide 4 questions)
  const [detaState, setDetaState] = useState({
    d: false, // Diminuer
    e: false, // Entourage
    t: false, // Trop
    a: false  // Alcool au réveil
  });

  const detaScore = useMemo(() => {
    let count = 0;
    if (detaState.d) count++;
    if (detaState.e) count++;
    if (detaState.t) count++;
    if (detaState.a) count++;
    return count;
  }, [detaState]);

  const detaResult = useMemo(() => {
    const isRisque = detaScore >= 2;
    return {
      score: detaScore,
      niveau: isRisque ? 'Risque très élevé de dépendance alcoolique (Score ≥ 2)' : 'Score normal (Risque faible)',
      couleur: isRisque ? '#ef4444' : '#34d399',
      reco: isRisque
        ? 'Deux réponses positives ou plus orientent fortement vers une dépendance avérée à l\'alcool. Bilan et entretien clinique recommandés.'
        : 'Aucune anomalie flagrante au dépistage rapide.'
    };
  }, [detaScore]);

  // 4. CAST (Cannabis Abuse Screening Test)
  const [castState, setCastState] = useState([false, false, false, false, false, false]);
  const castScore = useMemo(() => {
    return castState.filter(Boolean).length;
  }, [castState]);

  const castResult = useMemo(() => {
    let niveau = 'Usage à faible risque';
    let couleur = '#34d399';
    let reco = 'Information et prévention des risques.';
    if (castScore >= 4) {
      niveau = 'Usage à haut risque / Dépendance probable au cannabis';
      couleur = '#ef4444';
      reco = 'Prise en charge addictologique spécifique recommandée. Évaluation de l\'impact cognitif, social et professionnel.';
    } else if (castScore >= 2) {
      niveau = 'Usage à risque modéré';
      couleur = '#f59e0b';
      reco = 'Conseils de réduction et repérage précoce des situations à risque.';
    }
    return { score: castScore, niveau, couleur, reco };
  }, [castScore]);

  // 5. STADES DE PROCHASKA & DICLEMENTE
  const [stadeProchaska, setStadeProchaska] = useState('CONTEMPLATION');
  const [balanceAvantages, setBalanceAvantages] = useState('Détente, gestion du stress, habitude sociale');
  const [balanceInconvenients, setBalanceInconvenients] = useState('Coût financier, toux matinale, souffle court, risque cardiovasculaire');

  const STADES_PROCHASKA = [
    {
      id: 'PRE_CONTEMPLATION',
      titre: '1. Pré-contemplation (Déni)',
      desc: 'Pas d\'intention d\'arrêter dans les 6 prochains mois. Ne perçoit pas le problème.',
      couleur: '#64748b',
      conseil: 'Éviter la confrontation. Informer sans juger, susciter le doute bienveillant.'
    },
    {
      id: 'CONTEMPLATION',
      titre: '2. Contemplation (Ambivalence)',
      desc: 'Envisage un arrêt dans les 6 mois mais hésite. Pèse le pour et le contre.',
      couleur: '#f59e0b',
      conseil: 'Explorer l\'ambivalence avec la balance décisionnelle. Renforcer le sentiment d\'efficacité personnelle.'
    },
    {
      id: 'PREPARATION',
      titre: '3. Préparation',
      desc: 'Décision prise ! Prêt à tenter l\'arrêt dans les 30 jours à venir.',
      couleur: '#38bdf8',
      conseil: 'Fixer ensemble une date d\'arrêt. Prescrire les traitements de substitution et préparer les stratégies d\'évitement.'
    },
    {
      id: 'ACTION',
      titre: '4. Action',
      desc: 'Arrêt ou changement effectif en cours depuis moins de 6 mois.',
      couleur: '#10b981',
      conseil: 'Valoriser les progrès et les bénéfices immédiats. Prévenir les situations à haut risque de rechute (HALT).'
    },
    {
      id: 'MAINTIEN',
      titre: '5. Maintien & Consolidation',
      desc: 'Abstinence stable depuis plus de 6 mois. Consolidation des nouvelles habitudes.',
      couleur: '#0284c7',
      conseil: 'Soutien au long cours. Rassurer sur le fait qu\'un faux pas n\'est pas un échec définitif.'
    }
  ];

  const currentStadeObj = STADES_PROCHASKA.find(s => s.id === stadeProchaska) || STADES_PROCHASKA[1];

  // Actions
  const handleCopyAddictoSummary = (title, summary) => {
    navigator.clipboard.writeText(summary);
    onNotify(`Synthèse ${title} copiée dans le presse-papier`);
  };

  const handleSaveAddictoTest = (testType, scoreVal, resultText) => {
    saveAddictoRecord({
      patientId: patient?.id || null,
      patientName: patient ? `${patient.nom} ${patient.prenom}` : 'Anonyme',
      testType,
      score: scoreVal,
      resultat: resultText,
      stadeProchaska: stadeProchaska
    });
    setHistory(getAddictoHistory(patient?.id));
    onNotify(`Évaluation ${testType} enregistrée dans le dossier du patient`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* En-Tête du Module Addicto */}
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
              DocPocket Addicto - Scores d'Addictions & Psychométrie
            </h2>
            <span style={{
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '6px',
              fontWeight: 600
            }}>
              Tabacologie • Alcoologie • Substances
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
            Patient(e) évalué(e) : <strong style={{ color: '#fff' }}>{patient ? `${patient.nom} ${patient.prenom}` : 'Sélectionnez un patient'}</strong>
            {patient && ` • Âge : ${patient.age || '55'} ans`}
          </div>
        </div>
      </div>

      {/* Barre de sélection de l'échelle addictologique */}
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
          { id: 'fagerstrom', icon: '🚬', label: 'Fagerström (Tabac & Nicotine)' },
          { id: 'audit', icon: '🍷', label: 'AUDIT & AUDIT-C (Alcool OMS)' },
          { id: 'deta', icon: '🍺', label: 'Test DETA / CAGE (Alcool rapide)' },
          { id: 'cast', icon: '🌿', label: 'Score CAST (Cannabis)' },
          { id: 'prochaska', icon: '🔄', label: 'Stades de Prochaska & Motivation' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTest(t.id)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTest === t.id ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' : 'rgba(255,255,255,0.06)',
              color: activeTest === t.id ? '#fff' : '#94a3b8',
              fontWeight: activeTest === t.id ? 700 : 500,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeTest === t.id ? '0 2px 8px rgba(5, 150, 105, 0.4)' : 'none'
            }}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* 1. TEST DE FAGERSTRÖM */}
      {activeTest === 'fagerstrom' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                Test de Fagerström (Dépendance Physique à la Nicotine)
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Échelle de référence internationale (OMS) pour doser l'aide pharmacologique au sevrage tabagique.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopyAddictoSummary('Fagerström', `Test de Fagerström = ${fagerstromResult.score}/10 (${fagerstromResult.niveau}). Conduite : ${fagerstromResult.reco}`)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                📋 Copier
              </button>
              <button
                onClick={() => handleSaveAddictoTest('Test de Fagerström', `${fagerstromResult.score}/10`, fagerstromResult.niveau)}
                style={{ padding: '6px 12px', background: '#059669', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                💾 Enregistrer
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {FAGERSTROM_QUESTIONS.map((qObj, idx) => (
              <div key={idx} style={{ background: '#0f172a', padding: '14px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#f8fafc', marginBottom: '10px' }}>
                  {qObj.q}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {qObj.options.map((opt, oIdx) => {
                    const isSelected = fagerstromAnswers[idx] === opt.points;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          const updated = [...fagerstromAnswers];
                          updated[idx] = opt.points;
                          setFagerstromAnswers(updated);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: isSelected ? '1.5px solid #38bdf8' : '1px solid #334155',
                          background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.03)',
                          color: isSelected ? '#38bdf8' : '#94a3b8',
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label} ({opt.points} pt{opt.points > 1 ? 's' : ''})
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Résultat Fagerström */}
          <div style={{
            background: '#0f172a',
            borderRadius: '10px',
            padding: '18px',
            borderLeft: `5px solid ${fagerstromResult.couleur}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 800, color: fagerstromResult.couleur }}>
                {fagerstromResult.score} <span style={{ fontSize: '1rem', fontWeight: 500 }}>/ 10</span>
              </span>
              <span style={{ fontSize: '1.1rem', fontWeight: 700, color: fagerstromResult.couleur }}>
                {fagerstromResult.niveau}
              </span>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              <strong>Recommandation Thérapeutique : </strong>{fagerstromResult.reco}
            </div>
          </div>
        </div>
      )}

      {/* 2. SCORE AUDIT (Alcool OMS) */}
      {activeTest === 'audit' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                Score AUDIT (Alcohol Use Disorders Identification Test - OMS)
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Dépistage de l'usage problématique d'alcool et de la dépendance (Score AUDIT-C calculé sur les 3 premières questions).
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopyAddictoSummary('AUDIT Alcool', `Score AUDIT = ${auditResult.score}/40 (AUDIT-C = ${auditResult.auditC}/12). Niveau : ${auditResult.niveau}. Conduite : ${auditResult.reco}`)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                📋 Copier
              </button>
              <button
                onClick={() => handleSaveAddictoTest('Score AUDIT Alcool', `${auditResult.score}/40`, auditResult.niveau)}
                style={{ padding: '6px 12px', background: '#059669', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                💾 Enregistrer
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {AUDIT_QUESTIONS.map((qObj, idx) => (
              <div key={idx} style={{ background: '#0f172a', padding: '14px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#f8fafc', marginBottom: '10px' }}>
                  {qObj.q} {idx < 3 && <span style={{ color: '#38bdf8', fontSize: '0.72rem' }}>(Item AUDIT-C)</span>}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {qObj.options.map((opt, oIdx) => {
                    const isSelected = auditAnswers[idx] === opt.points;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          const updated = [...auditAnswers];
                          updated[idx] = opt.points;
                          setAuditAnswers(updated);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: isSelected ? '1.5px solid #10b981' : '1px solid #334155',
                          background: isSelected ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.03)',
                          color: isSelected ? '#34d399' : '#94a3b8',
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label} ({opt.points} pt{opt.points > 1 ? 's' : ''})
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Résultat AUDIT */}
          <div style={{
            background: '#0f172a',
            borderRadius: '10px',
            padding: '18px',
            borderLeft: `5px solid ${auditResult.couleur}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 800, color: auditResult.couleur }}>
                {auditResult.score} <span style={{ fontSize: '1rem', fontWeight: 500 }}>/ 40</span>
              </span>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: auditResult.couleur }}>
                  {auditResult.niveau}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '2px' }}>
                  Score AUDIT-C (3 premières questions) : <strong>{auditResult.auditC} / 12</strong> (Seuil risque : ≥ 4 chez l'homme, ≥ 3 chez la femme)
                </div>
              </div>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5, marginTop: '4px' }}>
              <strong>Conduite Clinique : </strong>{auditResult.reco}
            </div>
          </div>
        </div>
      )}

      {/* 3. TEST DETA / CAGE */}
      {activeTest === 'deta' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                Test DETA / CAGE (Dépistage Rapide en 4 Questions)
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Test ultra-rapide en consultation : 2 réponses positives signent un risque très élevé d'alcoolo-dépendance.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopyAddictoSummary('DETA / CAGE', `Test DETA = ${detaResult.score}/4 (${detaResult.niveau}). Conduite : ${detaResult.reco}`)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                📋 Copier
              </button>
              <button
                onClick={() => handleSaveAddictoTest('Test DETA / CAGE', `${detaResult.score}/4`, detaResult.niveau)}
                style={{ padding: '6px 12px', background: '#059669', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                💾 Enregistrer
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {[
              { key: 'd', lettre: 'D', titre: 'Diminuer', text: 'Avez-vous déjà ressenti le besoin de DIMINUER votre consommation de boissons alcoolisées ?' },
              { key: 'e', lettre: 'E', titre: 'Entourage', text: 'Votre ENTOURAGE vous a-t-il déjà fait des remarques ou reproches au sujet de votre consommation ?' },
              { key: 't', lettre: 'T', titre: 'Trop', text: 'Avez-vous déjà eu l\'impression que vous buviez TROP ou ressenti de la culpabilité ?' },
              { key: 'a', lettre: 'A', titre: 'Alcool au réveil', text: 'Avez-vous déjà eu besoin d\'ALCOOL dès le réveil (à jeun) pour vous sentir en forme ?' }
            ].map(item => (
              <label
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '14px',
                  borderRadius: '10px',
                  background: detaState[item.key] ? 'rgba(239, 68, 68, 0.15)' : '#0f172a',
                  border: detaState[item.key] ? '1.5px solid #ef4444' : '1px solid #334155',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={detaState[item.key]}
                  onChange={(e) => setDetaState({ ...detaState, [item.key]: e.target.checked })}
                  style={{ width: '20px', height: '20px', marginTop: '2px', accentColor: '#ef4444' }}
                />
                <div>
                  <div style={{ fontWeight: 700, color: detaState[item.key] ? '#f87171' : '#fff', fontSize: '0.95rem' }}>
                    {item.lettre} — {item.titre}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px', lineHeight: 1.4 }}>
                    {item.text}
                  </div>
                </div>
              </label>
            ))}
          </div>

          <div style={{
            background: '#0f172a',
            borderRadius: '10px',
            padding: '18px',
            borderLeft: `5px solid ${detaResult.couleur}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 800, color: detaResult.couleur }}>
                {detaResult.score} <span style={{ fontSize: '1rem', fontWeight: 500 }}>/ 4</span>
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: detaResult.couleur }}>
                {detaResult.niveau}
              </span>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              {detaResult.reco}
            </div>
          </div>
        </div>
      )}

      {/* 4. SCORE CAST (Cannabis) */}
      {activeTest === 'cast' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                Score CAST (Cannabis Abuse Screening Test)
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Échelle clinique pour repérer les usages problématiques et la dépendance au cannabis.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopyAddictoSummary('Score CAST Cannabis', `Score CAST = ${castResult.score}/6 (${castResult.niveau}). Conduite : ${castResult.reco}`)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                📋 Copier
              </button>
              <button
                onClick={() => handleSaveAddictoTest('Score CAST Cannabis', `${castResult.score}/6`, castResult.niveau)}
                style={{ padding: '6px 12px', background: '#059669', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                💾 Enregistrer
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              "1. Avez-vous déjà fumé du cannabis avant midi ?",
              "2. Avez-vous déjà fumé du cannabis lorsque vous étiez seul(e) ?",
              "3. Avez-vous déjà eu des problèmes de mémoire quand vous fumez du cannabis ?",
              "4. Des proches ou amis vous ont-ils déjà dit que vous devriez réduire ou arrêter ?",
              "5. Avez-vous déjà essayé de réduire ou d'arrêter de fumer du cannabis sans y parvenir ?",
              "6. Avez-vous déjà eu des problèmes à cause de votre consommation (conflits, travail, scolarité, accident) ?"
            ].map((questionText, idx) => (
              <label
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: castState[idx] ? 'rgba(16, 185, 129, 0.15)' : '#0f172a',
                  border: castState[idx] ? '1.5px solid #10b981' : '1px solid #334155',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={castState[idx]}
                  onChange={(e) => {
                    const updated = [...castState];
                    updated[idx] = e.target.checked;
                    setCastState(updated);
                  }}
                  style={{ width: '18px', height: '18px', accentColor: '#10b981' }}
                />
                <span style={{ fontSize: '0.88rem', color: castState[idx] ? '#34d399' : '#f8fafc', fontWeight: castState[idx] ? 600 : 400 }}>
                  {questionText}
                </span>
              </label>
            ))}
          </div>

          <div style={{
            background: '#0f172a',
            borderRadius: '10px',
            padding: '18px',
            borderLeft: `5px solid ${castResult.couleur}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 800, color: castResult.couleur }}>
                {castResult.score} <span style={{ fontSize: '1rem', fontWeight: 500 }}>/ 6</span>
              </span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: castResult.couleur }}>
                {castResult.niveau}
              </span>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              {castResult.reco}
            </div>
          </div>
        </div>
      )}

      {/* 5. STADES DE PROCHASKA & BALANCE MOTIVATIONNELLE */}
      {activeTest === 'prochaska' && (
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#f8fafc' }}>
                Stades de Changement de Prochaska & DiClemente
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Modèle transthéorique évaluant la motivation du patient pour adapter la posture clinique.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopyAddictoSummary('Motivation Prochaska', `Stade de Changement : ${currentStadeObj.titre}. Posture recommandée : ${currentStadeObj.conseil}. Balance : [Avantages perçus: ${balanceAvantages}] / [Inconvénients: ${balanceInconvenients}]`)}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                📋 Copier
              </button>
              <button
                onClick={() => handleSaveAddictoTest('Stade Prochaska & Motivation', currentStadeObj.titre, currentStadeObj.conseil)}
                style={{ padding: '6px 12px', background: '#059669', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                💾 Enregistrer
              </button>
            </div>
          </div>

          {/* Jauge des 5 stades */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
            {STADES_PROCHASKA.map(stade => {
              const isSelected = stadeProchaska === stade.id;
              return (
                <div
                  key={stade.id}
                  onClick={() => setStadeProchaska(stade.id)}
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: isSelected ? 'rgba(56, 189, 248, 0.2)' : '#0f172a',
                    border: isSelected ? '2px solid #38bdf8' : '1px solid #334155',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isSelected ? '#38bdf8' : stade.couleur }}>
                    {stade.titre}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '6px', lineHeight: 1.35 }}>
                    {stade.desc}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recommandation de posture clinique */}
          <div style={{
            background: '#0f172a',
            padding: '16px',
            borderRadius: '10px',
            borderLeft: `5px solid ${currentStadeObj.couleur}`
          }}>
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>
              Posture Thérapeutique Recommandée pour ce Stade :
            </div>
            <div style={{ fontSize: '0.95rem', color: '#f8fafc', fontWeight: 600, marginTop: '4px' }}>
              {currentStadeObj.conseil}
            </div>
          </div>

          {/* Balance décisionnelle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600, marginBottom: '6px' }}>
                ⚖️ Avantages perçus à maintenir la consommation :
              </label>
              <textarea
                rows={3}
                value={balanceAvantages}
                onChange={(e) => setBalanceAvantages(e.target.value)}
                style={{ width: '100%', padding: '10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#f87171', fontWeight: 600, marginBottom: '6px' }}>
                ⚠️ Inconvénients et motivations au changement :
              </label>
              <textarea
                rows={3}
                value={balanceInconvenients}
                onChange={(e) => setBalanceInconvenients(e.target.value)}
                style={{ width: '100%', padding: '10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Historique des Évaluations Addictologiques du Patient */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden'
      }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>
            🕒 Historique des Évaluations Addictologiques ({history.length})
          </h3>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            Patient : {patient ? `${patient.nom} ${patient.prenom}` : 'Non spécifié'}
          </span>
        </div>

        <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
          {history.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
              Aucune évaluation addictologique enregistrée pour ce patient.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#0f172a', color: '#94a3b8' }}>
                  <th style={{ padding: '10px 14px' }}>Date</th>
                  <th style={{ padding: '10px 14px' }}>Test / Échelle</th>
                  <th style={{ padding: '10px 14px' }}>Score</th>
                  <th style={{ padding: '10px 14px' }}>Résultat / Sévérité</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '8px 14px', color: '#94a3b8' }}>
                      {new Date(h.date).toLocaleDateString('fr-FR')} {new Date(h.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '8px 14px', fontWeight: 600, color: '#38bdf8' }}>{h.testType}</td>
                    <td style={{ padding: '8px 14px', fontWeight: 700, color: '#f8fafc' }}>{h.score}</td>
                    <td style={{ padding: '8px 14px', color: '#cbd5e1' }}>{h.resultat}</td>
                    <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                      <button
                        onClick={() => {
                          deleteAddictoRecord(h.id);
                          setHistory(getAddictoHistory(patient?.id));
                          onNotify('Évaluation supprimée');
                        }}
                        style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.85rem' }}
                        title="Supprimer"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocPocketAddictoModule;
