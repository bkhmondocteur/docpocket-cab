import React, { useState, useEffect } from 'react';
import {
  getAllPractitioners,
  getActivePractitioner,
  savePractitioner,
  deletePractitioner,
  switchPractitioner,
  formatDoctorDisplayName,
  PRACTITIONER_COLORS
} from '../../services/practitionerService';

export default function SettingsPractitionersTab({ onPractitionersChanged = () => {} }) {
  const [practitionersList, setPractitionersList] = useState(() => getAllPractitioners());

  useEffect(() => {
    onPractitionersChanged(practitionersList.length);
  }, [practitionersList.length, onPractitionersChanged]);
  const [activePractitioner, setActivePractitioner] = useState(() => getActivePractitioner());
  const [editingPractitioner, setEditingPractitioner] = useState(null);
  const [isNewPractitioner, setIsNewPractitioner] = useState(false);
  const [practitionerPinTarget, setPractitionerPinTarget] = useState(null);
  const [practitionerEnteredPin, setPractitionerEnteredPin] = useState('');
  const [practitionerPinError, setPractitionerPinError] = useState('');

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Bannière de présentation de l'isolation étanche */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(15, 23, 42, 0.8) 100%)',
            border: '1.5px solid #0284c7',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 4px 16px rgba(2, 132, 199, 0.2)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <span style={{ fontSize: '1.8rem' }}>🛡️</span>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#38bdf8', fontWeight: 800 }}>
                  Cloisonnement Étanche & Multi-Praticiens
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                  Architecture à bases de données partitionnées indépendantes par médecin
                </div>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.5 }}>
              Lorsque plusieurs médecins exercent au cabinet, chaque praticien dispose de son <strong>propre environnement hermétique</strong> : 
              ses dossiers patients, ses consultations, ses ordonnances, ses quittances financières et ses bordereaux CNAM sont stockés 
              dans une base indépendante. Il n'y a <strong>aucun risque de mélange de données</strong> entre confrères.
            </p>
          </div>

          {/* Dialogue de saisie du PIN lors d'une tentative de bascule vers un médecin protégé */}
          {practitionerPinTarget && (
            <div style={{
              background: '#0f172a',
              border: '2px solid #0284c7',
              borderRadius: '12px',
              padding: '20px',
              maxWidth: '380px',
              margin: '0 auto',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '6px' }}>🔒</div>
              <h4 style={{ margin: '0 0 6px', color: '#f8fafc', fontSize: '1rem' }}>Code PIN Confidentiel Requis</h4>
              <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#94a3b8' }}>
                Session protégée pour le <strong>{formatDoctorDisplayName(practitionerPinTarget)}</strong>
              </p>
              <input
                type="password"
                maxLength={8}
                autoFocus
                placeholder="••••"
                value={practitionerEnteredPin}
                onChange={(e) => {
                  setPractitionerEnteredPin(e.target.value);
                  setPractitionerPinError('');
                }}
                style={{
                  width: '160px',
                  textAlign: 'center',
                  fontSize: '1.5rem',
                  letterSpacing: '6px',
                  padding: '8px',
                  borderRadius: '8px',
                  background: '#1e293b',
                  border: practitionerPinError ? '2px solid #ef4444' : '2px solid #38bdf8',
                  color: '#fff',
                  outline: 'none',
                  marginBottom: '10px'
                }}
              />
              {practitionerPinError && (
                <div style={{ color: '#f87171', fontSize: '0.78rem', marginBottom: '10px', fontWeight: 600 }}>
                  {practitionerPinError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setPractitionerPinTarget(null);
                    setPractitionerEnteredPin('');
                  }}
                  style={{ padding: '7px 14px', borderRadius: '6px', background: 'transparent', border: '1px solid #475569', color: '#94a3b8', cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = switchPractitioner(practitionerPinTarget.id, practitionerEnteredPin);
                    if (res.success) {
                      setPractitionerPinTarget(null);
                      setPractitionerEnteredPin('');
                      setPractitionersList(getAllPractitioners());
                      setActivePractitioner(getActivePractitioner());
                      alert(`✓ Session basculée vers le cabinet du ${formatDoctorDisplayName(res.practitioner)}.`);
                    } else {
                      setPractitionerPinError("Code PIN incorrect.");
                    }
                  }}
                  style={{ padding: '7px 18px', borderRadius: '6px', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  Valider
                </button>
              </div>
            </div>
          )}

          {/* Formulaire d'ajout / modification de praticien */}
          {editingPractitioner ? (
            <div style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>
                <h3 style={{ margin: 0, color: '#38bdf8', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{isNewPractitioner ? '➕' : '✏️'}</span>
                  {isNewPractitioner ? 'Ajouter un Médecin Associé ou Remplaçant' : `Modifier la fiche du ${formatDoctorDisplayName(editingPractitioner)}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingPractitioner(null)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  ✕ Annuler
                </button>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                if (!editingPractitioner.nom.trim()) {
                  alert("Veuillez renseigner le nom de famille.");
                  return;
                }
                const res = savePractitioner(editingPractitioner);
                if (res.success) {
                  setPractitionersList(getAllPractitioners());
                  setActivePractitioner(getActivePractitioner());
                  setEditingPractitioner(null);
                  alert(`✓ Fiche du ${formatDoctorDisplayName(res.practitioner)} enregistrée avec succès !`);
                } else {
                  alert("Erreur enregistrement : " + res.error);
                }
              }} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Titre</label>
                    <select
                      value={editingPractitioner.titre || 'Dr.'}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, titre: e.target.value })}
                      style={{ width: '100%', padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    >
                      <option value="Dr.">Dr.</option>
                      <option value="Pr.">Pr.</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Nom de Famille *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: BEN KHALIFA"
                      value={editingPractitioner.nom}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, nom: e.target.value.toUpperCase() })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Prénom</label>
                    <input
                      type="text"
                      placeholder="ex: Hamed"
                      value={editingPractitioner.prenom}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, prenom: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Spécialité Médicale</label>
                    <input
                      type="text"
                      placeholder="ex: Médecine Générale"
                      value={editingPractitioner.specialite}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, specialite: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Code Conventionnel CNAM</label>
                    <input
                      type="text"
                      placeholder="ex: 010002763183"
                      value={editingPractitioner.cnamId}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, cnamId: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>N° Ordre des Médecins</label>
                    <input
                      type="text"
                      placeholder="ex: 12052"
                      value={editingPractitioner.ordreId}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, ordreId: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Identifiant Fiscal</label>
                    <input
                      type="text"
                      placeholder="ex: 856103/M"
                      value={editingPractitioner.fiscId}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, fiscId: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Téléphone</label>
                    <input
                      type="text"
                      value={editingPractitioner.telephone}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, telephone: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Email</label>
                    <input
                      type="email"
                      value={editingPractitioner.email}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, email: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Adresse Cabinet</label>
                    <input
                      type="text"
                      value={editingPractitioner.adresse}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, adresse: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Ville</label>
                    <input
                      type="text"
                      value={editingPractitioner.ville}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, ville: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ background: '#0f172a', padding: '12px 14px', borderRadius: '8px', border: '1px solid #334155' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.85rem' }}>
                        🔒 Code PIN de Protection (Optionnel)
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        Exige ce code secret lors d'une bascule de session vers ce médecin
                      </div>
                    </div>
                    <input
                      type="password"
                      maxLength={8}
                      placeholder="••••"
                      value={editingPractitioner.pinCode || ''}
                      onChange={(e) => setEditingPractitioner({ ...editingPractitioner, pinCode: e.target.value })}
                      style={{ width: '100px', textAlign: 'center', letterSpacing: '4px', padding: '6px 10px', background: '#1e293b', border: '1px solid #38bdf8', borderRadius: '6px', color: '#fff', fontWeight: 700 }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setEditingPractitioner(null)}
                    style={{ padding: '8px 16px', borderRadius: '8px', background: 'transparent', border: '1px solid #475569', color: '#94a3b8', cursor: 'pointer' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '8px 22px', borderRadius: '8px', background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                  >
                    💾 Enregistrer la Fiche
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Liste des praticiens enregistrés */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: '#cbd5e1', fontWeight: 600 }}>
                  Praticiens exerçant dans l'application ({practitionersList.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewPractitioner(true);
                    setEditingPractitioner({
                      titre: 'Dr.',
                      nom: '',
                      prenom: '',
                      specialite: 'Médecine Générale',
                      telephone: '',
                      email: '',
                      adresse: activePractitioner?.adresse || '',
                      ville: activePractitioner?.ville || 'Mahdia',
                      cnamId: '',
                      fiscId: '',
                      ordreId: '',
                      pinCode: '',
                      color: PRACTITIONER_COLORS[practitionersList.length % PRACTITIONER_COLORS.length]
                    });
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    border: 'none',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
                  }}
                >
                  <span>➕</span> Ajouter un Confrère / Remplaçant
                </button>
              </div>

              {practitionersList.map((doc) => {
                const isActive = doc.id === activePractitioner.id;
                const initials = `${(doc.prenom || 'M')[0]}${(doc.nom || 'D')[0]}`.toUpperCase();

                return (
                  <div
                    key={doc.id}
                    style={{
                      background: isActive ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(15, 23, 42, 0.6) 100%)' : '#1e293b',
                      border: isActive ? '2px solid #0284c7' : '1px solid #334155',
                      borderRadius: '12px',
                      padding: '16px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      boxShadow: isActive ? '0 4px 14px rgba(2, 132, 199, 0.25)' : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '12px',
                          background: doc.color || '#0284c7',
                          color: '#fff',
                          fontWeight: 800,
                          fontSize: '1.1rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {initials}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 800, color: '#f8fafc', fontSize: '1.05rem' }}>
                              {formatDoctorDisplayName(doc)}
                            </span>
                            {doc.id === 'primary' && (
                              <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontWeight: 700 }}>
                                Praticien Titulaire Originel
                              </span>
                            )}
                            {doc.pinCode && (
                              <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(234, 179, 8, 0.2)', color: '#facc15' }}>
                                🔒 Protégé par PIN
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '3px' }}>
                            {doc.specialite || 'Médecine Générale'} • {doc.ville || 'Mahdia'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                            Code CNAM : <strong style={{ color: '#cbd5e1' }}>{doc.cnamId || 'Non défini'}</strong> • Ordre : <strong style={{ color: '#cbd5e1' }}>{doc.ordreId || 'Non défini'}</strong> • Base : <code style={{ color: '#38bdf8', background: '#0f172a', padding: '1px 5px', borderRadius: '4px' }}>{doc.id === 'primary' ? 'DocPocketCabinetDB' : `DocPocketCabinetDB_${doc.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`}</code>
                          </div>
                        </div>
                      </div>

                      {isActive && (
                        <span style={{
                          background: 'rgba(16, 185, 129, 0.2)',
                          color: '#4ade80',
                          border: '1px solid #10b981',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }}></span>
                          Session Active
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewPractitioner(false);
                            setEditingPractitioner({ ...doc });
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            background: '#0f172a',
                            border: '1px solid #334155',
                            color: '#cbd5e1',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          ✏️ Modifier coordonnées
                        </button>

                        {doc.id !== 'primary' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Supprimer le compte du ${formatDoctorDisplayName(doc)} ?`)) {
                                deletePractitioner(doc.id);
                                setPractitionersList(getAllPractitioners());
                                setActivePractitioner(getActivePractitioner());
                              }
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              background: 'rgba(239, 68, 68, 0.12)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              color: '#f87171',
                              fontSize: '0.78rem',
                              cursor: 'pointer'
                            }}
                          >
                            🗑️ Supprimer
                          </button>
                        )}
                      </div>

                      {!isActive ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.pinCode && doc.pinCode.trim()) {
                              setPractitionerPinTarget(doc);
                              setPractitionerEnteredPin('');
                              setPractitionerPinError('');
                            } else {
                              const res = switchPractitioner(doc.id, null);
                              if (res.success) {
                                setPractitionersList(getAllPractitioners());
                                setActivePractitioner(getActivePractitioner());
                                alert(`✓ Session basculée vers le cabinet du ${formatDoctorDisplayName(res.practitioner)}.`);
                              }
                            }
                          }}
                          style={{
                            padding: '7px 16px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                            border: 'none',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
                          }}
                        >
                          <span>🔄</span> Basculer sur cette session
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
                          Base de données connectée
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
  );
}
