function e(e,t){if(!e||!t){alert(`Données insuffisantes pour générer la quittance d'honoraires.`);return}let n=window.open(``,`_blank`,`width=880,height=960`);if(!n){alert(`Veuillez autoriser les fenêtres pop-up pour afficher et imprimer la quittance.`);return}let r=new Date,i=t.date||r.toISOString().split(`T`)[0],a=t.numFacture||`FAC-${r.getFullYear()}-0001`,o=typeof localStorage<`u`?JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`):{},s=o.nom?`Dr. ${o.nom}`:`Dr. Hamed BEN KHALIFA`,c=o.specialite||`Médecine Générale`,l=o.ordreId||`12052`,u=o.cnamId||`010002763183`,d=o.fiscId||`856103/M`,f=o.adresse?`${o.adresse}, ${o.ville||``}`:`Complexe Médical Dar Attabib, Mahdia`,p=o.telephone||`31 576 900 / 53 573 117`,m=e=>(parseFloat(e)||0).toFixed(3)+` DT`,h=t.modeReglement||`comptant`,g=`#0284c7`,_=`#f0f9ff`,v=`#bae6fd`,y=`RÈGLEMENT COMPTANT`,b=`Filière Remboursement ou Sans Tiers-Payant`;h===`cnam_mo`?(g=`#059669`,_=`#f0fdf4`,v=`#bbf7d0`,y=`CONVENTION CNAM — MALADIE ORDINAIRE (MO)`,b=`Filière Privée : Ticket Modérateur acquitté / Tiers-Payant CNAM`):h===`cnam_apci`?(g=`#d97706`,_=`#fffbeb`,v=`#fde68a`,y=`CONVENTION CNAM — PRISE EN CHARGE INTÉGRALE APCI (100%)`,b=`Dispense totale d'avance de frais (Tiers-Payant 100%)`):h===`gratuit`&&(g=`#9333ea`,_=`#faf5ff`,v=`#e9d5ff`,y=`PRISE EN CHARGE GRATUITE / EXONÉRATION TOTALE (0 DT)`,b=`Consultation de contrôle sous 7 jours, confraternelle ou cas social`);let x=t.patientCnamId||e.cnamid||`Non spécifié`,S=t.patientCaisse||e.caisse||`CNSS`,C=t.patientApciLabel||e.apciLabel||``,w=(Array.isArray(t.actes)&&t.actes.length>0?t.actes:[{code:`C`,nom:`Consultation Médicale`,montantGlobal:t.totalGlobal||40,partCnam:t.partCnam||0,partPatient:t.partPatient||40,quantite:1}]).map((e,t)=>`
    <tr style="border-bottom: 1px solid #e2e8f0; background: ${t%2==0?`#ffffff`:`#f8fafc`};">
      <td style="padding: 10px 12px; font-weight: 600; color: #0f172a;">
        ${e.nom||`Acte médical`}
        ${e.code?`<span style="font-size: 11px; color: #64748b; margin-left: 6px;">[Code: ${e.code}]</span>`:``}
      </td>
      <td style="padding: 10px 12px; text-align: center; color: #334155;">
        ${e.quantite||1}
      </td>
      <td style="padding: 10px 12px; text-align: right; color: #0f172a; font-weight: 500;">
        ${m(e.montantGlobal)}
      </td>
      <td style="padding: 10px 12px; text-align: right; color: #0284c7; font-weight: 600;">
        ${m(e.partCnam)}
      </td>
      <td style="padding: 10px 12px; text-align: right; color: #059669; font-weight: 700;">
        ${m(e.partPatient)}
      </td>
    </tr>
  `).join(``),T=`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="utf-8">
      <title>Quittance d'Honoraires - ${e.fullname||e.nom+` `+e.prenom}</title>
      <style>
        @page {
          size: A5 landscape;
          margin: 12mm 15mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #0f172a;
          background: #f8fafc;
          margin: 0;
          padding: 20px;
        }
        .container {
          background: #ffffff;
          max-width: 820px;
          margin: 0 auto;
          padding: 28px 32px;
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          border: 1px solid #e2e8f0;
          position: relative;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #0284c7;
          padding-bottom: 14px;
          margin-bottom: 16px;
        }
        .doctor-info h1 {
          font-size: 19px;
          color: #0369a1;
          margin: 0 0 4px 0;
          font-weight: 800;
          letter-spacing: -0.3px;
        }
        .doctor-info p {
          font-size: 11.5px;
          color: #475569;
          margin: 2px 0;
          line-height: 1.4;
        }
        .receipt-badge {
          text-align: right;
        }
        .receipt-title {
          font-size: 17px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .receipt-num {
          font-size: 13px;
          font-weight: 700;
          color: #0284c7;
          margin-top: 3px;
        }
        .receipt-date {
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }
        .patient-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 16px;
          display: grid;
          grid-template-columns: 1.5fr 1fr;
          gap: 12px;
          font-size: 12.5px;
        }
        .reglement-banner {
          background: ${_};
          border: 1px solid ${v};
          border-left: 5px solid ${g};
          border-radius: 6px;
          padding: 10px 14px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12.5px;
          margin-bottom: 16px;
        }
        th {
          background: #f1f5f9;
          color: #334155;
          text-transform: uppercase;
          font-size: 11px;
          font-weight: 700;
          padding: 8px 12px;
          border-bottom: 2px solid #cbd5e1;
        }
        .totals-card {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 20px;
        }
        .totals-table {
          width: 340px;
          border-collapse: collapse;
          font-size: 13px;
        }
        .totals-table td {
          padding: 6px 12px;
        }
        .totals-table tr.grand-total {
          background: #f0fdf4;
          font-weight: 800;
          font-size: 15px;
          color: #166534;
          border-top: 2px solid #86efac;
          border-bottom: 2px solid #86efac;
        }
        .footer-signatures {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px dashed #cbd5e1;
        }
        .stamp-box {
          border: 1.5px dashed #94a3b8;
          border-radius: 8px;
          width: 220px;
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          font-size: 11px;
          text-align: center;
          background: #f8fafc;
        }
        .actions-bar {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin-bottom: 20px;
        }
        .btn {
          padding: 10px 18px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          border: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .btn-print { background: #0284c7; color: white; }
        .btn-close { background: #64748b; color: white; }
      </style>
    </head>
    <body>
      <div class="actions-bar no-print">
        <button class="btn btn-print" onclick="window.print()">
          🖨️ Imprimer la Quittance / Facture
        </button>
        <button class="btn" style="background: #059669; color: white;" onclick="downloadHtml()">
          💾 Sauvegarder Quittance
        </button>
        <button class="btn btn-close" onclick="window.close()">
          ✕ Fermer
        </button>
      </div>

      <div class="container" id="printable-invoice">
        <!-- En-Tête Médecin & Cabinet -->
        <div class="header">
          <div class="doctor-info">
            <h1>CABINET MÉDICAL</h1>
            <p><strong>${s}</strong> — ${c}</p>
            <p>N° Ordre des Médecins : <strong>${l}</strong> | Code Conv. CNAM : <strong>${u}</strong></p>
            <p>Matricule Fiscal : <strong>${d}</strong></p>
            <p>${f} | Tél : ${p}</p>
          </div>

          <div class="receipt-badge">
            <div class="receipt-title">NOTE D'HONORAIRES & QUITTANCE</div>
            <div class="receipt-num">N° ${a}</div>
            <div class="receipt-date">Date : <strong>${i}</strong></div>
          </div>
        </div>

        <!-- Informations Patient -->
        <div class="patient-card">
          <div>
            <div>Patient : <strong style="font-size: 14px; color: #0f172a;">${e.fullname||e.nom+` `+e.prenom}</strong></div>
            <div style="margin-top: 4px; color: #475569;">
              ${e.birthdate?`Né(e) le : <strong>${e.birthdate}</strong>`:``} 
              ${e.cin?` | CIN : <strong>${e.cin}</strong>`:``}
              ${e.telephone?` | Tél : <strong>${e.telephone}</strong>`:``}
            </div>
            ${e.numfch?`<div style="margin-top: 4px; color: #64748b;">N° Dossier : <strong>${e.numfch}</strong></div>`:``}
          </div>

          <div>
            <div>Caisse : <strong>${S}</strong> | Qualité : <strong>${e.quality||`Assuré(e)`}</strong></div>
            <div style="margin-top: 4px;">
              N° Carnet CNAM : <strong style="color: #0284c7; background: #e0f2fe; padding: 2px 6px; border-radius: 4px;">${x}</strong>
            </div>
            ${C?`<div style="margin-top: 4px; font-size: 11px; color: #d97706; font-weight: 700;">★ APCI : ${C}</div>`:``}
          </div>
        </div>

        <!-- Régime de prise en charge -->
        <div class="reglement-banner">
          <div>
            <strong style="color: ${g}; font-size: 13px; text-transform: uppercase;">
              ${y}
            </strong>
            <div style="font-size: 11.5px; color: #475569; margin-top: 2px;">
              ${b}
            </div>
          </div>
          <div style="font-size: 12px; font-weight: 700; color: ${g};">
            ${h===`cnam_apci`?`PRISE EN CHARGE 100%`:h===`cnam_mo`?`TIERS-PAYANT CNAM + TM`:`ACQUITTÉ COMPTANT`}
          </div>
        </div>

        <!-- Tableau des Actes -->
        <table>
          <thead>
            <tr>
              <th style="text-align: left;">Désignation de la prestation / Acte</th>
              <th style="text-align: center; width: 60px;">Qté</th>
              <th style="text-align: right; width: 120px;">Montant Total</th>
              <th style="text-align: right; width: 130px;">Part Prise en Charge (CNAM)</th>
              <th style="text-align: right; width: 130px;">Part Patient (Payée)</th>
            </tr>
          </thead>
          <tbody>
            ${w}
          </tbody>
        </table>

        <!-- Synthèse des Totaux -->
        <div class="totals-card">
          <table class="totals-table">
            <tr>
              <td style="color: #64748b;">Montant Brut Total :</td>
              <td style="text-align: right; font-weight: 600; color: #0f172a;">${m(t.totalGlobal)}</td>
            </tr>
            <tr>
              <td style="color: #0284c7;">Part Prise en Charge CNAM (Tiers-Payant) :</td>
              <td style="text-align: right; font-weight: 700; color: #0284c7;">- ${m(t.partCnam)}</td>
            </tr>
            <tr class="grand-total">
              <td>NET PAYÉ PAR LE PATIENT :</td>
              <td style="text-align: right;">${m(t.partPatient)}</td>
            </tr>
          </table>
        </div>

        <!-- Mode de règlement & Mentions -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; font-size: 12px; margin-bottom: 14px;">
          <div style="display: flex; justify-content: space-between;">
            <div>
              Mode de paiement : <strong>${(t.moyenPaiement||`Espèces`).toUpperCase()}</strong>
              ${t.montantRecu?` (Reçu : <strong>${m(t.montantRecu)}</strong>`:``}
              ${t.monnaieRendue?` | Rendu : <strong>${m(t.monnaieRendue)}</strong>)`:t.montantRecu?`)`:``}
            </div>
            <div>
              Statut : <strong style="color: #16a34a;">✓ FACTURE ACQUITTÉE</strong>
            </div>
          </div>
          ${t.observations?`<div style="margin-top: 4px; color: #64748b; font-style: italic;">Observations : ${t.observations}</div>`:``}
        </div>

        <!-- Pied de page & Cachet -->
        <div class="footer-signatures">
          <div style="font-size: 11px; color: #64748b; max-width: 480px; line-height: 1.4;">
            <p style="margin: 0;">
              Quittance d'honoraires délivrée pour servir et valoir ce que de droit.
            </p>
            <p style="margin: 3px 0 0 0; color: #94a3b8;">
              Logiciel DocPocket Cab — Conforme réglementation CNAM Tunisie.
            </p>
          </div>

          <div style="text-align: center;">
            <div style="font-size: 11.5px; font-weight: 600; color: #334155; margin-bottom: 6px;">
              Cachet & Signature du Praticien
            </div>
            <div class="stamp-box">
              ${s}<br>
              ${c}<br>
              Code Conv : ${u}
            </div>
          </div>
        </div>
      </div>

      <script>
        function downloadHtml() {
          const content = document.getElementById('printable-invoice').outerHTML;
          const blob = new Blob(['<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>Quittance_${e.nom||`Patient`}</title>' + document.head.innerHTML + '</head><body>' + content + '</body></html>'], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = "Quittance_${e.nom||`Patient`}_${a}.html";
          a.click();
          URL.revokeObjectURL(url);
        }
      <\/script>
    </body>
    </html>
  `;n.document.open(),n.document.write(T),n.document.close()}export{e as t};