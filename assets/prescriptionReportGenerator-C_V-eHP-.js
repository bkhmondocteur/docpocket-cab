import{o as e}from"./practitionerService-CGL25feh.js";import{i as t,n}from"./prescriptionSettingsService-B4VPkbMf.js";import{t as r}from"./medicalConstants-CIWQwLPp.js";function i(e){if(!e)return``;let t=Array.isArray(e.items)?e.items.map(e=>({nom:e?.nom||``,court:e?.court||``,dci:e?.dci||``,forme:e?.forme||``,dosage:e?.dosage||``,apci:!!e?.apci,posologie:e?.posologie||``,duree:e?.duree||``,quantite:e?.quantite||``,consigne:e?.consigne||``,category:e?.category||``})):[];return JSON.stringify({patientId:e.patientId==null?null:String(e.patientId),consultationId:e.consultationId==null?null:String(e.consultationId),date:e.date||``,type:e.type||`normale`,documentCategory:e.documentCategory||``,priseEnCharge:e.priseEnCharge||``,printFormat:e.printFormat||``,numCarnet:e.numCarnet||``,selectedApci:e.selectedApci||``,apciLabel:e.apciLabel||``,examTypes:Array.isArray(e.examTypes)?e.examTypes:[],indication:e.indication||``,consignes:e.consignes||e.notes||``,notes:e.notes||e.consignes||``,items:t})}async function a({prescObj:e,savedIdRef:t,lastSignatureRef:n,inFlightPromiseRef:r,saveFn:a}){if(!e||typeof a!=`function`)throw Error(`Paramètres invalides pour persistPrescriptionOnce`);if(r?.current)try{await r.current}catch{}let o=i(e),s=t?.current??e.id??null;if(s!=null&&n?.current===o)return{id:s,prescription:{...e,id:s},created:!1,updated:!1,alreadySaved:!0};let c=(async()=>{let r=s!=null,i=r?{...e,id:s}:{...e},c=await a(i),l=r?s:c;return t&&(t.current=l),n&&(n.current=o),{id:l,prescription:{...i,id:l},created:!r,updated:r,alreadySaved:r}})();r&&(r.current=c);try{return await c}finally{r&&r.current===c&&(r.current=null)}}function o(e){if(!e)return`normale`;let t=String(e).toLowerCase().trim();return t===`cnam_apci`||t===`apci`?`cnam_apci`:t===`cnam_mo`||t===`cnam_ordinaire`||t===`mo`?`cnam_mo`:`normale`}function s(e){if(!e)return{isExam:!1,categoryLabel:`Ordonnance`,coverageLabel:`Normale`,combinedLabel:`Normale`,accentColor:`#0284c7`,bgColor:`rgba(2, 132, 199, 0.2)`,textColor:`#38bdf8`};let t=String(e.documentCategory||e.type||``).toLowerCase(),n=t===`biologie`,r=t===`imagerie`||t===`radiologie`,i=t===`examens`,a=n||r||i,s=o(e.priseEnCharge||([`normale`,`cnam_mo`,`cnam_ordinaire`,`cnam_apci`,`apci`].includes(String(e.printFormat||``).toLowerCase())?e.printFormat:e.type)),c=s===`cnam_apci`?`CNAM APCI`:s===`cnam_mo`?`CNAM MO`:`Normale`,l=n?`Bilan Bio`:r?`Imagerie`:i?`Examens`:`Ordonnance`,u=a?s===`normale`?l:`${l} • ${c}`:s===`normale`?`Normale`:c,d=`#0284c7`,f=`rgba(2, 132, 199, 0.2)`,p=`#38bdf8`;return s===`cnam_apci`?(d=`#d97706`,f=`rgba(217, 119, 6, 0.2)`,p=`#fbbf24`):(n||s===`cnam_mo`)&&(d=`#059669`,f=`rgba(5, 150, 105, 0.2)`,p=`#34d399`),{isExam:a,isBio:n,isImg:r,isMixedExam:i,coverage:s,categoryLabel:l,coverageLabel:c,combinedLabel:u,accentColor:d,bgColor:f,textColor:p}}function c(e){return e==null?``:String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function l(e){if(!e)return``;if(e.age)return`${e.age} ans`;if(!e.birthdate)return``;try{let t=null;if(e.birthdate.includes(`/`)){let n=e.birthdate.split(`/`);t=parseInt(n[2],10)}else e.birthdate.includes(`-`)&&(t=parseInt(e.birthdate.split(`-`)[0],10));if(t&&!isNaN(t)){let e=new Date().getFullYear()-t;if(e>=0&&e<125)return`${e} ans`}}catch{}return``}function u(t,i,a=null,s=null){if(!t||!i)return`<html><body><div style="padding:20px;color:red;">Données insuffisantes pour afficher l'ordonnance.</div></body></html>`;let u=s||n(),d=new Date,f=i.date||d.toLocaleDateString(`fr-FR`),p=a||i.priseEnCharge||i.printFormat||i.type||u.defaultFormat||`normale`,m=String(i.documentCategory||i.type||``).toLowerCase(),h=m===`biologie`||p===`biologie`,g=m===`imagerie`||m===`radiologie`||p===`imagerie`||p===`radiologie`,_=m===`examens`||p===`examens`,v=h||g||_,y=[`normale`,`cnam_mo`,`cnam_ordinaire`,`cnam_apci`,`apci`],b=o(a&&y.includes(String(a).toLowerCase())?a:i.priseEnCharge||(y.includes(String(p).toLowerCase())?p:`normale`)),x=i.numCarnet||t.cnamid||`Non renseigné`,S=i.apciLabel||``;if(!S&&i.selectedApci){let e=r.find(e=>e.code===i.selectedApci);S=e?e.label:`APCI Code ${i.selectedApci}`}if(!S&&t.apci){let e=r.find(e=>e.code===t.apci);S=e?e.label:t.apciLabel||`APCI Code ${t.apci}`}S||=`APCI Non Spécifiée`;let C={};try{let e=localStorage.getItem(`docpocket_doctor_profile`);e&&(C=JSON.parse(e))}catch{}let w=typeof e==`function`?e():null,ee=w?.titre||C.titre||`Dr.`,te=w?.nom||C.nomSeul||C.nom||`BEN KHALIFA`,T=`${ee} ${w?.prenom||C.prenomSeul||C.prenom||`Hamed`} ${te}`.trim(),ne=w?.specialite||C.specialite||`Médecine Générale`,re=[w?.adresse||C.adresse,w?.ville||C.ville].filter(Boolean).join(`, `)||`Complexe Médical Dar Attabib, Mahdia`,E=w?.telephone||C.telephone?`Tél : ${w?.telephone||C.telephone}`:`Tél : 31 576 900 / 53 573 117`,ie=w?.email||C.email?` • Email : ${w?.email||C.email}`:``,D=w?.ordreId||C.ordreId?`N° d'Ordre Médecins : ${w?.ordreId||C.ordreId}`:`N° d'Ordre Médecins : 12052`,ae=w?.cnamId||C.cnamId?` • Code CNAM : ${w?.cnamId||C.cnamId}`:` • Code CNAM : 010002763183`,O=w?.fiscId||C.fiscId?` • Identifiant Fiscal : ${w?.fiscId||C.fiscId}`:` • Identifiant Fiscal : 856103/M`,k=u.cityOverride?.trim()||w?.ville||C.ville||`Mahdia`,A=(u.pageSize||`A5`)===`A5`,j=A?148:210,M=A?210:297,N=u.sideMargin||(A?10:12),P=Math.max(u.bottomMargin||(A?30:15),A?28:15),oe=u.headerTopMargin||(A?38:40),F=`ORDONNANCE MÉDICALE`,I=u.accentColor||`#0284c7`,L=``;b===`cnam_apci`?(F=v?h?`DEMANDE D'ANALYSES BIOLOGIQUES — CNAM APCI (100%)`:g?`DEMANDE D'EXAMENS RADIOLOGIQUES & IMAGERIE — CNAM APCI (100%)`:`DEMANDE D'EXAMENS COMPLÉMENTAIRES — CNAM APCI (100%)`:`ORDONNANCE MÉDICALE CNAM — PRISE EN CHARGE INTÉGRALE APCI`,I=`#d97706`,L=`
      <div style="background: #fffbeb; border: 1.5px solid #d97706; border-radius: 6px; padding: ${A?`6px 10px`:`10px 14px`}; margin-bottom: ${A?`10px`:`16px`};">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #fde68a; padding-bottom: 4px; margin-bottom: 5px;">
          <span style="font-weight: 800; color: #92400e; font-size: ${A?`11px`:`12.5px`}; text-transform: uppercase;">
            ★ CONVENTION CNAM — PRISE EN CHARGE INTÉGRALE APCI (100%)
          </span>
          <span style="font-size: ${A?`10px`:`11.5px`}; color: #b45309; font-weight: 700;">
            Dispense d'avance des frais (100%)
          </span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: ${A?`11.5px`:`13px`}; margin-bottom: 5px;">
          <div>
            <span style="color: #78350f; font-weight: 600;">N° CARNET CNAM :</span>
            <strong style="color: #0f172a; font-size: ${A?`13px`:`14.5px`}; margin-left: 6px; background: #fef3c7; padding: 1px 6px; border-radius: 4px; border: 1px solid #fcd34d;">
              ${c(x)}
            </strong>
          </div>
          <div>
            <span style="color: #78350f;">Caisse :</span>
            <strong style="color: #0f172a; margin-left: 4px;">${c(t.caisse||`CNSS`)}</strong>
          </div>
        </div>
        <div style="background: rgba(217, 119, 6, 0.08); padding: 4px 8px; border-radius: 4px; border-left: 3px solid #d97706;">
          <span style="color: #92400e; font-weight: 800; font-size: ${A?`10px`:`11px`}; text-transform: uppercase;">AFFECTION(S) APCI :</span>
          <div style="color: #0f172a; font-weight: 700; font-size: ${A?`12px`:`13.5px`}; margin-top: 1px;">
            ${c(S)}
          </div>
        </div>
      </div>
    `):b===`cnam_mo`?(F=v?h?`DEMANDE D'ANALYSES BIOLOGIQUES — CONVENTIONNÉE CNAM MO`:g?`DEMANDE D'EXAMENS RADIOLOGIQUES & IMAGERIE — CONVENTIONNÉE CNAM MO`:`DEMANDE D'EXAMENS COMPLÉMENTAIRES — CONVENTIONNÉE CNAM MO`:`ORDONNANCE MÉDICALE CONVENTIONNÉE CNAM — MALADIE ORDINAIRE`,I=`#059669`,L=`
      <div style="background: #f0fdf4; border: 1.5px solid #16a34a; border-radius: 6px; padding: ${A?`6px 10px`:`10px 14px`}; margin-bottom: ${A?`10px`:`16px`};">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #bbf7d0; padding-bottom: 4px; margin-bottom: 5px;">
          <span style="font-weight: 800; color: #166534; font-size: ${A?`11px`:`12.5px`}; text-transform: uppercase;">
            🏛️ CONVENTION CNAM — RÉGIME MALADIE ORDINAIRE (MO)
          </span>
          <span style="font-size: ${A?`10px`:`11.5px`}; color: #15803d; font-weight: 600;">
            Filière Privée / Tiers-Payant
          </span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: ${A?`11.5px`:`13px`};">
          <div>
            <span style="color: #166534; font-weight: 600;">N° CARNET CNAM :</span>
            <strong style="color: #0f172a; font-size: ${A?`13px`:`14.5px`}; margin-left: 6px; background: #dcfce7; padding: 1px 6px; border-radius: 4px; border: 1px solid #86efac;">
              ${c(x)}
            </strong>
          </div>
          <div>
            <span style="color: #166534;">Caisse :</span>
            <strong style="color: #0f172a; margin-left: 4px;">${c(t.caisse||`CNSS`)}</strong>
          </div>
        </div>
      </div>
    `):h?(F=`DEMANDE D'ANALYSES MÉDICALES (BILAN BIOLOGIQUE)`,I=`#059669`):g?(F=`DEMANDE D'EXAMENS D'IMAGERIE MÉDICALE & RADIOLOGIE`,I=`#0284c7`):_&&(F=`DEMANDE D'EXAMENS BIOLOGIQUES & IMAGERIE MÉDICALE`,I=`#0284c7`);let R=b===`cnam_apci`?`CNAM APCI (100%)`:b===`cnam_mo`?`CNAM MO (Maladie Ordinaire)`:`Normale (Ordinaire)`,z=Array.isArray(i.examTypes)&&i.examTypes.length>0?i.examTypes:h?[`Analyses Biologiques`]:g?[`Imagerie Médicale & Radiologie`]:_?[`Analyses Biologiques`,`Imagerie Médicale`]:[],B=(i.consignes===void 0?i.notes:i.consignes)||``,V=i.items||[],H=V.length,U=A?14:16,W=A?13:14.5,G=A?11.5:13,K=A?11:12.5,q=A?10:14,J=A?6:9,Y=A?32:50,X=A?14:22,Z=A?10:14;H>=7?(U=A?11.5:13,W=A?10.5:12,G=A?9.5:11,K=A?9.5:11,q=A?4:6,J=A?2:4,Y=A?12:20,X=A?6:10,Z=A?6:8):H>=5?(U=A?12.5:14,W=A?11.5:13,G=A?10.5:12,K=A?10:11.5,q=A?6:8,J=A?3:5,Y=A?18:28,X=A?8:14,Z=A?8:10):H>=3&&(U=A?13.5:15,W=A?12.5:14,G=A?11:12.5,K=A?10.5:12,q=A?8:11,J=A?4:7,Y=A?24:38,X=A?10:16,Z=A?8:12);let Q=t.civility&&!/mari|celib|veuf|divorc/i.test(t.civility)?t.civility:t.gender===`F`?t.etat_civil===`Célibataire`||/celib/i.test(t.civility||``)?`Mlle`:`Mme`:`M.`,$=l(t),se=u.showCityDate?`${k}, le ${f}`:`Le ${f}`,ce=u.hideHeader?`
    <!-- Espace vierge réservé pour papier pré-imprimé d'imprimerie (Zéro date en haut) -->
    <div class="preprinted-spacer" style="height: ${oe}mm; margin-bottom: ${A?`4px`:`8px`};"></div>
  `:`
    <!-- En-tête Cabinet Officiel -->
    <table class="header-table">
      <tr>
        <td style="vertical-align: top;">
          <h1 class="doc-name">${T}</h1>
          <p class="doc-sub">${ne}</p>
          <p class="doc-sub">${re}</p>
          <p class="doc-sub">${E}${ie}</p>
          <p class="doc-id">${D}${ae}${O}</p>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <div style="font-size: ${A?`11px`:`13px`}; color: #475569;">${u.showCityDate?`${k}, le`:`Le`}</div>
          <div style="font-size: ${A?`14px`:`17px`}; font-weight: 700; color: #0f172a; margin-top: 1px;">${f}</div>
          <div style="font-size: ${A?`9.5px`:`11px`}; color: #94a3b8; margin-top: 3px;">Réf: ORD-${i.id||`NOUV`}</div>
        </td>
      </tr>
    </table>
  `,le=u.templateImage?`
    <div class="template-bg-layer" style="
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: 100%;
      background-image: url('${u.templateImage}');
      background-size: 100% 100%;
      background-repeat: no-repeat;
      background-position: top center;
      opacity: ${u.showTemplateInPreview?u.templateOpacity??.5:0};
      pointer-events: none;
      z-index: 0;
    "></div>
  `:``,ue=u.watermarkText?`
    <div style="position: fixed; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-30deg); font-size: ${A?`44px`:`75px`}; font-weight: 900; color: rgba(15, 23, 42, 0.04); text-transform: uppercase; letter-spacing: 5px; pointer-events: none; z-index: 0; white-space: nowrap;">
      ${u.watermarkText}
    </div>
  `:``;return`
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <!-- Titre vide pour empêcher Chrome d'imprimer un titre en haut de page -->
  <title></title>
  <style>
    :root {
      --presc-scale: 1.0;
    }
    /* SUPPRESSION ABSOLUE DES EN-TÊTES ET PIEDS DE PAGE CHROME (DATE, URL, 1/1) */
    @page {
      size: ${A?`A5`:`A4`} ${u.orientation===`landscape`?`landscape`:`portrait`};
      margin: 0mm !important; /* Marge zéro obligatoire pour désactiver les en-têtes et pieds de page natifs du navigateur */
    }
    @page :left { margin: 0mm !important; }
    @page :right { margin: 0mm !important; }
    @page :first { margin: 0mm !important; }

    *, *::before, *::after {
      box-sizing: border-box;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100%;
      min-height: 100vh;
      background: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .no-print {
      background: #0f172a;
      padding: 8px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      width: 100%;
    }
    .print-tip-bar {
      background: #0284c7;
      color: #ffffff;
      padding: 7px 16px;
      font-size: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    .btn {
      padding: 7px 14px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      border: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .btn-print { background: #0284c7; color: #fff; }
    .btn-email { background: #059669; color: #fff; margin-left: 6px; }
    .btn-close { background: #475569; color: #fff; margin-left: 6px; }

    @media print {
      @page {
        size: ${A?`A5`:`A4`} ${u.orientation===`landscape`?`landscape`:`portrait`};
        margin: 0mm !important;
      }
      html, body {
        width: ${j}mm !important;
        max-width: ${j}mm !important;
        height: ${M}mm !important;
        max-height: ${M}mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }
      .no-print, .print-tip-bar {
        display: none !important;
      }
      .prescription-container {
        width: ${j}mm !important;
        max-width: ${j}mm !important;
        height: ${M}mm !important;
        max-height: ${M}mm !important;
        margin: 0 !important;
        padding-left: ${N}mm !important;
        padding-right: ${N}mm !important;
        padding-top: 0 !important;
        padding-bottom: ${P}mm !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        overflow: hidden !important;
        page-break-after: avoid !important;
        page-break-inside: avoid !important;
      }
      .preprinted-spacer {
        border: none !important;
        border-bottom: none !important;
      }
      * {
        page-break-inside: avoid !important;
      }
      ${u.printTemplateBackground?`
        .template-bg-layer { display: block !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      `:`
        .template-bg-layer { display: none !important; }
      `}
    }

    /* CONTENEUR PRINCIPAL CALIBRÉ POUR REMPLIR EXACTEMENT LA FEUILLE A5 OU A4 */
    .prescription-container {
      width: ${j}mm;
      min-height: ${M}mm;
      box-sizing: border-box;
      padding-left: ${N}mm;
      padding-right: ${N}mm;
      padding-bottom: ${P}mm;
      margin: 20px auto;
      position: relative;
      background: #ffffff;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
      border-radius: 4px;
      font-size: calc(${A?`13px`:`14px`} * var(--presc-scale, 1));
      line-height: ${H>=6?`1.25`:H>=4?`1.32`:A?`1.38`:`1.45`};
    }

    .preprinted-spacer {
      display: block;
      width: 100%;
      border-bottom: 1px dashed rgba(148, 163, 184, 0.4);
    }

    /* En-tête Cabinet */
    .header-table {
      width: 100%;
      border-bottom: 2px solid ${I};
      padding-bottom: ${A?`8px`:`12px`};
      margin-bottom: ${A?`10px`:`16px`};
    }
    .doc-name {
      font-size: ${A?`16px`:`20px`};
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-sub {
      color: #475569;
      font-size: ${A?`11px`:`12px`};
      margin: 1px 0 0 0;
    }
    .doc-id {
      color: #64748b;
      font-size: ${A?`9.5px`:`11px`};
      margin: 3px 0 0 0;
    }

    /* Cartouche Patient Allégé et Lisible */
    .patient-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: calc(5px * var(--presc-scale, 1));
      margin-bottom: calc(${Z}px * var(--presc-scale, 1));
    }
    .patient-label {
      font-size: calc(${A?`12.5px`:`13.5px`} * var(--presc-scale, 1));
      font-weight: 600;
      color: #475569;
      margin-right: 6px;
    }
    .patient-name {
      font-size: calc(${A?`14.5px`:`16px`} * var(--presc-scale, 1));
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.3px;
    }
    .patient-age {
      font-size: calc(${A?`12.5px`:`13.5px`} * var(--presc-scale, 1));
      font-weight: 700;
      color: #0284c7;
      margin-left: 6px;
    }

    /* Titre Document */
    .prescription-title-box {
      text-align: center;
      margin-bottom: calc(${A?`8px`:`12px`} * var(--presc-scale, 1));
    }
    .prescription-title {
      display: inline-block;
      font-size: calc(${A?`12px`:`14px`} * var(--presc-scale, 1));
      font-weight: 800;
      color: ${I};
      text-transform: uppercase;
      letter-spacing: 0.8px;
      padding: 1px 8px;
      border-bottom: 2px dashed ${I};
    }

    /* Corps de Prescription Lisible et Auto-Adapté sur 1 Page */
    .presc-list {
      margin: 0;
      padding: 0;
      list-style-type: none;
    }
    .presc-item {
      margin-bottom: calc(${q}px * var(--presc-scale, 1));
      padding-bottom: calc(${J}px * var(--presc-scale, 1));
      border-bottom: 1px dashed #cbd5e1;
      page-break-inside: avoid;
    }
    .presc-item:last-child {
      border-bottom: none;
    }
    .item-header {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .item-number {
      font-weight: 900;
      color: #0f172a;
      font-size: calc(${U}px * var(--presc-scale, 1));
      min-width: 20px;
    }
    .item-name {
      font-size: calc(${U}px * var(--presc-scale, 1));
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.2px;
    }
    .item-forme {
      font-size: calc(${G}px * var(--presc-scale, 1));
      color: #64748b;
      font-style: italic;
      font-weight: 500;
    }
    .item-apci-badge {
      font-size: calc(${A?`9px`:`10.5px`} * var(--presc-scale, 1));
      background: #fef3c7;
      color: #b45309;
      padding: 1px 5px;
      border-radius: 4px;
      font-weight: 700;
    }
    .item-posology {
      margin-left: ${A?`20px`:`26px`};
      margin-top: 1.5px;
      font-size: calc(${W}px * var(--presc-scale, 1));
      font-weight: 700;
      color: #1e293b;
      line-height: 1.35;
    }
    .item-meta {
      margin-left: ${A?`20px`:`26px`};
      font-size: calc(${G}px * var(--presc-scale, 1));
      color: #475569;
      margin-top: 1px;
      font-weight: 600;
    }
    .item-consigne {
      margin-left: ${A?`20px`:`26px`};
      font-size: calc(${K}px * var(--presc-scale, 1));
      color: #b45309;
      font-weight: 600;
      margin-top: 1px;
    }

    /* Zone Bas de Page */
    .prescription-footer {
      margin-top: calc(${X}px * var(--presc-scale, 1));
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      page-break-inside: avoid;
    }
    .arrete-box {
      font-size: calc(${A?`9.5px`:`11px`} * var(--presc-scale, 1));
      color: #64748b;
      line-height: 1.4;
      max-width: ${A?`52%`:`55%`};
    }
    .signature-area {
      width: ${A?`160px`:`220px`};
      max-width: 45%;
      text-align: center;
      border-top: 1px dashed #94a3b8;
      padding-top: calc(4px * var(--presc-scale, 1));
      color: #475569;
      font-size: calc(${A?`10.5px`:`12px`} * var(--presc-scale, 1));
    }
    .signature-date {
      font-weight: 700;
      color: #0f172a;
      font-size: calc(${A?`11px`:`13px`} * var(--presc-scale, 1));
    }
    .signature-title {
      margin-top: 2px;
      font-weight: 800;
      color: #0f172a;
      font-size: calc(${A?`10.5px`:`12px`} * var(--presc-scale, 1));
    }
    .signature-space {
      height: calc(${Y}px * var(--presc-scale, 1));
    }
  </style>
</head>
<body>
  ${ue}

  <!-- Barre d'outils (masquée à l'impression) -->
  <div class="no-print">
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <span style="color: #fff; font-weight: 700; font-size: 13px;">
        💊 Ordonnance : ${t.nom} ${t.prenom}
      </span>

      <!-- Sélecteur rapide de modèle d'impression -->
      <select id="formatSelect" onchange="changerModele(this.value)" style="padding: 4px 8px; border-radius: 6px; background: #1e293b; color: #fff; border: 1px solid #38bdf8; font-size: 11px; font-weight: 600; cursor: pointer;">
        <option value="normale" ${b===`normale`?`selected`:``}>📄 Normale</option>
        <option value="cnam_mo" ${b===`cnam_mo`||b===`cnam_ordinaire`?`selected`:``}>🏛️ CNAM MO</option>
        <option value="cnam_apci" ${b===`cnam_apci`||b===`apci`?`selected`:``}>★ CNAM APCI (100%)</option>
      </select>

      <!-- Sélecteur de format papier direct -->
      <select id="pageSizeSelect" onchange="changerFormatPapier(this.value)" style="padding: 4px 8px; border-radius: 6px; background: #0f172a; color: #38bdf8; border: 1px solid #0284c7; font-size: 11px; font-weight: 700; cursor: pointer;">
        <option value="A5" ${A?`selected`:``}>📑 Format A5 (Carnet 148×210 mm)</option>
        <option value="A4" ${A?``:`selected`}>📄 Format A4 (210×297 mm)</option>
      </select>

      <!-- Sélecteur Avec en-tête (papier vierge) / Sans en-tête (papier pré-imprimé) -->
      <select id="headerModeSelect" onchange="changerModeEntete(this.value === 'without_header')" style="padding: 4px 8px; border-radius: 6px; background: #0f172a; color: ${u.hideHeader?`#fbbf24`:`#34d399`}; border: 1px solid ${u.hideHeader?`#d97706`:`#059669`}; font-size: 11px; font-weight: 700; cursor: pointer;">
        <option value="with_header" ${u.hideHeader?``:`selected`}>🏥 Avec en-tête (Papier vierge)</option>
        <option value="without_header" ${u.hideHeader?`selected`:``}>📄 Sans en-tête (Papier pré-imprimé)</option>
      </select>

      <!-- Contrôles d'ajustement dynamique de taille de police / 1 page -->
      <div style="display: inline-flex; align-items: center; gap: 4px; background: #0f172a; padding: 2px 8px; border-radius: 6px; border: 1px solid #334155;">
        <span style="font-size: 11px; color: #94a3b8; font-weight: 600;">Police :</span>
        <button type="button" onclick="ajusterEchelle(-0.04)" title="Réduire la police" style="background: #1e293b; color: #fff; border: 1px solid #475569; border-radius: 4px; padding: 2px 7px; font-weight: 800; cursor: pointer; font-size: 11px;">A−</button>
        <span id="scaleDisplay" style="font-size: 11px; font-weight: 700; color: #38bdf8; min-width: 36px; text-align: center;">100%</span>
        <button type="button" onclick="ajusterEchelle(+0.04)" title="Agrandir la police" style="background: #1e293b; color: #fff; border: 1px solid #475569; border-radius: 4px; padding: 2px 7px; font-weight: 800; cursor: pointer; font-size: 11px;">A+</button>
        <button type="button" onclick="forcerAjustementUnePage(true)" title="Adapter automatiquement sur 1 page" style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-weight: 700; cursor: pointer; margin-left: 4px;">
          📄 1 Page Garantie
        </button>
      </div>
    </div>

    <div>
      <button class="btn btn-print" onclick="window.print()">
        🖨️ Imprimer l'Ordonnance
      </button>
      <button class="btn btn-email" onclick="envoyerEmail()">
        ✉️ Email
      </button>
      <button class="btn btn-close" onclick="window.close()">
        ✕ Fermer
      </button>
    </div>
  </div>

  <div class="no-print print-tip-bar" style="background: #0369a1; padding: 7px 16px; font-size: 12px; display: flex; justify-content: space-between; align-items: center;">
    <span>
      💡 <strong>Adaptation 1 Page Active :</strong> La police et les espacements s'adaptent automatiquement pour que toute l'ordonnance tienne sur une seule feuille (sans page 2).
    </span>
    <span style="font-size: 11px; background: rgba(255,255,255,0.2); padding: 2px 8px; border-radius: 4px; font-weight: 600;">
      Dans Chrome : Papier = ${A?`A5`:`A4`} • Décochez « En-têtes et pieds de page »
    </span>
  </div>

  <div class="prescription-container">
    ${le}
    ${ce}

    <!-- Cartouche Patient Allégé (Zéro CIN, Zéro Tél, Zéro Date Naissance) -->
    <div class="patient-bar">
      <div>
        <span class="patient-label">Patient(e) :</span>
        <span class="patient-name">${Q} ${t.nom.toUpperCase()} ${t.prenom}</span>
        ${$?`<span class="patient-age">(${$})</span>`:``}
      </div>
      <div style="text-align: right;">
        ${b===`cnam_mo`||b===`cnam_apci`?`
          <span style="font-size: ${A?`11px`:`12px`}; color: #166534; font-weight: 700;">
            Caisse : <strong>${c(t.caisse||`CNSS`)}</strong>
            ${x&&x!==`Non renseigné`?` • Carnet : <strong>${c(x)}</strong>`:``}
          </span>
        `:v?`
          <span style="font-size: ${A?`10.5px`:`11.5px`}; color: #475569; font-weight: 600;">
            Prise en charge : <strong>${c(R)}</strong>
          </span>
        `:``}
      </div>
    </div>

    <!-- Cartouche Réglementaire CNAM (MO ou APCI avec N° Carnet et Affection) -->
    ${L}

    <!-- Titre de l'Ordonnance (Zéro diagnostic affiché) -->
    <div class="prescription-title-box">
      <div class="prescription-title">${F}</div>
    </div>

    ${v&&(z.length>0||i.indication)?`
      <div style="margin-bottom: ${A?`9px`:`13px`}; font-size: ${A?`11px`:`12.5px`}; color: #1e293b; background: #f8fafc; padding: 6px 10px; border-radius: 4px; border-left: 3px solid ${I}; display: flex; flex-direction: column; gap: 4px;">
        ${z.length>0?`
          <div><strong style="color: #0f172a;">Type(s) d'examen(s) :</strong> ${z.map(c).join(` • `)}</div>
        `:``}
        <div><strong style="color: #0f172a;">Prise en charge :</strong> ${c(R)}</div>
        ${i.indication?`
          <div><strong style="color: #0f172a;">Renseignement clinique :</strong> ${c(i.indication)}</div>
        `:``}
      </div>
    `:``}

    <!-- Liste des Médicaments / Examens Prescrits (Adaptée à la largeur A5) -->
    <ul class="presc-list">
      ${V.map((e,t)=>`
        <li class="presc-item">
          <div class="item-header">
            <span class="item-number">${t+1}.</span>
            <span class="item-name">${c(e.nom)}</span>
            ${e.forme?`<span class="item-forme">(${c(e.forme)})</span>`:``}
            ${e.apci?`<span class="item-apci-badge">APCI</span>`:``}
          </div>

          ${e.posologie&&!(v&&(e.posologie===`Laboratoire d'analyses médicales`||e.posologie===`Centre d'imagerie médicale`))?`
            <div class="item-posology">
              👉 ${c(e.posologie)}
            </div>
          `:``}

          <div class="item-meta">
            ${e.duree?`Durée : <strong>${c(e.duree)}</strong>`:``}
            ${e.duree&&e.quantite?` • `:``}
            ${e.quantite?`Quantité : <strong>${c(e.quantite)}</strong>`:``}
          </div>

          ${e.consigne?`
            <div class="item-consigne">
              ${v?`📝 Consigne`:`⚠️ Consigne`} : ${c(e.consigne)}
            </div>
          `:``}
        </li>
      `).join(``)}
    </ul>

    ${B?`
      <div style="margin-top: ${A?`12px`:`16px`}; padding: 6px 10px; background: #f8fafc; border-left: 3px solid ${I}; border-radius: 4px; font-size: ${A?`11px`:`12px`}; color: #334155;">
        <strong>${v?`Consignes :`:`Recommandations médicales :`}</strong> ${c(B)}
      </div>
    `:``}

    <!-- Bas de Page & Signature (Date unique en bas de page) -->
    <div class="prescription-footer">
      <div class="arrete-box">
        ${u.showLineCount?`Arrêtée la présente ${v?`demande`:`ordonnance`} à <strong>${V.length}</strong> ${h?`analyse(s)`:g||_?`examen(s)`:`ligne(s)`}.<br>`:``}
        ${u.customFooterNote?`<div>${u.customFooterNote}</div>`:``}
        ${u.showValidityNote&&u.validityNote?`<div style="margin-top: 3px; font-weight: 600; color: #334155;">📌 ${u.validityNote}</div>`:``}
      </div>

      ${u.showSignatureBox?`
        <div class="signature-area">
          <div class="signature-date">${se}</div>
          <div class="signature-title">${u.signatureTitle||`Cachet & Signature du Médecin`}</div>
          <div class="signature-space"></div>
        </div>
      `:``}
    </div>
  </div>

  <script>
    window.__patient = ${JSON.stringify(t)};
    window.__prescription = ${JSON.stringify(i)};
    window.__prescriptionSettings = ${JSON.stringify(u)};

    let userScale = 1.0;

    function updateScaleDisplay(s) {
      userScale = s;
      const el = document.getElementById('scaleDisplay');
      if (el) el.innerText = Math.round(s * 100) + '%';
    }

    function ajusterEchelle(delta) {
      userScale = Math.max(0.55, Math.min(1.30, userScale + delta));
      document.documentElement.style.setProperty('--presc-scale', userScale.toFixed(3));
      updateScaleDisplay(userScale);
    }

    function forcerAjustementUnePage(feedback) {
      const container = document.querySelector('.prescription-container');
      if (!container) return;

      const isA5 = ${A?`true`:`false`};
      const pageHeightMm = isA5 ? 210 : 297;
      // 1 mm = 3.779528 px sous Chromium à 96 DPI
      // Marge de tolérance de 6px pour garantir 0 débordement vers une page 2
      const maxAllowedPx = Math.floor(pageHeightMm * 3.779528) - 6;

      let currentScale = 1.0;
      document.documentElement.style.setProperty('--presc-scale', currentScale);

      // Si le contenu dépasse la hauteur d'une seule page, on réduit progressivement la police et les espacements
      let attempts = 0;
      while (container.scrollHeight > maxAllowedPx && attempts < 25 && currentScale > 0.58) {
        currentScale -= 0.025;
        document.documentElement.style.setProperty('--presc-scale', currentScale.toFixed(3));
        attempts++;
      }

      updateScaleDisplay(currentScale);
    }

    window.addEventListener('DOMContentLoaded', () => {
      forcerAjustementUnePage(false);
    });

    window.addEventListener('load', () => {
      forcerAjustementUnePage(false);
    });

    window.addEventListener('beforeprint', () => {
      forcerAjustementUnePage(false);
    });

    function changerModele(nouveauFormat) {
      if (window.opener && window.opener.generatePrescriptionReport) {
        const updatedPresc = { ...(window.__prescription || {}), priseEnCharge: nouveauFormat };
        window.opener.generatePrescriptionReport(window.__patient, updatedPresc, nouveauFormat, window.__prescriptionSettings);
      }
      window.close();
    }

    function changerFormatPapier(nouveauFormatPapier) {
      try { localStorage.setItem('docpocket_active_print_paper_size', nouveauFormatPapier); } catch {}
      if (window.opener && window.opener.savePrescriptionSettings) {
        window.opener.savePrescriptionSettings({ pageSize: nouveauFormatPapier });
      }
      if (window.opener && window.opener.generatePrescriptionReport) {
        const s = { ...(window.__prescriptionSettings || {}), pageSize: nouveauFormatPapier };
        window.opener.generatePrescriptionReport(window.__patient, window.__prescription, null, s);
      }
      window.close();
    }

    function changerModeEntete(sansEntete) {
      const flag = Boolean(sansEntete);
      try { localStorage.setItem('docpocket_active_hide_header', String(flag)); } catch {}
      if (window.opener && window.opener.savePrescriptionSettings) {
        window.opener.savePrescriptionSettings({ hideHeader: flag });
      }
      if (window.opener && window.opener.generatePrescriptionReport) {
        const s = { ...(window.__prescriptionSettings || {}), hideHeader: flag };
        window.opener.generatePrescriptionReport(window.__patient, window.__prescription, null, s);
      }
      window.close();
    }

    function envoyerEmail() {
      const email = "${t.email||``}";
      const subject = encodeURIComponent("Ordonnance Médicale du ${f} - ${t.nom} ${t.prenom}");
      const body = encodeURIComponent(
        "Bonjour ${t.prenom},\\n\\nVeuillez trouver ci-joint votre ordonnance médicale du ${f}.\\n\\nBien cordialement,\\nVotre Médecin"
      );
      window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    }
  <\/script>
</body>
</html>
  `}function d(e,t,n=null,r=null){if(!e||!t){alert(`Données insuffisantes pour générer l'ordonnance médicale.`);return}let i=window.open(``,`_blank`,`width=900,height=1000`);if(!i){alert(`Veuillez autoriser les fenêtres pop-up pour afficher et imprimer l'ordonnance PDF.`);return}let a=u(e,t,n,r);i.document.open(),i.document.write(a),i.document.close()}typeof window<`u`&&(window.generatePrescriptionReport=d,window.savePrescriptionSettings=t);export{o as a,s as i,d as n,a as o,i as r,u as t};