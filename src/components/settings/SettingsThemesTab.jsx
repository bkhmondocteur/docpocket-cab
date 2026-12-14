import React, { useState } from 'react';
import { THEMES_LIST, getCurrentThemeId, applyTheme } from '../../services/themeService';

export default function SettingsThemesTab() {
  const [activeThemeId, setActiveThemeId] = useState(() => getCurrentThemeId());
  const [themeSuccessMsg, setThemeSuccessMsg] = useState('');
  const handleSelectTheme = (themeId) => {
    const applied = applyTheme(themeId);
    setActiveThemeId(applied.id);
    setThemeSuccessMsg(`✓ Thème « ${applied.name} » activé avec succès ! Tous vos écrans ont été mis à jour.`);
    setTimeout(() => {
      setThemeSuccessMsg('');
    }, 4000);
  };

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Message de succès lors du changement de thème */}
          {themeSuccessMsg && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.25) 100%)',
              border: '1.5px solid #10b981',
              borderRadius: '12px',
              padding: '14px 20px',
              color: '#34d399',
              fontWeight: 700,
              fontSize: '0.95rem',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.2)',
              animation: 'fadeIn 0.2s ease-out'
            }}>
              <span style={{ fontSize: '1.3rem' }}>✓</span>
              <span>{themeSuccessMsg}</span>
            </div>
          )}

          {/* Bannière de présentation */}
          <div style={{
            background: '#1e293b',
            padding: '20px 24px',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span>🎨</span> Personnalisation Visuelle du Cabinet (10 Thèmes au Choix)
                </h3>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '4px' }}>
                  Sélectionnez l'ambiance visuelle adaptée à la luminosité de votre cabinet et à votre confort visuel. Tous les écrans, menus, boutons et dossiers patients s'adaptent instantanément.
                </div>
              </div>

              {/* Thème Actif Récapitulatif */}
              {(() => {
                const cur = THEMES_LIST.find(t => t.id === activeThemeId) || THEMES_LIST[0];
                return (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#0f172a',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid #38bdf8',
                    boxShadow: '0 2px 8px rgba(56, 189, 248, 0.2)'
                  }}>
                    <span style={{ fontSize: '1.5rem' }}>{cur.icon}</span>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase' }}>Thème Actuel</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#38bdf8' }}>{cur.name}</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Grille des 10 Thèmes Médicaux */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px'
          }}>
            {THEMES_LIST.map((theme) => {
              const isSelected = theme.id === activeThemeId;
              return (
                <div
                  key={theme.id}
                  onClick={() => handleSelectTheme(theme.id)}
                  style={{
                    background: '#0f172a',
                    borderRadius: '14px',
                    border: isSelected ? '2px solid #38bdf8' : '1px solid #334155',
                    boxShadow: isSelected
                      ? '0 0 24px rgba(56, 189, 248, 0.25), 0 8px 24px rgba(0,0,0,0.5)'
                      : '0 4px 14px rgba(0,0,0,0.2)',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = '#0284c7';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = '#334155';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  <div>
                    {/* Ligne 1 : En-tête de la carte thème */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '10px',
                          background: theme.colors.surface,
                          border: `1px solid ${theme.colors.border}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.4rem',
                          flexShrink: 0
                        }}>
                          {theme.icon}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1rem', color: isSelected ? '#38bdf8' : '#f8fafc' }}>
                            {theme.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: theme.colors.accent, fontWeight: 600 }}>
                            {theme.tagline}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                          color: isSelected ? '#38bdf8' : '#94a3b8'
                        }}>
                          {theme.badge}
                        </span>
                        {isSelected && (
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: '#059669',
                            color: '#fff'
                          }}>
                            ✓ ACTIF
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <p style={{
                      margin: '10px 0 0 0',
                      fontSize: '0.8rem',
                      color: '#cbd5e1',
                      lineHeight: 1.45
                    }}>
                      {theme.description}
                    </p>

                    {/* Nuancier Palette de Couleurs */}
                    <div style={{ marginTop: '12px' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                        Nuancier de Couleurs :
                      </div>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(5, 1fr)',
                        gap: '4px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        padding: '3px',
                        background: '#0b1329',
                        border: '1px solid rgba(255, 255, 255, 0.08)'
                      }}>
                        <div style={{ height: '24px', background: theme.colors.bg, borderRadius: '4px' }} title={`Fond : ${theme.colors.bg}`} />
                        <div style={{ height: '24px', background: theme.colors.surface, borderRadius: '4px' }} title={`Surface : ${theme.colors.surface}`} />
                        <div style={{ height: '24px', background: theme.colors.card, borderRadius: '4px' }} title={`Cartes : ${theme.colors.card}`} />
                        <div style={{ height: '24px', background: theme.colors.border, borderRadius: '4px' }} title={`Bordures : ${theme.colors.border}`} />
                        <div style={{ height: '24px', background: theme.colors.primary, borderRadius: '4px' }} title={`Primaire : ${theme.colors.primary}`} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginTop: '3px', padding: '0 2px' }}>
                        <span>Fond</span>
                        <span>Surface</span>
                        <span>Cartes</span>
                        <span>Bords</span>
                        <span>Accent</span>
                      </div>
                    </div>

                    {/* Mockup miniature d'interface */}
                    <div style={{
                      marginTop: '12px',
                      background: theme.colors.bg,
                      border: `1px solid ${theme.colors.border}`,
                      borderRadius: '8px',
                      padding: '8px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: theme.colors.surface,
                        padding: '4px 8px',
                        borderRadius: '6px'
                      }}>
                        <span style={{ fontSize: '0.72rem', color: theme.colors.accent, fontWeight: 700 }}>
                          DocPocket Cab
                        </span>
                        <span style={{ fontSize: '0.65rem', color: theme.colors.textMuted }}>
                          Dr. H. BEN KHALIFA
                        </span>
                      </div>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: theme.colors.card,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '0.7rem'
                      }}>
                        <span style={{ color: theme.colors.textMain, fontWeight: 600 }}>
                          Dossier Patient • Fiche
                        </span>
                        <span style={{
                          background: theme.colors.primary,
                          color: '#fff',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontSize: '0.65rem',
                          fontWeight: 700
                        }}>
                          En consultation
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bouton d'activation */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectTheme(theme.id);
                    }}
                    style={{
                      marginTop: '4px',
                      width: '100%',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      border: isSelected ? '1px solid #10b981' : 'none',
                      background: isSelected
                        ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.3) 100%)'
                        : theme.colors.gradient,
                      color: isSelected ? '#34d399' : '#fff',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      boxShadow: isSelected ? 'none' : '0 2px 8px rgba(0,0,0,0.3)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isSelected ? (
                      <>
                        <span>✓</span>
                        <span>Thème Actuel Appliqué</span>
                      </>
                    ) : (
                      <>
                        <span>🎨</span>
                        <span>Activer « {theme.name} »</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
  );
}
