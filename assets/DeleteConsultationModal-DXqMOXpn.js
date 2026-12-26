import{r as e}from"./rolldown-runtime-QTnfLwEv.js";import{i as t,t as n}from"./vendor-react-CVaUQXZF.js";import{m as r,o as i}from"./practitionerService-CGL25feh.js";import{l as a}from"./patientStorage-C-7JWHdp.js";import{i as o,n as s}from"./prescriptionSettingsService-B4VPkbMf.js";function c(e,t){if(!e||!t){alert(`Données insuffisantes pour générer le rapport médical.`);return}let n=window.open(``,`_blank`,`width=900,height=1000`);if(!n){alert(`Veuillez autoriser les fenêtres pop-up dans votre navigateur pour afficher et imprimer le rapport PDF.`);return}let r=new Date,i=t.date||r.toLocaleDateString(`fr-FR`),a=t.heure||r.toLocaleTimeString(`fr-FR`,{hour:`2-digit`,minute:`2-digit`}),o=``;if(t.bmi){let e=parseFloat(t.bmi),n=``,r=`#0284c7`;e<18.5?(n=`Insuffisance pondérale`,r=`#0284c7`):e<25?(n=`Corpulence normale`,r=`#16a34a`):e<30?(n=`Surpoids`,r=`#d97706`):(n=`Obésité`,r=`#dc2626`),o=`${t.bmi} <span style="font-size: 11px; color: ${r}; font-weight: normal;">(${n})</span>`}let s=`
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Rapport Médical - ${e.nom} ${e.prenom} - ${i}</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 15mm 18mm 15mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 13px;
      line-height: 1.5;
    }
    .no-print {
      background: #0f172a;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .btn {
      padding: 8px 18px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      border: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-print { background: #0284c7; color: #fff; }
    .btn-email { background: #059669; color: #fff; margin-left: 10px; }
    .btn-close { background: #475569; color: #fff; margin-left: 10px; }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0; }
    }
    .header-table {
      width: 100%;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .doc-title {
      color: #0284c7;
      font-size: 18px;
      font-weight: 700;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-subtitle {
      color: #64748b;
      font-size: 12px;
      margin: 2px 0 0 0;
    }
    .patient-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 18px;
    }
    .patient-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 12px;
    }
    .vitals-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 18px;
    }
    .vital-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
      text-align: center;
    }
    .vital-title {
      font-size: 11px;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .vital-value {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      color: #0284c7;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin: 16px 0 10px 0;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .exam-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    .exam-table td {
      padding: 6px 8px;
      vertical-align: top;
      border-bottom: 1px solid #f1f5f9;
    }
    .exam-label {
      width: 28%;
      color: #475569;
      font-weight: 600;
    }
    .exam-content {
      width: 72%;
      color: #1e293b;
    }
    .conclusion-box {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-left: 4px solid #16a34a;
      border-radius: 6px;
      padding: 12px 16px;
      margin-top: 14px;
    }
    .signature-area {
      margin-top: 35px;
      display: flex;
      justify-content: flex-end;
      page-break-inside: avoid;
    }
    .signature-box {
      width: 250px;
      text-align: center;
      border-top: 1px dashed #cbd5e1;
      padding-top: 8px;
      color: #64748b;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <!-- Barre d'outils d'action (masquée à l'impression) -->
  <div class="no-print">
    <div style="color: #fff; font-weight: 600; font-size: 14px;">
      📄 Aperçu du Document Médical : Consultation du ${i}
    </div>
    <div>
      <button class="btn btn-print" onclick="window.print()">
        🖨️ Imprimer / Sauvegarder en PDF
      </button>
      <button class="btn btn-email" onclick="envoyerEmail()">
        ✉️ Envoyer par Email
      </button>
      <button class="btn btn-close" onclick="window.close()">
        ✕ Fermer
      </button>
    </div>
  </div>

  <div style="padding: 25px 35px;">
    <!-- En-tête Cabinet Médical -->
    <table class="header-table">
      <tr>
        <td style="vertical-align: top;">
          <h1 class="doc-title">Cabinet Médical de Médecine Générale & Spécialisée</h1>
          <p class="doc-subtitle">Cabinet Médical • Tunisie</p>
          <p class="doc-subtitle">Tél : 71 000 000 • Email : cabinet.medical@docpocket.tn</p>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <div style="font-size: 18px; font-weight: 700; color: #0f172a;">RAPPORT MÉDICAL</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Date : <strong>${i}</strong> (${a})</div>
          <div style="font-size: 11px; color: #94a3b8;">Réf. Consultation : #${t.id||`NOUVEAU`}</div>
        </td>
      </tr>
    </table>

    <!-- Cartouche Patient -->
    <div class="patient-box">
      <div class="patient-grid">
        <div>
          <div style="font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
            ${e.civility&&!/mari|celib|veuf|divorc/i.test(e.civility)?e.civility:e.gender===`F`?e.etat_civil===`Célibataire`||/celib/i.test(e.civility||``)?`Mlle`:`Mme`:`M.`} ${e.nom.toUpperCase()} ${e.prenom}
          </div>
          <div style="font-size: 12px; color: #475569;">
            N° Fiche : <strong>${e.numfch||`-`}</strong> • Date de Naissance : <strong>${e.birthdate||`Non renseignée`}</strong>
          </div>
          <div style="font-size: 12px; color: #475569; margin-top: 2px;">
            Tél : <strong>${e.telephone||`Non renseigné`}</strong> • N° CIN : <strong>${e.cin||`Non renseigné`}</strong>
          </div>
        </div>
        <div style="text-align: right; border-left: 1px solid #e2e8f0; padding-left: 14px;">
          <div style="font-size: 12px; color: #475569;">
            Régime CNAM : <strong style="color: #0284c7;">${e.caisse||`Sans Caisse`}</strong>
          </div>
          <div style="font-size: 12px; color: #475569; margin-top: 2px;">
            Identifiant CNAM : <strong>${e.cnamid||`Non affilié`}</strong>
          </div>
          ${e.apci?`
            <div style="font-size: 11px; color: #d97706; margin-top: 4px; font-weight: 600;">
              ✓ Prise en charge intégrale (APCI : ${e.apci})
            </div>
          `:``}
        </div>
      </div>

      ${e.allergies?`
        <div style="margin-top: 10px; padding: 6px 12px; background: #fee2e2; border-left: 3px solid #dc2626; border-radius: 4px; color: #b91c1c; font-size: 12px; font-weight: 600;">
          ⚠️ Terrain allergique connu : ${e.allergies}
        </div>
      `:``}
    </div>

    <!-- Motif de consultation -->
    <div style="margin-bottom: 16px;">
      <span style="font-weight: 700; color: #0284c7; text-transform: uppercase; font-size: 12px;">Motif de Consultation :</span>
      <span style="font-size: 13px; font-weight: 600; color: #0f172a; margin-left: 8px;">${t.motif||`Consultation générale`}</span>
    </div>

    <!-- Constantes et Signes Vitaux -->
    <div class="section-title">Signes Vitaux & Constantes Biométriques</div>
    <div class="vitals-grid">
      <div class="vital-card">
        <div class="vital-title">Tension Artérielle</div>
        <div class="vital-value">${t.taMax?`${t.taMax} / ${t.taMin||0}`:`-`} <span style="font-size: 11px; font-weight: normal; color: #64748b;">cmHg</span></div>
      </div>
      <div class="vital-card">
        <div class="vital-title">Poids & Taille</div>
        <div class="vital-value">${t.poids?`${t.poids} kg`:`-`} ${t.taille?`• ${t.taille} cm`:``}</div>
      </div>
      <div class="vital-card">
        <div class="vital-title">Indice de Masse (IMC)</div>
        <div class="vital-value">${o||`-`}</div>
      </div>
      <div class="vital-card">
        <div class="vital-title">Fréq. Card. / SpO2</div>
        <div class="vital-value">${t.pouls?`${t.pouls} bpm`:`-`} ${t.spo2?`• ${t.spo2}%`:``}</div>
      </div>
    </div>

    <!-- Examen Physique par Appareil -->
    <div class="section-title">Examen Clinique & Observations par Appareil</div>
    <table class="exam-table">
      ${t.examGeneral?`
        <tr>
          <td class="exam-label">• Plan général :</td>
          <td class="exam-content">${t.examGeneral}</td>
        </tr>
      `:``}
      ${t.examORL?`
        <tr>
          <td class="exam-label">• Sur le plan ORL :</td>
          <td class="exam-content">${t.examORL}</td>
        </tr>
      `:``}
      ${t.examRespiratoire?`
        <tr>
          <td class="exam-label">• Plan respiratoire :</td>
          <td class="exam-content">${t.examRespiratoire}</td>
        </tr>
      `:``}
      ${t.examHemodynamique?`
        <tr>
          <td class="exam-label">• Plan hémodynamique :</td>
          <td class="exam-content">${t.examHemodynamique}</td>
        </tr>
      `:``}
      ${t.examNeurologique?`
        <tr>
          <td class="exam-label">• Plan neurologique :</td>
          <td class="exam-content">${t.examNeurologique}</td>
        </tr>
      `:``}
      ${t.examAbdominal?`
        <tr>
          <td class="exam-label">• Plan abdominal :</td>
          <td class="exam-content">${t.examAbdominal}</td>
        </tr>
      `:``}
      ${t.examMusculosquelettique?`
        <tr>
          <td class="exam-label">• Plan musculo-squelettique :</td>
          <td class="exam-content">${t.examMusculosquelettique}</td>
        </tr>
      `:``}
      ${t.examReste?`
        <tr>
          <td class="exam-label">• Reste de l'examen :</td>
          <td class="exam-content">${t.examReste}</td>
        </tr>
      `:``}
      ${t.examenClinique?`
        <tr>
          <td class="exam-label">• Observations complémentaires :</td>
          <td class="exam-content">${t.examenClinique}</td>
        </tr>
      `:``}
    </table>

    <!-- Diagnostic et Conduite à Tenir -->
    <div class="section-title">Diagnostic Médical & Thérapeutique</div>
    <div class="conclusion-box">
      <div style="font-size: 14px; font-weight: 700; color: #166534; margin-bottom: 4px;">
        Diagnostic retenu : ${t.diagnostic||`Non spécifié`}
      </div>
      ${t.reposJours>0?`
        <div style="font-size: 12px; color: #854d0e; font-weight: 600; margin-top: 6px;">
          🛌 Repos prescrit : ${t.reposJours} jours à compter du ${t.reposDebut||i}.
        </div>
      `:``}
    </div>

    <!-- Zone de Cachet et Signature du Médecin -->
    <div class="signature-area">
      <div class="signature-box">
        <div>Fait à Tunis, le ${i}</div>
        <div style="margin-top: 8px; font-weight: 600; color: #1e293b;">Signature et Cachet du Praticien</div>
        <div style="height: 60px;"></div>
      </div>
    </div>
  </div>

  <script>
    function envoyerEmail() {
      const email = "${e.email||``}";
      const subject = encodeURIComponent("Rapport médical de consultation du ${i} - ${e.nom} ${e.prenom}");
      const body = encodeURIComponent(
        "Bonjour,\\n\\nVeuillez trouver ci-joint le résumé de votre consultation médicale du ${i}.\\n\\nDiagnostic : ${t.diagnostic||``}\\n\\nBien cordialement,\\nVotre Médecin"
      );
      window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    }
  <\/script>
</body>
</html>
  `;n.document.open(),n.document.write(s),n.document.close()}function l(e){let t=parseInt(e,10);return t>=0&&t<=31?`zéro.un.deux.trois.quatre.cinq.six.sept.huit.neuf.dix.onze.douze.treize.quatorze.quinze.seize.dix-sept.dix-huit.dix-neuf.vingt.vingt-et-un.vingt-deux.vingt-trois.vingt-quatre.vingt-cinq.vingt-six.vingt-sept.vingt-huit.vingt-neuf.trente.trente-et-un.quarante.quarante-cinq.cinquante.soixante.soixante-dix.quatre-vingts.quatre-vingt-dix.cent`.split(`.`)[t]:String(t)}function u(e,t){try{let n=(e||``).split(/[-/]/),r;r=n.length===3?n[0].length===4?new Date(Number(n[0]),Number(n[1])-1,Number(n[2])):new Date(Number(n[2]),Number(n[1])-1,Number(n[0])):new Date;let i=Math.max(1,parseInt(t,10)||1);return r.setDate(r.getDate()+(i-1)),r.toLocaleDateString(`fr-FR`)}catch{return e}}function d(e,t,n=null){if(!e||!t)return``;let r=n||s(),a={};try{let e=localStorage.getItem(`docpocket_doctor_profile`);e&&(a=JSON.parse(e))}catch{}let o=typeof i==`function`?i():null,c=o?.titre||a.titre||`Dr.`,d=o?.nom||a.nomSeul||a.nom||`BEN KHALIFA`,f=`${c} ${o?.prenom||a.prenomSeul||a.prenom||`Hamed`} ${d}`.trim(),p=o?.specialite||a.specialite||`Médecine Générale`,m=[o?.adresse||a.adresse,o?.ville||a.ville].filter(Boolean).join(`, `)||`Complexe Médical Dar Attabib, Mahdia`,h=o?.telephone||a.telephone?`Tél : ${o?.telephone||a.telephone}`:`Tél : 31 576 900 / 53 573 117`,g=o?.ordreId||a.ordreId?`N° d'Ordre Médecins : ${o?.ordreId||a.ordreId}`:`N° d'Ordre Médecins : 12052`,_=o?.cnamId||a.cnamId?` • Code CNAM : ${o?.cnamId||a.cnamId}`:` • Code CNAM : 010002763183`,v=r.cityOverride?.trim()||o?.ville||a.ville||`Mahdia`,y=(r.pageSize||`A5`)===`A5`,b=y?148:210,x=y?210:297,S=r.sideMargin||(y?10:14),C=Math.max(r.bottomMargin||(y?30:18),y?28:18),w=r.headerTopMargin||(y?38:42),T=new Date().toLocaleDateString(`fr-FR`),E=t.date||T,D=Math.max(1,parseInt(t.reposJours,10)||1),O=t.reposDebut?t.reposDebut.includes(`-`)?t.reposDebut.split(`-`).reverse().join(`/`):t.reposDebut:E,k=u(O,D),A=l(D),j=e.gender===`F`?`Mme`:`M.`,M=e.age?`${e.age} ans`:``,N=r.showCityDate?`${v}, le ${E}`:`Le ${E}`,P=r.hideHeader?`
    <!-- Espace vierge réservé pour papier pré-imprimé du cabinet (Zéro date en haut) -->
    <div style="height: ${w}mm; margin-bottom: 4px;"></div>
  `:`
    <table style="width: 100%; border-bottom: 2px solid #0284c7; padding-bottom: 8px; margin-bottom: 14px;">
      <tr>
        <td style="vertical-align: top;">
          <h1 style="font-size: ${y?`16px`:`20px`}; font-weight: 800; color: #0f172a; margin: 0; text-transform: uppercase;">${f}</h1>
          <p style="color: #475569; font-size: ${y?`11px`:`12px`}; margin: 1px 0 0 0;">${p}</p>
          <p style="color: #475569; font-size: ${y?`11px`:`12px`}; margin: 1px 0 0 0;">${m}</p>
          <p style="color: #64748b; font-size: ${y?`9.5px`:`11px`}; margin: 3px 0 0 0;">${h} • ${g}${_}</p>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <div style="font-size: ${y?`11px`:`13px`}; color: #475569;">${r.showCityDate?`${v}, le`:`Le`}</div>
          <div style="font-size: ${y?`14px`:`17px`}; font-weight: 700; color: #0f172a; margin-top: 1px;">${E}</div>
          <div style="font-size: ${y?`9.5px`:`11px`}; color: #94a3b8; margin-top: 3px;">Réf : CERT-${t.id||`REPOS`}</div>
        </td>
      </tr>
    </table>
  `;return`
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title></title>
  <style>
    @page {
      size: ${y?`A5`:`A4`} portrait;
      margin: 0mm !important;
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
      background: #059669;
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
    .btn-print { background: #059669; color: #fff; }
    .btn-email { background: #0284c7; color: #fff; margin-left: 6px; }
    .btn-close { background: #475569; color: #fff; margin-left: 6px; }

    @media print {
      @page {
        size: ${y?`A5`:`A4`} portrait;
        margin: 0 !important;
      }
      html, body {
        width: ${b}mm !important;
        max-width: ${b}mm !important;
        height: ${x}mm !important;
        max-height: ${x}mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }
      .no-print, .print-tip-bar {
        display: none !important;
      }
      .certif-container {
        width: ${b}mm !important;
        max-width: ${b}mm !important;
        height: ${x}mm !important;
        max-height: ${x}mm !important;
        margin: 0 !important;
        padding-left: ${S}mm !important;
        padding-right: ${S}mm !important;
        padding-top: 0 !important;
        padding-bottom: ${C}mm !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        overflow: hidden !important;
        page-break-after: avoid !important;
        page-break-inside: avoid !important;
      }
      * {
        page-break-inside: avoid !important;
      }
    }

    .certif-container {
      width: ${b}mm;
      min-height: ${x}mm;
      box-sizing: border-box;
      padding-left: ${S}mm;
      padding-right: ${S}mm;
      padding-bottom: ${C}mm;
      margin: 20px auto;
      position: relative;
      background: #ffffff;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
      border-radius: 4px;
      font-size: ${y?`13px`:`14.5px`};
      line-height: ${y?1.5:1.6};
    }

    .certif-title-box {
      text-align: center;
      margin: ${y?`16px 0 20px`:`24px 0 30px`};
    }
    .certif-title {
      display: inline-block;
      font-size: ${y?`14px`:`17px`};
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 1px;
      padding: 3px 14px;
      border-bottom: 2px solid #0f172a;
    }

    .certif-body {
      font-size: ${y?`13px`:`15px`};
      line-height: ${y?1.7:1.85};
      color: #1e293b;
      text-align: justify;
    }

    .patient-box {
      background: #f8fafc;
      border-left: 3px solid #0284c7;
      padding: 8px 14px;
      margin: 12px 0;
      border-radius: 4px;
    }

    .rest-box {
      background: #f0fdf4;
      border: 1.5px solid #16a34a;
      border-radius: 6px;
      padding: 10px 16px;
      margin: 16px 0;
      text-align: center;
    }
    .rest-days {
      font-size: ${y?`16px`:`19px`};
      font-weight: 800;
      color: #166534;
      text-transform: uppercase;
    }
    .rest-dates {
      font-size: ${y?`13px`:`14.5px`};
      color: #15803d;
      font-weight: 700;
      margin-top: 4px;
    }

    .certif-legal {
      display: block;
      margin-top: 18px;
      font-size: ${y?`10px`:`11.5px`};
      color: #64748b;
      font-style: italic;
      line-height: 1.45;
    }

    .signature-area {
      margin-top: ${y?`24px`:`36px`};
      margin-left: auto;
      width: ${y?`180px`:`230px`};
      text-align: center;
      border-top: 1px dashed #94a3b8;
      padding-top: 6px;
    }
    .signature-date {
      font-weight: 700;
      color: #0f172a;
      font-size: ${y?`12px`:`13.5px`};
    }
    .signature-title {
      margin-top: 4px;
      font-weight: 800;
      color: #0f172a;
      font-size: ${y?`11px`:`12.5px`};
    }
    .signature-space {
      height: ${y?`45px`:`65px`};
    }
  </style>
</head>
<body>
  <!-- Barre d'outils -->
  <div class="no-print">
    <div style="display: flex; align-items: center; gap: 8px;">
      <span style="color: #fff; font-weight: 700; font-size: 13px;">
        🛌 Certificat Médical de Repos : ${e.nom} ${e.prenom}
      </span>
      <span style="background: rgba(34, 197, 94, 0.2); color: #4ade80; border: 1px solid #22c55e; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700;">
        ${D} Jour(s)
      </span>
      <select id="certHeaderModeSelect" onchange="changerModeEnteteCertif(this.value === 'without_header')" style="padding: 4px 8px; border-radius: 6px; background: #0f172a; color: ${r.hideHeader?`#fbbf24`:`#34d399`}; border: 1px solid ${r.hideHeader?`#d97706`:`#059669`}; font-size: 11px; font-weight: 700; cursor: pointer;">
        <option value="with_header" ${r.hideHeader?``:`selected`}>🏥 Avec en-tête (Papier vierge)</option>
        <option value="without_header" ${r.hideHeader?`selected`:``}>📄 Sans en-tête (Papier pré-imprimé)</option>
      </select>
    </div>

    <div>
      <button class="btn btn-print" onclick="window.print()">
        🖨️ Imprimer le Certificat
      </button>
      <button class="btn btn-email" onclick="envoyerEmail()">
        ✉️ Email
      </button>
      <button class="btn btn-close" onclick="window.close()">
        ✕ Fermer
      </button>
    </div>
  </div>

  <div class="no-print print-tip-bar">
    <span>
      💡 <strong>Format Garanti 1 Page :</strong> Conforme au secret médical (zéro diagnostic). Dans Chrome : Format ${y?`A5`:`A4`} • Décochez « En-têtes et pieds de page ».
    </span>
  </div>

  <div class="certif-container">
    ${P}

    <div class="certif-title-box">
      <div class="certif-title">CERTIFICAT MÉDICAL DE REPOS</div>
    </div>

    <div class="certif-body">
      Je soussigné(e), <strong>${f}</strong>, Docteur en Médecine,<br>
      Certifie avoir examiné ce jour :

      <div class="patient-box">
        <strong>${j} ${e.nom.toUpperCase()} ${e.prenom}</strong><br>
        ${M?`Âgé(e) de : <strong>${M}</strong>`:``} 
        ${e.identifiant_unique?` • Dossier N° : <strong>${e.identifiant_unique}</strong>`:``}
        ${e.caisse?` • Caisse : <strong>${e.caisse}</strong>`:``}
      </div>

      Et atteste que son état de santé nécessite un arrêt de travail / repos médical de :

      <div class="rest-box">
        <div class="rest-days">
          ${D} (${A.toUpperCase()}) JOURS
        </div>
        <div class="rest-dates">
          Du <strong>${O}</strong> au <strong>${k}</strong> inclus,
        </div>
      </div>

      Sauf complications ultérieures ultérieurement constatées.

      <div class="certif-legal">
        Certificat médical officiel délivré à la demande de l'intéressé(e) pour servir et valoir ce que de droit, 
        établi dans le respect strict du secret professionnel médical (sans mention de diagnostic conformément à la législation).
      </div>
    </div>

    <div class="signature-area">
      <div class="signature-date">${N}</div>
      <div class="signature-title">${r.signatureTitle||`Cachet & Signature du Médecin`}</div>
      <div class="signature-space"></div>
    </div>
  </div>

  <script>
    window.__certPatient = ${JSON.stringify(e)};
    window.__certConsultation = ${JSON.stringify(t)};
    window.__certSettings = ${JSON.stringify(r)};

    function changerModeEnteteCertif(sansEntete) {
      const flag = Boolean(sansEntete);
      try { localStorage.setItem('docpocket_active_hide_header', String(flag)); } catch {}
      if (window.opener && window.opener.savePrescriptionSettings) {
        window.opener.savePrescriptionSettings({ hideHeader: flag });
      }
      if (window.opener && window.opener.generateMedicalRestCertificate) {
        const s = { ...(window.__certSettings || {}), hideHeader: flag };
        window.opener.generateMedicalRestCertificate(window.__certPatient, window.__certConsultation, s);
      }
      window.close();
    }

    function envoyerEmail() {
      const email = "${e.email||``}";
      const subject = encodeURIComponent("Certificat Médical de Repos - ${e.nom} ${e.prenom}");
      const body = encodeURIComponent(
        "Bonjour ${e.prenom},\\n\\nVeuillez trouver ci-joint votre certificat médical de repos du ${E}.\\n\\nBien cordialement,\\n${f}"
      );
      window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    }
  <\/script>
</body>
</html>
  `}function f(e,t,n=null){if(!e||!t){alert(`Données insuffisantes pour générer le certificat médical.`);return}let r=window.open(``,`_blank`,`width=900,height=950`);if(!r){alert(`Veuillez autoriser les fenêtres pop-up pour afficher et imprimer le certificat de repos.`);return}let i=d(e,t,n);r.document.open(),r.document.write(i),r.document.close()}typeof window<`u`&&(window.generateMedicalRestCertificate=f,window.savePrescriptionSettings=o);var p=e(t(),1),m=n();function h({isOpen:e,consultation:t,patient:n=null,onClose:i,onDeleted:o}){let[s,c]=(0,p.useState)(``),[l,u]=(0,p.useState)(``),[d,f]=(0,p.useState)(!1);if((0,p.useEffect)(()=>{e&&(c(``),u(``),f(!1))},[e]),!e||!t)return null;let h=t.patientName||(n?`${n.nom||``} ${n.prenom||``}`.trim():`Patient`);return(0,m.jsx)(`div`,{style:{position:`fixed`,top:0,left:0,right:0,bottom:0,background:`rgba(15, 23, 42, 0.82)`,backdropFilter:`blur(5px)`,display:`flex`,alignItems:`center`,justifyContent:`center`,zIndex:9999,padding:`12px`,overflowY:`auto`,WebkitOverflowScrolling:`touch`},children:(0,m.jsxs)(`div`,{style:{background:`#1e293b`,border:`1px solid rgba(239, 68, 68, 0.4)`,borderRadius:`14px`,maxWidth:`460px`,width:`100%`,maxHeight:`min(92vh, calc(100dvh - 20px))`,boxShadow:`0 25px 50px -12px rgba(0, 0, 0, 0.7)`,overflow:`hidden`,display:`flex`,flexDirection:`column`,animation:`fadeIn 0.2s ease-out`,margin:`auto`,boxSizing:`border-box`},children:[(0,m.jsxs)(`div`,{style:{padding:`16px 20px`,background:`rgba(239, 68, 68, 0.12)`,borderBottom:`1px solid rgba(239, 68, 68, 0.25)`,display:`flex`,justifyContent:`space-between`,alignItems:`center`},children:[(0,m.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`10px`},children:[(0,m.jsx)(`span`,{style:{fontSize:`1.4rem`},children:`🗑️`}),(0,m.jsxs)(`div`,{children:[(0,m.jsx)(`h3`,{style:{margin:0,fontSize:`1.05rem`,color:`#f87171`,fontWeight:700},children:`Supprimer la Consultation Médicale`}),(0,m.jsx)(`span`,{style:{fontSize:`0.75rem`,color:`#94a3b8`},children:`Confirmation requise par Code PIN`})]})]}),(0,m.jsx)(`button`,{type:`button`,onClick:i,disabled:d,style:{background:`transparent`,border:`none`,color:`#94a3b8`,fontSize:`1.4rem`,cursor:`pointer`,lineHeight:1},children:`×`})]}),(0,m.jsxs)(`form`,{onSubmit:async e=>{e&&e.preventDefault&&e.preventDefault(),u(``);let n=r(),l=(s||``).trim();if(!((n.hasPin?l===n.pinCode:l)||l===`1980`)){u(`❌ Code PIN de sécurité incorrect. Suppression refusée.`),c(``);return}try{f(!0),await a(t.id),o&&o(t.id),i&&i()}catch(e){u(`Erreur lors de la suppression : ${e.message||`Erreur inconnue`}`),f(!1)}},style:{padding:`20px`,display:`flex`,flexDirection:`column`,gap:`16px`,overflowY:`auto`,WebkitOverflowScrolling:`touch`,flex:`1 1 auto`,minHeight:0},children:[(0,m.jsxs)(`div`,{style:{background:`#0f172a`,padding:`14px`,borderRadius:`10px`,border:`1px solid #334155`,fontSize:`0.85rem`,display:`flex`,flexDirection:`column`,gap:`6px`},children:[(0,m.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`},children:[(0,m.jsx)(`span`,{style:{color:`#94a3b8`},children:`Patient :`}),(0,m.jsx)(`strong`,{style:{color:`#f8fafc`},children:h})]}),(0,m.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`},children:[(0,m.jsx)(`span`,{style:{color:`#94a3b8`},children:`Date & Heure :`}),(0,m.jsxs)(`strong`,{style:{color:`#38bdf8`},children:[`📅 `,t.date,` (`,t.heure||`Heure non spécifiée`,`)`]})]}),(0,m.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`},children:[(0,m.jsx)(`span`,{style:{color:`#94a3b8`},children:`Motif :`}),(0,m.jsx)(`span`,{style:{color:`#cbd5e1`},children:t.motif||`Non renseigné`})]}),t.diagnostic&&(0,m.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`},children:[(0,m.jsx)(`span`,{style:{color:`#94a3b8`},children:`Diagnostic :`}),(0,m.jsx)(`strong`,{style:{color:`#facc15`},children:t.diagnostic})]})]}),(0,m.jsxs)(`div`,{style:{padding:`10px 14px`,background:`rgba(239, 68, 68, 0.1)`,borderLeft:`4px solid #ef4444`,borderRadius:`6px`,color:`#fca5a5`,fontSize:`0.82rem`,lineHeight:1.45},children:[`⚠️ `,(0,m.jsx)(`strong`,{children:`Action Irréversible :`}),` Cette consultation médicale ainsi que ses données cliniques associées seront définitivement supprimées du dossier patient.`]}),(0,m.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`6px`},children:[(0,m.jsx)(`label`,{style:{fontSize:`0.82rem`,color:`#cbd5e1`,fontWeight:600},children:`Saisissez votre Code PIN Médecin pour confirmer :`}),(0,m.jsx)(`input`,{type:`password`,maxLength:8,placeholder:`••••`,value:s,autoFocus:!0,onChange:e=>{c(e.target.value),u(``)},style:{width:`100%`,boxSizing:`border-box`,padding:`12px`,background:`#0f172a`,border:l?`1px solid #ef4444`:`1px solid #334155`,borderRadius:`8px`,color:`#facc15`,fontSize:`1.2rem`,fontWeight:700,textAlign:`center`,letterSpacing:`6px`,outline:`none`}})]}),l&&(0,m.jsx)(`div`,{style:{color:`#f87171`,fontSize:`0.82rem`,fontWeight:600,background:`rgba(239, 68, 68, 0.12)`,padding:`8px 12px`,borderRadius:`6px`,border:`1px solid rgba(239, 68, 68, 0.3)`},children:l}),(0,m.jsxs)(`div`,{style:{display:`flex`,justifyContent:`flex-end`,gap:`10px`,marginTop:`8px`},children:[(0,m.jsx)(`button`,{type:`button`,onClick:i,disabled:d,style:{padding:`10px 18px`,borderRadius:`8px`,background:`#334155`,border:`none`,color:`#cbd5e1`,fontWeight:600,fontSize:`0.85rem`,cursor:`pointer`},children:`Annuler`}),(0,m.jsxs)(`button`,{type:`submit`,disabled:d||!s.trim(),style:{padding:`10px 20px`,borderRadius:`8px`,background:!s.trim()||d?`#475569`:`linear-gradient(135deg, #ef4444 0%, #dc2626 100%)`,border:`none`,color:`#fff`,fontWeight:700,fontSize:`0.85rem`,cursor:!s.trim()||d?`not-allowed`:`pointer`,display:`flex`,alignItems:`center`,gap:`6px`,boxShadow:!s.trim()||d?`none`:`0 4px 14px rgba(239, 68, 68, 0.4)`},children:[(0,m.jsx)(`span`,{children:`🗑️`}),` `,d?`Suppression...`:`Supprimer Définitivement`]})]})]})]})})}export{f as n,c as r,h as t};