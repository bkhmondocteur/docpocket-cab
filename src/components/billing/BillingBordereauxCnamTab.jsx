import React, { useState, useEffect } from 'react';
import { saveBordereau, deleteBordereauById, parseCnamBordereauTxt } from '../../services/patientStorage';
import { generateCnamBordereauReport, exportCnamBordereauCSV, downloadCnamBordereauTxt } from '../../services/cnamBordereauGenerator';
import { calculateBordereauCnamDeadline, getAllActiveCnamAlerts, deliverAndArchiveBordereau } from '../../services/cnamAlertService';
import CnamDeadlineAlertBanner from '../CnamDeadlineAlertBanner';
import historicalBordereaux from '../../data/historicalBordereaux.json';

export default function BillingBordereauxCnamTab({
  isMobile = false,
  pendingInvoices = [],
  bordereauxList = [],
  onDataChanged = () => {},
  onDeleteInvoice = () => {}
}) {
  const [cnamSubTab, setCnamSubTab] = useState('archives'); // 'archives' | 'nouveau'
  const [viewingBordereau, setViewingBordereau] = useState(null);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState(() => pendingInvoices.map(i => i.id));
  const [bordereauSearch, setBordereauSearch] = useState('');
  const [bordereauYearFilter, setBordereauYearFilter] = useState('TOUS');
  const [caisseFilter, setCaisseFilter] = useState('TOUTES');
  const [typeFilter, setTypeFilter] = useState('TOUS');

  useEffect(() => {
    setSelectedInvoiceIds(pendingInvoices.map(i => i.id));
  }, [pendingInvoices]);

  // Génération d'un Bordereau CNAM
  const handleCreateBordereau = async () => {
    const selectedInvoices = pendingInvoices.filter(inv => selectedInvoiceIds.includes(inv.id));
    if (selectedInvoices.length === 0) {
      alert("Veuillez cocher au moins une consultation CNAM pour générer le bordereau.");
      return;
    }

    const year = new Date().getFullYear();
    const count = bordereauxList.length + 1;
    const numBordereau = `BORD-CNAM-${year}-${String(count).padStart(3, '0')}`;

    // Construire les lignes détaillées conformes au format CNAM
    const lignes = [];
    selectedInvoices.forEach(inv => {
      (inv.actes || []).forEach(acte => {
        lignes.push({
          factureId: inv.id,
          date: inv.date,
          patientName: inv.patientName,
          cnamId: inv.patientCnamId,
          quality: 'Assuré(e)',
          apci: inv.patientApci || '',
          codeActe: acte.code === 'C_APCI' || acte.code === 'C_MO' ? 'C' : acte.code,
          nomActe: acte.nom,
          montantGlobal: acte.montantGlobal,
          partPatient: acte.partPatient,
          partCnam: acte.partCnam
        });
      });
    });

    const montantTotalGlobal = lignes.reduce((acc, l) => acc + (l.montantGlobal || 0), 0);
    const montantTotalPatient = lignes.reduce((acc, l) => acc + (l.partPatient || 0), 0);
    const montantTotalCnam = lignes.reduce((acc, l) => acc + (l.partCnam || 0), 0);

    const dates = selectedInvoices.map(i => i.date).sort();

    const docProf = JSON.parse(localStorage.getItem('docpocket_doctor_profile') || '{}');
    const medecinNom = docProf.nom ? `Dr. ${docProf.nom}` : 'Dr. Hamed BEN KHALIFA';
    const medecinCnamId = docProf.cnamId || '010002763183';

    const newBordereau = {
      numBordereau,
      dateCreation: new Date().toISOString().split('T')[0],
      periodeDebut: dates[0] || new Date().toISOString().split('T')[0],
      periodeFin: dates[dates.length - 1] || new Date().toISOString().split('T')[0],
      medecinNom,
      medecinCnamId,
      caisse: caisseFilter,
      typeBordereau: typeFilter,
      facturesIds: selectedInvoiceIds,
      lignes,
      totalFactures: selectedInvoices.length,
      totalActes: lignes.length,
      montantTotalGlobal,
      montantTotalPatient,
      montantTotalCnam,
      statut: 'genere',
      dateDepot: null,
      dateReglement: null,
      referenceVirement: '',
      observations: `Bordereau de ${selectedInvoices.length} dossier(s) généré automatiquement.`
    };

    try {
      await saveBordereau(newBordereau);
      alert(`✓ Bordereau CNAM ${numBordereau} généré avec succès ! (${lignes.length} actes, Total CNAM: ${montantTotalCnam.toFixed(3)} DT)`);
      generateCnamBordereauReport(newBordereau);
      onDataChanged();
    } catch (e) {
      alert("Erreur lors de la création du bordereau : " + e.message);
    }
  };

  const handleUpdateBordereauStatus = async (bord, newStatus) => {
    const updated = { ...bord, statut: newStatus };
    if (newStatus === 'depose') {
      updated.dateDepot = new Date().toISOString().split('T')[0];
    } else if (newStatus === 'regle') {
      updated.dateReglement = new Date().toISOString().split('T')[0];
      const ref = window.prompt("Référence ou N° de virement CNAM (optionnel) :", updated.referenceVirement || 'VIR-CNAM-');
      if (ref !== null) updated.referenceVirement = ref;
    }
    await saveBordereau(updated);
    onDataChanged();
  };

  const handleDeleteBordereau = async (id) => {
    if (window.confirm("Êtes-vous certain de vouloir annuler ce bordereau ? Les consultations associées redeviendront en attente.")) {
      await deleteBordereauById(id);
      onDataChanged();
    }
  };

  // Import de fichiers bordereaux d'archives télétransmission CNAM (.txt)
  const handleImportTxtBordereaux = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    let imported = 0;
    let errors = 0;
    const existingNums = new Set(bordereauxList.map(b => b.numBordereau));

    for (const file of files) {
      try {
        const text = await file.text();
        const parsed = parseCnamBordereauTxt(text, file.name);
        if (!existingNums.has(parsed.numBordereau)) {
          await saveBordereau(parsed);
          existingNums.add(parsed.numBordereau);
          imported++;
        }
      } catch (err) {
        console.error("Erreur import bordereau:", file.name, err);
        errors++;
      }
    }

    if (imported > 0) {
      alert(`✓ ${imported} bordereau(x) CNAM importé(s) avec succès !`);
      await onDataChanged();
    } else if (errors > 0) {
      alert(`⚠️ Erreur lors de la lecture de ${errors} fichier(s). Vérifiez le format télétransmission CNAM.`);
    } else {
      alert("ℹ️ Aucun nouveau bordereau importé (les fichiers sélectionnés existent déjà dans l'historique).");
    }
    e.target.value = '';
  };

        // Garantir que les bordereaux sont TOUJOURS disponibles
        const allBords = (bordereauxList && bordereauxList.length > 0)
          ? bordereauxList
          : (historicalBordereaux || []);

        const totalBordereaux = allBords.length;
        const totalActes = allBords.reduce((acc, b) => acc + (b.totalFactures || b.lignes?.length || 0), 0);
        const totalMontantCnam = allBords.reduce((acc, b) => acc + (Number(b.montantTotalCnam) || 0), 0);
        const totalEnAttente = pendingInvoices.length;

        // Filtrage des bordereaux
        const filteredBords = allBords.filter(b => {
          if (bordereauYearFilter !== 'TOUS') {
            const y = (b.dateCreation || '').slice(0, 4);
            if (y !== bordereauYearFilter) return false;
          }
          if (bordereauSearch.trim()) {
            const q = bordereauSearch.toLowerCase();
            const matchNum = (b.numBordereau || '').toLowerCase().includes(q);
            const matchDate = (b.dateCreation || '').includes(q);
            const matchObs = (b.observations || '').toLowerCase().includes(q);
            const matchPat = (b.lignes || []).some(l => 
              (l.patientName || '').toLowerCase().includes(q) || 
              (l.cnamId || '').includes(q)
            );
            if (!matchNum && !matchDate && !matchObs && !matchPat) return false;
          }
          return true;
        });

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '14px' : '20px', maxWidth: '100%', overflowX: 'hidden' }}>
            {/* Infobulle d'alerte quotidienne d'échéance des 2 mois CNAM (J-10 Jaune -> J-4 Orange -> J-2 Rouge) */}
            <CnamDeadlineAlertBanner
              alerts={getAllActiveCnamAlerts(allBords)}
              onBordereauDelivered={() => onDataChanged()}
              onViewBordereau={(b) => setViewingBordereau(b)}
            />

            {/* 1. CARTOUCHES KPI RECAPITULATIFS */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: isMobile ? '10px' : '14px'
            }}>
              <div style={{
                background: '#1e293b',
                padding: isMobile ? '12px 14px' : '16px 20px',
                borderRadius: '12px',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '10px' : '14px'
              }}>
                <div style={{ fontSize: isMobile ? '1.5rem' : '2rem', background: 'rgba(56, 189, 248, 0.1)', padding: isMobile ? '6px' : '10px', borderRadius: '10px' }}>📁</div>
                <div>
                  <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bordereaux</div>
                  <div style={{ fontSize: isMobile ? '1.2rem' : '1.45rem', fontWeight: 800, color: '#38bdf8' }}>{totalBordereaux}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>2021 – 2026</div>
                </div>
              </div>

              <div style={{
                background: '#1e293b',
                padding: isMobile ? '12px 14px' : '16px 20px',
                borderRadius: '12px',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '10px' : '14px'
              }}>
                <div style={{ fontSize: isMobile ? '1.5rem' : '2rem', background: 'rgba(16, 185, 129, 0.1)', padding: isMobile ? '6px' : '10px', borderRadius: '10px' }}>👥</div>
                <div>
                  <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Actes Caisse</div>
                  <div style={{ fontSize: isMobile ? '1.2rem' : '1.45rem', fontWeight: 800, color: '#10b981' }}>{totalActes}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Télétransmis</div>
                </div>
              </div>

              <div style={{
                background: '#1e293b',
                padding: isMobile ? '12px 14px' : '16px 20px',
                borderRadius: '12px',
                border: '1px solid rgba(139, 92, 246, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '10px' : '14px'
              }}>
                <div style={{ fontSize: isMobile ? '1.5rem' : '2rem', background: 'rgba(139, 92, 246, 0.1)', padding: isMobile ? '6px' : '10px', borderRadius: '10px' }}>💰</div>
                <div>
                  <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total CNAM</div>
                  <div style={{ fontSize: isMobile ? '1.2rem' : '1.45rem', fontWeight: 800, color: '#a78bfa' }}>{totalMontantCnam.toFixed(3)} <span style={{ fontSize: '0.75rem' }}>DT</span></div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Créances perçues</div>
                </div>
              </div>

              <div style={{
                background: '#1e293b',
                padding: isMobile ? '12px 14px' : '16px 20px',
                borderRadius: '12px',
                border: totalEnAttente > 0 ? '1px solid #d97706' : '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '10px' : '14px'
              }}>
                <div style={{ fontSize: isMobile ? '1.5rem' : '2rem', background: totalEnAttente > 0 ? 'rgba(217, 119, 6, 0.15)' : 'rgba(255, 255, 255, 0.05)', padding: isMobile ? '6px' : '10px', borderRadius: '10px' }}>⏳</div>
                <div>
                  <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>En Attente</div>
                  <div style={{ fontSize: isMobile ? '1.2rem' : '1.45rem', fontWeight: 800, color: totalEnAttente > 0 ? '#f59e0b' : '#94a3b8' }}>{totalEnAttente}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Prochain bordereau</div>
                </div>
              </div>
            </div>

            {/* 2. SOUS-ONGLETS DE NAVIGATION (Archives vs Nouveau) */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: '1px solid #334155',
              paddingBottom: '8px',
              width: '100%'
            }}>
              <button
                type="button"
                onClick={() => setCnamSubTab('archives')}
                style={{
                  flex: isMobile ? 1 : 'none',
                  padding: isMobile ? '8px 10px' : '9px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: cnamSubTab === 'archives' ? '#0284c7' : 'rgba(255, 255, 255, 0.05)',
                  color: cnamSubTab === 'archives' ? '#fff' : '#94a3b8',
                  fontWeight: cnamSubTab === 'archives' ? 700 : 500,
                  fontSize: isMobile ? '0.8rem' : '0.9rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                <span>🗄️</span> Archives ({totalBordereaux})
              </button>

              <button
                type="button"
                onClick={() => setCnamSubTab('nouveau')}
                style={{
                  flex: isMobile ? 1 : 'none',
                  padding: isMobile ? '8px 10px' : '9px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: cnamSubTab === 'nouveau' ? '#059669' : 'rgba(255, 255, 255, 0.05)',
                  color: cnamSubTab === 'nouveau' ? '#fff' : '#94a3b8',
                  fontWeight: cnamSubTab === 'nouveau' ? 700 : 500,
                  fontSize: isMobile ? '0.8rem' : '0.9rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                <span>➕</span> Nouveau
                {totalEnAttente > 0 && (
                  <span style={{
                    background: '#f59e0b',
                    color: '#000',
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    padding: '1px 5px',
                    borderRadius: '8px'
                  }}>
                    {totalEnAttente}
                  </span>
                )}
              </button>
            </div>

            {/* 3. VUE SOUS-ONGLET 1 : ARCHIVES & HISTORIQUE */}
            {cnamSubTab === 'archives' && (
              <div style={{
                background: '#1e293b',
                padding: isMobile ? '14px' : '20px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}>
                {/* Input caché pour import .txt */}
                <input
                  id="cnam-archive-txt-input"
                  type="file"
                  accept=".txt"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleImportTxtBordereaux}
                />

                {/* Barre de Filtres & Actions */}
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '16px',
                  background: '#0f172a',
                  padding: isMobile ? '10px' : '12px 16px',
                  borderRadius: '10px'
                }}>
                  {/* Filtre par Année */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: isMobile ? '100%' : 'auto' }}>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Année :</span>
                    <select
                      value={bordereauYearFilter}
                      onChange={(e) => setBordereauYearFilter(e.target.value)}
                      style={{
                        flex: isMobile ? 1 : 'none',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        background: '#1e293b',
                        border: '1px solid #334155',
                        color: '#fff',
                        fontSize: '0.85rem',
                        fontWeight: 600
                      }}
                    >
                      <option value="TOUS">Toutes les années ({totalBordereaux})</option>
                      <option value="2026">Année 2026</option>
                      <option value="2025">Année 2025</option>
                      <option value="2024">Année 2024</option>
                      <option value="2023">Année 2023</option>
                      <option value="2022">Année 2022</option>
                      <option value="2021">Année 2021</option>
                    </select>
                  </div>

                  {/* Recherche Libre */}
                  <div style={{ flex: '1', minWidth: isMobile ? '100%' : '220px', maxWidth: isMobile ? '100%' : '380px' }}>
                    <input
                      type="text"
                      placeholder="🔍 Rechercher N°, patient, date..."
                      value={bordereauSearch}
                      onChange={(e) => setBordereauSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        background: '#1e293b',
                        border: '1px solid #334155',
                        color: '#fff',
                        fontSize: '0.85rem'
                      }}
                    />
                  </div>

                  {/* Bouton Import */}
                  <button
                    type="button"
                    onClick={() => document.getElementById('cnam-archive-txt-input')?.click()}
                    style={{
                      width: isMobile ? '100%' : 'auto',
                      padding: '8px 14px',
                      borderRadius: '6px',
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
                    }}
                    title="Importer un fichier de télétransmission CNAM (.txt)"
                  >
                    <span>📥</span> Importer fichier .txt
                  </button>
                </div>

                {/* Tableau ou Cartes Mobiles Propres */}
                {filteredBords.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px 20px', color: '#94a3b8', background: '#0f172a', borderRadius: '8px', fontSize: '0.85rem' }}>
                    Aucun bordereau ne correspond aux critères de recherche.
                  </div>
                ) : isMobile ? (
                  /* VUE CARTE MOBILE DES BORDEREAUX */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {filteredBords.map((b, idx) => {
                      const nbActes = b.totalFactures || b.lignes?.length || 0;
                      const mtt = (Number(b.montantTotalCnam) || 0).toFixed(3);
                      const isRegle = b.statut === 'regle';
                      const isDepose = b.statut === 'depose' || b.livreCnam === true;
                      const deadlineInfo = calculateBordereauCnamDeadline(b);

                      return (
                        <div
                          key={b.id || b.numBordereau || idx}
                          style={{
                            background: '#0f172a',
                            padding: '12px',
                            borderRadius: '10px',
                            border: deadlineInfo.isAlertActive ? `1.5px solid ${deadlineInfo.colorTheme.border}` : '1px solid #334155',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            boxShadow: deadlineInfo.isAlertActive ? deadlineInfo.colorTheme.glow : 'none'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              onClick={() => setViewingBordereau(b)}
                              style={{
                                color: '#38bdf8',
                                cursor: 'pointer',
                                fontWeight: 800,
                                fontFamily: 'monospace',
                                fontSize: '0.92rem'
                              }}
                            >
                              🏛️ {b.numBordereau}
                            </span>

                            {isRegle ? (
                              <span style={{ background: 'rgba(22, 163, 74, 0.2)', color: '#4ade80', border: '1px solid #16a34a', padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700 }}>
                                ✓ Réglé
                              </span>
                            ) : isDepose ? (
                              <span style={{ background: 'rgba(2, 132, 199, 0.2)', color: '#38bdf8', border: '1px solid #0284c7', padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600 }}>
                                ✓ Déposé CNAM
                              </span>
                            ) : deadlineInfo.isAlertActive ? (
                              <span style={{
                                background: deadlineInfo.colorTheme.badgeBg,
                                color: deadlineInfo.colorTheme.badgeText,
                                border: `1px solid ${deadlineInfo.colorTheme.border}`,
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '0.72rem',
                                fontWeight: 900
                              }}>
                                {deadlineInfo.colorTheme.icon} {deadlineInfo.badgeLabel}
                              </span>
                            ) : (
                              <span style={{ background: 'rgba(202, 138, 4, 0.2)', color: '#facc15', border: '1px solid #ca8a04', padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600 }}>
                                En attente
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#94a3b8' }}>
                            <div>
                              <span>Du {b.periodeDebut} au {b.periodeFin}</span>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Établi le {b.dateCreation}</div>
                            </div>
                            <span style={{ background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
                              {nbActes} dossier{nbActes > 1 ? 's' : ''}
                            </span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Total CNAM :</span>
                            <strong style={{ fontSize: '1.15rem', color: '#4ade80', fontWeight: 900 }}>{mtt} DT</strong>
                          </div>

                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: isMobile ? '1fr 1fr' : (b.id ? '1fr 1fr 1fr 38px' : '1fr 1fr 1fr'),
                            gap: '6px',
                            marginTop: '6px'
                          }}>
                            <button
                              type="button"
                              onClick={() => setViewingBordereau(b)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: '#334155',
                                border: 'none',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 600
                              }}
                            >
                              👁️ Détail
                            </button>
                            <button
                              type="button"
                              onClick={() => generateCnamBordereauReport(b)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: '#0284c7',
                                border: 'none',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 600
                              }}
                            >
                              🖨️ PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => exportCnamBordereauCSV(b)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: '#059669',
                                border: 'none',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 600
                              }}
                            >
                              📊 CSV
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadCnamBordereauTxt(b)}
                              title="Télécharger le fichier medecins-AA-MM-JJ.txt pour clé USB (CNAM)"
                              style={{
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                border: 'none',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 600
                              }}
                            >
                              💾 Clé USB (TXT)
                            </button>
                            {!isDepose && !isRegle && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(`Confirmez-vous que le bordereau ${b.numBordereau} a été livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)) {
                                    await deliverAndArchiveBordereau(b);
                                    onDataChanged();
                                  }
                                }}
                                style={{
                                  padding: '6px 8px',
                                  borderRadius: '6px',
                                  background: '#16a34a',
                                  border: 'none',
                                  color: '#fff',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  gridColumn: isMobile ? 'span 2' : 'auto'
                                }}
                                title="Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)"
                              >
                                🚚 Livré CNAM & Archiver
                              </button>
                            )}
                            {b.id && (
                              <button
                                type="button"
                                onClick={() => handleDeleteBordereau(b.id)}
                                style={{
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  color: '#ef4444',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  padding: '6px',
                                  fontSize: '0.85rem'
                                }}
                                title="Supprimer ce bordereau"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* VUE TABLEAU DESKTOP */
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid #334155', color: '#94a3b8', textAlign: 'left', background: '#0f172a' }}>
                          <th style={{ padding: '12px 14px' }}>N° Bordereau</th>
                          <th style={{ padding: '12px 14px' }}>Date Établissement</th>
                          <th style={{ padding: '12px 14px' }}>Période Couverte</th>
                          <th style={{ padding: '12px 14px', textAlign: 'center' }}>Actes</th>
                          <th style={{ padding: '12px 14px', textAlign: 'right' }}>Montant Net CNAM</th>
                          <th style={{ padding: '12px 14px', textAlign: 'center' }}>Statut</th>
                          <th style={{ padding: '12px 14px', textAlign: 'center' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBords.map((b, idx) => {
                          const nbActes = b.totalFactures || b.lignes?.length || 0;
                          const mtt = (Number(b.montantTotalCnam) || 0).toFixed(3);
                          const isRegle = b.statut === 'regle';
                          const isDepose = b.statut === 'depose' || b.livreCnam === true;
                          const deadlineInfo = calculateBordereauCnamDeadline(b);

                          return (
                            <tr
                              key={b.id || b.numBordereau || idx}
                              style={{
                                borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                                background: idx % 2 === 0 ? 'rgba(255, 255, 255, 0.015)' : 'transparent'
                              }}
                            >
                              {/* N° Bordereau */}
                              <td style={{ padding: '12px 14px', fontWeight: 700 }}>
                                <span
                                  onClick={() => setViewingBordereau(b)}
                                  style={{
                                    color: '#38bdf8',
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    fontFamily: 'monospace',
                                    fontSize: '0.9rem'
                                  }}
                                  title="Cliquer pour afficher la liste des patients"
                                >
                                  {b.numBordereau}
                                </span>
                              </td>

                              {/* Date */}
                              <td style={{ padding: '12px 14px', color: '#e2e8f0', whiteSpace: 'nowrap' }}>
                                {b.dateCreation}
                              </td>

                              {/* Période */}
                              <td style={{ padding: '12px 14px', color: '#94a3b8', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                Du {b.periodeDebut} au {b.periodeFin}
                              </td>

                              {/* Nombre d'actes */}
                              <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                <span style={{
                                  background: 'rgba(56, 189, 248, 0.12)',
                                  color: '#38bdf8',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                  fontSize: '0.8rem'
                                }}>
                                  {nbActes} dossier{nbActes > 1 ? 's' : ''}
                                </span>
                              </td>

                              {/* Montant Net CNAM */}
                              <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 900, color: '#4ade80', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
                                {mtt} DT
                              </td>

                              {/* Statut & Délai CNAM 2 mois */}
                              <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                {isRegle ? (
                                  <span style={{ background: 'rgba(22, 163, 74, 0.2)', color: '#4ade80', border: '1px solid #16a34a', padding: '3px 9px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                                    ✓ Réglé
                                  </span>
                                ) : isDepose ? (
                                  <span style={{ background: 'rgba(2, 132, 199, 0.2)', color: '#38bdf8', border: '1px solid #0284c7', padding: '3px 9px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                                    ✓ Déposé CNAM
                                  </span>
                                ) : deadlineInfo.isAlertActive ? (
                                  <span style={{
                                    background: deadlineInfo.colorTheme.badgeBg,
                                    color: deadlineInfo.colorTheme.badgeText,
                                    border: `1px solid ${deadlineInfo.colorTheme.border}`,
                                    padding: '3px 9px',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    fontWeight: 900,
                                    boxShadow: deadlineInfo.colorTheme.glow
                                  }}>
                                    {deadlineInfo.colorTheme.icon} {deadlineInfo.badgeLabel}
                                  </span>
                                ) : (
                                  <span style={{ background: 'rgba(202, 138, 4, 0.2)', color: '#facc15', border: '1px solid #ca8a04', padding: '3px 9px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                                    En attente
                                  </span>
                                )}
                              </td>

                              {/* Actions */}
                              <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => setViewingBordereau(b)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      background: '#334155',
                                      border: 'none',
                                      color: '#fff',
                                      cursor: 'pointer',
                                      fontSize: '0.78rem',
                                      fontWeight: 600
                                    }}
                                    title="Voir le détail des patients de ce bordereau"
                                  >
                                    👁️ Détail
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => generateCnamBordereauReport(b)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      background: '#0284c7',
                                      border: 'none',
                                      color: '#fff',
                                      cursor: 'pointer',
                                      fontSize: '0.78rem',
                                      fontWeight: 600
                                    }}
                                    title="Imprimer le bordereau officiel A4 format CNAM"
                                  >
                                    🖨️ PDF
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => exportCnamBordereauCSV(b)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      background: '#059669',
                                      border: 'none',
                                      color: '#fff',
                                      cursor: 'pointer',
                                      fontSize: '0.78rem',
                                      fontWeight: 600
                                    }}
                                    title="Exporter au format Excel / CSV"
                                  >
                                    📊 CSV
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => downloadCnamBordereauTxt(b)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                      border: 'none',
                                      color: '#fff',
                                      cursor: 'pointer',
                                      fontSize: '0.78rem',
                                      fontWeight: 600
                                    }}
                                    title="Télécharger le fichier officiel medecins-AA-MM-JJ.txt pour clé USB (CNAM)"
                                  >
                                    💾 Clé USB (TXT)
                                  </button>

                                  {!isDepose && !isRegle && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (window.confirm(`Confirmez-vous que le bordereau ${b.numBordereau} a été physiquement livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)) {
                                          await deliverAndArchiveBordereau(b);
                                          onDataChanged();
                                        }
                                      }}
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '6px',
                                        background: '#16a34a',
                                        border: 'none',
                                        color: '#fff',
                                        cursor: 'pointer',
                                        fontSize: '0.78rem',
                                        fontWeight: 800,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}
                                      title="Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)"
                                    >
                                      <span>🚚</span> Livré CNAM
                                    </button>
                                  )}

                                  {b.id && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBordereau(b.id)}
                                      style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#ef4444',
                                        cursor: 'pointer',
                                        padding: '4px',
                                        fontSize: '0.85rem'
                                      }}
                                      title="Supprimer ce bordereau"
                                    >
                                      🗑️
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 4. VUE SOUS-ONGLET 2 : NOUVEAU BORDEREAU (Créances en Attente) */}
            {cnamSubTab === 'nouveau' && (
              <div style={{
                background: '#1e293b',
                padding: isMobile ? '14px' : '20px',
                borderRadius: '12px',
                border: '1.5px solid rgba(56, 189, 248, 0.3)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: isMobile ? 'stretch' : 'center',
                  flexDirection: isMobile ? 'column' : 'row',
                  gap: '12px',
                  marginBottom: '16px'
                }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: isMobile ? '1rem' : '1.15rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>📑</span> Créances CNAM en Attente ({pendingInvoices.length})
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
                      Sélectionnez les consultations à regrouper sur le prochain bordereau officiel.
                    </div>
                  </div>

                  {pendingInvoices.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCreateBordereau}
                      style={{
                        padding: isMobile ? '12px 16px' : '11px 22px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        border: 'none',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(5, 150, 105, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        width: isMobile ? '100%' : 'auto'
                      }}
                    >
                      <span>📄</span> Générer Bordereau ({selectedInvoiceIds.length})
                    </button>
                  )}
                </div>

                {/* Filtres de sélection */}
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  alignItems: 'center',
                  marginBottom: '14px',
                  background: '#0f172a',
                  padding: isMobile ? '10px' : '10px 14px',
                  borderRadius: '8px'
                }}>
                  <div style={{ flex: isMobile ? '1 1 45%' : 'none' }}>
                    <label style={{ fontSize: '0.75rem', color: '#94a3b8', marginRight: '6px' }}>Caisse :</label>
                    <select
                      value={caisseFilter}
                      onChange={(e) => setCaisseFilter(e.target.value)}
                      style={{ background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '6px 10px', borderRadius: '6px', fontSize: '0.82rem', width: isMobile ? '100%' : 'auto' }}
                    >
                      <option value="TOUTES">Toutes (CNSS & CNRPS)</option>
                      <option value="CNSS">CNSS uniquement</option>
                      <option value="CNRPS">CNRPS uniquement</option>
                    </select>
                  </div>

                  <div style={{ flex: isMobile ? '1 1 45%' : 'none' }}>
                    <label style={{ fontSize: '0.75rem', color: '#94a3b8', marginRight: '6px' }}>Régime :</label>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      style={{ background: '#1e293b', border: '1px solid #334155', color: '#fff', padding: '6px 10px', borderRadius: '6px', fontSize: '0.82rem', width: isMobile ? '100%' : 'auto' }}
                    >
                      <option value="TOUS">Tous (MO & APCI)</option>
                      <option value="MO">Maladie Ordinaire (MO)</option>
                      <option value="APCI">APCI 100%</option>
                    </select>
                  </div>

                  <div style={{ marginLeft: isMobile ? 0 : 'auto', display: 'flex', gap: '8px', width: isMobile ? '100%' : 'auto' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedInvoiceIds(pendingInvoices.map(i => i.id))}
                      style={{ flex: isMobile ? 1 : 'none', padding: '6px 12px', background: '#334155', border: 'none', color: '#fff', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer' }}
                    >
                      Tout cocher
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedInvoiceIds([])}
                      style={{ flex: isMobile ? 1 : 'none', padding: '6px 12px', background: '#334155', border: 'none', color: '#fff', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer' }}
                    >
                      Tout décocher
                    </button>
                  </div>
                </div>

                {/* Tableau ou Cartes Mobiles des créances en attente */}
                {pendingInvoices.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px 15px', color: '#94a3b8', background: '#0f172a', borderRadius: '8px', fontSize: '0.85rem' }}>
                    <div style={{ fontSize: '1.15rem', color: '#4ade80', marginBottom: '6px' }}>✓ Toutes les créances CNAM sont à jour !</div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      Aucune nouvelle consultation conventionnée en attente.
                    </div>
                  </div>
                ) : isMobile ? (
                  /* VUE CARTE MOBILE DES CRÉANCES EN ATTENTE */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {pendingInvoices
                      .filter(inv => {
                        if (caisseFilter !== 'TOUTES' && inv.patientCaisse !== caisseFilter) return false;
                        if (typeFilter === 'MO' && inv.modeReglement !== 'cnam_mo') return false;
                        if (typeFilter === 'APCI' && inv.modeReglement !== 'cnam_apci') return false;
                        return true;
                      })
                      .map(inv => {
                        const isChecked = selectedInvoiceIds.includes(inv.id);
                        return (
                          <div
                            key={inv.id}
                            onClick={() => {
                              if (isChecked) {
                                setSelectedInvoiceIds(selectedInvoiceIds.filter(id => id !== inv.id));
                              } else {
                                setSelectedInvoiceIds([...selectedInvoiceIds, inv.id]);
                              }
                            }}
                            style={{
                              background: isChecked ? 'rgba(56, 189, 248, 0.1)' : '#0f172a',
                              border: isChecked ? '1.5px solid #38bdf8' : '1px solid #334155',
                              borderRadius: '8px',
                              padding: '10px 12px',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {}}
                                  style={{ width: '18px', height: '18px', accentColor: '#0284c7' }}
                                />
                                <span style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.9rem' }}>{inv.patientName}</span>
                              </div>
                              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{inv.date}</span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                              <span style={{ color: '#38bdf8', fontFamily: 'monospace' }}>CNAM: {inv.patientCnamId || '-'}</span>
                              <span style={{
                                background: inv.modeReglement === 'cnam_apci' ? '#d97706' : '#059669',
                                color: '#fff',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                fontSize: '0.7rem',
                                fontWeight: 600
                              }}>
                                {inv.modeReglement === 'cnam_apci' ? '★ APCI' : '🏛️ MO'}
                              </span>
                            </div>

                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '0.8rem',
                              paddingTop: '4px',
                              borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                            }}>
                              <span style={{ color: '#94a3b8' }}>Total: {(inv.totalGlobal || 0).toFixed(3)}</span>
                              <span style={{ color: '#4ade80' }}>TM: {(inv.partPatient || 0).toFixed(3)}</span>
                              <span style={{ color: '#38bdf8', fontWeight: 800 }}>CNAM: {(inv.partCnam || 0).toFixed(3)} DT</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  /* VUE TABLEAU DESKTOP DES CRÉANCES EN ATTENTE */
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textAlign: 'left' }}>
                          <th style={{ width: '40px', padding: '8px 10px', textAlign: 'center' }}></th>
                          <th style={{ padding: '8px 10px' }}>Date</th>
                          <th style={{ padding: '8px 10px' }}>Patient</th>
                          <th style={{ padding: '8px 10px' }}>N° Carnet CNAM</th>
                          <th style={{ padding: '8px 10px' }}>Régime</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', color: '#4ade80' }}>TM Payé</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', color: '#38bdf8' }}>Part CNAM</th>
                          <th style={{ padding: '8px 10px', textAlign: 'center', width: '60px' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingInvoices
                          .filter(inv => {
                            if (caisseFilter !== 'TOUTES' && inv.patientCaisse !== caisseFilter) return false;
                            if (typeFilter === 'MO' && inv.modeReglement !== 'cnam_mo') return false;
                            if (typeFilter === 'APCI' && inv.modeReglement !== 'cnam_apci') return false;
                            return true;
                          })
                          .map(inv => {
                            const isChecked = selectedInvoiceIds.includes(inv.id);
                            return (
                              <tr
                                key={inv.id}
                                style={{
                                  borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                                  background: isChecked ? 'rgba(56, 189, 248, 0.08)' : 'transparent'
                                }}
                              >
                                <td style={{ padding: '10px', textAlign: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedInvoiceIds([...selectedInvoiceIds, inv.id]);
                                      } else {
                                        setSelectedInvoiceIds(selectedInvoiceIds.filter(id => id !== inv.id));
                                      }
                                    }}
                                  />
                                </td>
                                <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{inv.date}</td>
                                <td style={{ padding: '10px', fontWeight: 600, color: '#f8fafc' }}>
                                  {inv.patientName}
                                </td>
                                <td style={{ padding: '10px', fontFamily: 'monospace', color: '#38bdf8' }}>
                                  {inv.patientCnamId || '-'}
                                </td>
                                <td style={{ padding: '10px' }}>
                                  {inv.modeReglement === 'cnam_apci' ? (
                                    <span style={{ background: '#d97706', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
                                      ★ APCI {inv.patientApci || ''}
                                    </span>
                                  ) : (
                                    <span style={{ background: '#059669', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                                      🏛️ CNAM MO
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: '10px', textAlign: 'right' }}>{(inv.totalGlobal || 0).toFixed(3)}</td>
                                <td style={{ padding: '10px', textAlign: 'right', color: '#4ade80' }}>{(inv.partPatient || 0).toFixed(3)}</td>
                                <td style={{ padding: '10px', textAlign: 'right', color: '#38bdf8', fontWeight: 800 }}>
                                  {(inv.partCnam || 0).toFixed(3)} DT
                                </td>
                                <td style={{ padding: '10px', textAlign: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteInvoice(inv)}
                                    style={{
                                      background: 'rgba(239, 68, 68, 0.12)',
                                      border: '1px solid rgba(239, 68, 68, 0.3)',
                                      color: '#f87171',
                                      cursor: 'pointer',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.8rem'
                                    }}
                                    title="Supprimer ce paiement"
                                  >
                                    🗑️
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 5. MODAL DE CONSULTATION DU DÉTAIL D'UN BORDEREAU */}
            {viewingBordereau && (
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 9999,
                  background: 'rgba(0, 0, 0, 0.75)',
                  backdropFilter: 'blur(4px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '20px'
                }}
                onClick={() => setViewingBordereau(null)}
              >
                <div
                  style={{
                    background: '#1e293b',
                    borderRadius: '14px',
                    border: '1.5px solid #38bdf8',
                    maxWidth: '900px',
                    width: '100%',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                    overflow: 'hidden'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Entête Modal */}
                  <div style={{
                    padding: '16px 20px',
                    background: '#0f172a',
                    borderBottom: '1px solid #334155',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>🏛️</span> Bordereau CNAM {viewingBordereau.numBordereau}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
                        Date : <strong>{viewingBordereau.dateCreation}</strong> • Période : <strong>Du {viewingBordereau.periodeDebut} au {viewingBordereau.periodeFin}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingBordereau(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#94a3b8',
                        fontSize: '1.3rem',
                        cursor: 'pointer',
                        padding: '4px 8px'
                      }}
                    >
                      ✖
                    </button>
                  </div>

                  {/* Résumé Chiffré */}
                  <div style={{
                    padding: '12px 20px',
                    background: 'rgba(56, 189, 248, 0.05)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                      Nombre de patients : <strong style={{ color: '#fff' }}>{viewingBordereau.lignes?.length || viewingBordereau.totalFactures || 0}</strong>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                      Montant Total CNAM : <strong style={{ color: '#4ade80', fontSize: '1.05rem' }}>{(Number(viewingBordereau.montantTotalCnam) || 0).toFixed(3)} DT</strong>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => generateCnamBordereauReport(viewingBordereau)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          background: '#0284c7',
                          border: 'none',
                          color: '#fff',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        🖨️ Imprimer PDF Officiel
                      </button>
                      <button
                        type="button"
                        onClick={() => exportCnamBordereauCSV(viewingBordereau)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          background: '#059669',
                          border: 'none',
                          color: '#fff',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        📊 Exporter CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCnamBordereauTxt(viewingBordereau)}
                        title="Télécharger le fichier medecins-AA-MM-JJ.txt pour clé USB (CNAM)"
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                          border: 'none',
                          color: '#fff',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        💾 Clé USB (TXT)
                      </button>

                      {(!viewingBordereau.livreCnam && viewingBordereau.statut !== 'depose' && viewingBordereau.statut !== 'regle') ? (
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Confirmez-vous que le bordereau ${viewingBordereau.numBordereau} a été physiquement livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)) {
                              const updated = await deliverAndArchiveBordereau(viewingBordereau);
                              setViewingBordereau(updated);
                              onDataChanged();
                            }
                          }}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '6px',
                            background: '#16a34a',
                            border: 'none',
                            color: '#fff',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          title="Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)"
                        >
                          <span>🚚</span> Bordereau livré à la CNAM & Archiver
                        </button>
                      ) : (
                        <span style={{
                          background: 'rgba(34, 197, 94, 0.15)',
                          color: '#4ade80',
                          border: '1px solid rgba(34, 197, 94, 0.3)',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 700
                        }}>
                          ✓ Livré à la CNAM {viewingBordereau.dateDepot ? `le ${viewingBordereau.dateDepot}` : ''} (Archivé)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Liste des Patients du Bordereau */}
                  <div style={{ overflowY: 'auto', padding: '16px 20px', flex: 1 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid #334155', color: '#94a3b8', textAlign: 'left', background: '#0f172a' }}>
                          <th style={{ padding: '8px 10px', width: '35px', textAlign: 'center' }}>N°</th>
                          <th style={{ padding: '8px 10px' }}>Date</th>
                          <th style={{ padding: '8px 10px' }}>Patient</th>
                          <th style={{ padding: '8px 10px' }}>N° Carnet CNAM</th>
                          <th style={{ padding: '8px 10px' }}>Régime / APCI</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', color: '#4ade80' }}>Part Patient</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', color: '#38bdf8' }}>Part CNAM</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(viewingBordereau.lignes || []).map((ligne, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', background: idx % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'transparent' }}>
                            <td style={{ padding: '8px 10px', textAlign: 'center', color: '#94a3b8', fontWeight: 700 }}>
                              {idx + 1}
                            </td>
                            <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{ligne.date}</td>
                            <td style={{ padding: '8px 10px', fontWeight: 600, color: '#f8fafc' }}>
                              {ligne.patientName}
                            </td>
                            <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: '#38bdf8' }}>
                              {ligne.cnamId || '-'}
                            </td>
                            <td style={{ padding: '8px 10px' }}>
                              {ligne.apci ? (
                                <span style={{ background: '#d97706', color: '#fff', padding: '2px 7px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                                  ★ {ligne.apci}
                                </span>
                              ) : (
                                <span style={{ background: '#059669', color: '#fff', padding: '2px 7px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
                                  Maladie Ordinaire
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '8px 10px', textAlign: 'right' }}>{(ligne.montantGlobal || 0).toFixed(3)}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', color: '#4ade80' }}>{(ligne.partPatient || 0).toFixed(3)}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', color: '#38bdf8', fontWeight: 800 }}>
                              {(ligne.partCnam || 0).toFixed(3)} DT
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pied de Modal */}
                  <div style={{
                    padding: '12px 20px',
                    background: '#0f172a',
                    borderTop: '1px solid #334155',
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}>
                    <button
                      type="button"
                      onClick={() => setViewingBordereau(null)}
                      style={{
                        padding: '8px 18px',
                        borderRadius: '6px',
                        background: '#334155',
                        border: 'none',
                        color: '#fff',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
}
