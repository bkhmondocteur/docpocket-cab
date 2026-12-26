import React, { useState, useEffect } from 'react';
import { 
  getAllPatients, 
  getConsultationsByPatient, 
  getPrescriptionsByPatient,
  deletePrescriptionById,
  saveConsultation, 
  updateWaitingStatus,
  checkConsultationHasInvoice,
  setUnsettledConsultation,
  onDataChange,
  searchPatientsRanked
} from '../services/patientStorage';
import { generateConsultationReport } from '../services/reportGenerator';
import { generatePrescriptionReport } from '../services/prescriptionReportGenerator';
import { generateMedicalRestCertificate } from '../services/certificateReportGenerator';
import { getPrescriptionMetadataBadge } from '../services/prescriptionPersistenceHelper';
import { 
  getSavedMotifs, 
  getSavedDiagnostics, 
  saveMotifSuggestion, 
  saveDiagnosticSuggestion, 
  filterMotifSuggestions, 
  filterDiagnosticSuggestions 
} from '../services/clinicalSuggestionsService';
import DeleteConsultationModal from './DeleteConsultationModal';
import CertificateModal from './CertificateModal';
import ExamPrescriptionModal from './ExamPrescriptionModal';
import TemplateLayoutEditorModal from './TemplateLayoutEditorModal';

function ConsultationView({ 
  initialPatient = null, 
  waitingEntry = null, 
  consultationToEdit = null, 
  onOpenPrescription = null,
  onOpenBilling = null,
  onOpenAppointment = null,
  onPatientChange = null,
  onRequirePayment = null,
  onFinished 
}) {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatient ? String(initialPatient.id) : '');
  const [selectedPatient, setSelectedPatient] = useState(initialPatient || null);
  const [consultationsHistory, setConsultationsHistory] = useState([]);
  const [patientPrescriptions, setPatientPrescriptions] = useState([]);
  const [searchPatient, setSearchPatient] = useState('');
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  // État pour la suppression sécurisée d'une consultation par code PIN
  const [consultationToDelete, setConsultationToDelete] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showCertifModal, setShowCertifModal] = useState(false);
  const [showExamModal, setShowExamModal] = useState(false);
  const [showTemplateEditorModal, setShowTemplateEditorModal] = useState(false);
  const [examModalType, setExamModalType] = useState('biologie');
  const [editingExamPrescription, setEditingExamPrescription] = useState(null);

  const ensureConsultationIdBeforeChildAction = async () => {
    if (formData.id) return formData;
    const hasClinicalInput = Boolean(
      formData.motif ||
      formData.diagnostic ||
      formData.examenClinique ||
      formData.taMax ||
      formData.poids ||
      formData.temperature
    );
    if (!hasClinicalInput) return formData;
    try {
      const consultId = await saveConsultation(formData);
      const finalId = consultId || formData.id || null;
      if (finalId) {
        const updated = { ...formData, id: finalId };
        setFormData(updated);
        return updated;
      }
    } catch (e) {
      console.warn('Sauvegarde préalable consultation avant examen:', e);
    }
    return formData;
  };

  const handleOpenBioPrescription = async () => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient avant de prescrire un bilan biologique.");
      return;
    }
    await ensureConsultationIdBeforeChildAction();
    setEditingExamPrescription(null);
    setExamModalType('biologie');
    setShowExamModal(true);
  };

  const handleOpenRadioPrescription = async () => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient avant de prescrire des examens radiologiques.");
      return;
    }
    await ensureConsultationIdBeforeChildAction();
    setEditingExamPrescription(null);
    setExamModalType('imagerie');
    setShowExamModal(true);
  };

  const handleRequestDeleteConsultation = (consult) => {
    setConsultationToDelete(consult);
    setIsDeleteModalOpen(true);
  };

  const handleConsultationDeleted = (deletedId) => {
    setConsultationsHistory(prev => prev.filter(c => c.id !== deletedId));
    if (formData.id === deletedId) {
      setFormData({
        id: null,
        patientId: selectedPatient ? String(selectedPatient.id) : '',
        patientName: selectedPatient ? `${selectedPatient.nom} ${selectedPatient.prenom}` : '',
        date: new Date().toISOString().split('T')[0],
        heure: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        motif: '',
        taMax: '',
        taMin: '',
        poids: '',
        taille: '',
        bmi: '',
        pouls: '',
        temperature: '',
        spo2: '',
        examGeneral: '',
        examORL: '',
        examRespiratoire: '',
        examHemodynamique: '',
        examNeurologique: '',
        examAbdominal: '',
        examMusculosquelettique: '',
        examReste: '',
        examenClinique: '',
        diagnostic: '',
        isApci: false,
        reposJours: 0,
        reposDebut: ''
      });
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Suggestions intelligentes persistantes de motifs et diagnostics
  const [savedMotifs, setSavedMotifs] = useState(() => getSavedMotifs());
  const [savedDiagnostics, setSavedDiagnostics] = useState(() => getSavedDiagnostics());

  // Formulaire d'examen clinique & constantes
  const [formData, setFormData] = useState({
    id: consultationToEdit ? consultationToEdit.id : null,
    patientId: initialPatient ? String(initialPatient.id) : (consultationToEdit ? String(consultationToEdit.patientId) : ''),
    patientName: initialPatient ? `${initialPatient.nom} ${initialPatient.prenom}` : (consultationToEdit ? consultationToEdit.patientName : ''),
    date: consultationToEdit ? consultationToEdit.date : new Date().toISOString().split('T')[0],
    heure: consultationToEdit ? consultationToEdit.heure : new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    motif: consultationToEdit ? (consultationToEdit.motif || '') : (waitingEntry ? (waitingEntry.motif || '') : ''),
    // Constantes biométriques
    taMax: consultationToEdit?.taMax || '',
    taMin: consultationToEdit?.taMin || '',
    poids: consultationToEdit?.poids || '',
    taille: consultationToEdit?.taille || '',
    bmi: consultationToEdit?.bmi || '',
    pouls: consultationToEdit?.pouls || '',
    temperature: consultationToEdit?.temperature || '',
    spo2: consultationToEdit?.spo2 || '',
    // Rubriques d'examen clinique structuré
    examGeneral: consultationToEdit?.examGeneral || '',
    examORL: consultationToEdit?.examORL || '',
    examRespiratoire: consultationToEdit?.examRespiratoire || '',
    examHemodynamique: consultationToEdit?.examHemodynamique || '',
    examNeurologique: consultationToEdit?.examNeurologique || '',
    examAbdominal: consultationToEdit?.examAbdominal || '',
    examMusculosquelettique: consultationToEdit?.examMusculosquelettique || '',
    examReste: consultationToEdit?.examReste || '',
    // Ancien champ rétrocompatible
    examenClinique: consultationToEdit?.examenClinique || '',
    diagnostic: consultationToEdit?.diagnostic || '',
    isApci: consultationToEdit?.isApci || false,
    // Arrêt de travail / repos
    reposJours: consultationToEdit?.reposJours || 0,
    reposDebut: consultationToEdit?.reposDebut || ''
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialPatient && String(initialPatient.id) !== String(selectedPatientId)) {
      setSelectedPatientId(String(initialPatient.id));
      setSelectedPatient(initialPatient);
    }
  }, [initialPatient]);

  useEffect(() => {
    loadPatientsAndHistory();
  }, [selectedPatientId]);

  const refreshConsultationsAndPrescriptions = async (patId) => {
    if (!patId) return;
    try {
      const [consultList, prescList] = await Promise.all([
        getConsultationsByPatient(patId),
        getPrescriptionsByPatient(patId)
      ]);
      setConsultationsHistory(consultList);
      setPatientPrescriptions(prescList);
    } catch (err) {
      console.error('Erreur rafraîchissement historique:', err);
    }
  };

  // Maintenir l'historique à jour en arrière-plan si une consultation ou prescription change
  useEffect(() => {
    if (!selectedPatientId) return;
    return onDataChange((evt) => {
      if (
        evt.action === 'delete_consultation' ||
        evt.action === 'save_prescription' ||
        evt.action === 'delete_prescription' ||
        evt.action === 'bridge_sync_complete' ||
        evt.action === 'restore_complete' ||
        evt.action === 'patient_bundle_merged'
      ) {
        refreshConsultationsAndPrescriptions(selectedPatientId);
      }
    });
  }, [selectedPatientId]);

  const loadPatientsAndHistory = async () => {
    try {
      const allP = await getAllPatients();
      setPatients(allP);

      if (selectedPatientId) {
        const found = allP.find(p => String(p.id) === String(selectedPatientId));
        setSelectedPatient(found || null);
        if (found && onPatientChange && String(initialPatient?.id) !== String(found.id)) {
          onPatientChange(found);
        }
        if (found && !consultationToEdit) {
          const nextPid = String(found.id);
          const nextName = `${found.nom} ${found.prenom}`;
          const nextApci = Boolean(found.apci);
          setFormData(prev => {
            if (prev.patientId === nextPid && prev.patientName === nextName && prev.isApci === nextApci) {
              return prev;
            }
            return {
              ...prev,
              patientId: nextPid,
              patientName: nextName,
              isApci: nextApci
            };
          });
        }

        const [patientConsults, patientPrescList] = await Promise.all([
          getConsultationsByPatient(selectedPatientId),
          getPrescriptionsByPatient(selectedPatientId)
        ]);
        setConsultationsHistory(patientConsults);
        setPatientPrescriptions(patientPrescList);
      } else {
        setSelectedPatient(null);
        setConsultationsHistory([]);
        setPatientPrescriptions([]);
      }
    } catch (err) {
      console.error('Erreur chargement données consultation:', err);
    }
  };

  // Calcul dynamique de l'IMC (Indice de Masse Corporelle)
  const calculateBMI = (poidsKg, tailleCm) => {
    if (!poidsKg || !tailleCm) return '';
    const p = parseFloat(poidsKg);
    const t = parseFloat(tailleCm) / 100;
    if (isNaN(p) || isNaN(t) || t <= 0) return '';
    const bmiVal = (p / (t * t)).toFixed(1);
    return bmiVal;
  };

  const handlePoidsChange = (val) => {
    const newBmi = calculateBMI(val, formData.taille);
    setFormData(prev => ({ ...prev, poids: val, bmi: newBmi }));
  };

  const handleTailleChange = (val) => {
    const newBmi = calculateBMI(formData.poids, val);
    setFormData(prev => ({ ...prev, taille: val, bmi: newBmi }));
  };

  const getBmiInterpretation = (bmi) => {
    const num = parseFloat(bmi);
    if (isNaN(num) || num <= 0) return null;
    if (num < 18.5) return { label: 'Insuffisance pondérale', color: '#38bdf8' };
    if (num < 25) return { label: 'Poids normal', color: '#4ade80' };
    if (num < 30) return { label: 'Surpoids', color: '#facc15' };
    return { label: 'Obésité', color: '#f87171' };
  };

  const bmiInfo = getBmiInterpretation(formData.bmi);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.patientId) {
      alert('Veuillez sélectionner un patient avant de valider la consultation.');
      return;
    }

    try {
      setSaving(true);
      // Mémorisation automatique dans la base de données de suggestions
      if (formData.motif) {
        saveMotifSuggestion(formData.motif);
        setSavedMotifs(getSavedMotifs());
      }
      if (formData.diagnostic) {
        saveDiagnosticSuggestion(formData.diagnostic);
        setSavedDiagnostics(getSavedDiagnostics());
      }

      const consultId = await saveConsultation(formData);
      const finalId = consultId || formData.id;
      const savedConsult = { ...formData, id: finalId };
      setFormData(prev => ({ ...prev, id: finalId }));

      // Si la consultation provenait de la salle d'attente, marquer automatiquement comme terminée
      if (waitingEntry && waitingEntry.id) {
        await updateWaitingStatus(waitingEntry.id, 'finished');
      }

      // Vérifier si cette consultation a déjà un règlement enregistré
      const hasInvoice = await checkConsultationHasInvoice(savedConsult.id);

      if (!hasInvoice) {
        const pat = selectedPatient || { id: formData.patientId, nom: formData.patientName };
        const unsettled = {
          consultationId: savedConsult.id,
          patientId: pat.id,
          patientName: pat.fullname || (pat.nom ? `${pat.nom} ${pat.prenom || ''}` : formData.patientName),
          patientCin: pat.cin || '',
          patientCnamId: pat.cnamid || '',
          patientCaisse: pat.caisse || 'CNSS',
          filiere: pat.filiere || 'Privée',
          isApci: Boolean(pat.apci && pat.apci !== 'AUCUNE'),
          date: savedConsult.date,
          heure: savedConsult.heure,
          motif: savedConsult.motif
        };
        setUnsettledConsultation(unsettled);

        if (onRequirePayment) {
          onRequirePayment(unsettled);
        } else if (onFinished) {
          onFinished();
        }
      } else {
        alert("✓ Consultation médicale enregistrée avec succès dans le dossier du patient !");
        if (onFinished) {
          onFinished();
        } else {
          // Réinitialiser les champs d'examen pour une prochaine consultation
          setFormData(prev => ({
            ...prev,
            id: null,
            motif: '',
            taMax: '',
            taMin: '',
            poids: '',
            taille: '',
            bmi: '',
            pouls: '',
            temperature: '',
            spo2: '',
            examGeneral: '',
            examORL: '',
            examRespiratoire: '',
            examHemodynamique: '',
            examNeurologique: '',
            examAbdominal: '',
            examMusculosquelettique: '',
            examReste: '',
            examenClinique: '',
            diagnostic: '',
            reposJours: 0,
            reposDebut: ''
          }));
          await loadPatientsAndHistory();
        }
      }
    } catch (err) {
      alert("Erreur lors de l'enregistrement : " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Rédiger l'ordonnance rattachée à cette consultation avec sauvegarde préalable automatique
  const handleOpenPrescriptionWithSave = async () => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient avant de rédiger l'ordonnance.");
      return;
    }
    try {
      setSaving(true);
      if (formData.motif) {
        saveMotifSuggestion(formData.motif);
        setSavedMotifs(getSavedMotifs());
      }
      if (formData.diagnostic) {
        saveDiagnosticSuggestion(formData.diagnostic);
        setSavedDiagnostics(getSavedDiagnostics());
      }
      const consultId = await saveConsultation(formData);
      const finalId = consultId || formData.id || Date.now();
      const consultData = { ...formData, id: finalId };
      setFormData(consultData);
      if (onOpenPrescription) {
        onOpenPrescription(selectedPatient, consultData);
      }
    } catch (e) {
      console.warn("Sauvegarde préalable consultation:", e);
      if (onOpenPrescription) {
        onOpenPrescription(selectedPatient, formData);
      }
    } finally {
      setSaving(false);
    }
  };

  // Établir la quittance / facture rattachée à cette consultation avec sauvegarde préalable automatique
  const handleOpenBillingWithSave = async () => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient avant d'établir la quittance.");
      return;
    }
    try {
      setSaving(true);
      if (formData.motif) {
        saveMotifSuggestion(formData.motif);
        setSavedMotifs(getSavedMotifs());
      }
      if (formData.diagnostic) {
        saveDiagnosticSuggestion(formData.diagnostic);
        setSavedDiagnostics(getSavedDiagnostics());
      }
      const consultId = await saveConsultation(formData);
      const finalId = consultId || formData.id || Date.now();
      const consultData = { ...formData, id: finalId };
      setFormData(consultData);
      if (onOpenBilling) {
        onOpenBilling(selectedPatient, consultData);
      }
    } catch (e) {
      console.warn("Sauvegarde préalable consultation:", e);
      if (onOpenBilling) {
        onOpenBilling(selectedPatient, formData);
      }
    } finally {
      setSaving(false);
    }
  };

  // Planifier un rendez-vous rattaché à cette consultation avec sauvegarde préalable automatique
  const handleOpenAppointmentWithSave = async () => {
    if (!selectedPatient) {
      alert("Veuillez sélectionner un patient avant de créer un rendez-vous.");
      return;
    }
    try {
      setSaving(true);
      if (formData.motif) {
        saveMotifSuggestion(formData.motif);
        setSavedMotifs(getSavedMotifs());
      }
      if (formData.diagnostic) {
        saveDiagnosticSuggestion(formData.diagnostic);
        setSavedDiagnostics(getSavedDiagnostics());
      }
      const consultId = await saveConsultation(formData);
      const finalId = consultId || formData.id || Date.now();
      const consultData = { ...formData, id: finalId };
      setFormData(consultData);
      if (onOpenAppointment) {
        onOpenAppointment(selectedPatient, consultData);
      }
    } catch (e) {
      console.warn("Sauvegarde préalable consultation:", e);
      if (onOpenAppointment) {
        onOpenAppointment(selectedPatient, formData);
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredPatients = patients.filter(p =>
    p.nom.toLowerCase().includes(searchPatient.toLowerCase()) ||
    p.prenom.toLowerCase().includes(searchPatient.toLowerCase()) ||
    (p.telephone && p.telephone.includes(searchPatient))
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* En-tête Consultation Adaptatif */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        background: '#1e293b',
        padding: '16px 20px',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#f8fafc', fontWeight: 600 }}>
              🩺 Examen Clinique & Consultation
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              Saisie des constantes biométriques, diagnostic et observations médicales
            </span>
          </div>
        </div>

        {/* Sélecteur de patient sans menu déroulant avec recherche rapide */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {selectedPatient ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1.5px solid #38bdf8',
              padding: '6px 12px',
              borderRadius: '8px'
            }}>
              <span style={{ fontSize: '1rem' }}>👤</span>
              <div>
                <strong style={{ color: '#fff', fontSize: '0.9rem' }}>
                  {selectedPatient.nom} {selectedPatient.prenom}
                </strong>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '8px' }}>
                  {selectedPatient.cin ? `CIN: ${selectedPatient.cin}` : (selectedPatient.telephone || '')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPatientId('');
                  setSelectedPatient(null);
                  setSearchPatient('');
                }}
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
                title="Changer de patient"
              >
                ✕ Changer
              </button>
            </div>
          ) : (
            <div style={{ position: 'relative', width: isMobile ? '100%' : '300px' }}>
              <input
                type="text"
                placeholder="🔍 Rechercher patient (nom, CIN...)"
                value={searchPatient}
                onChange={(e) => setSearchPatient(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: '#0f172a',
                  border: '1px solid #38bdf8',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem'
                }}
              />
              {searchPatient.trim() && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '4px',
                  background: '#1e293b',
                  border: '1px solid #38bdf8',
                  borderRadius: '8px',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  zIndex: 50,
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
                }}>
                  {searchPatientsRanked(patients, searchPatient, 12)
                    .map(p => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPatientId(String(p.id));
                          setSelectedPatient(p);
                          setSearchPatient('');
                          if (onPatientChange) onPatientChange(p);
                        }}
                        style={{
                          padding: '8px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(255,255,255,0.06)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <strong style={{ color: '#fff', fontSize: '0.85rem' }}>{p.nom} {p.prenom}</strong>
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{p.cin ? `CIN: ${p.cin}` : (p.telephone || '')}</span>
                      </div>
                    ))
                  }
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!selectedPatient ? (
        <div style={{
          padding: '60px',
          textAlign: 'center',
          background: '#0f172a',
          borderRadius: '12px',
          border: '1px dashed rgba(255, 255, 255, 0.1)'
        }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>👥</div>
          <h3 style={{ color: '#f8fafc', margin: '0 0 6px 0' }}>Aucun patient sélectionné</h3>
          <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.9rem' }}>
            Veuillez sélectionner un patient ci-dessus ou depuis la Salle d'Attente pour débuter l'examen clinique.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Bandeau d'identité du patient & Rappels d'antécédents adaptatif */}
          <div style={{
            background: 'linear-gradient(90deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.9) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f8fafc' }}>
                  {(selectedPatient.civility && !/mari|celib|veuf|divorc/i.test(selectedPatient.civility))
                    ? selectedPatient.civility
                    : (selectedPatient.gender === 'F' ? ((selectedPatient.etat_civil === 'Célibataire' || /celib/i.test(selectedPatient.civility || '')) ? 'Mlle' : 'Mme') : 'M.')
                  } {selectedPatient.nom} {selectedPatient.prenom}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.12)', padding: '2px 8px', borderRadius: '4px' }}>
                  Fiche N° {selectedPatient.numfch || '-'}
                </span>
                {selectedPatient.apci && (
                  <span style={{ fontSize: '0.8rem', color: '#facc15', background: 'rgba(234, 179, 8, 0.15)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                    APCI {selectedPatient.apci}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '4px' }}>
                {selectedPatient.gender === 'F' ? 'Femme' : 'Homme'} • 💍 {selectedPatient.etat_civil || (/mari/i.test(selectedPatient.civility || '') ? 'Marié(e)' : 'Célibataire')} • Né(e) le {selectedPatient.birthdate || 'Inconnue'} • Tél : {selectedPatient.telephone || '-'} • Caisse : {selectedPatient.caisse || 'Sans caisse'}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              {/* Alerte Allergie */}
              {selectedPatient.allergies && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600
                }}>
                  ⚠️ Allergie : {selectedPatient.allergies}
                </div>
              )}

              {/* Bouton Résumé PDF rapide */}
              <button
                type="button"
                onClick={() => generateConsultationReport(selectedPatient, formData)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.3)'
                }}
                title="Générer, imprimer ou sauvegarder le document médical A4"
              >
                📄 Résumé PDF
              </button>

              {/* Bouton vers Ordonnance Médocs */}
              {onOpenPrescription && (
                <button
                  type="button"
                  onClick={() => onOpenPrescription(selectedPatient, formData)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: '#fff',
                    border: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
                  }}
                  title="Rédiger une ordonnance pour ce patient (Base Médocs)"
                >
                  💊 Rédiger Ordonnance
                </button>
              )}

              {/* Bouton Créer un RDV */}
              {onOpenAppointment && (
                <button
                  type="button"
                  onClick={handleOpenAppointmentWithSave}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#fff',
                    border: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)'
                  }}
                  title="Planifier un rendez-vous pour ce patient"
                >
                  📅 Créer un RDV
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            {/* Colonne Gauche : Constantes & Examen */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Cadre Constantes Biométriques */}
              <div style={{
                background: '#0f172a',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: '20px'
              }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', color: '#38bdf8', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '8px' }}>
                  📊 Constantes Biométriques & Signes Vitaux
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '14px' }}>
                  {/* TA Systolique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      TA Max (Syst.)
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Ex: 12"
                        value={formData.taMax}
                        onChange={(e) => setFormData({ ...formData, taMax: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>cmHg</span>
                    </div>
                  </div>

                  {/* TA Diastolique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      TA Min (Diast.)
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Ex: 8"
                        value={formData.taMin}
                        onChange={(e) => setFormData({ ...formData, taMin: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>cmHg</span>
                    </div>
                  </div>

                  {/* Pouls */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      Pouls / FC
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        placeholder="Ex: 75"
                        value={formData.pouls}
                        onChange={(e) => setFormData({ ...formData, pouls: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>bpm</span>
                    </div>
                  </div>

                  {/* Température */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      Température
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Ex: 37.2"
                        value={formData.temperature}
                        onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>°C</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '14px', marginTop: '14px' }}>
                  {/* Poids */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      Poids
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Ex: 70"
                        value={formData.poids}
                        onChange={(e) => handlePoidsChange(e.target.value)}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>kg</span>
                    </div>
                  </div>

                  {/* Taille */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      Taille
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        placeholder="Ex: 175"
                        value={formData.taille}
                        onChange={(e) => handleTailleChange(e.target.value)}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>cm</span>
                    </div>
                  </div>

                  {/* Calcul IMC */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      IMC Calculé
                    </label>
                    <div style={{
                      padding: '8px 10px',
                      background: '#1e293b',
                      borderRadius: '6px',
                      border: '1px solid #334155',
                      fontWeight: 700,
                      color: bmiInfo ? bmiInfo.color : '#cbd5e1',
                      fontSize: '0.9rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span>{formData.bmi || '-'}</span>
                      {bmiInfo && (
                        <span style={{ fontSize: '0.7rem', color: bmiInfo.color }}>
                          {bmiInfo.label}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* SpO2 */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      Saturation SaO2
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        placeholder="Ex: 98"
                        value={formData.spo2}
                        onChange={(e) => setFormData({ ...formData, spo2: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.9rem' }}
                      />
                      <span style={{ position: 'absolute', right: '8px', top: '8px', fontSize: '0.75rem', color: '#64748b' }}>%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Motif, Examen Clinique & Diagnostic */}
              <div style={{
                background: '#0f172a',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>
                      Motif de la Consultation
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 500 }}>
                      ⚡ Suggestions mémorisées
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    list="motifs-datalist"
                    autoComplete="off"
                    value={formData.motif}
                    onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
                    placeholder="Saisissez ou choisissez le motif (ex: Syndrome grippal, Toux, Céphalées...)"
                    style={{ width: '100%', padding: '10px 12px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '0.92rem' }}
                  />
                  <datalist id="motifs-datalist">
                    {savedMotifs.map((m, idx) => (
                      <option key={`m-${idx}`} value={m} />
                    ))}
                  </datalist>

                  {/* Suggestions rapides cliquables pour le motif */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>💡 Suggestions :</span>
                    {filterMotifSuggestions(formData.motif, 5).map((sug, idx) => (
                      <button
                        key={`sug-m-${idx}`}
                        type="button"
                        onClick={() => setFormData({ ...formData, motif: sug })}
                        style={{
                          background: formData.motif === sug ? 'rgba(56, 189, 248, 0.25)' : 'rgba(56, 189, 248, 0.1)',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          borderRadius: '12px',
                          color: '#38bdf8',
                          padding: '2px 9px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontWeight: 500,
                          transition: 'all 0.15s'
                        }}
                        title="Cliquer pour insérer ce motif"
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RUBRIQUES D'EXAMEN PHYSIQUE & OBSERVATIONS */}
                <div style={{
                  border: '1px solid rgba(56, 189, 248, 0.2)',
                  borderRadius: '10px',
                  padding: '16px',
                  background: 'rgba(30, 41, 59, 0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#38bdf8', fontWeight: 600 }}>
                    🩺 Examen Physique Structuré par Appareil
                  </h4>

                  {/* 1. Plan Général */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan général :
                    </label>
                    <input
                      type="text"
                      placeholder="État général, asthénie, pâleur, conjonctives, déshydratation, pli cutané..."
                      value={formData.examGeneral}
                      onChange={(e) => setFormData({ ...formData, examGeneral: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 2. Sur le plan ORL (Ajouté directement après le plan général) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#38bdf8', marginBottom: '4px', fontWeight: 600 }}>
                      • Sur le plan ORL :
                    </label>
                    <input
                      type="text"
                      placeholder="Gorge, pharynx, amygdales, tympans/otoscopie, fosses nasales, sinus, adénopathies cervicales..."
                      value={formData.examORL}
                      onChange={(e) => setFormData({ ...formData, examORL: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #0284c7', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 3. Plan Respiratoire */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan respiratoire :
                    </label>
                    <input
                      type="text"
                      placeholder="Murmure vésiculaire, râles crépitants/sibilants, polypnée, tirage, toux..."
                      value={formData.examRespiratoire}
                      onChange={(e) => setFormData({ ...formData, examRespiratoire: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 4. Plan Hémodynamique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan hémodynamique :
                    </label>
                    <input
                      type="text"
                      placeholder="Bruits du cœur réguliers, souffle, œdèmes des membres inférieurs, pouls périphériques..."
                      value={formData.examHemodynamique}
                      onChange={(e) => setFormData({ ...formData, examHemodynamique: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 5. Plan Neurologique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan neurologique :
                    </label>
                    <input
                      type="text"
                      placeholder="Conscience, réflexes ostéo-tendineux, tonus, sensibilité, force motrice..."
                      value={formData.examNeurologique}
                      onChange={(e) => setFormData({ ...formData, examNeurologique: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 6. Plan Abdominal */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan abdominal :
                    </label>
                    <input
                      type="text"
                      placeholder="Abdomen souple, dépressible, indolore, hépatomégalie, splénomégalie, transit..."
                      value={formData.examAbdominal}
                      onChange={(e) => setFormData({ ...formData, examAbdominal: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 7. Plan Musculo-squelettique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Sur le plan musculo-squelettique :
                    </label>
                    <input
                      type="text"
                      placeholder="Mobilité articulaire, rachis, déformations, raideurs, contractures musculaires..."
                      value={formData.examMusculosquelettique}
                      onChange={(e) => setFormData({ ...formData, examMusculosquelettique: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* 8. Reste de l'examen physique */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                      • Reste de l'examen physique :
                    </label>
                    <textarea
                      rows="2"
                      placeholder="Aires ganglionnaires, peau, téguments, thyroïde, etc."
                      value={formData.examReste}
                      onChange={(e) => setFormData({ ...formData, examReste: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#fff', fontSize: '0.85rem', resize: 'vertical' }}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 600 }}>
                      Diagnostic Médical / Conclusion Clinique
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 500 }}>
                      ⚡ Suggestions cliniques mémorisées
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    list="diagnostics-datalist"
                    autoComplete="off"
                    value={formData.diagnostic}
                    onChange={(e) => setFormData({ ...formData, diagnostic: e.target.value })}
                    placeholder="Saisissez ou choisissez le diagnostic (ex: Trachéo-bronchite aiguë, Angine, HTA...)"
                    style={{ width: '100%', padding: '10px 12px', background: '#1e293b', border: '1px solid #38bdf8', borderRadius: '8px', color: '#fff', fontWeight: 500, fontSize: '0.92rem' }}
                  />
                  <datalist id="diagnostics-datalist">
                    {savedDiagnostics.map((d, idx) => (
                      <option key={`d-${idx}`} value={d} />
                    ))}
                  </datalist>

                  {/* Suggestions rapides cliquables pour le diagnostic */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>💡 Suggestions :</span>
                    {filterDiagnosticSuggestions(formData.diagnostic, 5).map((sug, idx) => (
                      <button
                        key={`sug-d-${idx}`}
                        type="button"
                        onClick={() => setFormData({ ...formData, diagnostic: sug })}
                        style={{
                          background: formData.diagnostic === sug ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.1)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '12px',
                          color: '#34d399',
                          padding: '2px 9px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontWeight: 500,
                          transition: 'all 0.15s'
                        }}
                        title="Cliquer pour insérer ce diagnostic"
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>



                {/* ============================================================== */}
                {/* SECTION BASSE : ARRÊT DE TRAVAIL & ACTIONS CLINIQUES / GESTION */}
                {/* ============================================================== */}

                {/* 1. Bloc Arrêt de travail / Repos médical */}
                <div style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  marginTop: '12px',
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'stretch' : 'center',
                  justifyContent: 'space-between',
                  gap: '14px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '1.2rem' }}>🛌</span>
                      <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#e2e8f0' }}>Arrêt de travail (Repos) :</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="number"
                        min="0"
                        value={formData.reposJours}
                        onChange={(e) => setFormData({ ...formData, reposJours: e.target.value })}
                        style={{
                          width: '75px',
                          padding: '7px 10px',
                          background: '#1e293b',
                          border: '1px solid #334155',
                          borderRadius: '6px',
                          color: '#38bdf8',
                          fontWeight: 700,
                          textAlign: 'center',
                          fontSize: '0.95rem'
                        }}
                      />
                      <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>jour(s)</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>à compter du :</span>
                      <input
                        type="date"
                        value={formData.reposDebut}
                        onChange={(e) => setFormData({ ...formData, reposDebut: e.target.value })}
                        style={{
                          padding: '7px 10px',
                          background: '#1e293b',
                          border: '1px solid #334155',
                          borderRadius: '6px',
                          color: '#fff',
                          fontSize: '0.85rem'
                        }}
                      />
                    </div>
                  </div>

                  {Number(formData.reposJours) > 0 && (
                    <button
                      type="button"
                      onClick={() => generateMedicalRestCertificate(selectedPatient, formData)}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
                        whiteSpace: 'nowrap'
                      }}
                      title="Imprimer directement le certificat médical de repos"
                    >
                      🖨️ Certificat de Repos ({formData.reposJours} j)
                    </button>
                  )}
                </div>

                {/* 2. Barre d'outils Médicale et Clinique (Prescriptions, Examens & Certificats) */}
                <div style={{
                  background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.7) 100%)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  borderRadius: '12px',
                  padding: '16px 18px',
                  marginTop: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
                }}>
                  {/* Titre & Sous-titre du panneau */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '1.1rem' }}>🩺</span>
                      <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#38bdf8', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                        Prescriptions Médicales & Actes Cliniques
                      </span>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      {formData.diagnostic ? (
                        <span>Diagnostic actif : <strong style={{ color: '#38bdf8' }}>{formData.diagnostic}</strong></span>
                      ) : (
                        <span>Sélectionnez ou complétez les actes rattachés</span>
                      )}
                    </span>
                  </div>

                  {/* Grille des 5 boutons d'actions médicales (hauteurs égales, alignés proprement) */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '10px'
                  }}>
                    {/* 1. Ordonnance Médicale */}
                    <button
                      type="button"
                      onClick={handleOpenPrescriptionWithSave}
                      disabled={saving}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 3px 10px rgba(2, 132, 199, 0.35)'
                      }}
                      title="Rédiger une ordonnance médicamenteuse (Base Médocs)"
                    >
                      <span>💊</span>
                      <span>Ordonnance</span>
                    </button>

                    {/* 2. Bilan Biologique */}
                    <button
                      type="button"
                      onClick={handleOpenBioPrescription}
                      disabled={saving}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        border: '1px solid rgba(52, 211, 153, 0.3)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 3px 10px rgba(5, 150, 105, 0.35)'
                      }}
                      title="Prescrire des analyses biologiques avec cases à cocher et recherche"
                    >
                      <span>🧪</span>
                      <span>Bilan Biologique</span>
                    </button>

                    {/* 3. Imagerie Médicale */}
                    <button
                      type="button"
                      onClick={handleOpenRadioPrescription}
                      disabled={saving}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        border: '1px solid rgba(96, 165, 250, 0.3)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 3px 10px rgba(37, 99, 235, 0.35)'
                      }}
                      title="Prescrire radios, échographies, scanners et IRM"
                    >
                      <span>🩻</span>
                      <span>Imagerie Médicale</span>
                    </button>

                    {/* 4. Certificats & Attestations */}
                    <button
                      type="button"
                      onClick={() => setShowCertifModal(true)}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        border: '1px solid rgba(251, 191, 36, 0.3)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 3px 10px rgba(217, 119, 6, 0.35)'
                      }}
                      title="Rédiger un certificat médical (repos, aptitude, présence, etc.)"
                    >
                      <span>📜</span>
                      <span>Certificats</span>
                    </button>

                    {/* 5. Éditeur de Modèles & Mise en page */}
                    <button
                      type="button"
                      onClick={() => setShowTemplateEditorModal(true)}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        border: '1px solid rgba(192, 132, 252, 0.3)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 3px 10px rgba(124, 58, 237, 0.35)'
                      }}
                      title="Ouvrir l'éditeur de modèles d'ordonnances, certificats, rapports et mise en page"
                    >
                      <span>📐</span>
                      <span>Éditeur de Modèles</span>
                    </button>
                  </div>

                  {/* Prescriptions / Examens enregistrés pour cette consultation ou ce patient aujourd'hui */}
                  {(() => {
                    const activePrescs = patientPrescriptions.filter((p) => {
                      if (formData.id && p.consultationId && String(p.consultationId) === String(formData.id)) {
                        return true;
                      }
                      return formData.date && p.date === formData.date;
                    });
                    if (activePrescs.length === 0) return null;
                    return (
                      <div style={{
                        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                        paddingTop: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}>
                        <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 700 }}>
                          📋 Ordonnances &amp; Examens enregistrés ({activePrescs.length}) — réimpression sans doublon :
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {activePrescs.map((p) => {
                            const badge = getPrescriptionMetadataBadge(p);
                            return (
                              <div
                                key={p.id}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '5px 10px',
                                  borderRadius: '8px',
                                  background: '#1e293b',
                                  border: `1px solid ${badge.accentColor}`,
                                  fontSize: '0.78rem'
                                }}
                              >
                                <span style={{ fontWeight: 700, color: badge.textColor }}>{badge.combinedLabel}</span>
                                <span style={{ color: '#cbd5e1' }}>({(p.items || []).length} élém.)</span>
                                <button
                                  type="button"
                                  onClick={() => generatePrescriptionReport(selectedPatient, p, p.priseEnCharge || p.printFormat || p.type)}
                                  style={{
                                    padding: '2px 7px',
                                    borderRadius: '5px',
                                    border: 'none',
                                    background: '#0284c7',
                                    color: '#fff',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                  title="Imprimer ou voir l'aperçu sans créer de doublon"
                                >
                                  🖨️ Imprimer
                                </button>
                                {badge.isExam && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingExamPrescription(p);
                                      setExamModalType(badge.isImg ? 'imagerie' : 'biologie');
                                      setShowExamModal(true);
                                    }}
                                    style={{
                                      padding: '2px 6px',
                                      borderRadius: '5px',
                                      border: '1px solid rgba(255,255,255,0.18)',
                                      background: 'transparent',
                                      color: '#cbd5e1',
                                      fontSize: '0.72rem',
                                      cursor: 'pointer'
                                    }}
                                    title="Modifier cette demande d'examens"
                                  >
                                    ✏️
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (window.confirm("Supprimer cette fiche d'ordonnance/examen ?")) {
                                      await deletePrescriptionById(p.id);
                                      refreshConsultationsAndPrescriptions(selectedPatient.id);
                                    }
                                  }}
                                  style={{
                                    padding: '2px 6px',
                                    borderRadius: '5px',
                                    border: 'none',
                                    background: 'rgba(239, 68, 68, 0.15)',
                                    color: '#f87171',
                                    fontSize: '0.72rem',
                                    cursor: 'pointer'
                                  }}
                                  title="Supprimer"
                                >
                                  🗑️
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Ligne 2 : Gestion Administrative, Rendez-vous & Clôture */}
                  <div style={{
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    paddingTop: '12px',
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap'
                  }}>
                    {/* Groupe gauche : Actions administratives secondaires */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: isMobile ? '1 1 100%' : 'none' }}>
                      {onOpenBilling && (
                        <button
                          type="button"
                          onClick={handleOpenBillingWithSave}
                          disabled={saving}
                          style={{
                            padding: '10px 16px',
                            borderRadius: '8px',
                            background: 'rgba(124, 58, 237, 0.18)',
                            border: '1px solid rgba(124, 58, 237, 0.45)',
                            color: '#c084fc',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          title="Établir les honoraires ou la quittance CNAM"
                        >
                          <span>💳</span>
                          <span>Facturer / Quittance</span>
                        </button>
                      )}

                      {onOpenAppointment && (
                        <button
                          type="button"
                          onClick={handleOpenAppointmentWithSave}
                          disabled={saving}
                          style={{
                            padding: '10px 16px',
                            borderRadius: '8px',
                            background: 'rgba(245, 158, 11, 0.18)',
                            border: '1px solid rgba(245, 158, 11, 0.45)',
                            color: '#fbbf24',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          title="Planifier le prochain rendez-vous de ce patient"
                        >
                          <span>📅</span>
                          <span>Créer un RDV</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => generateConsultationReport(selectedPatient, formData)}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '8px',
                          background: 'rgba(56, 189, 248, 0.15)',
                          border: '1px solid rgba(56, 189, 248, 0.4)',
                          color: '#38bdf8',
                          fontWeight: 600,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                        title="Imprimer ou exporter le résumé complet de consultation en PDF"
                      >
                        <span>📄</span>
                        <span>Résumé PDF</span>
                      </button>

                      {formData.id && (
                        <button
                          type="button"
                          onClick={() => handleRequestDeleteConsultation(formData)}
                          style={{
                            padding: '10px 14px',
                            borderRadius: '8px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#f87171',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          title="Supprimer cette consultation (sécurisé par code PIN)"
                        >
                          <span>🗑️</span>
                          <span>Supprimer</span>
                        </button>
                      )}
                    </div>

                    {/* Groupe droite : Bouton principal de validation de consultation */}
                    <div style={{ flex: isMobile ? '1 1 100%' : 'none', marginLeft: isMobile ? 0 : 'auto' }}>
                      <button
                        type="submit"
                        disabled={saving}
                        style={{
                          width: isMobile ? '100%' : 'auto',
                          minWidth: '220px',
                          padding: '12px 28px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '0.96rem',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          cursor: saving ? 'not-allowed' : 'pointer',
                          boxShadow: '0 4px 16px rgba(2, 132, 199, 0.45)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          letterSpacing: '0.3px'
                        }}
                      >
                        <span>💾</span>
                        <span>{saving ? 'Enregistrement en cours...' : 'Valider la Consultation'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Colonne Droite : Historique des Consultations Antérieures */}
            <div style={{
              background: '#0f172a',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '680px'
            }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', color: '#38bdf8', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '8px' }}>
                📜 Historique des Consultations ({consultationsHistory.length})
              </h3>

              <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {consultationsHistory.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: '#64748b' }}>
                    Aucune consultation antérieure enregistrée pour ce patient.
                  </div>
                ) : (
                  consultationsHistory.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setFormData({
                        id: c.id,
                        patientId: String(c.patientId),
                        patientName: c.patientName,
                        date: c.date,
                        heure: c.heure || '',
                        motif: c.motif || '',
                        taMax: c.taMax || '',
                        taMin: c.taMin || '',
                        poids: c.poids || '',
                        taille: c.taille || '',
                        bmi: c.bmi || '',
                        pouls: c.pouls || '',
                        temperature: c.temperature || '',
                        spo2: c.spo2 || '',
                        examGeneral: c.examGeneral || '',
                        examORL: c.examORL || '',
                        examRespiratoire: c.examRespiratoire || '',
                        examHemodynamique: c.examHemodynamique || '',
                        examNeurologique: c.examNeurologique || '',
                        examAbdominal: c.examAbdominal || '',
                        examMusculosquelettique: c.examMusculosquelettique || '',
                        examReste: c.examReste || '',
                        examenClinique: c.examenClinique || '',
                        diagnostic: c.diagnostic || '',
                        isApci: c.isApci || false,
                        reposJours: c.reposJours || 0,
                        reposDebut: c.reposDebut || ''
                      })}
                      style={{
                        padding: '14px',
                        borderRadius: '8px',
                        background: formData.id === c.id ? 'rgba(56, 189, 248, 0.15)' : '#1e293b',
                        borderLeft: `4px solid ${formData.id === c.id ? '#38bdf8' : '#64748b'}`,
                        border: formData.id === c.id ? '1px solid #38bdf8' : 'none',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      title="Cliquer pour charger et réviser cette consultation"
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#cbd5e1', marginBottom: '6px' }}>
                        <strong style={{ color: '#38bdf8' }}>📅 {c.date} ({c.heure || ''})</strong>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              generateConsultationReport(selectedPatient, c);
                            }}
                            style={{ 
                              fontSize: '0.75rem', 
                              color: '#34d399', 
                              background: 'rgba(52, 211, 153, 0.1)', 
                              padding: '2px 6px', 
                              borderRadius: '4px',
                              border: '1px solid rgba(52, 211, 153, 0.3)',
                              cursor: 'pointer' 
                            }}
                            title="Générer / Imprimer le rapport PDF"
                          >
                            📄 PDF
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'underline' }}>📂 Ouvrir</span>
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRequestDeleteConsultation(c);
                            }}
                            style={{ 
                              fontSize: '0.75rem', 
                              color: '#f87171', 
                              background: 'rgba(239, 68, 68, 0.12)', 
                              padding: '2px 7px', 
                              borderRadius: '4px', 
                              border: '1px solid rgba(239, 68, 68, 0.3)', 
                              cursor: 'pointer' 
                            }}
                            title="Supprimer définitivement cette consultation"
                          >
                            🗑️
                          </span>
                        </div>
                      </div>

                      {/* Constantes de la visite */}
                      <div style={{ display: 'flex', gap: '10px', fontSize: '0.8rem', color: '#94a3b8', margin: '4px 0 8px 0' }}>
                        {c.taMax && <span>TA: <strong style={{ color: '#fff' }}>{c.taMax}/{c.taMin}</strong></span>}
                        {c.poids && <span>Poids: <strong style={{ color: '#fff' }}>{c.poids} kg</strong></span>}
                        {c.temperature && <span>T°: <strong style={{ color: '#fff' }}>{c.temperature}°C</strong></span>}
                        {c.pouls && <span>FC: <strong style={{ color: '#fff' }}>{c.pouls} bpm</strong></span>}
                      </div>

                      <div style={{ color: '#f8fafc', fontWeight: 600 }}>
                        Diagnostic : {c.diagnostic}
                      </div>

                      {c.examenClinique && (
                        <p style={{ margin: '4px 0 0 0', color: '#cbd5e1', whiteSpace: 'pre-wrap', fontSize: '0.8rem' }}>
                          {c.examenClinique}
                        </p>
                      )}

                      {c.reposJours > 0 && (
                        <div style={{ marginTop: '6px', fontSize: '0.75rem', color: '#facc15' }}>
                          🛌 Repos prescrit : {c.reposJours} jours (Début: {c.reposDebut || c.date})
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Modal de confirmation de suppression sécurisée par code PIN */}
      <DeleteConsultationModal
        isOpen={isDeleteModalOpen}
        consultation={consultationToDelete}
        patient={selectedPatient}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setConsultationToDelete(null);
        }}
        onDeleted={handleConsultationDeleted}
      />

      {/* Modal de rédaction de Certificats & Attestations */}
      <CertificateModal
        isOpen={showCertifModal}
        patient={selectedPatient}
        consultation={formData}
        onClose={() => setShowCertifModal(false)}
      />

      {/* Modal de prescription d'examens biologiques et radiologiques */}
      <ExamPrescriptionModal
        isOpen={showExamModal}
        initialType={examModalType}
        patient={selectedPatient}
        consultation={formData}
        initialPrescription={editingExamPrescription}
        onClose={() => {
          setShowExamModal(false);
          setEditingExamPrescription(null);
        }}
        onPrescriptionSaved={() => {
          if (selectedPatient?.id) {
            refreshConsultationsAndPrescriptions(selectedPatient.id);
          }
        }}
      />

      {/* Modal d'édition des modèles et de mise en page */}
      {showTemplateEditorModal && (
        <TemplateLayoutEditorModal
          isOpen={showTemplateEditorModal}
          initialType="certificate"
          patient={selectedPatient}
          consultation={formData}
          onClose={() => setShowTemplateEditorModal(false)}
        />
      )}
    </div>
  );
}

export default React.memo(ConsultationView);
