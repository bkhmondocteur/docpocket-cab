// ==============================================================
// DOCPOCKET CABINET - MODALE DE PRESCRIPTION D'EXAMENS
// BIOLOGIE MÉDICALE & IMAGERIE RADIOLOGIQUE
// Menu complet avec cases à cocher, recherche, ajout d'examens
// et aperçu avant impression (conforme aux habitudes de cabinet)
// ==============================================================

import React, { useState, useEffect, useMemo, useRef } from 'react';
import examensData from '../data/examensAvicenna.json';
import { savePrescription } from '../services/patientStorage';
import { generatePrescriptionReport } from '../services/prescriptionReportGenerator';
import { getPrescriptionSettings, savePrescriptionSettings } from '../services/prescriptionSettingsService';
import { APCI_LIST } from '../constants/medicalConstants';
import {
  buildPrescriptionSignature,
  persistPrescriptionOnce,
  normalizePriseEnCharge
} from '../services/prescriptionPersistenceHelper';
import PrintPreviewModal from './PrintPreviewModal';

const BASE_BIO_EXAMS = examensData?.biologie || [];
const BASE_IMG_EXAMS = examensData?.imagerie || [];

// Profils rapides usuels
const BIO_QUICK_PROFILES = [
  {
    name: 'Bilan Standard / Routine',
    icon: '🩸',
    exams: ['NFS', 'GLYCÉMIE À JEUN', 'URÉE SANGUINE', 'CRÉATININÉMIE', 'IONOGRAMME SANGUIN']
  },
  {
    name: 'Bilan Lipidique',
    icon: '🫀',
    exams: ['CHOLESTÉROLÉMIE', 'HDL CHOLESTEROL', 'LDL CHOLESTEROL', 'TRIGLYCÉRIDÉMIE']
  },
  {
    name: 'Bilan Hépatique',
    icon: '🧪',
    exams: ['ASAT', 'ALAT', 'GAMMA GT', 'PHOSPHATASES ALCALINES', 'BILIRUBINE TOTALE']
  },
  {
    name: 'Bilan Rénal & Urinaire',
    icon: '🧬',
    exams: ['CRÉATININÉMIE', 'URÉE SANGUINE', 'PROTEINURIE DE 24H', 'ECBU']
  },
  {
    name: 'Inflammatoire & Infectieux',
    icon: '🦠',
    exams: ['CRP', 'VS', 'NFS']
  },
  {
    name: 'Bilan Diabète Suivi',
    icon: '🍬',
    exams: ['GLYCÉMIE À JEUN', 'HÉMOGLOBINE GLYCOSYLÉE', 'MICROALBUMINURIE', 'CRÉATININÉMIE', 'BILAN MARTIAL']
  },
  {
    name: 'Thyroïde & Vitamines',
    icon: '🦋',
    exams: ['TSH', 'FT4 L', 'VITAMINE D', 'FERRITINEMIE']
  },
  {
    name: 'Hémostase & Pré-op',
    icon: '🩺',
    exams: ['NFS', 'TP', 'TCK', 'INR', 'GS']
  }
];

const IMG_QUICK_PROFILES = [
  {
    name: 'Thorax & Poumons',
    icon: '🩻',
    exams: ['RADIOGRAPHIE DU THORAX F', 'RADIOGRAPHIE DU THORAX : UNE INCIDENCE']
  },
  {
    name: 'Abdomen & Pelvis',
    icon: '🔊',
    exams: ['ECHOGRAPHIE ABDOMINALE', 'ECHOGRAPHIE ABDOMINO-PELVIENNE', 'RADIOGRAPHIE ASP']
  },
  {
    name: 'Rachis & Dos',
    icon: '🦴',
    exams: ['RADIOGRAPHIE RACHIS LOMBAIRE F ET P', 'RADIOGRAPHIE DU RACHIS CERVICAL F+ P', 'IRM DU RACHIS LOMBAIRE']
  },
  {
    name: 'Articulations & Membres',
    icon: '🦵',
    exams: ['RADIOGRAPHIE DES GENOUS DROIT ET GAUCHE F+P', 'RADIOGRAPHIE DE L\'EPAULE DROIT F ET P', 'ECHOGRAPHIE ARTICULAIRE']
  },
  {
    name: 'Cerveau & Crâne',
    icon: '🧠',
    exams: ['SCANNER CEREBRAL', 'TDM CÉRÉBRALE', 'IRM CÉRÉBRALE']
  },
  {
    name: 'Doppler Vasculaire',
    icon: '🩸',
    exams: ['ECHO DOPPLER DES VAISSEAUX DU COU', 'ECHO-DOPPLER DES VAISSEAUX DES MEMBRES INFERIEURS']
  },
  {
    name: 'Sénologie',
    icon: '🎗️',
    exams: ['MAMMOGRAPHIE + ÉCHO : EXAMEN COMPLET', 'ECHOGRAPHIE MAMMAIRE']
  },
  {
    name: 'Scanners (TDM)',
    icon: '📡',
    exams: ['TDM THORACIQUE', 'TDM ABDOMINO-PELVIENNE', 'TDM THORACO-ABDOMINALE']
  }
];

// Catégories thématiques
const BIO_CATEGORIES = [
  { id: 'all', label: 'Toutes les analyses (A-Z)', icon: '📋' },
  { id: 'custom', label: 'Mes analyses ajoutées', icon: '⭐' },
  { id: 'hemato', label: 'Hématologie & Coagulation', icon: '🩸', pattern: /nfs|plaquette|reticulo|frottis|coombs|sang|tp|tck|inr|dimer|vgm|hb|hemoglob|groupage|gs|tc/i },
  { id: 'biochimie', label: 'Biochimie & Diabète', icon: '🍬', pattern: /glycem|sucre|ur[eé]e|creat|ionog|calc|phosph|magnes|acide urique|uric|protid|albumin|epp|fer|ferrit|martial/i },
  { id: 'lipides', label: 'Lipides & Cardiaque', icon: '🫀', pattern: /cholest|hdl|ldl|triglyc|cpk|tropo|bnp|ldh|apolip/i },
  { id: 'hepatique', label: 'Hépatique & Pancréatique', icon: '🧪', pattern: /asat|alat|transam|gamma|ggt|phosphatase|bilirub|lipase|amylas/i },
  { id: 'infectieux', label: 'Infectieux, Urines & Bactério', icon: '🦠', pattern: /ecbu|urines|culot|copro|selle|parasit|strep|crp|vs|vitesse|pylori|chlam|leish|goutte/i },
  { id: 'serologie', label: 'Sérologies & Virologie', icon: '🧬', pattern: /hepati|hiv|sida|covid|pcr|serolog|vdrl|tpha|varicelle/i },
  { id: 'hormones', label: 'Hormones & Vitamines', icon: '🦋', pattern: /tsh|t3|t4|thyro|vitam|d3|b12|folate|cortis|acth|prolact|testost|oestrad|fsh|lh|hcg|bhcg|psa|insul/i }
];

const IMG_CATEGORIES = [
  { id: 'all', label: 'Tous les examens (A-Z)', icon: '📋' },
  { id: 'custom', label: 'Mes examens ajoutés', icon: '⭐' },
  { id: 'radio', label: 'Radiographie Standard', icon: '🩻', pattern: /radiograph|radio|rachis|asp|thorax|bassin|genou|epaule|cheville|main|pied|poignet|blond|gril|incidence/i },
  { id: 'echo', label: 'Échographie & Doppler', icon: '🔊', pattern: /echo|doppler|ultras/i },
  { id: 'tdm', label: 'Scanner (TDM)', icon: '📡', pattern: /scanner|tdm|angioscan/i },
  { id: 'irm', label: 'IRM (Résonance Magnétique)', icon: '🧲', pattern: /irm|reson/i },
  { id: 'seno', label: 'Sénologie & Densitométrie', icon: '🎗️', pattern: /mammo|osteo|densit/i }
];

function inferExamTypeLabel(examName, category) {
  const categories = category === 'biologie' ? BIO_CATEGORIES : IMG_CATEGORIES;
  for (const cat of categories) {
    if (cat.pattern && cat.pattern.test(examName)) {
      return cat.label;
    }
  }
  return category === 'biologie' ? 'Bilan Biologique' : 'Imagerie Médicale';
}

export default function ExamPrescriptionModal({
  isOpen = false,
  onClose = () => {},
  initialType = 'biologie', // 'biologie' | 'imagerie'
  patient = null,
  consultation = null,
  initialPrescription = null,
  onPrescriptionSaved = null,
  onOpenLayoutEditor = null
}) {
  const [activeType, setActiveType] = useState(initialType);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedExamsMap, setSelectedExamsMap] = useState(new Map()); // name -> { instruction, category }
  const [selectedExamTypes, setSelectedExamTypes] = useState([]);
  const [customExamTypeInput, setCustomExamTypeInput] = useState('');
  const [priseEnCharge, setPriseEnCharge] = useState('normale'); // 'normale' | 'cnam_mo' | 'cnam_apci'
  const [numCarnet, setNumCarnet] = useState('');
  const [selectedApci, setSelectedApci] = useState(APCI_LIST[0]?.code || '001');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [indication, setIndication] = useState('');
  const [notes, setNotes] = useState('');
  const [newExamInput, setNewExamInput] = useState('');
  const [paperFormat, setPaperFormat] = useState(() => getPrescriptionSettings().pageSize || 'A5');
  const [hideHeader, setHideHeader] = useState(() => Boolean(getPrescriptionSettings().hideHeader));
  const [customBioList, setCustomBioList] = useState([]);
  const [customImgList, setCustomImgList] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savedPrescriptionId, setSavedPrescriptionId] = useState(null);
  const [lastSavedSignature, setLastSavedSignature] = useState('');
  const [savedBannerMsg, setSavedBannerMsg] = useState('');
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [previewPrescription, setPreviewPrescription] = useState(null);

  // Verrous persistants garantissant un enregistrement unique même après 100 impressions
  const wasOpenRef = useRef(false);
  const savedIdRef = useRef(null);
  const lastSignatureRef = useRef('');
  const inFlightSaveRef = useRef(null);

  // Charger les examens personnalisés depuis localStorage
  useEffect(() => {
    try {
      const bioRaw = localStorage.getItem('docpocket_custom_bio_exams');
      if (bioRaw) setCustomBioList(JSON.parse(bioRaw));
      const imgRaw = localStorage.getItem('docpocket_custom_img_exams');
      if (imgRaw) setCustomImgList(JSON.parse(imgRaw));
    } catch (e) {
      console.warn("Erreur lecture examens personnalisés:", e);
    }
  }, []);

  // Synchronisation uniquement à l'ouverture de la modale (ne réinitialise pas après sauvegarde)
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      const s = getPrescriptionSettings();
      setPaperFormat(s.pageSize || 'A5');
      setHideHeader(Boolean(s.hideHeader));
      setSearchQuery('');
      setSelectedCategory('all');
      setNewExamInput('');
      setCustomExamTypeInput('');
      setShowPrintPreview(false);
      setPreviewPrescription(null);
      setSavedBannerMsg('');

      if (initialPrescription && initialPrescription.id) {
        const initDocCat = initialPrescription.documentCategory || initialPrescription.type || initialType || 'biologie';
        const resolvedTab = initDocCat === 'imagerie' || initDocCat === 'radiologie' ? 'imagerie' : 'biologie';
        setActiveType(resolvedTab);
        setDate(initialPrescription.date || new Date().toISOString().split('T')[0]);
        setIndication(initialPrescription.indication || '');
        setNotes(initialPrescription.consignes || initialPrescription.notes || '');
        setSelectedExamTypes(Array.isArray(initialPrescription.examTypes) ? initialPrescription.examTypes : []);

        const map = new Map();
        (initialPrescription.items || []).forEach((it) => {
          const cat = it.category || (it.forme === 'Imagerie' ? 'imagerie' : resolvedTab);
          map.set(it.nom, {
            instruction: it.consigne || it.posologie || '',
            category: cat
          });
        });
        setSelectedExamsMap(map);

        const cov = normalizePriseEnCharge(initialPrescription.priseEnCharge || initialPrescription.printFormat);
        setPriseEnCharge(cov);
        setNumCarnet(initialPrescription.numCarnet || patient?.cnamid || '');
        setSelectedApci(initialPrescription.selectedApci || patient?.apci || APCI_LIST[0]?.code || '001');

        savedIdRef.current = initialPrescription.id;
        setSavedPrescriptionId(initialPrescription.id);
        const sig = buildPrescriptionSignature(initialPrescription);
        lastSignatureRef.current = sig;
        setLastSavedSignature(sig);
      } else {
        const startType = initialType || 'biologie';
        setActiveType(startType);
        setDate(new Date().toISOString().split('T')[0]);
        setIndication(consultation?.diagnostic || consultation?.motif || '');
        setNotes(startType === 'biologie' ? 'À jeun le matin du prélèvement.' : '');
        setSelectedExamsMap(new Map());
        setSelectedExamTypes([]);

        if (patient?.apci) {
          setPriseEnCharge('cnam_apci');
        } else if (patient?.cnamid) {
          setPriseEnCharge('cnam_mo');
        } else {
          setPriseEnCharge('normale');
        }
        setNumCarnet(patient?.cnamid || '');
        setSelectedApci(patient?.apci || APCI_LIST[0]?.code || '001');

        savedIdRef.current = null;
        lastSignatureRef.current = '';
        inFlightSaveRef.current = null;
        setSavedPrescriptionId(null);
        setLastSavedSignature('');
      }
    } else if (!isOpen) {
      wasOpenRef.current = false;
    }
  }, [isOpen, initialType, consultation, patient, initialPrescription]);

  const isBio = activeType === 'biologie';
  const themeColor = isBio ? '#059669' : '#0284c7';
  const themeBg = isBio ? 'rgba(5, 150, 105, 0.15)' : 'rgba(2, 132, 199, 0.15)';
  const themeBorder = isBio ? 'rgba(5, 150, 105, 0.35)' : 'rgba(2, 132, 199, 0.35)';

  // Fusionner la base d'origine et les examens personnalisés du médecin
  const allAvailableExams = useMemo(() => {
    const base = isBio ? BASE_BIO_EXAMS : BASE_IMG_EXAMS;
    const custom = isBio ? customBioList : customImgList;
    const set = new Set([...custom, ...base]);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
  }, [isBio, customBioList, customImgList]);

  // Filtrage selon catégorie et recherche
  const filteredExams = useMemo(() => {
    let list = allAvailableExams;
    const categories = isBio ? BIO_CATEGORIES : IMG_CATEGORIES;
    const currentCatObj = categories.find(c => c.id === selectedCategory);

    if (selectedCategory === 'custom') {
      const customSet = new Set(isBio ? customBioList : customImgList);
      list = list.filter(ex => customSet.has(ex));
    } else if (currentCatObj && currentCatObj.pattern) {
      list = list.filter(ex => currentCatObj.pattern.test(ex));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toUpperCase();
      list = list.filter(ex => ex.toUpperCase().includes(q));
    }

    return list;
  }, [allAvailableExams, selectedCategory, searchQuery, isBio, customBioList, customImgList]);

  // Ajouter un nouvel examen personnalisé au catalogue
  const handleAddNewExam = (e) => {
    e?.preventDefault();
    if (!newExamInput.trim()) return;
    const clean = newExamInput.trim().toUpperCase();

    if (isBio) {
      if (!customBioList.includes(clean)) {
        const updated = [clean, ...customBioList];
        setCustomBioList(updated);
        localStorage.setItem('docpocket_custom_bio_exams', JSON.stringify(updated));
      }
    } else {
      if (!customImgList.includes(clean)) {
        const updated = [clean, ...customImgList];
        setCustomImgList(updated);
        localStorage.setItem('docpocket_custom_img_exams', JSON.stringify(updated));
      }
    }

    // Cocher automatiquement le nouvel examen
    toggleExam(clean);
    setNewExamInput('');
  };

  // Supprimer un examen personnalisé
  const handleDeleteCustomExam = (examName, e) => {
    e?.stopPropagation();
    if (!window.confirm(`Supprimer « ${examName} » de vos examens personnalisés ?`)) return;
    if (isBio) {
      const updated = customBioList.filter(x => x !== examName);
      setCustomBioList(updated);
      localStorage.setItem('docpocket_custom_bio_exams', JSON.stringify(updated));
    } else {
      const updated = customImgList.filter(x => x !== examName);
      setCustomImgList(updated);
      localStorage.setItem('docpocket_custom_img_exams', JSON.stringify(updated));
    }
    // Décocher si présent
    if (selectedExamsMap.has(examName)) {
      setSelectedExamsMap(prev => {
        const next = new Map(prev);
        next.delete(examName);
        return next;
      });
    }
  };

  // Cocher / Décocher un examen
  const toggleExam = (examName) => {
    const currentlyChecked = selectedExamsMap.has(examName);
    setSelectedExamsMap(prev => {
      const next = new Map(prev);
      if (next.has(examName)) {
        next.delete(examName);
      } else {
        next.set(examName, {
          instruction: isBio ? 'À jeun' : '',
          category: activeType
        });
      }
      return next;
    });

    if (!currentlyChecked) {
      const inferred = inferExamTypeLabel(examName, activeType);
      setSelectedExamTypes(prev => (prev.includes(inferred) ? prev : [...prev, inferred]));
    }
  };

  // Mettre à jour la consigne/précision d'un examen coché
  const updateInstruction = (examName, instruction) => {
    setSelectedExamsMap(prev => {
      const next = new Map(prev);
      const existing = next.get(examName);
      const category = typeof existing === 'object' ? existing.category : activeType;
      next.set(examName, { instruction, category });
      return next;
    });
  };

  // Cocher tout un profil rapide en 1 clic
  const handleApplyProfile = (profile) => {
    setSelectedExamsMap(prev => {
      const next = new Map(prev);
      profile.exams.forEach(ex => {
        if (!next.has(ex)) {
          next.set(ex, { instruction: '', category: activeType });
        }
      });
      return next;
    });

    setSelectedExamTypes(prev => {
      const next = [...prev];
      profile.exams.forEach(ex => {
        const inferred = inferExamTypeLabel(ex, activeType);
        if (!next.includes(inferred)) next.push(inferred);
      });
      return next;
    });
  };

  // Tout décocher
  const handleUncheckAll = () => {
    setSelectedExamsMap(new Map());
    setSelectedExamTypes([]);
  };

  // Ajouter / retirer un type d'examen
  const toggleExamTypeChip = (typeLabel) => {
    setSelectedExamTypes(prev =>
      prev.includes(typeLabel) ? prev.filter(t => t !== typeLabel) : [...prev, typeLabel]
    );
  };

  const handleAddCustomExamType = (e) => {
    e?.preventDefault();
    const clean = customExamTypeInput.trim();
    if (!clean) return;
    setSelectedExamTypes(prev => (prev.includes(clean) ? prev : [...prev, clean]));
    setCustomExamTypeInput('');
  };

  // Changement de format papier (A5 ou A4) avec sauvegarde permanente
  const handleChangePaperFormat = (fmt) => {
    setPaperFormat(fmt);
    savePrescriptionSettings({ pageSize: fmt });
    localStorage.setItem('docpocket_active_print_paper_size', fmt);
  };

  // Changement de mode en-tête (papier vierge vs papier pré-imprimé)
  const handleChangeHeaderMode = (nextHide) => {
    const flag = Boolean(nextHide);
    setHideHeader(flag);
    savePrescriptionSettings({ hideHeader: flag });
  };

  const getSelectedApciLabel = () => {
    const found = APCI_LIST.find(a => a.code === selectedApci);
    return found ? found.label : (selectedApci ? `APCI Code ${selectedApci}` : '');
  };

  // Construction de l'objet prescription
  const buildPrescriptionObject = () => {
    const categoriesPresent = new Set();
    const items = Array.from(selectedExamsMap.entries()).map(([nom, val]) => {
      const instruction = typeof val === 'string' ? val : (val?.instruction || '');
      const cat = typeof val === 'object' && val?.category ? val.category : activeType;
      categoriesPresent.add(cat);
      return {
        nom,
        category: cat,
        forme: cat === 'biologie' ? 'Biologie' : 'Imagerie',
        posologie: '',
        consigne: instruction.trim()
      };
    });

    let docCategory = activeType;
    if (categoriesPresent.has('biologie') && categoriesPresent.has('imagerie')) {
      docCategory = 'examens';
    } else if (categoriesPresent.size === 1) {
      docCategory = Array.from(categoriesPresent)[0];
    }

    const effectiveExamTypes =
      selectedExamTypes.length > 0
        ? selectedExamTypes
        : [docCategory === 'biologie' ? 'Analyses Biologiques' : docCategory === 'imagerie' ? 'Imagerie & Radiologie' : 'Examens Biologiques & Imagerie'];

    return {
      ...(savedIdRef.current !== null && savedIdRef.current !== undefined ? { id: savedIdRef.current } : {}),
      patientId: patient ? patient.id : null,
      patientName: patient ? `${patient.nom} ${patient.prenom}` : '',
      consultationId: consultation ? consultation.id : null,
      type: docCategory,
      documentCategory: docCategory,
      priseEnCharge,
      printFormat: priseEnCharge,
      numCarnet: priseEnCharge !== 'normale' ? (numCarnet || patient?.cnamid || '') : '',
      selectedApci: priseEnCharge === 'cnam_apci' ? selectedApci : '',
      apciLabel: priseEnCharge === 'cnam_apci' ? getSelectedApciLabel() : '',
      examTypes: effectiveExamTypes,
      date: date || new Date().toISOString().split('T')[0],
      indication: indication.trim(),
      consignes: notes.trim(),
      notes: notes.trim(),
      items
    };
  };

  // Sauvegarde idempotente (1 seule création en base même avec 100 aperçus/impressions)
  const ensureSavedOnce = async () => {
    const prescObj = buildPrescriptionObject();
    const result = await persistPrescriptionOnce({
      prescObj,
      savedIdRef,
      lastSignatureRef,
      inFlightPromiseRef: inFlightSaveRef,
      saveFn: savePrescription
    });

    setSavedPrescriptionId(result.id);
    setLastSavedSignature(lastSignatureRef.current);

    if (result.created) {
      setSavedBannerMsg("✓ Examen enregistré dans le dossier (1 seule entrée). Vous pouvez imprimer sans doublon.");
    } else if (result.updated) {
      setSavedBannerMsg("✓ Fiche examen mise à jour (même enregistrement conservé).");
    } else {
      setSavedBannerMsg("✓ Déjà enregistré — aucun doublon créé.");
    }

    if ((result.created || result.updated) && onPrescriptionSaved) {
      try {
        onPrescriptionSaved(result.prescription);
      } catch (cbErr) {
        console.warn("Erreur rafraîchissement parent après sauvegarde examen:", cbErr);
      }
    }

    return result;
  };

  // Enregistrement manuel dans le dossier sans fermer la modale (permet d'enchaîner avec Aperçu / Imprimer)
  const handleSave = async () => {
    if (selectedExamsMap.size === 0 && selectedExamTypes.length === 0) {
      alert("Veuillez cocher au moins un examen ou sélectionner un type d'examen.");
      return;
    }
    try {
      setSaving(true);
      await ensureSavedOnce();
    } catch (err) {
      alert("Erreur lors de l'enregistrement : " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const quickProfiles = isBio ? BIO_QUICK_PROFILES : IMG_QUICK_PROFILES;
  const categories = isBio ? BIO_CATEGORIES : IMG_CATEGORIES;
  const availableTypeChips = categories.filter(c => c.id !== 'all' && c.id !== 'custom').map(c => c.label);
  const selectedCount = selectedExamsMap.size;
  const hasSelection = selectedCount > 0 || selectedExamTypes.length > 0;
  const prescObjForPreview = buildPrescriptionObject();
  const currentSignature = buildPrescriptionSignature(prescObjForPreview);
  const isAlreadySavedAndSynced = savedPrescriptionId !== null && lastSavedSignature === currentSignature;
  const hasUnsavedChanges = savedPrescriptionId !== null && lastSavedSignature !== currentSignature;

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px'
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          style={{
            background: '#0f172a',
            border: `1.5px solid ${themeBorder}`,
            borderRadius: '16px',
            width: '100%',
            maxWidth: '1220px',
            height: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: `0 24px 50px rgba(0, 0, 0, 0.7), 0 0 35px ${themeBg}`,
            color: '#f8fafc',
            overflow: 'hidden'
          }}
        >
          {/* En-tête Supérieur */}
          <div
            style={{
              padding: '12px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%)',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '1.6rem' }}>{isBio ? '🧪' : '🩻'}</span>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{isBio ? 'Prescription de Bilan Biologique' : 'Prescription d\'Imagerie Médicale & Radiologie'}</span>
                  <span style={{
                    fontSize: '0.78rem',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: selectedCount > 0 ? themeBg : 'rgba(255,255,255,0.06)',
                    color: selectedCount > 0 ? (isBio ? '#34d399' : '#38bdf8') : '#94a3b8',
                    border: `1px solid ${selectedCount > 0 ? themeBorder : 'rgba(255,255,255,0.1)'}`,
                    fontWeight: 700
                  }}>
                    {selectedCount} coché{selectedCount > 1 ? 's' : ''}
                  </span>
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
                  {patient ? (
                    <>
                      Patient : <strong style={{ color: '#38bdf8' }}>{patient.prenom} {patient.nom}</strong>
                      {patient.age && ` • ${patient.age} ans`}
                      {patient.cin && ` • CIN: ${patient.cin}`}
                    </>
                  ) : (
                    'Sélectionnez et cochez les examens demandés'
                  )}
                </div>
              </div>
            </div>

            {/* Bascule Type d'Examen (Biologie / Imagerie) & Format Papier */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* Bascule Bio / Imagerie */}
              <div style={{ display: 'flex', background: '#1e293b', padding: '3px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveType('biologie');
                    setSelectedCategory('all');
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: isBio ? '#059669' : 'transparent',
                    color: isBio ? '#fff' : '#94a3b8',
                    fontWeight: isBio ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>🧪</span> Analyses Biologiques
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveType('imagerie');
                    setSelectedCategory('all');
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: !isBio ? '#0284c7' : 'transparent',
                    color: !isBio ? '#fff' : '#94a3b8',
                    fontWeight: !isBio ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>🩻</span> Imagerie & Radiologie
                </button>
              </div>

              {/* Format Papier A5 / A4 (Persistant) */}
              <div style={{ display: 'flex', background: '#1e293b', padding: '3px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <button
                  type="button"
                  onClick={() => handleChangePaperFormat('A5')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: paperFormat === 'A5' ? '#0284c7' : 'transparent',
                    color: paperFormat === 'A5' ? '#fff' : '#94a3b8',
                    fontWeight: paperFormat === 'A5' ? 700 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                  title="Format A5 (148 x 210 mm) - Sauvegarde automatique"
                >
                  📑 A5
                </button>
                <button
                  type="button"
                  onClick={() => handleChangePaperFormat('A4')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: paperFormat === 'A4' ? '#0284c7' : 'transparent',
                    color: paperFormat === 'A4' ? '#fff' : '#94a3b8',
                    fontWeight: paperFormat === 'A4' ? 700 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                  title="Format A4 (210 x 297 mm) - Sauvegarde automatique"
                >
                  📄 A4
                </button>
              </div>

              {/* Bascule Avec En-tête (papier vierge) / Sans En-tête (papier pré-imprimé) */}
              <div style={{ display: 'flex', background: '#1e293b', padding: '3px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <button
                  type="button"
                  onClick={() => handleChangeHeaderMode(false)}
                  style={{
                    padding: '5px 9px',
                    borderRadius: '6px',
                    border: 'none',
                    background: !hideHeader ? '#059669' : 'transparent',
                    color: !hideHeader ? '#fff' : '#94a3b8',
                    fontWeight: !hideHeader ? 700 : 500,
                    fontSize: '0.78rem',
                    cursor: 'pointer'
                  }}
                  title="Papier vierge : imprime l'en-tête du cabinet"
                >
                  🏥 Avec en-tête
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeHeaderMode(true)}
                  style={{
                    padding: '5px 9px',
                    borderRadius: '6px',
                    border: 'none',
                    background: hideHeader ? '#d97706' : 'transparent',
                    color: hideHeader ? '#fff' : '#94a3b8',
                    fontWeight: hideHeader ? 700 : 500,
                    fontSize: '0.78rem',
                    cursor: 'pointer'
                  }}
                  title="Papier pré-imprimé : masque l'en-tête logiciel et conserve la marge haute"
                >
                  📄 Pré-imprimé
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#94a3b8',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '1.1rem'
                }}
                title="Fermer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Corps en 2 Colonnes (Menu à gauche, Ordonnance à droite) */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            
            {/* COLONNE GAUCHE : Menu avec cases à cocher, recherche et ajout */}
            <div style={{ flex: '1 1 65%', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255, 255, 255, 0.08)', background: '#0b1120' }}>
              
              {/* Barre de Recherche Rapide & Ajout de Nouvel Examen */}
              <div style={{ padding: '12px 16px', background: '#0f172a', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 300px', position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>🔍</span>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isBio ? "Rechercher parmi les analyses (ex: NFS, Glycémie, TSH, Urée...)" : "Rechercher un examen (ex: Thorax, Écho abdominale, Scanner...)"}
                      style={{
                        width: '100%',
                        padding: '9px 12px 9px 36px',
                        borderRadius: '8px',
                        border: '1px solid #334155',
                        background: '#1e293b',
                        color: '#fff',
                        fontSize: '0.88rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Saisie & Ajout d'un nouvel examen personnalisé */}
                  <form onSubmit={handleAddNewExam} style={{ display: 'flex', gap: '6px', flex: '1 1 240px' }}>
                    <input
                      type="text"
                      value={newExamInput}
                      onChange={(e) => setNewExamInput(e.target.value)}
                      placeholder="+ Ajouter un nouvel examen..."
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px dashed #475569',
                        background: '#0f172a',
                        color: '#cbd5e1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                    <button
                      type="submit"
                      disabled={!newExamInput.trim()}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: newExamInput.trim() ? themeColor : '#334155',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        cursor: newExamInput.trim() ? 'pointer' : 'default',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Ajouter
                    </button>
                  </form>
                </div>

                {/* Filtres par Catégories */}
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
                  {categories.map(cat => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: isSelected ? `1px solid ${themeColor}` : '1px solid rgba(255, 255, 255, 0.08)',
                          background: isSelected ? themeBg : '#1e293b',
                          color: isSelected ? '#fff' : '#94a3b8',
                          fontSize: '0.78rem',
                          fontWeight: isSelected ? 700 : 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Raccourcis Profils Types en 1 Clic */}
              <div style={{ padding: '8px 16px', background: '#0b1120', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto' }}>
                <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>⚡ Profils usuels :</span>
                {quickProfiles.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyProfile(p)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '16px',
                      background: 'rgba(30, 41, 59, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = themeColor;
                      e.currentTarget.style.color = '#fff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                      e.currentTarget.style.color = '#cbd5e1';
                    }}
                  >
                    <span>{p.icon}</span>
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>

              {/* Liste de TOUTES les analyses / examens avec CASES À COCHER */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                    Affichage de <strong style={{ color: '#fff' }}>{filteredExams.length}</strong> examen(s) — Cochez les cases souhaitées :
                  </div>
                  {selectedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleUncheckAll}
                      style={{ background: 'transparent', border: 'none', color: '#f87171', fontSize: '0.76rem', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Tout décocher
                    </button>
                  )}
                </div>

                {filteredExams.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                    Aucun examen ne correspond à votre recherche. Vous pouvez l'ajouter directement via le champ ci-dessus.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '6px' }}>
                    {filteredExams.map((examName) => {
                      const isChecked = selectedExamsMap.has(examName);
                      const isCustom = isBio ? customBioList.includes(examName) : customImgList.includes(examName);

                      return (
                        <div
                          key={examName}
                          onClick={() => toggleExam(examName)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            background: isChecked ? themeBg : '#1e293b',
                            border: isChecked ? `1.5px solid ${themeColor}` : '1px solid rgba(255, 255, 255, 0.06)',
                            cursor: 'pointer',
                            userSelect: 'none',
                            transition: 'all 0.1s ease'
                          }}
                        >
                          {/* Case à cocher native et stylée */}
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // géré par le clic sur le conteneur
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: 'pointer',
                              accentColor: themeColor
                            }}
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.86rem',
                              fontWeight: isChecked ? 700 : 500,
                              color: isChecked ? '#fff' : '#e2e8f0',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              {examName}
                            </div>
                          </div>

                          {isCustom && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                                Perso
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteCustomExam(examName, e)}
                                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem' }}
                                title="Supprimer cet examen personnalisé"
                              >
                                🗑️
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* COLONNE DROITE : Ordonnance / Demande d'examen en cours de rédaction */}
            <div style={{ flex: '1 1 35%', display: 'flex', flexDirection: 'column', background: '#0f172a' }}>
              
              {/* En-tête de la demande */}
              <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>📋</span> Demande en cours ({selectedCount})
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Date :</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      border: '1px solid #334155',
                      background: '#0f172a',
                      color: '#fff',
                      fontSize: '0.78rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Liste des examens cochés */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Type(s) d'examens demandés */}
                <div style={{ background: '#1e293b', borderRadius: '8px', padding: '9px 10px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                  <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700, marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>🏷️ Type(s) d&apos;examen(s) :</span>
                    {selectedExamTypes.length > 0 && (
                      <span style={{ color: '#94a3b8', fontWeight: 500 }}>{selectedExamTypes.length} sélectionné(s)</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '6px' }}>
                    {availableTypeChips.map((chip) => {
                      const active = selectedExamTypes.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => toggleExamTypeChip(chip)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            border: active ? `1px solid ${themeColor}` : '1px solid #334155',
                            background: active ? themeBg : '#0f172a',
                            color: active ? '#fff' : '#94a3b8',
                            fontSize: '0.72rem',
                            fontWeight: active ? 700 : 500,
                            cursor: 'pointer'
                          }}
                        >
                          {active ? '✓ ' : '+ '}{chip}
                        </button>
                      );
                    })}
                    {selectedExamTypes
                      .filter(t => !availableTypeChips.includes(t))
                      .map((customType) => (
                        <button
                          key={customType}
                          type="button"
                          onClick={() => toggleExamTypeChip(customType)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            border: `1px solid ${themeColor}`,
                            background: themeBg,
                            color: '#fff',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          ✓ {customType} ✕
                        </button>
                      ))}
                  </div>
                  <form onSubmit={handleAddCustomExamType} style={{ display: 'flex', gap: '5px' }}>
                    <input
                      type="text"
                      value={customExamTypeInput}
                      onChange={(e) => setCustomExamTypeInput(e.target.value)}
                      placeholder="Ajouter un type d'examen (ex: Endoscopie, Doppler...)"
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        borderRadius: '5px',
                        border: '1px solid #334155',
                        background: '#0f172a',
                        color: '#e2e8f0',
                        fontSize: '0.75rem',
                        outline: 'none'
                      }}
                    />
                    <button
                      type="submit"
                      disabled={!customExamTypeInput.trim()}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '5px',
                        border: 'none',
                        background: customExamTypeInput.trim() ? themeColor : '#334155',
                        color: '#fff',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: customExamTypeInput.trim() ? 'pointer' : 'default'
                      }}
                    >
                      + Type
                    </button>
                  </form>
                </div>

                {selectedCount === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b', fontSize: '0.83rem' }}>
                    <div style={{ fontSize: '1.6rem', marginBottom: '6px' }}>📝</div>
                    Aucun examen coché.<br />
                    Cochez les analyses ou examens souhaités dans le menu de gauche.
                  </div>
                ) : (
                  Array.from(selectedExamsMap.entries()).map(([examName, val], idx) => {
                    const instruction = typeof val === 'string' ? val : (val?.instruction || '');
                    return (
                    <div
                      key={examName}
                      style={{
                        background: '#1e293b',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        padding: '8px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 700, color: themeColor, fontSize: '0.82rem' }}>{idx + 1}.</span>
                          <strong style={{ fontSize: '0.85rem', color: '#fff' }}>{examName}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExam(examName)}
                          style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.9rem' }}
                          title="Décocher cet examen"
                        >
                          ✕
                        </button>
                      </div>

                      {/* Consigne optionnelle pour cet examen */}
                      <input
                        type="text"
                        value={instruction}
                        onChange={(e) => updateInstruction(examName, e.target.value)}
                        placeholder={isBio ? "Consigne (ex: À jeun 12h, 2ème fraction)..." : "Précision (ex: Face et profil, bilatéral)..."}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          border: '1px solid #334155',
                          background: '#0f172a',
                          color: '#cbd5e1',
                          fontSize: '0.78rem',
                          outline: 'none'
                        }}
                      />
                    </div>
                  );
                  })
                )}
              </div>

              {/* Prise en charge, Renseignements cliniques & Consignes globales */}
              <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', background: '#1e293b', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Type de prise en charge : Normale / CNAM MO / CNAM APCI */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.73rem', color: '#94a3b8', fontWeight: 700, marginBottom: '4px' }}>
                    🏥 Type de prise en charge :
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setPriseEnCharge('normale')}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: priseEnCharge === 'normale' ? '1.5px solid #38bdf8' : '1px solid #334155',
                        background: priseEnCharge === 'normale' ? '#0284c7' : '#0f172a',
                        color: priseEnCharge === 'normale' ? '#fff' : '#94a3b8',
                        fontWeight: priseEnCharge === 'normale' ? 700 : 500,
                        fontSize: '0.76rem',
                        cursor: 'pointer'
                      }}
                    >
                      📄 Normale
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriseEnCharge('cnam_mo')}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: priseEnCharge === 'cnam_mo' ? '1.5px solid #34d399' : '1px solid #334155',
                        background: priseEnCharge === 'cnam_mo' ? '#059669' : '#0f172a',
                        color: priseEnCharge === 'cnam_mo' ? '#fff' : '#94a3b8',
                        fontWeight: priseEnCharge === 'cnam_mo' ? 700 : 500,
                        fontSize: '0.76rem',
                        cursor: 'pointer'
                      }}
                    >
                      🏛️ CNAM MO
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriseEnCharge('cnam_apci')}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: priseEnCharge === 'cnam_apci' ? '1.5px solid #fbbf24' : '1px solid #334155',
                        background: priseEnCharge === 'cnam_apci' ? '#d97706' : '#0f172a',
                        color: priseEnCharge === 'cnam_apci' ? '#fff' : '#94a3b8',
                        fontWeight: priseEnCharge === 'cnam_apci' ? 700 : 500,
                        fontSize: '0.76rem',
                        cursor: 'pointer'
                      }}
                    >
                      ★ CNAM APCI
                    </button>
                  </div>

                  {priseEnCharge !== 'normale' && (
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={numCarnet}
                        onChange={(e) => setNumCarnet(e.target.value)}
                        placeholder="N° Carnet CNAM..."
                        style={{
                          flex: '1 1 120px',
                          padding: '5px 8px',
                          borderRadius: '5px',
                          border: '1px solid #334155',
                          background: '#0f172a',
                          color: '#fff',
                          fontSize: '0.76rem',
                          outline: 'none'
                        }}
                      />
                      {priseEnCharge === 'cnam_apci' && (
                        <select
                          value={selectedApci}
                          onChange={(e) => setSelectedApci(e.target.value)}
                          style={{
                            flex: '1.5 1 160px',
                            padding: '5px 8px',
                            borderRadius: '5px',
                            border: '1px solid #d97706',
                            background: '#0f172a',
                            color: '#fbbf24',
                            fontSize: '0.74rem',
                            outline: 'none'
                          }}
                        >
                          {APCI_LIST.map((a) => (
                            <option key={a.code} value={a.code}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600, marginBottom: '3px' }}>
                    🎯 Renseignement clinique :
                  </label>
                  <textarea
                    rows={2}
                    value={indication}
                    onChange={(e) => setIndication(e.target.value)}
                    placeholder="Ex: Diabète de type 2, HTA, Douleur lombaire fébrile..."
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #334155',
                      background: '#0f172a',
                      color: '#fff',
                      fontSize: '0.8rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      resize: 'vertical'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600, marginBottom: '3px' }}>
                    📝 Consignes :
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isBio ? "Ex: À jeun 12h. Résultats à communiquer au médecin traitant." : "Ex: En urgence, vessie pleine / à jeun. Communiquer les clichés."}
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #334155',
                      background: '#0f172a',
                      color: '#fff',
                      fontSize: '0.8rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      resize: 'vertical'
                    }}
                  />
                </div>

                {(savedPrescriptionId !== null || savedBannerMsg) && (
                  <div style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: hasUnsavedChanges ? 'rgba(245, 158, 11, 0.16)' : 'rgba(34, 197, 94, 0.18)',
                    border: hasUnsavedChanges ? '1px solid #f59e0b' : '1px solid #22c55e',
                    color: hasUnsavedChanges ? '#fbbf24' : '#4ade80',
                    fontSize: '0.76rem',
                    textAlign: 'center',
                    fontWeight: 600
                  }}>
                    {hasUnsavedChanges
                      ? '✏️ Modifications détectées — cliquez sur Mettre à jour ou Imprimer (même fiche conservée)'
                      : (savedBannerMsg || '✓ Enregistré dans le dossier (1 seule entrée). Impressions illimitées sans doublon.')}
                  </div>
                )}
              </div>

              {/* Boutons d'Action : 1. Enregistrer (unique), 2. Aperçu / Imprimer sans doublon */}
              <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', background: '#0f172a', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !hasSelection || isAlreadySavedAndSynced}
                  style={{
                    width: '100%',
                    padding: '9px',
                    borderRadius: '8px',
                    border: isAlreadySavedAndSynced ? '1px solid #22c55e' : 'none',
                    background: isAlreadySavedAndSynced
                      ? 'rgba(34, 197, 94, 0.18)'
                      : isBio
                        ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                        : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: isAlreadySavedAndSynced ? '#4ade80' : '#fff',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: (saving || !hasSelection || isAlreadySavedAndSynced) ? 'default' : 'pointer',
                    opacity: !hasSelection ? 0.5 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{isAlreadySavedAndSynced ? '✓' : '💾'}</span>
                  {saving
                    ? 'Enregistrement...'
                    : isAlreadySavedAndSynced
                      ? 'Enregistré dans la fiche (prêt à imprimer)'
                      : hasUnsavedChanges
                        ? 'Mettre à jour dans la fiche patient'
                        : 'Enregistrer la demande dans la fiche patient'}
                </button>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {/* Bouton APERÇU AVANT IMPRESSION (idempotent : 0 doublon) */}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!hasSelection) {
                        alert("Veuillez cocher au moins un examen ou sélectionner un type d'examen.");
                        return;
                      }
                      try {
                        setSaving(true);
                        const res = await ensureSavedOnce();
                        setPreviewPrescription(res.prescription);
                        setShowPrintPreview(true);
                      } catch (e) {
                        console.warn("Sauvegarde préalable avant aperçu:", e);
                        setPreviewPrescription(buildPrescriptionObject());
                        setShowPrintPreview(true);
                      } finally {
                        setSaving(false);
                      }
                    }}
                    disabled={saving || !hasSelection}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: '8px',
                      border: '1px solid #38bdf8',
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      fontWeight: 700,
                      fontSize: '0.83rem',
                      cursor: (saving || !hasSelection) ? 'not-allowed' : 'pointer',
                      opacity: !hasSelection ? 0.5 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                    title="Voir l'aperçu exact de la feuille A5/A4 sans créer de doublon"
                  >
                    <span>👁️</span> Aperçu avant impression
                  </button>

                  {/* Bouton IMPRESSION DIRECTE (idempotent : 100 impressions = 1 seul enregistrement) */}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!hasSelection) {
                        alert("Veuillez cocher au moins un examen ou sélectionner un type d'examen.");
                        return;
                      }
                      try {
                        setSaving(true);
                        const res = await ensureSavedOnce();
                        generatePrescriptionReport(
                          patient || { nom: 'Patient', prenom: '' },
                          res.prescription,
                          priseEnCharge,
                          { ...getPrescriptionSettings(), pageSize: paperFormat, hideHeader }
                        );
                      } catch (err) {
                        console.warn("Erreur sauvegarde auto avant impression:", err);
                        generatePrescriptionReport(
                          patient || { nom: 'Patient', prenom: '' },
                          buildPrescriptionObject(),
                          priseEnCharge,
                          { ...getPrescriptionSettings(), pageSize: paperFormat, hideHeader }
                        );
                      } finally {
                        setSaving(false);
                      }
                    }}
                    disabled={saving || !hasSelection}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.83rem',
                      cursor: (saving || !hasSelection) ? 'not-allowed' : 'pointer',
                      opacity: !hasSelection ? 0.5 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>🖨️</span> {saving ? 'Enregistrement...' : 'Imprimer'}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Modale d'Aperçu avant impression dédiée */}
      {showPrintPreview && (
        <PrintPreviewModal
          isOpen={showPrintPreview}
          onClose={() => {
            setShowPrintPreview(false);
            const s = getPrescriptionSettings();
            setPaperFormat(s.pageSize || 'A5');
            setHideHeader(Boolean(s.hideHeader));
          }}
          title={isBio ? "Demande d'Analyses Biologiques" : "Demande d'Imagerie Médicale"}
          patient={patient || { nom: 'Patient', prenom: '' }}
          prescription={previewPrescription || prescObjForPreview}
          onOpenLayoutEditor={onOpenLayoutEditor}
        />
      )}
    </>
  );
}
