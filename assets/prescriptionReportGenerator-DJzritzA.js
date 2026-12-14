import{o as e}from"./practitionerService-CGL25feh.js";import{n as t}from"./prescriptionSettingsService-U3X_5A_B.js";import{t as n}from"./medicalConstants-CIWQwLPp.js";function r(e){if(!e)return``;if(e.age)return`${e.age} ans`;if(!e.birthdate)return``;try{let t=null;if(e.birthdate.includes(`/`)){let n=e.birthdate.split(`/`);t=parseInt(n[2],10)}else e.birthdate.includes(`-`)&&(t=parseInt(e.birthdate.split(`-`)[0],10));if(t&&!isNaN(t)){let e=new Date().getFullYear()-t;if(e>=0&&e<125)return`${e} ans`}}catch{}return``}function i(i,a,o=null,s=null){if(!i||!a)return`<html><body><div style="padding:20px;color:red;">Données insuffisantes pour afficher l'ordonnance.</div></body></html>`;let c=s||t(),l=new Date,u=a.date||l.toLocaleDateString(`fr-FR`),d=o||a.printFormat||a.type||c.defaultFormat||`normale`,f=a.numCarnet||i.cnamid||`Non renseigné`,p=a.apciLabel||``;if(!p&&a.selectedApci){let e=n.find(e=>e.code===a.selectedApci);p=e?e.label:`APCI Code ${a.selectedApci}`}if(!p&&i.apci){let e=n.find(e=>e.code===i.apci);p=e?e.label:i.apciLabel||`APCI Code ${i.apci}`}p||=`APCI Non Spécifiée`;let m={};try{let e=localStorage.getItem(`docpocket_doctor_profile`);e&&(m=JSON.parse(e))}catch{}let h=typeof e==`function`?e():null,g=h?.titre||m.titre||`Dr.`,_=h?.nom||m.nomSeul||m.nom||`BEN KHALIFA`,v=`${g} ${h?.prenom||m.prenomSeul||m.prenom||`Hamed`} ${_}`.trim(),y=h?.specialite||m.specialite||`Médecine Générale`,b=[h?.adresse||m.adresse,h?.ville||m.ville].filter(Boolean).join(`, `)||`Complexe Médical Dar Attabib, Mahdia`,x=h?.telephone||m.telephone?`Tél : ${h?.telephone||m.telephone}`:`Tél : 31 576 900 / 53 573 117`,S=h?.email||m.email?` • Email : ${h?.email||m.email}`:``,C=h?.ordreId||m.ordreId?`N° d'Ordre Médecins : ${h?.ordreId||m.ordreId}`:`N° d'Ordre Médecins : 12052`,w=h?.cnamId||m.cnamId?` • Code CNAM : ${h?.cnamId||m.cnamId}`:` • Code CNAM : 010002763183`,T=h?.fiscId||m.fiscId?` • Identifiant Fiscal : ${h?.fiscId||m.fiscId}`:` • Identifiant Fiscal : 856103/M`,E=c.cityOverride?.trim()||h?.ville||m.ville||`Mahdia`,D=(c.pageSize||`A5`)===`A5`,O=D?148:210,k=D?210:297,A=c.sideMargin||(D?10:12),j=Math.max(c.bottomMargin||(D?30:15),D?28:15),M=c.headerTopMargin||(D?38:40),N=`ORDONNANCE MÉDICALE`,P=c.accentColor||`#0284c7`,F=``;d===`cnam_apci`||d===`apci`?(N=`ORDONNANCE MÉDICALE CNAM — PRISE EN CHARGE INTÉGRALE APCI`,P=`#d97706`,F=`
      <div style="background: #fffbeb; border: 1.5px solid #d97706; border-radius: 6px; padding: ${D?`6px 10px`:`10px 14px`}; margin-bottom: ${D?`10px`:`16px`};">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #fde68a; padding-bottom: 4px; margin-bottom: 5px;">
          <span style="font-weight: 800; color: #92400e; font-size: ${D?`11px`:`12.5px`}; text-transform: uppercase;">
            ★ CONVENTION CNAM — PRISE EN CHARGE INTÉGRALE APCI (100%)
          </span>
          <span style="font-size: ${D?`10px`:`11.5px`}; color: #b45309; font-weight: 700;">
            Dispense d'avance des frais (100%)
          </span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: ${D?`11.5px`:`13px`}; margin-bottom: 5px;">
          <div>
            <span style="color: #78350f; font-weight: 600;">N° CARNET CNAM :</span>
            <strong style="color: #0f172a; font-size: ${D?`13px`:`14.5px`}; margin-left: 6px; background: #fef3c7; padding: 1px 6px; border-radius: 4px; border: 1px solid #fcd34d;">
              ${f}
            </strong>
          </div>
          <div>
            <span style="color: #78350f;">Caisse :</span>
            <strong style="color: #0f172a; margin-left: 4px;">${i.caisse||`CNSS`}</strong>
          </div>
        </div>
        <div style="background: rgba(217, 119, 6, 0.08); padding: 4px 8px; border-radius: 4px; border-left: 3px solid #d97706;">
          <span style="color: #92400e; font-weight: 800; font-size: ${D?`10px`:`11px`}; text-transform: uppercase;">AFFECTION(S) APCI :</span>
          <div style="color: #0f172a; font-weight: 700; font-size: ${D?`12px`:`13.5px`}; margin-top: 1px;">
            ${p}
          </div>
        </div>
      </div>
    `):d===`cnam_mo`||d===`cnam_ordinaire`?(N=`ORDONNANCE MÉDICALE CONVENTIONNÉE CNAM — MALADIE ORDINAIRE`,P=`#059669`,F=`
      <div style="background: #f0fdf4; border: 1.5px solid #16a34a; border-radius: 6px; padding: ${D?`6px 10px`:`10px 14px`}; margin-bottom: ${D?`10px`:`16px`};">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #bbf7d0; padding-bottom: 4px; margin-bottom: 5px;">
          <span style="font-weight: 800; color: #166534; font-size: ${D?`11px`:`12.5px`}; text-transform: uppercase;">
            🏛️ CONVENTION CNAM — RÉGIME MALADIE ORDINAIRE (MO)
          </span>
          <span style="font-size: ${D?`10px`:`11.5px`}; color: #15803d; font-weight: 600;">
            Filière Privée / Tiers-Payant
          </span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: ${D?`11.5px`:`13px`};">
          <div>
            <span style="color: #166534; font-weight: 600;">N° CARNET CNAM :</span>
            <strong style="color: #0f172a; font-size: ${D?`13px`:`14.5px`}; margin-left: 6px; background: #dcfce7; padding: 1px 6px; border-radius: 4px; border: 1px solid #86efac;">
              ${f}
            </strong>
          </div>
          <div>
            <span style="color: #166534;">Caisse :</span>
            <strong style="color: #0f172a; margin-left: 4px;">${i.caisse||`CNSS`}</strong>
          </div>
        </div>
      </div>
    `):d===`biologie`||a.type===`biologie`?(N=`DEMANDE D'ANALYSES MÉDICALES (BILAN BIOLOGIQUE)`,P=`#059669`):(d===`imagerie`||a.type===`imagerie`||d===`radiologie`||a.type===`radiologie`)&&(N=`DEMANDE D'EXAMENS D'IMAGERIE MÉDICALE & RADIOLOGIE`,P=`#0284c7`);let I=a.items||[],L=I.length,R=D?14:16,z=D?13:14.5,B=D?11.5:13,V=D?11:12.5,H=D?10:14,U=D?6:9,W=D?32:50,G=D?14:22,K=D?10:14;L>=7?(R=D?11.5:13,z=D?10.5:12,B=D?9.5:11,V=D?9.5:11,H=D?4:6,U=D?2:4,W=D?12:20,G=D?6:10,K=D?6:8):L>=5?(R=D?12.5:14,z=D?11.5:13,B=D?10.5:12,V=D?10:11.5,H=D?6:8,U=D?3:5,W=D?18:28,G=D?8:14,K=D?8:10):L>=3&&(R=D?13.5:15,z=D?12.5:14,B=D?11:12.5,V=D?10.5:12,H=D?8:11,U=D?4:7,W=D?24:38,G=D?10:16,K=D?8:12);let q=i.civility&&!/mari|celib|veuf|divorc/i.test(i.civility)?i.civility:i.gender===`F`?i.etat_civil===`Célibataire`||/celib/i.test(i.civility||``)?`Mlle`:`Mme`:`M.`,J=r(i),Y=c.showCityDate?`${E}, le ${u}`:`Le ${u}`,X=c.hideHeader?`
    <!-- Espace vierge réservé pour papier pré-imprimé d'imprimerie (Zéro date en haut) -->
    <div class="preprinted-spacer" style="height: ${M}mm; margin-bottom: ${D?`4px`:`8px`};"></div>
  `:`
    <!-- En-tête Cabinet Officiel -->
    <table class="header-table">
      <tr>
        <td style="vertical-align: top;">
          <h1 class="doc-name">${v}</h1>
          <p class="doc-sub">${y}</p>
          <p class="doc-sub">${b}</p>
          <p class="doc-sub">${x}${S}</p>
          <p class="doc-id">${C}${w}${T}</p>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <div style="font-size: ${D?`11px`:`13px`}; color: #475569;">${c.showCityDate?`${E}, le`:`Le`}</div>
          <div style="font-size: ${D?`14px`:`17px`}; font-weight: 700; color: #0f172a; margin-top: 1px;">${u}</div>
          <div style="font-size: ${D?`9.5px`:`11px`}; color: #94a3b8; margin-top: 3px;">Réf: ORD-${a.id||`NOUV`}</div>
        </td>
      </tr>
    </table>
  `,Z=c.templateImage?`
    <div class="template-bg-layer" style="
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: 100%;
      background-image: url('${c.templateImage}');
      background-size: 100% 100%;
      background-repeat: no-repeat;
      background-position: top center;
      opacity: ${c.showTemplateInPreview?c.templateOpacity??.5:0};
      pointer-events: none;
      z-index: 0;
    "></div>
  `:``,Q=c.watermarkText?`
    <div style="position: fixed; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-30deg); font-size: ${D?`44px`:`75px`}; font-weight: 900; color: rgba(15, 23, 42, 0.04); text-transform: uppercase; letter-spacing: 5px; pointer-events: none; z-index: 0; white-space: nowrap;">
      ${c.watermarkText}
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
      size: ${D?`A5`:`A4`} ${c.orientation===`landscape`?`landscape`:`portrait`};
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
        size: ${D?`A5`:`A4`} ${c.orientation===`landscape`?`landscape`:`portrait`};
        margin: 0mm !important;
      }
      html, body {
        width: ${O}mm !important;
        max-width: ${O}mm !important;
        height: ${k}mm !important;
        max-height: ${k}mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }
      .no-print, .print-tip-bar {
        display: none !important;
      }
      .prescription-container {
        width: ${O}mm !important;
        max-width: ${O}mm !important;
        height: ${k}mm !important;
        max-height: ${k}mm !important;
        margin: 0 !important;
        padding-left: ${A}mm !important;
        padding-right: ${A}mm !important;
        padding-top: 0 !important;
        padding-bottom: ${j}mm !important;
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
      ${c.printTemplateBackground?`
        .template-bg-layer { display: block !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      `:`
        .template-bg-layer { display: none !important; }
      `}
    }

    /* CONTENEUR PRINCIPAL CALIBRÉ POUR REMPLIR EXACTEMENT LA FEUILLE A5 OU A4 */
    .prescription-container {
      width: ${O}mm;
      min-height: ${k}mm;
      box-sizing: border-box;
      padding-left: ${A}mm;
      padding-right: ${A}mm;
      padding-bottom: ${j}mm;
      margin: 20px auto;
      position: relative;
      background: #ffffff;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
      border-radius: 4px;
      font-size: calc(${D?`13px`:`14px`} * var(--presc-scale, 1));
      line-height: ${L>=6?`1.25`:L>=4?`1.32`:D?`1.38`:`1.45`};
    }

    .preprinted-spacer {
      display: block;
      width: 100%;
      border-bottom: 1px dashed rgba(148, 163, 184, 0.4);
    }

    /* En-tête Cabinet */
    .header-table {
      width: 100%;
      border-bottom: 2px solid ${P};
      padding-bottom: ${D?`8px`:`12px`};
      margin-bottom: ${D?`10px`:`16px`};
    }
    .doc-name {
      font-size: ${D?`16px`:`20px`};
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-sub {
      color: #475569;
      font-size: ${D?`11px`:`12px`};
      margin: 1px 0 0 0;
    }
    .doc-id {
      color: #64748b;
      font-size: ${D?`9.5px`:`11px`};
      margin: 3px 0 0 0;
    }

    /* Cartouche Patient Allégé et Lisible */
    .patient-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: calc(5px * var(--presc-scale, 1));
      margin-bottom: calc(${K}px * var(--presc-scale, 1));
    }
    .patient-label {
      font-size: calc(${D?`12.5px`:`13.5px`} * var(--presc-scale, 1));
      font-weight: 600;
      color: #475569;
      margin-right: 6px;
    }
    .patient-name {
      font-size: calc(${D?`14.5px`:`16px`} * var(--presc-scale, 1));
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.3px;
    }
    .patient-age {
      font-size: calc(${D?`12.5px`:`13.5px`} * var(--presc-scale, 1));
      font-weight: 700;
      color: #0284c7;
      margin-left: 6px;
    }

    /* Titre Document */
    .prescription-title-box {
      text-align: center;
      margin-bottom: calc(${D?`8px`:`12px`} * var(--presc-scale, 1));
    }
    .prescription-title {
      display: inline-block;
      font-size: calc(${D?`12px`:`14px`} * var(--presc-scale, 1));
      font-weight: 800;
      color: ${P};
      text-transform: uppercase;
      letter-spacing: 0.8px;
      padding: 1px 8px;
      border-bottom: 2px dashed ${P};
    }

    /* Corps de Prescription Lisible et Auto-Adapté sur 1 Page */
    .presc-list {
      margin: 0;
      padding: 0;
      list-style-type: none;
    }
    .presc-item {
      margin-bottom: calc(${H}px * var(--presc-scale, 1));
      padding-bottom: calc(${U}px * var(--presc-scale, 1));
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
      font-size: calc(${R}px * var(--presc-scale, 1));
      min-width: 20px;
    }
    .item-name {
      font-size: calc(${R}px * var(--presc-scale, 1));
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.2px;
    }
    .item-forme {
      font-size: calc(${B}px * var(--presc-scale, 1));
      color: #64748b;
      font-style: italic;
      font-weight: 500;
    }
    .item-apci-badge {
      font-size: calc(${D?`9px`:`10.5px`} * var(--presc-scale, 1));
      background: #fef3c7;
      color: #b45309;
      padding: 1px 5px;
      border-radius: 4px;
      font-weight: 700;
    }
    .item-posology {
      margin-left: ${D?`20px`:`26px`};
      margin-top: 1.5px;
      font-size: calc(${z}px * var(--presc-scale, 1));
      font-weight: 700;
      color: #1e293b;
      line-height: 1.35;
    }
    .item-meta {
      margin-left: ${D?`20px`:`26px`};
      font-size: calc(${B}px * var(--presc-scale, 1));
      color: #475569;
      margin-top: 1px;
      font-weight: 600;
    }
    .item-consigne {
      margin-left: ${D?`20px`:`26px`};
      font-size: calc(${V}px * var(--presc-scale, 1));
      color: #b45309;
      font-weight: 600;
      margin-top: 1px;
    }

    /* Zone Bas de Page */
    .prescription-footer {
      margin-top: calc(${G}px * var(--presc-scale, 1));
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      page-break-inside: avoid;
    }
    .arrete-box {
      font-size: calc(${D?`9.5px`:`11px`} * var(--presc-scale, 1));
      color: #64748b;
      line-height: 1.4;
      max-width: ${D?`52%`:`55%`};
    }
    .signature-area {
      width: ${D?`160px`:`220px`};
      max-width: 45%;
      text-align: center;
      border-top: 1px dashed #94a3b8;
      padding-top: calc(4px * var(--presc-scale, 1));
      color: #475569;
      font-size: calc(${D?`10.5px`:`12px`} * var(--presc-scale, 1));
    }
    .signature-date {
      font-weight: 700;
      color: #0f172a;
      font-size: calc(${D?`11px`:`13px`} * var(--presc-scale, 1));
    }
    .signature-title {
      margin-top: 2px;
      font-weight: 800;
      color: #0f172a;
      font-size: calc(${D?`10.5px`:`12px`} * var(--presc-scale, 1));
    }
    .signature-space {
      height: calc(${W}px * var(--presc-scale, 1));
    }
  </style>
</head>
<body>
  ${Q}

  <!-- Barre d'outils (masquée à l'impression) -->
  <div class="no-print">
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <span style="color: #fff; font-weight: 700; font-size: 13px;">
        💊 Ordonnance : ${i.nom} ${i.prenom}
      </span>

      <!-- Sélecteur rapide de modèle d'impression -->
      <select id="formatSelect" onchange="changerModele(this.value)" style="padding: 4px 8px; border-radius: 6px; background: #1e293b; color: #fff; border: 1px solid #38bdf8; font-size: 11px; font-weight: 600; cursor: pointer;">
        <option value="normale" ${d===`normale`?`selected`:``}>📄 Normale</option>
        <option value="cnam_mo" ${d===`cnam_mo`||d===`cnam_ordinaire`?`selected`:``}>🏛️ CNAM MO</option>
        <option value="cnam_apci" ${d===`cnam_apci`||d===`apci`?`selected`:``}>★ CNAM APCI (100%)</option>
      </select>

      <!-- Sélecteur de format papier direct -->
      <select id="pageSizeSelect" onchange="changerFormatPapier(this.value)" style="padding: 4px 8px; border-radius: 6px; background: #0f172a; color: #38bdf8; border: 1px solid #0284c7; font-size: 11px; font-weight: 700; cursor: pointer;">
        <option value="A5" ${D?`selected`:``}>📑 Format A5 (Carnet 148×210 mm)</option>
        <option value="A4" ${D?``:`selected`}>📄 Format A4 (210×297 mm)</option>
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
      Dans Chrome : Papier = ${D?`A5`:`A4`} • Décochez « En-têtes et pieds de page »
    </span>
  </div>

  <div class="prescription-container">
    ${Z}
    ${X}

    <!-- Cartouche Patient Allégé (Zéro CIN, Zéro Tél, Zéro Date Naissance) -->
    <div class="patient-bar">
      <div>
        <span class="patient-label">Patient(e) :</span>
        <span class="patient-name">${q} ${i.nom.toUpperCase()} ${i.prenom}</span>
        ${J?`<span class="patient-age">(${J})</span>`:``}
      </div>
      <div style="text-align: right;">
        ${d===`cnam_mo`||d===`cnam_apci`?`
          <span style="font-size: ${D?`11px`:`12px`}; color: #166534; font-weight: 700;">
            Caisse : <strong>${i.caisse||`CNSS`}</strong>
            ${f&&f!==`Non renseigné`?` • Carnet : <strong>${f}</strong>`:``}
          </span>
        `:``}
      </div>
    </div>

    <!-- Cartouche Réglementaire CNAM (MO ou APCI avec N° Carnet et Affection) -->
    ${F}

    <!-- Titre de l'Ordonnance (Zéro diagnostic affiché) -->
    <div class="prescription-title-box">
      <div class="prescription-title">${N}</div>
    </div>

    ${(a.type===`biologie`||a.type===`imagerie`||d===`biologie`||d===`imagerie`)&&a.indication?`
      <div style="margin-bottom: ${D?`8px`:`12px`}; font-size: ${D?`11px`:`12.5px`}; color: #1e293b; background: #f8fafc; padding: 5px 10px; border-radius: 4px; border-left: 3px solid ${P};">
        <strong style="color: #0f172a;">Renseignements cliniques :</strong> ${a.indication}
      </div>
    `:``}

    <!-- Liste des Médicaments Prescrits (Adaptée à la largeur A5) -->
    <ul class="presc-list">
      ${I.map((e,t)=>`
        <li class="presc-item">
          <div class="item-header">
            <span class="item-number">${t+1}.</span>
            <span class="item-name">${e.nom}</span>
            ${e.forme?`<span class="item-forme">(${e.forme})</span>`:``}
            ${e.apci?`<span class="item-apci-badge">APCI</span>`:``}
          </div>

          ${e.posologie?`
            <div class="item-posology">
              👉 ${e.posologie}
            </div>
          `:``}

          <div class="item-meta">
            ${e.duree?`Durée : <strong>${e.duree}</strong>`:``}
            ${e.duree&&e.quantite?` • `:``}
            ${e.quantite?`Quantité : <strong>${e.quantite}</strong>`:``}
          </div>

          ${e.consigne?`
            <div class="item-consigne">
              ⚠️ Consigne : ${e.consigne}
            </div>
          `:``}
        </li>
      `).join(``)}
    </ul>

    ${a.notes?`
      <div style="margin-top: ${D?`12px`:`16px`}; padding: 6px 10px; background: #f8fafc; border-left: 3px solid ${P}; border-radius: 4px; font-size: ${D?`11px`:`12px`}; color: #334155;">
        <strong>Recommandations médicales :</strong> ${a.notes}
      </div>
    `:``}

    <!-- Bas de Page & Signature (Date unique en bas de page) -->
    <div class="prescription-footer">
      <div class="arrete-box">
        ${c.showLineCount?`Arrêtée la présente ordonnance à <strong>${I.length}</strong> ${a.type===`biologie`||d===`biologie`?`analyse(s)`:a.type===`imagerie`||d===`imagerie`?`examen(s)`:`ligne(s)`}.<br>`:``}
        ${c.customFooterNote?`<div>${c.customFooterNote}</div>`:``}
        ${c.showValidityNote&&c.validityNote?`<div style="margin-top: 3px; font-weight: 600; color: #334155;">📌 ${c.validityNote}</div>`:``}
      </div>

      ${c.showSignatureBox?`
        <div class="signature-area">
          <div class="signature-date">${Y}</div>
          <div class="signature-title">${c.signatureTitle||`Cachet & Signature du Médecin`}</div>
          <div class="signature-space"></div>
        </div>
      `:``}
    </div>
  </div>

  <script>
    window.__patient = ${JSON.stringify(i)};
    window.__prescription = ${JSON.stringify(a)};
    window.__prescriptionSettings = ${JSON.stringify(c)};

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

      const isA5 = ${D?`true`:`false`};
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
        window.opener.generatePrescriptionReport(window.__patient, window.__prescription, nouveauFormat, window.__prescriptionSettings);
      }
      window.close();
    }

    function changerFormatPapier(nouveauFormatPapier) {
      if (window.opener && window.opener.generatePrescriptionReport) {
        const s = { ...(window.__prescriptionSettings || {}), pageSize: nouveauFormatPapier };
        window.opener.generatePrescriptionReport(window.__patient, window.__prescription, null, s);
      }
      window.close();
    }

    function envoyerEmail() {
      const email = "${i.email||``}";
      const subject = encodeURIComponent("Ordonnance Médicale du ${u} - ${i.nom} ${i.prenom}");
      const body = encodeURIComponent(
        "Bonjour ${i.prenom},\\n\\nVeuillez trouver ci-joint votre ordonnance médicale du ${u}.\\n\\nBien cordialement,\\nVotre Médecin"
      );
      window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    }
  <\/script>
</body>
</html>
  `}function a(e,t,n=null,r=null){if(!e||!t){alert(`Données insuffisantes pour générer l'ordonnance médicale.`);return}let a=window.open(``,`_blank`,`width=900,height=1000`);if(!a){alert(`Veuillez autoriser les fenêtres pop-up pour afficher et imprimer l'ordonnance PDF.`);return}let o=i(e,t,n,r);a.document.open(),a.document.write(o),a.document.close()}export{a as n,i as t};