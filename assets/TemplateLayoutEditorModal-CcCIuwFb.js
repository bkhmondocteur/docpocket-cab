import{n as e,r as t}from"./rolldown-runtime-QTnfLwEv.js";import{i as n,r,t as i}from"./vendor-react-CVaUQXZF.js";import{i as a}from"./prescriptionSettingsService-U3X_5A_B.js";var o=t(n(),1),s=r(),c=`docpocket_custom_templates_v2`,l=[{tag:`{nom}`,label:`Nom du patient`,category:`patient`,example:`BEN KHALIFA`},{tag:`{prenom}`,label:`Prénom du patient`,category:`patient`,example:`Hamed`},{tag:`{nom_complet}`,label:`Nom & Prénom complets`,category:`patient`,example:`M. Hamed BEN KHALIFA`},{tag:`{civilite}`,label:`Civilité (M., Mme, Enfant)`,category:`patient`,example:`M.`},{tag:`{age}`,label:`Âge calculé`,category:`patient`,example:`45 ans`},{tag:`{date_naissance}`,label:`Date de naissance`,category:`patient`,example:`15/12/1980`},{tag:`{cin}`,label:`Numéro de CIN`,category:`patient`,example:`08123456`},{tag:`{passeport}`,label:`Numéro de Passeport`,category:`patient`,example:`M123456`},{tag:`{telephone}`,label:`Téléphone du patient`,category:`patient`,example:`98 123 456`},{tag:`{adresse}`,label:`Adresse du patient`,category:`patient`,example:`Avenue Habib Bourguiba`},{tag:`{ville}`,label:`Ville de résidence`,category:`patient`,example:`Mahdia`},{tag:`{cnam_id}`,label:`N° Carnet / Identifiant CNAM`,category:`patient`,example:`2008923676`},{tag:`{caisse}`,label:`Caisse (CNSS / CNRPS)`,category:`patient`,example:`CNSS`},{tag:`{apci}`,label:`Code & Libellé APCI`,category:`patient`,example:`APCI Code 05`},{tag:`{nombre_jours_repos}`,label:`Nombre de jours (chiffre)`,category:`repos`,example:`3`},{tag:`{jours_repos_lettres}`,label:`Nombre de jours (en lettres)`,category:`repos`,example:`trois`},{tag:`{date_debut_repos}`,label:`Date début du repos`,category:`repos`,example:`24/11/2026`},{tag:`{date_fin_repos}`,label:`Date fin du repos`,category:`repos`,example:`27/11/2026`},{tag:`{date_reprise}`,label:`Date reprise du travail`,category:`repos`,example:`28/11/2026`},{tag:`{date_du_jour}`,label:`Date du jour`,category:`consultation`,example:`24/11/2026`},{tag:`{diagnostic}`,label:`Diagnostic médical`,category:`consultation`,example:`Rhinopharyngite aiguë`},{tag:`{motif}`,label:`Motif de consultation`,category:`consultation`,example:`Contrôle médical`},{tag:`{constantes}`,label:`Constantes (TA, Pouls, Poids)`,category:`consultation`,example:`TA: 12/8, Poids: 75 kg`},{tag:`{nom_medecin}`,label:`Nom du médecin`,category:`cabinet`,example:`Dr. Hamed BEN KHALIFA`},{tag:`{specialite_medecin}`,label:`Spécialité`,category:`cabinet`,example:`Médecine Générale`},{tag:`{ordre_medecin}`,label:`N° Ordre des Médecins`,category:`cabinet`,example:`12052`},{tag:`{code_cnam_medecin}`,label:`Code Conventionnel CNAM`,category:`cabinet`,example:`010002763183`},{tag:`{adresse_cabinet}`,label:`Adresse du cabinet`,category:`cabinet`,example:`Dar Attabib, Mahdia`},{tag:`{telephone_cabinet}`,label:`Téléphone du cabinet`,category:`cabinet`,example:`31 576 900`},{tag:`{liste_medicaments}`,label:`Liste des médicaments prescrits`,category:`ordonnance`,example:`1. Paracétamol 1g...`}],u=[{id:`cert_repos_standard`,type:`certificate`,category:`travail`,title:`Certificat de Repos Médical (Standard)`,description:`Modèle officiel d'arrêt de travail avec calcul automatique des jours en chiffres et en lettres`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, {civilite} né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

À l'issue de cet examen clinique, son état de santé justifie un repos médical et des soins d'une durée de {nombre_jours_repos} ({jours_repos_lettres}) jours, à compter du {date_debut_repos} jusqu'au {date_fin_repos} inclus, sous réserve de complication ultérieure.

Certificat délivré à la demande de l'intéressé(e) pour servir et faire valoir ce que de droit.`},{id:`cert_prolongation_repos`,type:`certificate`,category:`travail`,title:`Prolongation d'Arrêt de Travail`,description:`Prolongation de repos faisant suite à une première période d'arrêt`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

Et atteste que l'évolution de son état de santé nécessite une PROLONGATION de son repos médical pour une durée de {nombre_jours_repos} ({jours_repos_lettres}) jours, à compter du {date_debut_repos} jusqu'au {date_fin_repos} inclus.

Délivré à l'intéressé(e) pour servir et faire valoir ce que de droit.`},{id:`cert_reprise_travail`,type:`certificate`,category:`travail`,title:`Certificat de Reprise de Travail / Guérison`,description:`Constat de guérison clinique et aptitude à la reprise d'activité`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

À l'issue de cet examen de contrôle, je constate la guérison clinique de l'affection en cause et l'aptitude médicale du/de la patient(e) à reprendre son activité professionnelle à compter du {date_reprise}.

Délivré à la demande de l'intéressé(e) pour faire valoir ce que de droit.`},{id:`cert_aptitude_sport`,type:`certificate`,category:`aptitude`,title:`Certificat Médical d'Aptitude au Sport`,description:`Examen de non contre-indication à la pratique des activités physiques et sportives`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

Et atteste que l'examen clinique cardio-vasculaire et pleuro-pulmonaire ne révèle, ce jour, aucun signe décelable de contre-indication médicale à la pratique des activités physiques et sportives d'entraînement et de compétition.

Certificat délivré pour l'obtention de licence sportive.`},{id:`cert_aptitude_embauche`,type:`certificate`,category:`aptitude`,title:`Certificat d'Aptitude à l'Embauche / Travail`,description:`Constat d'aptitude physique et mentale à l'exercice d'une fonction professionnelle`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

Et atteste qu'au vu de cet examen clinique général, il(elle) ne présente aucun signe d'affection contagieuse ou évolutive décelable cliniquement, et qu'il(elle) est apte physiquement et mentalement à l'exercice de son activité professionnelle.

Certificat délivré pour dossier d'embauche administrative.`},{id:`cert_cmi_itt`,type:`certificate`,category:`legal`,title:`Certificat Médicolégal Initial (CMI avec ITT)`,description:`Constat descriptif des lésions traumatiques avec fixation de l'Incapacité Totale de Travail`,paperFormat:`A4`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`CERTIFICAT MÉDICAL INITIAL (MÉDICOLÉGAL)

Je soussigné, {nom_medecin}, certifie avoir examiné ce jour, le {date_du_jour} :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}, demeurant à {adresse}, {ville}.

Qui déclare avoir été victime d'une agression physique / accident de la voie publique le {date_du_jour}.

CONSTATATIONS CLINIQUES :
L'examen clinique approfondi met en évidence les lésions suivantes :
- [Décrire précisément la nature, le siège et les dimensions des lésions : ecchymoses, plaies, hématomes...]
- Examen ostéo-articulaire et neurologique de débrouillage : sans anomalie neurologique focale décelable ce jour.

CONCLUSION :
Ces lésions entraînent, sous réserve de complications ultérieures ou d'examens complémentaires, une Incapacité Totale de Travail (I.T.T.) fixée à {nombre_jours_repos} ({jours_repos_lettres}) jours.

Certificat délivré en mains propres à l'intéressé(e) pour faire valoir ce que de droit.`},{id:`cert_presence_accompagnant`,type:`certificate`,category:`attestation`,title:`Attestation de Présence / Accompagnant`,description:`Attestation de présence au cabinet pour consultation ou accompagnement d'un proche`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`ATTESTATION DE PRÉSENCE AU CABINET

Je soussigné, {nom_medecin}, atteste par la présente que :

{nom_complet}, titulaire de la CIN n° {cin},

Était présent(e) ce jour, {date_du_jour}, à mon cabinet médical pour consultation médicale et soins.

La présente attestation lui est délivrée pour justifier de son absence auprès de son administration ou employeur.`},{id:`presc_ordonnance_standard`,type:`prescription`,category:`ordonnance`,title:`Ordonnance Médicale Standard`,description:`Modèle officiel d'ordonnance médicale avec cartouche patient et liste des médicaments`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:40,bottom:25,left:18,right:18},showHeader:!0,showStamp:!0,showSignature:!0,body:`Patient(e) : {nom_complet}
Âge : {age} | Date : {date_du_jour}
Affiliation CNAM : {cnam_id} ({caisse})

PRESCRIPTION MÉDICALE :

{liste_medicaments}

Arrêtée la présente ordonnance aux prescriptions ci-dessus mentionnées.
Ordonnance valable 3 mois sauf mention contraire.`},{id:`presc_ordonnance_apci`,type:`prescription`,category:`ordonnance`,title:`Ordonnance Prise en Charge APCI (100% CNAM)`,description:`Ordonnance conventionnée avec mention expresse de l'APCI et du numéro de carnet`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:40,bottom:25,left:18,right:18},showHeader:!0,showStamp:!0,showSignature:!0,body:`CONVENTION CNAM — PRISE EN CHARGE INTÉGRALE APCI (100%)

Bénéficiaire : {nom_complet}
N° Carnet CNAM : {cnam_id} | Caisse : {caisse}
Affection Exonérante : {apci}
Date de délivrance : {date_du_jour}

TRAITEMENT CHRONIQUE :

{liste_medicaments}

Durée du traitement : 3 mois renouvelable.
Arrêtée la présente ordonnance APCI aux lignes prescrites.`},{id:`presc_bilan_biologique`,type:`prescription`,category:`ordonnance`,title:`Ordonnance Bilan Biologique & Analyses`,description:`Demande d'analyses de laboratoire pré-remplie avec bilan usuel`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:40,bottom:25,left:18,right:18},showHeader:!0,showStamp:!0,showSignature:!0,body:`Patient(e) : {nom_complet}
Âge : {age} | Date : {date_du_jour}

Prière au laboratoire d'analyses médicales d'effectuer pour le/la patient(e) :

- Numération Formule Sanguine (NFS / Plaquettes)
- Glycémie à jeun + Hémoglobine glyquée (HbA1c)
- Bilan Rénal : Urée sanguine, Créatininémie, Clairance estimée
- Bilan Lipidique complet : Cholestérol Total, HDL, LDL, Triglycérides
- Bilan Hépatique : ASAT, ALAT, GGT, Phosphatases Alcalines
- Ionogramme sanguin (Na+, K+)
- Examen Cytobactériologique des Urines (ECBU) si leucocyturie

Résultats à communiquer au médecin traitant.`},{id:`presc_demande_imagerie`,type:`prescription`,category:`ordonnance`,title:`Demande d'Imagerie Médicale & Radiologie`,description:`Prescription d'examens radiologiques, échographie, scanner ou IRM`,paperFormat:`A5`,orientation:`portrait`,fontSize:`11pt`,margins:{top:40,bottom:25,left:18,right:18},showHeader:!0,showStamp:!0,showSignature:!0,body:`Patient(e) : {nom_complet}
Âge : {age} | Date : {date_du_jour}

Prière au centre de radiologie et d'imagerie médicale d'effectuer pour le/la patient(e) :

- {liste_medicaments}

Renseignements cliniques :
{diagnostic}

Merci de bien vouloir communiquer les clichés et le compte-rendu radiologique.`},{id:`report_consultation_standard`,type:`report`,category:`rapport`,title:`Rapport Médical de Consultation (Standard)`,description:`Compte-rendu médical officiel avec coordonnées, motif, examen clinique et conclusion`,paperFormat:`A4`,orientation:`portrait`,fontSize:`11pt`,margins:{top:35,bottom:25,left:20,right:20},showHeader:!0,showStamp:!0,showSignature:!0,body:`RAPPORT MÉDICAL DE CONSULTATION

Patient(e) : {nom_complet}
Date de naissance : {date_naissance} ({age}) | CIN : {cin}
Consultation réalisée le : {date_du_jour}

MOTIF DE CONSULTATION :
{motif}

DONNÉES BIOMÉTRIQUES & CONSTANTES :
{constantes}

OBSERVATIONS CLINIQUES & DIAGNOSTIC :
Examen clinique systématique réalisé ce jour.
Diagnostic retenu : {diagnostic}

CONDUITE THÉRAPEUTIQUE & PRESCRIPTION :
{liste_medicaments}

Repos médical justifié : {nombre_jours_repos} ({jours_repos_lettres}) jours.

Fait à {ville}, le {date_du_jour}.`}];function d(e=`all`){let t=[];try{let e=localStorage.getItem(c);t=e?JSON.parse(e):[]}catch{t=[]}let n=new Set(t.map(e=>e.id)),r=u.filter(e=>!n.has(e.id)),i=[...t,...r];return e===`all`?i:i.filter(t=>t.type===e)}function f(e){if(!e||!e.title)throw Error(`Le titre du modèle est obligatoire.`);d(`all`);let t=e.id||`custom_${e.type||`cert`}_${Date.now()}`,n=new Date().toISOString(),r={...e,id:t,updatedAt:n,isCustom:!0},i=[];try{let e=localStorage.getItem(c);i=e?JSON.parse(e):[]}catch{i=[]}let a=i.findIndex(e=>e.id===t);return a>=0?i[a]=r:i.unshift(r),localStorage.setItem(c,JSON.stringify(i)),typeof window<`u`&&window.dispatchEvent(new CustomEvent(`docpocket_templates_updated`,{detail:r})),r}function p(e){let t=[];try{let e=localStorage.getItem(c);t=e?JSON.parse(e):[]}catch{t=[]}return t=t.filter(t=>t.id!==e),localStorage.setItem(c,JSON.stringify(t)),typeof window<`u`&&window.dispatchEvent(new CustomEvent(`docpocket_templates_updated`,{detail:{deletedId:e}})),!0}function m(e){let t=parseInt(e,10);if(isNaN(t))return String(e||``);let n=[``,`un`,`deux`,`trois`,`quatre`,`cinq`,`six`,`sept`,`huit`,`neuf`,`dix`,`onze`,`douze`,`treize`,`quatorze`,`quinze`,`seize`,`dix-sept`,`dix-huit`,`dix-neuf`],r=[``,`dix`,`vingt`,`trente`,`quarante`,`cinquante`,`soixante`,`soixante-dix`,`quatre-vingts`,`quatre-vingt-dix`];if(t===0)return`zéro`;if(t===1)return`un`;if(t<20)return n[t];if(t<100){let e=Math.floor(t/10),i=t%10;return e===7?`soixante-${i===1?`et-onze`:n[10+i]}`:e===9?`quatre-vingt-${n[10+i]}`:i===0?r[e]:i===1&&e<8?`${r[e]}-et-un`:`${r[e]}-${n[i]}`}if(t<200){let e=t-100;return e===0?`cent`:`cent ${m(e)}`}if(t<1e3){let e=Math.floor(t/100),r=t%100,i=`${n[e]} cent${e>1&&r===0?`s`:``}`;return r===0?i:`${i} ${m(r)}`}return String(t)}function h(e){if(!e)return``;try{let t=new Date(e);return isNaN(t.getTime())?String(e):`${String(t.getDate()).padStart(2,`0`)}/${String(t.getMonth()+1).padStart(2,`0`)}/${t.getFullYear()}`}catch{return String(e)}}function g(e){if(!e)return`âge non précisé`;try{let t=new Date(e);if(isNaN(t.getTime()))return`âge non précisé`;let n=new Date,r=n.getFullYear()-t.getFullYear(),i=n.getMonth()-t.getMonth();return(i<0||i===0&&n.getDate()<t.getDate())&&r--,r<=0?`${Math.max(1,Math.floor((n-t)/(1e3*60*60*24*30.5)))} mois`:`${r} ans`}catch{return`âge non précisé`}}function _(e,t={}){if(!e)return``;let{patient:n={},consultation:r={},data:i={},doctor:a=null}=t,o=a;if(!o&&typeof localStorage<`u`)try{let e=JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`);o={nom:e.nom?`Dr. ${e.nom}`:`Dr. Hamed BEN KHALIFA`,specialite:e.specialite||`Médecine Générale`,numOrdre:e.ordreId||`12052`,cnamId:e.cnamId||`010002763183`,adresse:e.adresse||`Complexe Médical Dar Attabib, Mahdia`,telephone:e.telephone||`+216 73 680 888 / 98 250 500`}}catch{o=null}let s=o?.nom||`Dr. Hamed BEN KHALIFA`,c=o?.specialite||`Médecine Générale`,l=o?.numOrdre||`12052`,u=o?.cnamId||`010002763183`,d=o?.adresse||`Complexe Médical Dar Attabib, Mahdia`,f=o?.telephone||`+216 73 680 888 / 98 250 500`,p=(n.nom||``).trim().toUpperCase()||`....................`,_=(n.prenom||``).trim()||`....................`,v=n.fullname||`${p} ${_}`.trim()||`........................................`,y=n.civility||(n.gender===`F`?`Mme`:`M.`),b=g(n.birthdate),x=h(n.birthdate)||`....................`,S=n.cin||`....................`,C=n.passport||i.passport||`....................`,w=n.telephone||`....................`,T=n.adress||`....................`,E=n.city||`....................`,D=n.cnamid||`....................`,O=n.caisse||`CNSS`,k=n.apciLabel||(n.apci?`APCI Code ${n.apci}`:`Non spécifié`),A=parseInt(i.dureeJours??r.reposJours??3,10)||3,j=m(A),M=i.dateDebut||r.reposDebut||new Date().toISOString().slice(0,10),N=h(M),P=new Date(M),F=new Date(P);F.setDate(F.getDate()+(A>0?A-1:0));let I=h(F),L=new Date(P);L.setDate(L.getDate()+A);let R=i.dateReprise?h(i.dateReprise):h(L),z=h(new Date),B=i.diagnostic||r.diagnostic||`....................`,V=r.motif||i.motif||`Consultation de suivi`,H=r.taMax&&r.taMin?`${r.taMax}/${r.taMin}`:i.ta||``,U=r.poids?`${r.poids} kg`:``,W=[H?`TA : ${H}`:``,U?`Poids : ${U}`:``].filter(Boolean).join(` • `)||`Constantes normales`,G=``;G=Array.isArray(i.medicaments)&&i.medicaments.length>0?i.medicaments.map((e,t)=>{let n=e.nom||e.itemname||`Médicament`,r=e.posologie||e.posology||``,i=e.duree||e.ttperiod||``;return`${t+1}. ${n}\n   ${r?`• Posologie : `+r:``} ${i?`(`+i+`)`:``}`.trim()}).join(`

`):typeof i.medicaments==`string`&&i.medicaments.trim()?i.medicaments:`1. ....................................................
   • Posologie : ......................................`;let K={"{nom}":p,"{prenom}":_,"{nom_complet}":`${y} ${v}`.trim(),"{civilite}":y,"{age}":b,"{date_naissance}":x,"{cin}":S,"{passeport}":C,"{telephone}":w,"{adresse}":T,"{ville}":E,"{cnam_id}":D,"{caisse}":O,"{apci}":k,"{nombre_jours_repos}":String(A),"{jours_repos_lettres}":j,"{date_debut_repos}":N,"{date_fin_repos}":I,"{date_reprise}":R,"{date_du_jour}":z,"{diagnostic}":B,"{motif}":V,"{constantes}":W,"{nom_medecin}":s,"{specialite_medecin}":c,"{ordre_medecin}":l,"{code_cnam_medecin}":u,"{adresse_cabinet}":d,"{telephone_cabinet}":f,"{liste_medicaments}":G},q=e;for(let[e,t]of Object.entries(K))q=q.replaceAll(e,t);return q}var v=e({default:()=>b}),y=i();function b({isOpen:e,onClose:t,initialType:n=`certificate`,patient:r=null,consultation:i=null}){if(!e)return null;let[c,u]=(0,o.useState)(n),[m,h]=(0,o.useState)(()=>d(n)),[g,v]=(0,o.useState)(()=>d(n)[0]?.id||``),[b,x]=(0,o.useState)(``),[S,C]=(0,o.useState)(``),[w,T]=(0,o.useState)(`travail`),[E,D]=(0,o.useState)(`A5`),[O,k]=(0,o.useState)(`11pt`),[A,j]=(0,o.useState)(`left`),[M,N]=(0,o.useState)({top:35,bottom:25,left:20,right:20}),[P,F]=(0,o.useState)(!0),[I,L]=(0,o.useState)(!0),[R,z]=(0,o.useState)(!0),[B,V]=(0,o.useState)(``),[H,U]=(0,o.useState)(``),[W,G]=(0,o.useState)(`editor`),K=(0,o.useRef)(null);(0,o.useEffect)(()=>{let e=d(c);h(e),e.length>0?q(e[0]):Y()},[c]);let q=e=>{e&&(v(e.id),x(e.title||`Modèle sans titre`),C(e.description||``),T(e.category||(c===`prescription`?`ordonnance`:`travail`)),D(e.paperFormat||`A5`),k(e.fontSize||`11pt`),j(e.textAlign||`left`),N(e.margins||{top:35,bottom:25,left:20,right:20}),F(e.showHeader!==!1),L(e.showStamp!==!1),z(e.showSignature!==!1),V(e.body||``),U(``))},J=e=>{let t=m.find(t=>t.id===e);t&&q(t)},Y=()=>{let e=c===`certificate`,t=c===`report`;v(`custom_${Date.now()}`),x(e?`Nouveau Certificat Personnalisé`:t?`Nouveau Rapport Médical`:`Nouvelle Ordonnance Personnalisée`),C(`Modèle rédigé sur mesure avec variables dynamiques`),T(e?`travail`:t?`rapport`:`ordonnance`),D(t?`A4`:`A5`),k(`11pt`),j(`left`),N({top:35,bottom:25,left:20,right:20}),F(!0),L(!0),z(!0),V(e?`Je soussigné, {nom_medecin}, certifie avoir examiné ce jour :

{nom_complet}, né(e) le {date_naissance} ({age}), titulaire de la CIN n° {cin}.

[Saisissez ici le texte de votre certificat]

Fait à {ville}, le {date_du_jour}.`:t?`RAPPORT MÉDICAL DE CONSULTATION

Patient(e) : {nom_complet}
Date de naissance : {date_naissance} ({age}) | CIN : {cin}
Consultation du : {date_du_jour}

MOTIF DE CONSULTATION :
{motif}

DONNÉES BIOMÉTRIQUES & CONSTANTES :
{constantes}

OBSERVATIONS CLINIQUES & DIAGNOSTIC :
Examen clinique systématique réalisé ce jour.
Diagnostic : {diagnostic}

CONDUITE THÉRAPEUTIQUE & PRESCRIPTION :
{liste_medicaments}

Repos médical justifié : {nombre_jours_repos} ({jours_repos_lettres}) jours.

Fait à {ville}, le {date_du_jour}.`:`Patient(e) : {nom_complet}
Âge : {age} | Date : {date_du_jour}

PRESCRIPTION MÉDICALE :

{liste_medicaments}

Ordonnance valable 3 mois.`),U(``)},X=e=>{let t=K.current;if(!t){V(t=>t+e);return}let n=t.selectionStart,r=t.selectionEnd,i=B,a=i.substring(0,n)+e+i.substring(r);V(a),setTimeout(()=>{t.focus(),t.setSelectionRange(n+e.length,n+e.length)},50)},Z=()=>{if(!b.trim()){alert(`Veuillez donner un titre à votre modèle.`);return}let e={id:g,type:c,category:w,title:b.trim(),description:S.trim(),paperFormat:E,fontSize:O,textAlign:A,margins:M,showHeader:P,showStamp:I,showSignature:R,body:B};f(e);try{a({pageSize:E,headerTopMargin:M.top,sideMargin:M.left,bottomMargin:M.bottom}),localStorage.setItem(`docpocket_active_print_paper_size`,E),localStorage.setItem(`docpocket_default_template_${c}`,e.id)}catch(e){console.warn(`Erreur synchronisation réglages impression:`,e)}let t=d(c);h(t),v(e.id),U(`✓ Modèle « ${b} » et format (${E}) enregistrés définitivement !`),setTimeout(()=>U(``),4e3)},Q=()=>{let e=m.find(e=>e.id===g);if(e&&window.confirm(`Supprimer définitivement le modèle « ${e.title} » ?`)){p(g);let e=d(c);h(e),e.length>0?q(e[0]):Y()}},$=_(B,{patient:r||{nom:`BEN FOULEN`,prenom:`Foulen`,fullname:`M. Foulen BEN FOULEN`,civility:`M.`,birthdate:`1982-05-14`,cin:`08123456`,passport:`T987654`,telephone:`98 123 456`,adress:`Avenue Habib Bourguiba`,city:`Mahdia`,cnamid:`2008923676`,caisse:`CNSS`,apci:`05`},consultation:i||{diagnostic:`Rhinopharyngite aiguë avec fébricule`,motif:`Consultation de médecine générale`,reposJours:3,reposDebut:new Date().toISOString().slice(0,10),taMax:`12`,taMin:`8`,poids:`74`},data:{dureeJours:3,dateDebut:new Date().toISOString().slice(0,10),diagnostic:`Syndrome grippal et état fébrile`,medicaments:[{nom:`PARACETAMOL 1g Comprimé`,posologie:`1 comprimé 3 fois par jour si douleur ou fièvre`,duree:`5 jours`},{nom:`AMOXICILLINE 1g Comprimé`,posologie:`1 comprimé matin et soir au milieu des repas`,duree:`6 jours`},{nom:`VITAMINE C 500mg Sachet`,posologie:`1 sachet le matin dans un verre d'eau`,duree:`10 jours`}]}});return(0,s.createPortal)((0,y.jsx)(`div`,{style:{position:`fixed`,top:0,left:0,right:0,bottom:0,background:`rgba(2, 6, 23, 0.88)`,backdropFilter:`blur(10px)`,zIndex:1e8,display:`flex`,alignItems:`center`,justifyContent:`center`,padding:`16px`},children:(0,y.jsxs)(`div`,{style:{width:`100%`,maxWidth:`1280px`,height:`92vh`,background:`#0f172a`,border:`1.5px solid rgba(56, 189, 248, 0.35)`,borderRadius:`16px`,display:`flex`,flexDirection:`column`,boxShadow:`0 25px 60px rgba(0,0,0,0.85)`,overflow:`hidden`},children:[(0,y.jsxs)(`div`,{style:{padding:`14px 22px`,borderBottom:`1px solid #1e293b`,display:`flex`,justifyContent:`space-between`,alignItems:`center`,background:`linear-gradient(90deg, #0b1329 0%, #0f172a 100%)`},children:[(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`12px`},children:[(0,y.jsx)(`span`,{style:{fontSize:`1.4rem`},children:`✍️`}),(0,y.jsxs)(`div`,{children:[(0,y.jsx)(`h2`,{style:{margin:0,fontSize:`1.15rem`,color:`#fff`,fontWeight:700},children:`Éditeur de Modèles & Mise en Page (Ordonnances & Certificats)`}),(0,y.jsx)(`div`,{style:{fontSize:`0.74rem`,color:`#94a3b8`},children:`Personnalisez librement le texte, positionnez vos variables dynamiques et calibrez l'impression`})]})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`10px`},children:[H&&(0,y.jsx)(`span`,{style:{color:`#4ade80`,fontSize:`0.82rem`,fontWeight:600},children:H}),(0,y.jsx)(`button`,{onClick:()=>{let e=window.open(``,`_blank`,`width=850,height=1000`);if(!e){alert(`Veuillez autoriser les fenêtres pop-up pour tester l'impression.`);return}let t=JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`),n=t.nom?`Dr. ${t.nom}`:`Dr. Hamed BEN KHALIFA`,r=t.specialite||`Médecine Générale`,i=t.ordreId||`12052`,a=t.cnamId||`010002763183`,o=t.adresse||`Complexe Médical Dar Attabib, Mahdia`,s=t.telephone||`+216 73 680 888 / 98 250 500`,c=E===`A5`,l=`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="utf-8" />
        <title>${b} - Aperçu Impression</title>
        <style>
          @page {
            size: ${E} portrait;
            margin: 0;
          }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 0;
            background: #f1f5f9;
            font-family: 'Segoe UI', Arial, sans-serif;
            color: #0f172a;
          }
          .page {
            width: ${c?`148mm`:`210mm`};
            min-height: ${c?`210mm`:`297mm`};
            margin: 15px auto;
            background: #fff;
            padding: ${M.top}mm ${M.right}mm ${M.bottom}mm ${M.left}mm;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #0284c7;
            padding-bottom: 8px;
            margin-bottom: 16px;
          }
          .doc-name { font-size: ${c?`14px`:`17px`}; font-weight: 800; color: #0369a1; text-transform: uppercase; }
          .doc-spec { font-size: ${c?`10px`:`12px`}; font-weight: 600; color: #334155; }
          .doc-sub { font-size: ${c?`8.5px`:`10px`}; color: #64748b; margin-top: 2px; }
          .doc-title-badge {
            display: inline-block;
            margin: 10px auto;
            padding: 4px 14px;
            background: #f0f9ff;
            border: 1px solid #bae6fd;
            border-radius: 6px;
            font-size: ${c?`11px`:`13px`};
            font-weight: 800;
            color: #0284c7;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .content-body {
            font-size: ${O};
            line-height: 1.65;
            white-space: pre-wrap;
            text-align: ${A};
            flex: 1;
            color: #0f172a;
          }
          .footer-section {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin-top: 20px;
            padding-top: 10px;
          }
          .stamp-box {
            text-align: right;
            position: relative;
            min-height: 70px;
          }
          .stamp-img {
            max-width: ${c?`90px`:`110px`};
            max-height: ${c?`70px`:`85px`};
            opacity: 0.88;
          }
          .sig-img {
            position: absolute;
            right: 10px;
            bottom: 0px;
            max-width: ${c?`95px`:`120px`};
            opacity: 0.92;
          }
          @media print {
            body { background: #fff; }
            .page { margin: 0; box-shadow: none; width: 100%; min-height: 100vh; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="background: #0f172a; color: #fff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center;">
          <div style="font-weight: 700;">Aperçu d'impression : ${b} (${E})</div>
          <button onclick="window.print()" style="padding: 8px 18px; background: #0284c7; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer;">🖨️ Imprimer maintenant</button>
        </div>

        <div class="page">
          <div>
            ${P?`
              <div class="header">
                <div class="doc-name">${n}</div>
                <div class="doc-spec">${r}</div>
                <div class="doc-sub">N° Ordre : ${i} • Code CNAM : ${a}</div>
                <div class="doc-sub">${o} • Tél : ${s}</div>
              </div>
            `:`
              <div style="height: ${M.top}mm;"></div>
            `}

            <div style="text-align: center;">
              <span class="doc-title-badge">${b}</span>
            </div>

            <div class="content-body">${$}</div>
          </div>

          <div class="footer-section">
            <div style="font-size: 9px; color: #94a3b8;">
              Établi à Mahdia, le ${new Date().toLocaleDateString(`fr-FR`)}
            </div>

            <div class="stamp-box">
              <div style="font-size: 10px; font-weight: 700; color: #475569; margin-bottom: 4px;">Signature & Griffe du Médecin :</div>
              ${I?`<img class="stamp-img" src="./assets/tampon-bkhmondocteur.png" alt="Tampon" onerror="this.style.display='none'" />`:``}
              ${R?`<img class="sig-img" src="./assets/sig1.png" alt="Signature" onerror="this.style.display='none'" />`:``}
            </div>
          </div>
        </div>
      </body>
      </html>
    `;e.document.open(),e.document.write(l),e.document.close()},style:{padding:`7px 14px`,borderRadius:`8px`,border:`1px solid #0284c7`,background:`rgba(2, 132, 199, 0.15)`,color:`#38bdf8`,cursor:`pointer`,fontWeight:600,fontSize:`0.82rem`},title:`Tester le rendu réel d'impression`,children:`🖨️ Tester l'Impression`}),(0,y.jsx)(`button`,{onClick:Z,style:{padding:`7px 16px`,borderRadius:`8px`,border:`none`,background:`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`,color:`#fff`,cursor:`pointer`,fontWeight:700,fontSize:`0.82rem`,boxShadow:`0 4px 12px rgba(2, 132, 199, 0.35)`},children:`💾 Enregistrer ce Modèle`}),(0,y.jsx)(`button`,{onClick:t,style:{width:`32px`,height:`32px`,borderRadius:`8px`,border:`1px solid #334155`,background:`transparent`,color:`#94a3b8`,cursor:`pointer`,fontSize:`1.1rem`,display:`flex`,alignItems:`center`,justifyContent:`center`},children:`✕`})]})]}),(0,y.jsxs)(`div`,{style:{padding:`10px 22px`,background:`#131f38`,borderBottom:`1px solid #1e293b`,display:`flex`,justifyContent:`space-between`,alignItems:`center`,flexWrap:`wrap`,gap:`12px`},children:[(0,y.jsxs)(`div`,{style:{display:`flex`,gap:`6px`,background:`#0f172a`,padding:`3px`,borderRadius:`8px`,border:`1px solid #334155`},children:[(0,y.jsx)(`button`,{onClick:()=>u(`certificate`),style:{padding:`6px 14px`,borderRadius:`6px`,border:`none`,background:c===`certificate`?`#0284c7`:`transparent`,color:c===`certificate`?`#fff`:`#94a3b8`,fontWeight:600,fontSize:`0.8rem`,cursor:`pointer`},children:`📜 Certificats & Attestations`}),(0,y.jsx)(`button`,{onClick:()=>u(`prescription`),style:{padding:`6px 14px`,borderRadius:`6px`,border:`none`,background:c===`prescription`?`#0284c7`:`transparent`,color:c===`prescription`?`#fff`:`#94a3b8`,fontWeight:600,fontSize:`0.8rem`,cursor:`pointer`},children:`💊 Ordonnances Médicales`}),(0,y.jsx)(`button`,{onClick:()=>u(`report`),style:{padding:`6px 14px`,borderRadius:`6px`,border:`none`,background:c===`report`?`#0284c7`:`transparent`,color:c===`report`?`#fff`:`#94a3b8`,fontWeight:600,fontSize:`0.8rem`,cursor:`pointer`},children:`📄 Rapports Médicaux`})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`10px`,flex:1,maxWidth:`520px`},children:[(0,y.jsx)(`select`,{value:g,onChange:e=>J(e.target.value),style:{flex:1,padding:`7px 12px`,borderRadius:`8px`,background:`#0f172a`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.82rem`,fontWeight:600},children:m.map(e=>(0,y.jsxs)(`option`,{value:e.id,children:[e.isCustom?`★ `:``,e.title,` (`,e.paperFormat||`A5`,`)`]},e.id))}),(0,y.jsx)(`button`,{onClick:Y,style:{padding:`7px 12px`,borderRadius:`8px`,border:`1px solid #10b981`,background:`rgba(16, 185, 129, 0.15)`,color:`#34d399`,cursor:`pointer`,fontSize:`0.8rem`,fontWeight:600,whiteSpace:`nowrap`},children:`+ Nouveau Modèle`}),(0,y.jsx)(`button`,{onClick:Q,style:{padding:`7px 10px`,borderRadius:`8px`,border:`1px solid #ef4444`,background:`rgba(239, 68, 68, 0.12)`,color:`#f87171`,cursor:`pointer`,fontSize:`0.8rem`},title:`Supprimer ce modèle`,children:`🗑️`})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,gap:`4px`,background:`#0f172a`,padding:`3px`,borderRadius:`8px`,border:`1px solid #334155`},children:[(0,y.jsx)(`button`,{onClick:()=>G(`split`),style:{padding:`5px 10px`,borderRadius:`5px`,border:`none`,background:W===`split`?`#334155`:`transparent`,color:W===`split`?`#fff`:`#94a3b8`,fontSize:`0.75rem`,cursor:`pointer`},children:`↔ Côte à côte`}),(0,y.jsx)(`button`,{onClick:()=>G(`editor`),style:{padding:`5px 10px`,borderRadius:`5px`,border:`none`,background:W===`editor`?`#334155`:`transparent`,color:W===`editor`?`#fff`:`#94a3b8`,fontSize:`0.75rem`,cursor:`pointer`},children:`✍️ Éditeur seul`}),(0,y.jsx)(`button`,{onClick:()=>G(`preview`),style:{padding:`5px 10px`,borderRadius:`5px`,border:`none`,background:W===`preview`?`#334155`:`transparent`,color:W===`preview`?`#fff`:`#94a3b8`,fontSize:`0.75rem`,cursor:`pointer`},children:`👁️ Aperçu seul`})]})]}),(0,y.jsxs)(`div`,{style:{flex:1,display:`flex`,overflow:`hidden`},children:[(W===`editor`||W===`split`)&&(0,y.jsxs)(`div`,{style:{flex:W===`split`?`1 1 55%`:`1 1 100%`,borderRight:W===`split`?`1px solid #1e293b`:`none`,display:`flex`,flexDirection:`column`,overflowY:`auto`,padding:`16px 20px`,gap:`14px`},children:[(0,y.jsxs)(`div`,{style:{display:`grid`,gridTemplateColumns:`2fr 1fr`,gap:`10px`},children:[(0,y.jsxs)(`div`,{children:[(0,y.jsx)(`label`,{style:{display:`block`,fontSize:`0.73rem`,color:`#94a3b8`,marginBottom:`4px`,fontWeight:600},children:`Titre du document imprimé :`}),(0,y.jsx)(`input`,{type:`text`,value:b,onChange:e=>x(e.target.value),placeholder:`ex: Certificat de Repos Médical`,style:{width:`100%`,padding:`8px 12px`,borderRadius:`8px`,background:`#1e293b`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.85rem`,fontWeight:700}})]}),(0,y.jsxs)(`div`,{children:[(0,y.jsx)(`label`,{style:{display:`block`,fontSize:`0.73rem`,color:`#94a3b8`,marginBottom:`4px`,fontWeight:600},children:`Format de papier :`}),(0,y.jsxs)(`select`,{value:E,onChange:e=>D(e.target.value),style:{width:`100%`,padding:`8px 10px`,borderRadius:`8px`,background:`#1e293b`,border:`1px solid #334155`,color:`#38bdf8`,fontSize:`0.82rem`,fontWeight:700},children:[(0,y.jsx)(`option`,{value:`A5`,children:`📄 Format A5 (Carnet usuel 148 × 210 mm)`}),(0,y.jsx)(`option`,{value:`A4`,children:`📑 Format A4 (Feuille standard 210 × 297 mm)`})]})]})]}),(0,y.jsxs)(`div`,{style:{background:`#131f38`,border:`1px solid #233554`,borderRadius:`10px`,padding:`10px 14px`,display:`flex`,flexWrap:`wrap`,gap:`14px`,alignItems:`center`,fontSize:`0.75rem`},children:[(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`6px`},children:[(0,y.jsx)(`span`,{style:{color:`#94a3b8`},children:`Taille Police :`}),(0,y.jsxs)(`select`,{value:O,onChange:e=>k(e.target.value),style:{padding:`3px 8px`,borderRadius:`6px`,background:`#0f172a`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.75rem`},children:[(0,y.jsx)(`option`,{value:`9.5pt`,children:`9.5 pt (Compact)`}),(0,y.jsx)(`option`,{value:`10.5pt`,children:`10.5 pt`}),(0,y.jsx)(`option`,{value:`11pt`,children:`11 pt (Standard)`}),(0,y.jsx)(`option`,{value:`12pt`,children:`12 pt (Grand)`}),(0,y.jsx)(`option`,{value:`13pt`,children:`13 pt (Très grand)`})]})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`6px`},children:[(0,y.jsx)(`span`,{style:{color:`#94a3b8`},children:`Alignement :`}),(0,y.jsxs)(`select`,{value:A,onChange:e=>j(e.target.value),style:{padding:`3px 8px`,borderRadius:`6px`,background:`#0f172a`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.75rem`},children:[(0,y.jsx)(`option`,{value:`left`,children:`Gauche`}),(0,y.jsx)(`option`,{value:`justify`,children:`Justifié`}),(0,y.jsx)(`option`,{value:`center`,children:`Centré`})]})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`8px`},children:[(0,y.jsxs)(`label`,{style:{display:`flex`,alignItems:`center`,gap:`4px`,color:`#cbd5e1`,cursor:`pointer`},children:[(0,y.jsx)(`input`,{type:`checkbox`,checked:P,onChange:e=>F(e.target.checked)}),`En-tête Imprimé`]}),(0,y.jsxs)(`label`,{style:{display:`flex`,alignItems:`center`,gap:`4px`,color:`#cbd5e1`,cursor:`pointer`},children:[(0,y.jsx)(`input`,{type:`checkbox`,checked:I,onChange:e=>L(e.target.checked)}),`Tampon`]}),(0,y.jsxs)(`label`,{style:{display:`flex`,alignItems:`center`,gap:`4px`,color:`#cbd5e1`,cursor:`pointer`},children:[(0,y.jsx)(`input`,{type:`checkbox`,checked:R,onChange:e=>z(e.target.checked)}),`Signature`]})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`6px`,marginLeft:`auto`},children:[(0,y.jsx)(`span`,{style:{color:`#94a3b8`},children:`Marges (mm) :`}),(0,y.jsx)(`input`,{type:`number`,value:M.top,onChange:e=>N(t=>({...t,top:Number(e.target.value)})),title:`Marge Haut`,style:{width:`42px`,padding:`2px 4px`,background:`#0f172a`,border:`1px solid #334155`,color:`#38bdf8`,borderRadius:`4px`,textAlign:`center`,fontSize:`0.75rem`}}),(0,y.jsx)(`input`,{type:`number`,value:M.left,onChange:e=>N(t=>({...t,left:Number(e.target.value)})),title:`Marge Gauche`,style:{width:`42px`,padding:`2px 4px`,background:`#0f172a`,border:`1px solid #334155`,color:`#38bdf8`,borderRadius:`4px`,textAlign:`center`,fontSize:`0.75rem`}})]})]}),(0,y.jsxs)(`div`,{style:{background:`#0b132b`,border:`1px solid #1e3a8a`,borderRadius:`10px`,padding:`12px 14px`},children:[(0,y.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,marginBottom:`8px`},children:[(0,y.jsx)(`span`,{style:{fontSize:`0.76rem`,fontWeight:700,color:`#38bdf8`},children:`⚡ Variables dynamiques à insérer (cliquez pour injecter au curseur) :`}),(0,y.jsx)(`span`,{style:{fontSize:`0.68rem`,color:`#64748b`},children:`Remplacées automatiquement à l'impression`})]}),(0,y.jsx)(`div`,{style:{display:`flex`,flexWrap:`wrap`,gap:`6px`},children:l.filter(e=>c!==`certificate`||e.category!==`ordonnance`).map(e=>(0,y.jsxs)(`button`,{type:`button`,onClick:()=>X(e.tag),title:`${e.label} (Ex: ${e.example})`,style:{padding:`4px 8px`,borderRadius:`6px`,border:`1px solid #1e40af`,background:`rgba(30, 64, 175, 0.25)`,color:`#93c5fd`,fontSize:`0.72rem`,fontWeight:600,cursor:`pointer`,display:`flex`,alignItems:`center`,gap:`4px`,transition:`all 0.15s ease`},children:[(0,y.jsx)(`span`,{style:{color:`#60a5fa`},children:e.tag}),(0,y.jsx)(`span`,{style:{color:`#94a3b8`,fontSize:`0.65rem`},children:e.label})]},e.tag))})]}),(0,y.jsxs)(`div`,{style:{flex:1,display:`flex`,flexDirection:`column`},children:[(0,y.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,marginBottom:`4px`},children:[(0,y.jsx)(`label`,{style:{fontSize:`0.75rem`,color:`#cbd5e1`,fontWeight:600},children:`Corps du texte (ajoutez, modifiez ou supprimez librement) :`}),(0,y.jsxs)(`span`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:[B.length,` caractères • `,B.split(/\s+/).filter(Boolean).length,` mots`]})]}),(0,y.jsx)(`textarea`,{ref:K,value:B,onChange:e=>V(e.target.value),placeholder:`Rédigez ici le corps de votre document en y intégrant les variables dynamiques...`,style:{flex:1,minHeight:`260px`,padding:`12px 14px`,borderRadius:`8px`,background:`#090d1a`,border:`1.5px solid #1e293b`,color:`#f8fafc`,fontFamily:`Consolas, Monaco, "Courier New", monospace`,fontSize:`0.85rem`,lineHeight:1.6,resize:`vertical`,boxShadow:`inset 0 2px 6px rgba(0,0,0,0.5)`}})]})]}),(W===`preview`||W===`split`)&&(0,y.jsxs)(`div`,{style:{flex:W===`split`?`1 1 45%`:`1 1 100%`,background:`#090d1a`,display:`flex`,flexDirection:`column`,overflowY:`auto`,padding:`20px`,alignItems:`center`},children:[(0,y.jsxs)(`div`,{style:{width:`100%`,display:`flex`,justifyContent:`space-between`,alignItems:`center`,marginBottom:`12px`,maxWidth:`520px`},children:[(0,y.jsxs)(`span`,{style:{fontSize:`0.76rem`,color:`#38bdf8`,fontWeight:700},children:[`👁️ Aperçu d'impression en temps réel (`,E,`) :`]}),(0,y.jsx)(`span`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:`Avec données du patient d'exemple`})]}),(0,y.jsxs)(`div`,{style:{width:`100%`,maxWidth:E===`A5`?`460px`:`520px`,minHeight:E===`A5`?`600px`:`720px`,background:`#ffffff`,color:`#0f172a`,borderRadius:`6px`,boxShadow:`0 10px 35px rgba(0,0,0,0.6)`,padding:`${Math.max(15,M.top*.75)}px ${Math.max(15,M.right*.75)}px ${Math.max(15,M.bottom*.75)}px ${Math.max(15,M.left*.75)}px`,display:`flex`,flexDirection:`column`,justifyContent:`space-between`,position:`relative`,fontFamily:`Arial, sans-serif`},children:[(0,y.jsxs)(`div`,{children:[P&&(0,y.jsxs)(`div`,{style:{textAlign:`center`,borderBottom:`2px solid #0284c7`,paddingBottom:`8px`,marginBottom:`14px`},children:[(0,y.jsx)(`div`,{style:{fontSize:`12px`,fontWeight:800,color:`#0369a1`,textTransform:`uppercase`},children:`Dr. Hamed BEN KHALIFA`}),(0,y.jsx)(`div`,{style:{fontSize:`9.5px`,fontWeight:600,color:`#334155`},children:`Médecine Générale - Addictologie`}),(0,y.jsx)(`div`,{style:{fontSize:`8px`,color:`#64748b`,marginTop:`2px`},children:`N° Ordre : 12052 • Code CNAM : 010002763183`}),(0,y.jsx)(`div`,{style:{fontSize:`7.5px`,color:`#64748b`},children:`Complexe Médical Dar Attabib, Mahdia • Tél : 73 680 888 / 98 250 500`})]}),(0,y.jsx)(`div`,{style:{textAlign:`center`,margin:`8px 0 12px 0`},children:(0,y.jsx)(`span`,{style:{display:`inline-block`,padding:`3px 12px`,background:`#f0f9ff`,border:`1px solid #bae6fd`,borderRadius:`4px`,fontSize:`10px`,fontWeight:800,color:`#0284c7`,textTransform:`uppercase`},children:b})}),(0,y.jsx)(`div`,{style:{fontSize:O,lineHeight:1.6,textAlign:A,whiteSpace:`pre-wrap`,color:`#0f172a`},children:$})]}),(0,y.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`flex-end`,marginTop:`16px`,paddingTop:`8px`},children:[(0,y.jsxs)(`div`,{style:{fontSize:`8px`,color:`#94a3b8`},children:[`Mahdia, le `,new Date().toLocaleDateString(`fr-FR`)]}),(0,y.jsxs)(`div`,{style:{textAlign:`right`,position:`relative`,minHeight:`55px`,minWidth:`120px`},children:[(0,y.jsx)(`div`,{style:{fontSize:`8px`,fontWeight:700,color:`#475569`,marginBottom:`2px`},children:`Signature & Tampon :`}),I&&(0,y.jsx)(`img`,{src:`./assets/tampon-bkhmondocteur.png`,alt:`Tampon`,style:{maxHeight:`50px`,maxWidth:`75px`,opacity:.88},onError:e=>{e.target.style.display=`none`}}),R&&(0,y.jsx)(`img`,{src:`./assets/sig1.png`,alt:`Signature`,style:{position:`absolute`,right:`5px`,bottom:`0px`,maxHeight:`45px`,maxWidth:`75px`,opacity:.92},onError:e=>{e.target.style.display=`none`}})]})]})]})]})]})]})}),document.body)}export{v as n,d as r,b as t};