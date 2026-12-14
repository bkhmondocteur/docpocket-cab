import React, { useState, useEffect, Suspense, lazy } from 'react';
import { getAllPatients, getAllInvoices, deleteInvoiceById, getPendingCnamInvoices, getAllBordereaux } from '../services/patientStorage';

const BillingEncaissementTab = lazy(() => import('./billing/BillingEncaissementTab'));
const BillingBordereauxCnamTab = lazy(() => import('./billing/BillingBordereauxCnamTab'));
const BillingJournalCaisseTab = lazy(() => import('./billing/BillingJournalCaisseTab'));

function BillingView({ initialPatient = null, initialConsultation = null, onFinished = null, isMobile: isMobileProp = undefined }) {
  const [activeTab, setActiveTab] = useState('encaissement');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(initialPatient || null);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [bordereauxList, setBordereauxList] = useState([]);
  const [invoicesList, setInvoicesList] = useState([]);

  const checkMobile = () => {
    if (isMobileProp !== undefined) return isMobileProp;
    if (typeof window === 'undefined') return false;
    const isSmall = window.innerWidth < 1024;
    const isTouch = 'ontouchstart' in window || (navigator && navigator.maxTouchPoints > 0);
    const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator?.userAgent || '');
    return isSmall || (isTouch && isMobileUA);
  };

  const [isMobile, setIsMobile] = useState(checkMobile);

  useEffect(() => {
    if (isMobileProp !== undefined) {
      setIsMobile(isMobileProp);
      return;
    }
    const handleResize = () => setIsMobile(checkMobile());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobileProp]);

  const refreshData = async () => {
    try {
      const [pats, invs, pInvs, bords] = await Promise.all([
        getAllPatients(),
        getAllInvoices(),
        getPendingCnamInvoices(),
        getAllBordereaux()
      ]);
      setPatients(pats);
      setInvoicesList(invs);
      setPendingInvoices(pInvs);
      setBordereauxList(bords);
    } catch (e) {
      console.error("Erreur chargement données facturation:", e);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    if (initialPatient) {
      setSelectedPatient(initialPatient);
    }
  }, [initialPatient]);

  // Suppression d'un paiement / facture
  const handleDeleteInvoice = async (invoiceOrId) => {
    let inv = typeof invoiceOrId === 'object' ? invoiceOrId : invoicesList.find(i => i.id === invoiceOrId);
    const num = inv?.numFacture || `FAC-${inv?.id || invoiceOrId}`;
    const pat = inv?.patientName || 'ce patient';
    const mtt = inv ? (inv.totalGlobal || 0).toFixed(3) + ' DT' : '';

    let msg = `Êtes-vous certain de vouloir supprimer définitivement le paiement N° ${num} de ${pat} (${mtt}) ?`;
    if (inv?.bordereauId) {
      msg += `\n\n⚠️ Attention : Ce paiement est rattaché au bordereau N° ${inv.bordereauId}. Sa suppression mettra automatiquement à jour le montant et les lignes du bordereau.`;
    }

    if (window.confirm(msg)) {
      try {
        await deleteInvoiceById(inv ? inv.id : invoiceOrId);
        alert(`✓ Le paiement N° ${num} a été supprimé avec succès.`);
        await refreshData();
      } catch (err) {
        alert("Erreur lors de la suppression du paiement : " + err.message);
      }
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: isMobile ? '14px' : '20px',
      maxWidth: '100%',
      overflowX: 'hidden',
      boxSizing: 'border-box'
    }}>
      {/* Styles réactifs garantis pour tous smartphones et navigateurs */}
      <style>{`
        .billing-responsive-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 18px;
          width: 100%;
          box-sizing: border-box;
        }
        @media (max-width: 900px) {
          .billing-responsive-actions {
            flex-direction: column !important;
            justify-content: stretch !important;
          }
          .billing-responsive-actions button {
            width: 100% !important;
          }
          .billing-btn-print {
            order: 1 !important;
            padding: 14px 16px !important;
          }
          .billing-btn-save {
            order: 2 !important;
            padding: 13px 16px !important;
          }
          .billing-btn-reset {
            order: 3 !important;
            padding: 11px 14px !important;
          }
        }
        @media (min-width: 901px) {
          .billing-responsive-actions {
            flex-direction: row !important;
            justify-content: flex-end !important;
          }
          .billing-btn-print {
            order: 3;
            width: auto !important;
          }
          .billing-btn-save {
            order: 2;
            width: auto !important;
          }
          .billing-btn-reset {
            order: 1;
            width: auto !important;
          }
        }
      `}</style>

      {/* BANNIÈRE RATTACHÉE À LA CONSULTATION EN COURS */}
      {initialConsultation && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2) 0%, rgba(109, 40, 217, 0.2) 100%)',
          border: '1.5px solid #7c3aed',
          padding: isMobile ? '10px 14px' : '12px 18px',
          borderRadius: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'stretch' : 'center',
          flexDirection: isMobile ? 'column' : 'row',
          gap: '10px',
          boxShadow: '0 4px 14px rgba(124, 58, 237, 0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.4rem' }}>🩺</span>
            <div>
              <div style={{ fontWeight: 700, color: '#c084fc', fontSize: '0.9rem' }}>
                Quittance & Facturation rattachées à la consultation du {initialConsultation.date || 'jour'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                Patient : <strong style={{ color: '#fff' }}>{selectedPatient ? (selectedPatient.fullname || `${selectedPatient.nom} ${selectedPatient.prenom}`) : ''}</strong>
                {initialConsultation.diagnostic && (
                  <span> • Diagnostic : <strong style={{ color: '#38bdf8' }}>{initialConsultation.diagnostic}</strong></span>
                )}
              </div>
            </div>
          </div>
          {onFinished && (
            <button
              type="button"
              onClick={onFinished}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: '#7c3aed',
                border: 'none',
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(124, 58, 237, 0.4)'
              }}
              title="Revenir à l'examen clinique de la consultation"
            >
              <span>⬅️</span> Revenir à la Consultation
            </button>
          )}
        </div>
      )}
      {/* Navigation des Onglets du Module Facturation Adaptative */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
        background: '#1e293b',
        padding: isMobile ? '8px 10px' : '10px 16px',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: isMobile ? '6px' : '8px', width: isMobile ? '100%' : 'auto' }}>
          <button
            onClick={() => setActiveTab('encaissement')}
            style={{
              flex: isMobile ? 1 : 'none',
              padding: isMobile ? '8px 6px' : '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'encaissement' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'encaissement' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'encaissement' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              fontSize: isMobile ? '0.78rem' : '0.85rem'
            }}
          >
            <span>💳</span> {isMobile ? 'Encaissement' : 'Encaissement & Saisie'}
          </button>

          <button
            onClick={() => setActiveTab('bordereaux')}
            style={{
              flex: isMobile ? 1 : 'none',
              padding: isMobile ? '8px 6px' : '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'bordereaux' ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' : 'transparent',
              color: activeTab === 'bordereaux' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'bordereaux' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              fontSize: isMobile ? '0.78rem' : '0.85rem'
            }}
          >
            <span>🏛️</span> Bordereaux
            {pendingInvoices.length > 0 && (
              <span style={{
                background: '#d97706',
                color: '#fff',
                fontSize: '0.7rem',
                padding: '1px 6px',
                borderRadius: '10px',
                fontWeight: 800
              }}>
                {pendingInvoices.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('journal')}
            style={{
              flex: isMobile ? 1 : 'none',
              padding: isMobile ? '8px 6px' : '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'journal' ? 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)' : 'transparent',
              color: activeTab === 'journal' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'journal' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              fontSize: isMobile ? '0.78rem' : '0.85rem'
            }}
          >
            <span>📊</span> Journal Finances
          </button>
        </div>

        {!isMobile && (
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
            DocPocket Cab • Facturation
          </div>
        )}
      </div>

      {/* ============================================================== */}

      <Suspense fallback={<div style={{ padding: '24px', color: '#94a3b8' }}>Chargement du module facturation...</div>}>
        {activeTab === 'encaissement' && (
          <BillingEncaissementTab
            patients={patients}
            selectedPatient={selectedPatient}
            setSelectedPatient={setSelectedPatient}
            initialConsultation={initialConsultation}
            onFinished={onFinished}
            isMobile={isMobile}
            invoicesList={invoicesList}
            onDataChanged={refreshData}
            onDeleteInvoice={handleDeleteInvoice}
          />
        )}

        {activeTab === 'bordereaux' && (
          <BillingBordereauxCnamTab
            isMobile={isMobile}
            pendingInvoices={pendingInvoices}
            bordereauxList={bordereauxList}
            onDataChanged={refreshData}
            onDeleteInvoice={handleDeleteInvoice}
          />
        )}

        {activeTab === 'journal' && (
          <BillingJournalCaisseTab
            patients={patients}
            isMobile={isMobile}
            invoicesList={invoicesList}
            setInvoicesList={setInvoicesList}
            onDataChanged={refreshData}
            onDeleteInvoice={handleDeleteInvoice}
          />
        )}
      </Suspense>
    </div>
  );
}

export default React.memo(BillingView);
