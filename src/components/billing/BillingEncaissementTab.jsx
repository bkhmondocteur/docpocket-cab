import React, { useState, useEffect } from 'react';
import { saveInvoice, clearUnsettledConsultation } from '../../services/patientStorage';
import { generateReceiptReport } from '../../services/receiptReportGenerator';
import actesData from '../../data/actesMedicaux.json';
import { APCI_LIST } from '../../constants/medicalConstants';

export default function BillingEncaissementTab({
  patients = [],
  selectedPatient = null,
  setSelectedPatient = () => {},
  initialConsultation = null,
  onFinished = null,
  isMobile = false,
  invoicesList = [],
  onDataChanged = () => {},
  onDeleteInvoice = () => {}
}) {
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  const [modeReglement, setModeReglement] = useState('comptant'); // 'comptant' | 'cnam_mo' | 'cnam_apci'
  const [selectedActes, setSelectedActes] = useState([]);
  const [moyenPaiement, setMoyenPaiement] = useState('especes'); // 'especes' | 'cheque' | 'virement' | 'tiers_payant'
  const [montantRecu, setMontantRecu] = useState('');
  const [observations, setObservations] = useState('');
  const [acteSearch, setActeSearch] = useState('');

  useEffect(() => {
    if (selectedPatient) {
      if (selectedPatient.apci && selectedPatient.apci !== 'AUCUNE' && selectedPatient.apci !== '') {
        setModeReglement('cnam_apci');
        setMoyenPaiement('tiers_payant');
      } else if (selectedPatient.filiere && selectedPatient.filiere.toLowerCase().includes('privée')) {
        setModeReglement('cnam_mo');
        setMoyenPaiement('especes');
      } else {
        setModeReglement('comptant');
        setMoyenPaiement('especes');
      }

      // Si aucun acte sélectionné, ajouter l'acte de consultation adapté par défaut
      if (selectedActes.length === 0) {
        if (selectedPatient.apci && selectedPatient.apci !== 'AUCUNE') {
          addActeByCode('C_APCI');
        } else if (selectedPatient.filiere && selectedPatient.filiere.toLowerCase().includes('privée')) {
          addActeByCode('C_MO');
        } else {
          addActeByCode('C_COMPTANT');
        }
      }
    }
  }, [selectedPatient]);

  // Ajouter un acte par son code ou son objet
  const addActe = (acte) => {
    // Calculer les montants selon le mode de règlement actif
    let montantGlobal = Number(acte.montantGlobal) || 40.0;
    let partCnam = Number(acte.partCnam) || 0.0;
    let partPatient = Number(acte.partPatient) || montantGlobal;

    if (modeReglement === 'comptant') {
      partCnam = 0.0;
      partPatient = montantGlobal;
    } else if (modeReglement === 'cnam_apci') {
      partCnam = montantGlobal;
      partPatient = 0.0;
    } else if (modeReglement === 'cnam_mo') {
      // Pour CNAM MO : Ticket modérateur (30% ou fixe)
      if (partCnam === 0 && montantGlobal >= 30) {
        partCnam = 21.0;
        partPatient = montantGlobal - partCnam;
      }
    } else if (modeReglement === 'gratuit') {
      partCnam = 0.0;
      partPatient = 0.0;
      montantGlobal = 0.0;
    }

    const newItem = {
      code: acte.code || 'ACTE',
      nom: acte.nom || 'Acte médical',
      specialite: acte.specialite || 'MEDECINE',
      montantGlobal,
      partCnam,
      partPatient,
      quantite: 1
    };

    setSelectedActes([...selectedActes, newItem]);
    setActeSearch('');
  };

  const addActeByCode = (code) => {
    const found = actesData.find(a => a.code === code);
    if (found) {
      addActe(found);
    } else {
      // Fallback
      addActe({
        code,
        nom: 'Consultation Médicale',
        montantGlobal: 40.0,
        partCnam: 0.0,
        partPatient: 40.0
      });
    }
  };

  const removeActe = (index) => {
    const updated = selectedActes.filter((_, idx) => idx !== index);
    setSelectedActes(updated);
  };

  // Mettre à jour les quotes-parts si le mode de règlement change
  const handleModeReglementChange = (newMode) => {
    setModeReglement(newMode);
    if (newMode === 'cnam_apci') {
      setMoyenPaiement('tiers_payant');
    } else if (newMode === 'gratuit') {
      setMoyenPaiement('gratuit');
      setMontantRecu('0');
    } else if (moyenPaiement === 'tiers_payant' || moyenPaiement === 'gratuit') {
      setMoyenPaiement('especes');
    }

    // Réajuster les actes déjà sélectionnés
    const updated = selectedActes.map(a => {
      let partCnam = 0.0;
      let partPatient = a.montantGlobal;
      if (newMode === 'cnam_apci') {
        partCnam = a.montantGlobal;
        partPatient = 0.0;
      } else if (newMode === 'cnam_mo') {
        partCnam = Math.min(a.montantGlobal, 21.0);
        partPatient = Math.max(0, a.montantGlobal - partCnam);
      } else if (newMode === 'gratuit') {
        partCnam = 0.0;
        partPatient = 0.0;
      }
      return { ...a, partCnam, partPatient };
    });
    setSelectedActes(updated);
  };

  // Calcul des totaux
  const totalGlobal = selectedActes.reduce((acc, a) => acc + (a.montantGlobal * (a.quantite || 1)), 0);
  const totalPartCnam = selectedActes.reduce((acc, a) => acc + (a.partCnam * (a.quantite || 1)), 0);
  const totalPartPatient = selectedActes.reduce((acc, a) => acc + (a.partPatient * (a.quantite || 1)), 0);

  const numMontantRecu = parseFloat(montantRecu) || 0;
  const monnaieRendue = numMontantRecu > totalPartPatient ? numMontantRecu - totalPartPatient : 0;

  // Enregistrer le règlement
  const handleSaveInvoice = async (andPrint = false) => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient.");
      return;
    }
    if (selectedActes.length === 0) {
      alert("Veuillez ajouter au moins un acte ou une consultation.");
      return;
    }

    const newInvoice = {
      date: new Date().toISOString().split('T')[0],
      patientId: selectedPatient.id,
      patientName: selectedPatient.fullname || (selectedPatient.nom + ' ' + selectedPatient.prenom),
      patientCin: selectedPatient.cin || '',
      patientCnamId: selectedPatient.cnamid || '',
      patientCaisse: selectedPatient.caisse || 'CNSS',
      patientFiliere: selectedPatient.filiere || 'Privée',
      patientApci: selectedPatient.apci || '',
      patientApciLabel: selectedPatient.apciLabel || '',
      consultationId: initialConsultation?.id || null,
      modeReglement,
      actes: selectedActes,
      totalGlobal,
      partPatient: totalPartPatient,
      partCnam: totalPartCnam,
      moyenPaiement,
      montantRecu: numMontantRecu || totalPartPatient,
      monnaieRendue,
      estPaye: true,
      statutBordereau: totalPartCnam > 0 ? 'en_attente' : 'non_soumis',
      bordereauId: null,
      observations
    };

    try {
      const invId = await saveInvoice(newInvoice);
      clearUnsettledConsultation();
      alert(`✓ Quittance enregistrée avec succès ! (Réf: ${newInvoice.numFacture || 'FAC'})`);

      if (andPrint) {
        generateReceiptReport(selectedPatient, { ...newInvoice, id: invId });
      }

      // Réinitialiser
      setSelectedActes([]);
      setMontantRecu('');
      setObservations('');
      onDataChanged();

      if (initialConsultation && onFinished) {
        if (window.confirm("✓ Quittance enregistrée avec succès ! Souhaitez-vous retourner à la consultation en cours ?")) {
          onFinished();
        }
      }
    } catch (e) {
      alert("Erreur lors de l'enregistrement de la facture : " + e.message);
    }
  };

  // Suggestions d'actes pour la recherche
  const actesFiltered = acteSearch.trim() === ''
    ? []
    : actesData.filter(a =>
        a.nom.toLowerCase().includes(acteSearch.toLowerCase()) ||
        a.code.toLowerCase().includes(acteSearch.toLowerCase()) ||
        (a.specialite && a.specialite.toLowerCase().includes(acteSearch.toLowerCase()))
      ).slice(0, 10);

  return (
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: isMobile ? '14px' : '20px',
          width: '100%',
          maxWidth: '100%',
          boxSizing: 'border-box'
        }}>
          {/* Colonne Gauche : Sélection Patient & Régime */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
            {/* Sélection du Patient */}
            <div style={{
              background: '#1e293b',
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>👤</span> Patient à facturer
              </h3>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Rechercher patient par nom, CIN ou CNAM..."
                  value={patientSearch}
                  onFocus={() => setShowPatientDropdown(true)}
                  onChange={(e) => {
                    setPatientSearch(e.target.value);
                    setShowPatientDropdown(true);
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontSize: '0.9rem'
                  }}
                />

                {showPatientDropdown && patientSearch.trim() && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    background: '#0f172a',
                    border: '1px solid #38bdf8',
                    borderRadius: '8px',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                    marginTop: '4px'
                  }}>
                    {patients
                      .filter(p => (p.fullname || (p.nom + ' ' + p.prenom)).toLowerCase().includes(patientSearch.toLowerCase()))
                      .map(p => (
                        <div
                          key={p.id}
                          onClick={() => {
                            setSelectedPatient(p);
                            setPatientSearch('');
                            setShowPatientDropdown(false);
                          }}
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <div>
                            <div style={{ fontWeight: 600, color: '#f8fafc' }}>
                              {p.fullname || `${p.nom} ${p.prenom}`}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                              CIN: {p.cin || '-'} | CNAM: {p.cnamid || '-'}
                            </div>
                          </div>
                          {p.apci && p.apci !== 'AUCUNE' && (
                            <span style={{ fontSize: '0.7rem', background: '#d97706', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                              APCI {p.apci}
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {selectedPatient ? (
                <div style={{
                  marginTop: '14px',
                  padding: '14px',
                  background: '#0f172a',
                  borderRadius: '10px',
                  border: '1px solid #334155'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#38bdf8' }}>
                      {selectedPatient.fullname || `${selectedPatient.nom} ${selectedPatient.prenom}`}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{selectedPatient.quality || 'Assuré(e)'}</span>
                  </div>

                  <div style={{ marginTop: '8px', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '4px', color: '#cbd5e1' }}>
                    <div>Caisse : <strong style={{ color: '#fff' }}>{selectedPatient.caisse || 'CNSS'}</strong> | Filière : <strong style={{ color: '#fff' }}>{selectedPatient.filiere || 'Privée'}</strong></div>
                    <div>N° Carnet CNAM : <strong style={{ color: '#38bdf8' }}>{selectedPatient.cnamid || 'Non renseigné'}</strong></div>
                    {selectedPatient.apci && selectedPatient.apci !== 'AUCUNE' && (
                      <div style={{ color: '#f59e0b', fontWeight: 600, fontSize: '0.8rem', marginTop: '4px' }}>
                        ★ Affection APCI : {selectedPatient.apciLabel || selectedPatient.apci}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '10px', fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>
                  Aucun patient sélectionné. Utilisez la recherche ci-dessus.
                </div>
              )}
            </div>

            {/* Mode de Règlement */}
            <div style={{
              background: '#1e293b',
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚖️</span> Mode de Règlement & Prise en Charge
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: modeReglement === 'comptant' ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
                  border: modeReglement === 'comptant' ? '1.5px solid #38bdf8' : '1px solid #334155',
                  cursor: 'pointer'
                }}>
                  <input
                    type="radio"
                    name="modeReglement"
                    value="comptant"
                    checked={modeReglement === 'comptant'}
                    onChange={() => handleModeReglementChange('comptant')}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#f8fafc' }}>💵 Règlement Comptant (100% Patient)</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Filière Remboursement ou Sans Convention</div>
                  </div>
                </label>

                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: modeReglement === 'cnam_mo' ? 'rgba(5, 150, 105, 0.18)' : '#0f172a',
                  border: modeReglement === 'cnam_mo' ? '1.5px solid #10b981' : '1px solid #334155',
                  cursor: 'pointer'
                }}>
                  <input
                    type="radio"
                    name="modeReglement"
                    value="cnam_mo"
                    checked={modeReglement === 'cnam_mo'}
                    onChange={() => handleModeReglementChange('cnam_mo')}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#34d399' }}>🏛️ CNAM Maladie Ordinaire (MO)</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Filière Privée : Ticket modérateur patient + Tiers-Payant CNAM</div>
                  </div>
                </label>

                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: modeReglement === 'cnam_apci' ? 'rgba(217, 119, 6, 0.18)' : '#0f172a',
                  border: modeReglement === 'cnam_apci' ? '1.5px solid #f59e0b' : '1px solid #334155',
                  cursor: 'pointer'
                }}>
                  <input
                    type="radio"
                    name="modeReglement"
                    value="cnam_apci"
                    checked={modeReglement === 'cnam_apci'}
                    onChange={() => handleModeReglementChange('cnam_apci')}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#fbbf24' }}>★ CNAM APCI (Tiers-Payant 100%)</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Dispense d'avance totale : Prise en charge intégrale par la CNAM</div>
                  </div>
                </label>

                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: modeReglement === 'gratuit' ? 'rgba(168, 85, 247, 0.18)' : '#0f172a',
                  border: modeReglement === 'gratuit' ? '1.5px solid #a855f7' : '1px solid #334155',
                  cursor: 'pointer'
                }}>
                  <input
                    type="radio"
                    name="modeReglement"
                    value="gratuit"
                    checked={modeReglement === 'gratuit'}
                    onChange={() => handleModeReglementChange('gratuit')}
                  />
                  <div>
                    <div style={{ fontWeight: 600, color: '#c084fc' }}>🎁 Prise en charge Gratuite / Exonéré (0 DT)</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Consultation de contrôle sous 7 jours, confraternelle ou cas social</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Moyen de Paiement Patient */}
            <div style={{
              background: '#1e293b',
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💰</span> Modalité d'Encaissement Patient
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: isMobile ? '6px' : '10px', marginBottom: '12px' }}>
                <button
                  type="button"
                  onClick={() => setMoyenPaiement('especes')}
                  style={{
                    padding: isMobile ? '8px 4px' : '8px 12px',
                    borderRadius: '8px',
                    background: moyenPaiement === 'especes' ? '#0284c7' : '#0f172a',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: isMobile ? '0.78rem' : '0.85rem',
                    textAlign: 'center'
                  }}
                >
                  💵 Espèces
                </button>
                <button
                  type="button"
                  onClick={() => setMoyenPaiement('cheque')}
                  style={{
                    padding: isMobile ? '8px 4px' : '8px 12px',
                    borderRadius: '8px',
                    background: moyenPaiement === 'cheque' ? '#0284c7' : '#0f172a',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: isMobile ? '0.78rem' : '0.85rem',
                    textAlign: 'center'
                  }}
                >
                  📝 Chèque
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleModeReglementChange('gratuit');
                  }}
                  style={{
                    padding: isMobile ? '8px 4px' : '8px 12px',
                    borderRadius: '8px',
                    background: moyenPaiement === 'gratuit' ? '#7c3aed' : '#0f172a',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: isMobile ? '0.78rem' : '0.85rem',
                    textAlign: 'center'
                  }}
                >
                  🎁 Gratuit
                </button>
              </div>

              {totalPartPatient > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Montant Reçu (DT)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={montantRecu}
                      onChange={(e) => setMontantRecu(e.target.value)}
                      placeholder={totalPartPatient.toFixed(3)}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontWeight: 700 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Monnaie Rendue (DT)</label>
                    <div style={{ padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: monnaieRendue > 0 ? '#4ade80' : '#94a3b8', fontWeight: 800 }}>
                      {monnaieRendue.toFixed(3)} DT
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Colonne Droite : Actes Facturés & Synthèse */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
            {/* Actes Rapides / Favoris */}
            <div style={{
              background: '#1e293b',
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚡</span> Prestations & Actes Rapides
              </h3>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                <button
                  type="button"
                  onClick={() => addActeByCode('C_COMPTANT')}
                  style={{ padding: '6px 12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#38bdf8', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                >
                  + Consultation Cabinet (40 DT)
                </button>
                <button
                  type="button"
                  onClick={() => addActeByCode('C_MO')}
                  style={{ padding: '6px 12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #059669', color: '#34d399', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                >
                  + Consultation CNAM MO (30 DT)
                </button>
                <button
                  type="button"
                  onClick={() => addActeByCode('C_APCI')}
                  style={{ padding: '6px 12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #d97706', color: '#fbbf24', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                >
                  + Consultation APCI (30 DT)
                </button>
                <button
                  type="button"
                  onClick={() => addActeByCode('ECG_12')}
                  style={{ padding: '6px 12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#cbd5e1', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  + ECG 12 Dérivations (25 DT)
                </button>
                <button
                  type="button"
                  onClick={() => addActeByCode('V_DOM')}
                  style={{ padding: '6px 12px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#cbd5e1', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  + Visite à Domicile (60 DT)
                </button>
              </div>

              {/* Barre de Recherche dans le catalogue des 277 Actes */}
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Rechercher un acte médical dans la nomenclature CNAM (ex: échographie, infiltration, suture...)..."
                  value={acteSearch}
                  onChange={(e) => setActeSearch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontSize: '0.85rem'
                  }}
                />

                {actesFiltered.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 30,
                    background: '#0f172a',
                    border: '1px solid #38bdf8',
                    borderRadius: '8px',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                    marginTop: '4px'
                  }}>
                    {actesFiltered.map((a, idx) => (
                      <div
                        key={idx}
                        onClick={() => addActe(a)}
                        style={{
                          padding: '8px 12px',
                          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <div>
                          <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.85rem' }}>{a.nom}</div>
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                            Code: {a.code} | {a.specialite}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, color: '#38bdf8', fontSize: '0.9rem' }}>
                          {a.montantGlobal.toFixed(3)} DT
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Tableau des Actes Sélectionnés */}
            <div style={{
              background: '#1e293b',
              padding: isMobile ? '14px' : '18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <h3 style={{
                margin: '0 0 12px 0',
                fontSize: '1rem',
                color: '#38bdf8',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '6px'
              }}>
                <span>📋 Prestations Facturées ({selectedActes.length})</span>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Devise : DT (Dinars)</span>
              </h3>

              {selectedActes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 10px', color: '#64748b', fontStyle: 'italic', background: '#0f172a', borderRadius: '8px', fontSize: '0.85rem' }}>
                  Aucun acte ajouté. Cliquez sur un acte rapide ou recherchez dans le catalogue.
                </div>
              ) : isMobile ? (
                /* VUE CARTE MOBILE POUR LES ACTES FACTURÉS */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedActes.map((acte, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#0f172a',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #334155',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.88rem' }}>{acte.nom}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Code: {acte.code}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeActe(idx)}
                          style={{
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: 'none',
                            color: '#ef4444',
                            borderRadius: '6px',
                            width: '28px',
                            height: '28px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                          title="Retirer cet acte"
                        >
                          ✕
                        </button>
                      </div>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                        paddingTop: '6px',
                        borderTop: '1px solid rgba(255, 255, 255, 0.06)'
                      }}>
                        <span style={{ color: '#94a3b8' }}>Total: <strong>{acte.montantGlobal.toFixed(3)}</strong></span>
                        <span style={{ color: '#38bdf8' }}>CNAM: <strong>{acte.partCnam.toFixed(3)}</strong></span>
                        <span style={{ color: '#4ade80' }}>Patient: <strong>{acte.partPatient.toFixed(3)} DT</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* VUE TABLEAU DESKTOP */
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', textAlign: 'left' }}>
                        <th style={{ padding: '8px 10px' }}>Désignation Acte</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: '#38bdf8' }}>Part CNAM</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: '#4ade80' }}>Part Patient</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedActes.map((acte, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '10px' }}>
                            <div style={{ fontWeight: 600, color: '#f8fafc' }}>{acte.nom}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Code: {acte.code}</div>
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>
                            {acte.montantGlobal.toFixed(3)}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', color: '#38bdf8', fontWeight: 700 }}>
                            {acte.partCnam.toFixed(3)}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>
                            {acte.partPatient.toFixed(3)}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => removeActe(idx)}
                              style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1rem' }}
                              title="Retirer cet acte"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Carte Synthèse Financière Adaptative (Anti-chevauchement) */}
              <div style={{
                marginTop: '16px',
                background: '#0f172a',
                borderRadius: '12px',
                border: '1.5px solid #334155',
                padding: isMobile ? '12px' : '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                {/* Ligne 1 : Deux tuiles côte-à-côte pour Total et CNAM */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px'
                }}>
                  <div style={{
                    background: '#1e293b',
                    padding: isMobile ? '8px 10px' : '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #334155'
                  }}>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      Total Général
                    </div>
                    <div style={{ fontSize: isMobile ? '1rem' : '1.15rem', fontWeight: 800, color: '#f8fafc', marginTop: '2px' }}>
                      {totalGlobal.toFixed(3)} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}>DT</span>
                    </div>
                  </div>

                  <div style={{
                    background: '#1e293b',
                    padding: isMobile ? '8px 10px' : '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid rgba(56, 189, 248, 0.35)'
                  }}>
                    <div style={{ fontSize: '0.72rem', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                      🏛️ Tiers CNAM
                    </div>
                    <div style={{ fontSize: isMobile ? '1rem' : '1.15rem', fontWeight: 800, color: '#38bdf8', marginTop: '2px' }}>
                      {totalPartCnam.toFixed(3)} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0284c7' }}>DT</span>
                    </div>
                  </div>
                </div>

                {/* Ligne 2 : NET PAYÉ PATIENT mise en valeur, pleine largeur, aucun débordement */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(74, 222, 128, 0.12) 0%, rgba(34, 197, 94, 0.22) 100%)',
                  padding: isMobile ? '10px 14px' : '12px 18px',
                  borderRadius: '10px',
                  border: '1.5px solid #4ade80',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#86efac', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>💳</span> NET PAYÉ PATIENT
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#a7f3d0' }}>
                      {modeReglement === 'gratuit' ? 'Prise en charge gracieuse (0 DT)' : modeReglement === 'cnam_apci' ? 'Prise en charge 100% CNAM' : 'Règlement immédiat au cabinet'}
                    </div>
                  </div>
                  <div style={{ fontSize: isMobile ? '1.35rem' : '1.6rem', fontWeight: 900, color: '#4ade80', textShadow: '0 2px 8px rgba(74, 222, 128, 0.25)', whiteSpace: 'nowrap' }}>
                    {totalPartPatient.toFixed(3)} <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>DT</span>
                  </div>
                </div>
              </div>

              {/* Observations */}
              <div style={{ marginTop: '14px' }}>
                <input
                  type="text"
                  placeholder="Note ou observation pour cette facture (optionnel)..."
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                />
              </div>

              {/* Boutons d'Action Validation & Impression - Responsives & Ergonomiques */}
              <div className="billing-responsive-actions" style={{
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                justifyContent: isMobile ? 'stretch' : 'flex-end',
                flexWrap: 'wrap',
                gap: '10px',
                marginTop: '18px',
                width: '100%',
                boxSizing: 'border-box'
              }}>
                <button
                  type="button"
                  className="billing-btn-print"
                  onClick={() => handleSaveInvoice(true)}
                  style={{
                    width: isMobile ? '100%' : 'auto',
                    padding: isMobile ? '14px 16px' : '11px 22px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: isMobile ? '0.98rem' : '0.95rem',
                    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    order: isMobile ? 1 : 3
                  }}
                >
                  <span>🖨️</span> Valider & Imprimer Quittance
                </button>

                <button
                  type="button"
                  className="billing-btn-save"
                  onClick={() => handleSaveInvoice(false)}
                  style={{
                    width: isMobile ? '100%' : 'auto',
                    padding: isMobile ? '13px 16px' : '11px 20px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: isMobile ? '0.94rem' : '0.92rem',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    order: isMobile ? 2 : 2
                  }}
                >
                  <span>💾</span> Valider l'Encaissement
                </button>

                <button
                  type="button"
                  className="billing-btn-reset"
                  onClick={() => {
                    setSelectedActes([]);
                    setMontantRecu('');
                    setObservations('');
                  }}
                  style={{
                    width: isMobile ? '100%' : 'auto',
                    padding: isMobile ? '11px 14px' : '11px 18px',
                    borderRadius: '10px',
                    background: isMobile ? '#1e293b' : 'transparent',
                    border: '1px solid #475569',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    order: isMobile ? 3 : 1
                  }}
                >
                  <span>🔄</span> Réinitialiser
                </button>
              </div>
            </div>
          </div>

          {/* Section rapide : Derniers règlements avec bouton de suppression immédiate */}
          {invoicesList.length > 0 && (
            <div style={{
              gridColumn: '1 / -1',
              background: '#1e293b',
              padding: isMobile ? '14px' : '16px 20px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              maxWidth: '100%',
              overflowX: 'hidden',
              boxSizing: 'border-box'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: isMobile ? 'flex-start' : 'center',
                flexDirection: isMobile ? 'column' : 'row',
                gap: '4px',
                marginBottom: '14px'
              }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⏱️</span> Derniers Paiements Enregistrés ({invoicesList.slice(0, 5).length})
                </h4>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  Possibilité de ré-imprimer ou de supprimer immédiatement en cas d'erreur
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', boxSizing: 'border-box' }}>
                {invoicesList.slice(0, 5).map(inv => (
                  <div
                    key={inv.id}
                    style={{
                      background: '#0f172a',
                      padding: isMobile ? '12px' : '14px 16px',
                      borderRadius: '10px',
                      border: '1px solid #334155',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                  >
                    {/* Ligne 1 : N° Facture, Date & Badge Régime */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, color: '#38bdf8', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                          {inv.numFacture || `FAC-${inv.id}`}
                        </span>
                        <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{inv.date}</span>
                      </div>
                      <span style={{
                        fontSize: '0.72rem',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        background: inv.modeReglement === 'gratuit' ? 'rgba(168, 85, 247, 0.2)' : inv.modeReglement === 'cnam_apci' ? 'rgba(217, 119, 6, 0.2)' : inv.modeReglement === 'cnam_mo' ? 'rgba(5, 150, 105, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                        color: inv.modeReglement === 'gratuit' ? '#c084fc' : inv.modeReglement === 'cnam_apci' ? '#fbbf24' : inv.modeReglement === 'cnam_mo' ? '#34d399' : '#38bdf8'
                      }}>
                        {inv.modeReglement === 'gratuit' ? '🎁 Gratuit' : inv.modeReglement === 'cnam_apci' ? '★ APCI 100%' : inv.modeReglement === 'cnam_mo' ? '🏛️ CNAM MO' : '💵 Comptant'}
                      </span>
                    </div>

                    {/* Ligne 2 : Patient et Montant */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>
                        {inv.patientName}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Payé : </span>
                        <strong style={{ color: '#4ade80', fontSize: '1.05rem' }}>{(inv.partPatient || 0).toFixed(3)} DT</strong>
                        {inv.partCnam > 0 && (
                          <span style={{ color: '#38bdf8', fontSize: '0.75rem', marginLeft: '6px' }}>
                            (CNAM: {(inv.partCnam || 0).toFixed(3)} DT)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ligne 3 : Actions Ré-imprimer / Supprimer */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(255, 255, 255, 0.06)'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          const pat = patients.find(p => p.id === inv.patientId) || {
                            fullname: inv.patientName,
                            cnamid: inv.patientCnamId,
                            caisse: inv.patientCaisse,
                            cin: inv.patientCin,
                            apci: inv.patientApci,
                            apciLabel: inv.patientApciLabel
                          };
                          generateReceiptReport(pat, inv);
                        }}
                        style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                          border: 'none',
                          color: '#fff',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                        title="Ré-imprimer la quittance en PDF"
                      >
                        <span>🖨️</span> Quittance
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteInvoice(inv)}
                        style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          background: 'rgba(239, 68, 68, 0.15)',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          color: '#f87171',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                        title="Supprimer définitivement ce paiement"
                      >
                        <span>🗑️</span> Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
  );
}
