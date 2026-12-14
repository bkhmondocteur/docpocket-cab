import React, { useState, useEffect, Suspense, lazy } from 'react';
import { getAllPractitioners } from '../services/practitionerService';

const SettingsBackupTab = lazy(() => import('./settings/SettingsBackupTab'));
const SettingsSyncTab = lazy(() => import('./settings/SettingsSyncTab'));
const SettingsLicenseTab = lazy(() => import('./settings/SettingsLicenseTab'));
const SettingsPractitionersTab = lazy(() => import('./settings/SettingsPractitionersTab'));
const SettingsPrescriptionTab = lazy(() => import('./settings/SettingsPrescriptionTab'));
const SettingsThemesTab = lazy(() => import('./settings/SettingsThemesTab'));
const SettingsAboutTab = lazy(() => import('./settings/SettingsAboutTab'));

function SettingsView({ initialTab = 'backup', onDataRestored = () => {} }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [practitionersCount, setPractitionersCount] = useState(() => getAllPractitioners().length);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Navigation des Onglets Paramètres Adaptative */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        background: '#1e293b',
        padding: '10px 16px',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('backup')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'backup' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'backup' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'backup' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>💾</span> Sauvegardes
          </button>

          <button
            onClick={() => setActiveTab('sync')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'sync' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'sync' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'sync' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>🔄</span> Synchronisation Cloud (Google)
          </button>

          <button
            onClick={() => setActiveTab('license')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'license' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'license' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'license' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>🔐</span> Licence & Sécurité PIN
          </button>

          <button
            onClick={() => setActiveTab('practitioners')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'practitioners' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'practitioners' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'practitioners' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>🩺</span> Équipe & Praticiens ({practitionersCount})
          </button>

          <button
            onClick={() => setActiveTab('prescription')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'prescription' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'prescription' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'prescription' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>📄</span> Ordonnance & Impression
          </button>

          <button
            onClick={() => setActiveTab('themes')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'themes' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'themes' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'themes' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>🎨</span> Thèmes Visuels (10)
          </button>

          <button
            onClick={() => setActiveTab('about')}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === 'about' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
              color: activeTab === 'about' ? '#fff' : '#94a3b8',
              fontWeight: activeTab === 'about' ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
          >
            <span>ℹ️</span> À propos & Mises à jour
          </button>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
          DocPocket Cab • Sécurité Locale
        </div>
      </div>

      {/* ============================================================== */}

      <Suspense fallback={<div style={{ padding: '24px', color: '#94a3b8' }}>Chargement du panneau de paramètres...</div>}>
        {activeTab === 'backup' && <SettingsBackupTab onDataRestored={onDataRestored} />}
        {activeTab === 'sync' && <SettingsSyncTab onDataRestored={onDataRestored} />}
        {activeTab === 'license' && <SettingsLicenseTab />}
        {activeTab === 'practitioners' && <SettingsPractitionersTab onPractitionersChanged={setPractitionersCount} />}
        {activeTab === 'prescription' && <SettingsPrescriptionTab onNavigateTab={(tab) => setActiveTab(tab)} />}
        {activeTab === 'themes' && <SettingsThemesTab />}
        {activeTab === 'about' && <SettingsAboutTab />}
      </Suspense>
    </div>
  );
}

export default React.memo(SettingsView);
