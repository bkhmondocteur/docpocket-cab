// ==============================================================
// DOCPOCKET CABINET - ASSISTANT DE PERSISTANCE IDEMPOTENTE
// Garantit qu'une ordonnance (médicaments, biologie ou imagerie)
// n'est enregistrée qu'UNE SEULE FOIS même après 100 aperçus/impressions,
// et unifie les libellés de prise en charge (Normale, CNAM MO, CNAM APCI).
// ==============================================================

/**
 * Construit une signature stable des champs métier d'une prescription
 * afin d'éviter toute écriture ou duplication inutile lors des réimpressions.
 */
export function buildPrescriptionSignature(prescObj) {
  if (!prescObj) return '';
  const normalizedItems = Array.isArray(prescObj.items)
    ? prescObj.items.map((it) => ({
        nom: it?.nom || '',
        court: it?.court || '',
        dci: it?.dci || '',
        forme: it?.forme || '',
        dosage: it?.dosage || '',
        apci: Boolean(it?.apci),
        posologie: it?.posologie || '',
        duree: it?.duree || '',
        quantite: it?.quantite || '',
        consigne: it?.consigne || '',
        category: it?.category || ''
      }))
    : [];

  return JSON.stringify({
    patientId: prescObj.patientId != null ? String(prescObj.patientId) : null,
    consultationId: prescObj.consultationId != null ? String(prescObj.consultationId) : null,
    date: prescObj.date || '',
    type: prescObj.type || 'normale',
    documentCategory: prescObj.documentCategory || '',
    priseEnCharge: prescObj.priseEnCharge || '',
    printFormat: prescObj.printFormat || '',
    numCarnet: prescObj.numCarnet || '',
    selectedApci: prescObj.selectedApci || '',
    apciLabel: prescObj.apciLabel || '',
    examTypes: Array.isArray(prescObj.examTypes) ? prescObj.examTypes : [],
    indication: prescObj.indication || '',
    consignes: prescObj.consignes || prescObj.notes || '',
    notes: prescObj.notes || prescObj.consignes || '',
    items: normalizedItems
  });
}

/**
 * Enregistre une ordonnance ou une demande d'examens de façon strictement idempotente.
 * - 1er appel : crée l'enregistrement en base et mémorise son ID dans savedIdRef.
 * - Appels suivants avec contenu identique (ex: 100 clics sur Imprimer/Aperçu) :
 *   ne réécrit pas et réutilise le même enregistrement (0 doublon).
 * - Appels suivants après modification : met à jour le même ID via put (toujours 1 seul enregistrement).
 */
export async function persistPrescriptionOnce({
  prescObj,
  savedIdRef,
  lastSignatureRef,
  inFlightPromiseRef,
  saveFn
}) {
  if (!prescObj || typeof saveFn !== 'function') {
    throw new Error('Paramètres invalides pour persistPrescriptionOnce');
  }

  // Sérialiser les appels concurrents (évite un doublon sur double-clic rapide)
  if (inFlightPromiseRef?.current) {
    try {
      await inFlightPromiseRef.current;
    } catch {
      // L'erreur précédente a déjà été remontée à son appelant
    }
  }

  const signature = buildPrescriptionSignature(prescObj);
  const existingId = savedIdRef?.current ?? prescObj.id ?? null;

  if (existingId !== null && existingId !== undefined && lastSignatureRef?.current === signature) {
    const unchangedObj = { ...prescObj, id: existingId };
    return {
      id: existingId,
      prescription: unchangedObj,
      created: false,
      updated: false,
      alreadySaved: true
    };
  }

  const runSave = async () => {
    const hadExistingId = existingId !== null && existingId !== undefined;
    const payload = hadExistingId ? { ...prescObj, id: existingId } : { ...prescObj };
    const returnedId = await saveFn(payload);
    const finalId = hadExistingId ? existingId : returnedId;

    if (savedIdRef) savedIdRef.current = finalId;
    if (lastSignatureRef) lastSignatureRef.current = signature;

    return {
      id: finalId,
      prescription: { ...payload, id: finalId },
      created: !hadExistingId,
      updated: hadExistingId,
      alreadySaved: hadExistingId
    };
  };

  const promise = runSave();
  if (inFlightPromiseRef) {
    inFlightPromiseRef.current = promise;
  }

  try {
    return await promise;
  } finally {
    if (inFlightPromiseRef && inFlightPromiseRef.current === promise) {
      inFlightPromiseRef.current = null;
    }
  }
}

/**
 * Normalise le code de prise en charge ('normale' | 'cnam_mo' | 'cnam_apci').
 */
export function normalizePriseEnCharge(raw) {
  if (!raw) return 'normale';
  const v = String(raw).toLowerCase().trim();
  if (v === 'cnam_apci' || v === 'apci') return 'cnam_apci';
  if (v === 'cnam_mo' || v === 'cnam_ordinaire' || v === 'mo') return 'cnam_mo';
  return 'normale';
}

/**
 * Retourne les libellés et couleurs d'affichage d'une ordonnance ou demande d'examens.
 */
export function getPrescriptionMetadataBadge(presc) {
  if (!presc) {
    return {
      isExam: false,
      categoryLabel: 'Ordonnance',
      coverageLabel: 'Normale',
      combinedLabel: 'Normale',
      accentColor: '#0284c7',
      bgColor: 'rgba(2, 132, 199, 0.2)',
      textColor: '#38bdf8'
    };
  }

  const rawType = String(presc.documentCategory || presc.type || '').toLowerCase();
  const isBio = rawType === 'biologie';
  const isImg = rawType === 'imagerie' || rawType === 'radiologie';
  const isMixedExam = rawType === 'examens';
  const isExam = isBio || isImg || isMixedExam;

  const coverage = normalizePriseEnCharge(
    presc.priseEnCharge ||
      (['normale', 'cnam_mo', 'cnam_ordinaire', 'cnam_apci', 'apci'].includes(String(presc.printFormat || '').toLowerCase())
        ? presc.printFormat
        : presc.type)
  );

  const coverageLabel =
    coverage === 'cnam_apci' ? 'CNAM APCI' : coverage === 'cnam_mo' ? 'CNAM MO' : 'Normale';

  const categoryLabel = isBio
    ? 'Bilan Bio'
    : isImg
      ? 'Imagerie'
      : isMixedExam
        ? 'Examens'
        : 'Ordonnance';

  const combinedLabel = isExam
    ? coverage === 'normale'
      ? categoryLabel
      : `${categoryLabel} • ${coverageLabel}`
    : coverage === 'normale'
      ? 'Normale'
      : coverageLabel;

  let accentColor = '#0284c7';
  let bgColor = 'rgba(2, 132, 199, 0.2)';
  let textColor = '#38bdf8';

  if (coverage === 'cnam_apci') {
    accentColor = '#d97706';
    bgColor = 'rgba(217, 119, 6, 0.2)';
    textColor = '#fbbf24';
  } else if (isBio || coverage === 'cnam_mo') {
    accentColor = '#059669';
    bgColor = 'rgba(5, 150, 105, 0.2)';
    textColor = '#34d399';
  }

  return {
    isExam,
    isBio,
    isImg,
    isMixedExam,
    coverage,
    categoryLabel,
    coverageLabel,
    combinedLabel,
    accentColor,
    bgColor,
    textColor
  };
}
