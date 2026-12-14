import{r as e}from"./rolldown-runtime-QTnfLwEv.js";import{i as t,t as n}from"./vendor-react-CVaUQXZF.js";import{G as r,H as i,s as a}from"./patientStorage-C-7JWHdp.js";import{G as o,K as s,W as c,q as l}from"./index-BesgnV1B.js";import{t as u}from"./data-cnam-archives-Cga1DP1F.js";var d=e(t(),1);function f(e){let t=[``,`un`,`deux`,`trois`,`quatre`,`cinq`,`six`,`sept`,`huit`,`neuf`],n=[`dix`,`onze`,`douze`,`treize`,`quatorze`,`quinze`,`seize`,`dix-sept`,`dix-huit`,`dix-neuf`],r=[``,`dix`,`vingt`,`trente`,`quarante`,`cinquante`,`soixante`,`soixante-dix`,`quatre-vingt`,`quatre-vingt-dix`];function i(e){if(e===0)return`zéro`;if(e<10)return t[e];if(e>=10&&e<20)return n[e-10];if(e<70){let n=e%10,i=Math.floor(e/10);return r[i]+(n===1?` et un`:n>1?`-`+t[n]:``)}if(e<80){let t=e%10;return`soixante-`+n[t]}if(e<100){let n=e%10;return`quatre-vingt`+(n===0?`s`:`-`+t[n])}if(e<1e3){let n=Math.floor(e/100),r=e%100,a=n===1?`cent`:t[n]+` cents`;return r>0?(n===1?`cent `:t[n]+` cent `)+i(r):a}if(e<1e6){let t=Math.floor(e/1e3),n=e%1e3,r=t===1?`mille`:i(t)+` mille`;return n>0?r+` `+i(n):r}return e.toString()}let a=parseFloat(e)||0,o=Math.floor(a),s=Math.round((a-o)*1e3),c=i(o)+(o>1?` dinars`:` dinar`);return s>0?c+=` et `+i(s)+` millimes`:c+=` et zéro millime`,c.charAt(0).toUpperCase()+c.slice(1)}function p(e){if(!e){alert(`Aucune donnée de bordereau CNAM à afficher.`);return}let t=window.open(``,`_blank`,`width=1100,height=900`);if(!t){alert(`Veuillez autoriser les fenêtres pop-up pour afficher le bordereau CNAM.`);return}let n=new Date,r=e.dateCreation||n.toISOString().split(`T`)[0],i=e.numBordereau||`BORD-CNAM-${n.getFullYear()}-001`,a=typeof localStorage<`u`?JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`):{},o=e.medecinNom||(a.nom?`Dr. ${a.nom}`:`Dr. Hamed BEN KHALIFA`),s=e.medecinCnamId||a.cnamId||`010002763183`,c=a.specialite||`Médecine Générale`,l=a.adresse?`${a.adresse}, ${a.ville||``}`:`Complexe Médical Dar Attabib, Mahdia`,u=a.telephone||`31 576 900 / 53 573 117`,d=a.ribCnam||`08 012 0001234567890 45`,p=e=>(parseFloat(e)||0).toFixed(3),m=Array.isArray(e.lignes)?e.lignes:[],h=m.map((e,t)=>`
    <tr style="border-bottom: 1px solid #cbd5e1; background: ${t%2==0?`#ffffff`:`#f8fafc`}; font-size: 11px;">
      <td style="padding: 7px 8px; text-align: center; color: #64748b; font-weight: bold;">
        ${t+1}
      </td>
      <td style="padding: 7px 8px; text-align: center; color: #0f172a; white-space: nowrap;">
        ${e.date||r}
      </td>
      <td style="padding: 7px 8px; font-family: monospace; font-size: 11.5px; font-weight: 700; color: #0369a1; text-align: center;">
        ${e.cnamId||`-`}
      </td>
      <td style="padding: 7px 8px; font-weight: 600; color: #0f172a;">
        ${e.patientName||`PATIENT`}
      </td>
      <td style="padding: 7px 8px; text-align: center; color: #475569;">
        ${e.quality||`Assuré(e)`}
      </td>
      <td style="padding: 7px 8px; text-align: center; font-weight: 600; color: ${e.apci?`#b45309`:`#94a3b8`};">
        ${e.apci||`-`}
      </td>
      <td style="padding: 7px 8px; text-align: center; font-weight: 700; color: #0f172a;">
        ${e.codeActe||`C`}
      </td>
      <td style="padding: 7px 8px; color: #334155;">
        ${e.nomActe||`Consultation`}
      </td>
      <td style="padding: 7px 8px; text-align: right; color: #0f172a; font-weight: 600;">
        ${p(e.montantGlobal)}
      </td>
      <td style="padding: 7px 8px; text-align: right; color: #059669; font-weight: 600;">
        ${p(e.partPatient)}
      </td>
      <td style="padding: 7px 8px; text-align: right; color: #0284c7; font-weight: 800; background: #f0f9ff;">
        ${p(e.partCnam)}
      </td>
    </tr>
  `).join(``),g=f(e.montantTotalCnam||0),_=`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="utf-8">
      <title>Bordereau CNAM - ${i}</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 10mm 12mm;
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
          background: #f1f5f9;
          margin: 0;
          padding: 16px;
        }
        .container {
          background: #ffffff;
          max-width: 1060px;
          margin: 0 auto;
          padding: 24px 28px;
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          border: 1px solid #cbd5e1;
        }
        .header-cnam {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #0284c7;
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .cnam-logo-box {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .cnam-badge {
          background: #0284c7;
          color: white;
          font-weight: 900;
          font-size: 20px;
          padding: 8px 14px;
          border-radius: 8px;
          letter-spacing: 1px;
        }
        .header-meta {
          text-align: right;
        }
        .bord-title {
          font-size: 16px;
          font-weight: 800;
          color: #0369a1;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .bord-sub {
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }
        .cards-grid {
          display: grid;
          grid-template-columns: 1.3fr 1fr;
          gap: 14px;
          margin-bottom: 16px;
        }
        .info-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px 14px;
          font-size: 12px;
        }
        .info-card h4 {
          margin: 0 0 6px 0;
          color: #0369a1;
          font-size: 12.5px;
          text-transform: uppercase;
          border-bottom: 1px dashed #cbd5e1;
          padding-bottom: 4px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11.5px;
          margin-bottom: 14px;
        }
        th {
          background: #e2e8f0;
          color: #1e293b;
          text-transform: uppercase;
          font-size: 10.5px;
          font-weight: 700;
          padding: 7px 6px;
          border-top: 1px solid #cbd5e1;
          border-bottom: 2px solid #94a3b8;
        }
        .totals-summary {
          background: #f8fafc;
          border: 1.5px solid #0284c7;
          border-radius: 8px;
          padding: 12px 18px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .lettres-box {
          background: #fefce8;
          border: 1px dashed #ca8a04;
          border-radius: 6px;
          padding: 8px 12px;
          font-size: 12px;
          color: #854d0e;
          margin-bottom: 16px;
        }
        .signatures-area {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-top: 14px;
          padding-top: 10px;
          border-top: 1px dashed #cbd5e1;
          font-size: 11.5px;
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
          background: #fafafa;
        }
        .actions-bar {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin-bottom: 16px;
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
        .btn-csv { background: #059669; color: white; }
        .btn-close { background: #64748b; color: white; }
      </style>
    </head>
    <body>
      <div class="actions-bar no-print">
        <button class="btn btn-print" onclick="window.print()">
          🖨️ Imprimer Bordereau A4
        </button>
        <button class="btn btn-csv" onclick="exportCsv()">
          📊 Exporter Fichier CSV CNAM
        </button>
        <button class="btn btn-csv" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #fff;" onclick="exportTxt()">
          💾 Télécharger Fichier TXT CNAM (Clé USB)
        </button>
        <button class="btn btn-close" onclick="window.close()">
          ✕ Fermer
        </button>
      </div>

      <div class="container" id="printable-bordereau">
        <!-- En-tête CNAM -->
        <div class="header-cnam">
          <div class="cnam-logo-box">
            <div class="cnam-badge">CNAM</div>
            <div>
              <div style="font-weight: 800; font-size: 14px; color: #0f172a;">RÉPUBLIQUE TUNISIENNE</div>
              <div style="font-size: 12px; color: #0369a1; font-weight: 700;">CAISSE NATIONALE D'ASSURANCE MALADIE</div>
              <div style="font-size: 11px; color: #64748b;">Centre Régional : <strong>Tunis Belvédère / Ariana</strong></div>
            </div>
          </div>

          <div class="header-meta">
            <div class="bord-title">BORDEREAU RÉCAPITULATIF DES CRÉANCES MÉDICALES</div>
            <div class="bord-sub">Convention Tiers-Payant Médecin de Famille / Spécialiste</div>
            <div style="margin-top: 4px; font-size: 13px;">
              Bordereau N° : <strong style="color: #0284c7;">${i}</strong>
            </div>
          </div>
        </div>

        <!-- Coordonnées Médecin et Période -->
        <div class="cards-grid">
          <div class="info-card">
            <h4>Prestataire de Soins (Médecin Conventionné)</h4>
            <div>Nom & Prénom : <strong>${o}</strong></div>
            <div style="margin-top: 2px;">
              Code Conventionnel CNAM : <strong style="color: #0284c7;">${s}</strong> 
              | Spécialité : <strong>${c}</strong>
            </div>
            <div style="margin-top: 2px; color: #475569;">
              Adresse : ${l} | Tél : ${u}
            </div>
            <div style="margin-top: 2px; color: #0369a1; font-weight: 600;">
              RIB Virement CNAM : <strong>${d}</strong>
            </div>
          </div>

          <div class="info-card">
            <h4>Paramètres du Bordereau</h4>
            <div>Période couverte : <strong>Du ${e.periodeDebut||`01/09/2026`} Au ${e.periodeFin||r}</strong></div>
            <div style="margin-top: 2px;">Caisse d'affiliation : <strong>${e.caisse||`TOUTES (CNSS / CNRPS)`}</strong></div>
            <div style="margin-top: 2px;">Type de facturation : <strong>${e.typeBordereau||`Filière Privée & APCI`}</strong></div>
            <div style="margin-top: 2px;">Date d'établissement : <strong>${r}</strong></div>
          </div>
        </div>

        <!-- Tableau des créances -->
        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">N°</th>
              <th style="width: 75px; text-align: center;">Date</th>
              <th style="width: 105px; text-align: center;">N° Carnet CNAM</th>
              <th style="text-align: left;">Bénéficiaire (Nom & Prénom)</th>
              <th style="width: 70px; text-align: center;">Qualité</th>
              <th style="width: 55px; text-align: center;">APCI</th>
              <th style="width: 45px; text-align: center;">Acte</th>
              <th style="text-align: left;">Libellé de la Prestation</th>
              <th style="width: 80px; text-align: right;">Total (DT)</th>
              <th style="width: 80px; text-align: right;">TM Payé</th>
              <th style="width: 90px; text-align: right; background: #e0f2fe;">Net CNAM (DT)</th>
            </tr>
          </thead>
          <tbody>
            ${h.length>0?h:`<tr><td colspan="11" style="text-align: center; padding: 20px; color: #94a3b8;">Aucune ligne de créance incluse dans ce bordereau.</td></tr>`}
          </tbody>
        </table>

        <!-- Synthèse financière -->
        <div class="totals-summary">
          <div>
            <div style="font-size: 12px; color: #64748b;">Statistiques du bordereau :</div>
            <div style="font-weight: 700; color: #0f172a; margin-top: 2px;">
              Nombre total de consultations / actes : <span style="color: #0284c7;">${e.totalActes||m.length}</span>
            </div>
          </div>

          <div style="display: flex; gap: 24px; text-align: right;">
            <div>
              <div style="font-size: 11px; color: #64748b;">Montant Global :</div>
              <div style="font-size: 14px; font-weight: 600; color: #0f172a;">${p(e.montantTotalGlobal)} DT</div>
            </div>
            <div>
              <div style="font-size: 11px; color: #059669;">Ticket Modérateur Encaissé :</div>
              <div style="font-size: 14px; font-weight: 700; color: #059669;">${p(e.montantTotalPatient)} DT</div>
            </div>
            <div style="background: #e0f2fe; padding: 6px 14px; border-radius: 6px; border: 1px solid #7dd3fc;">
              <div style="font-size: 11px; color: #0369a1; font-weight: 700;">TOTAL RÉCLAMÉ À LA CNAM :</div>
              <div style="font-size: 17px; font-weight: 900; color: #0284c7;">${p(e.montantTotalCnam)} DT</div>
            </div>
          </div>
        </div>

        <!-- Montant en toutes lettres -->
        <div class="lettres-box">
          Arrêté le présent bordereau récapitulatif à la somme nette réclamée de :<br>
          <strong style="font-size: 13px; color: #713f12;">${g}.</strong>
        </div>

        <!-- Attestation et signatures -->
        <div class="signatures-area">
          <div style="max-width: 450px;">
            <div style="font-weight: 700; color: #1e293b; margin-bottom: 4px;">Attestation sur l'honneur du médecin traitant :</div>
            <p style="margin: 0; color: #475569; line-height: 1.4;">
              Je soussigné, certifie sur l'honneur que les prestations et actes médicaux portés sur le présent bordereau ont été réellement et personnellement dispensés conformément à la convention conclue avec la CNAM.
            </p>
            <div style="margin-top: 8px; color: #64748b; font-size: 11px;">
              Fait à Tunis, le <strong>${r}</strong>
            </div>
          </div>

          <div style="display: flex; gap: 30px;">
            <div style="text-align: center;">
              <div style="font-weight: 600; color: #334155; margin-bottom: 4px;">Visa & Date CNAM</div>
              <div class="stamp-box">
                Cadre réservé aux services de la CNAM<br>
                (Date de réception et vérification)
              </div>
            </div>

            <div style="text-align: center;">
              <div style="font-weight: 600; color: #334155; margin-bottom: 4px;">Cachet & Signature du Praticien</div>
              <div class="stamp-box">
                ${o}<br>
                ${c}<br>
                Code Conv. : ${s}
              </div>
            </div>
          </div>
        </div>
      </div>

      <script>
        function exportCsv() {
          const csvLines = [];
          csvLines.push('N_ORDRE;DATE_SOINS;NUM_CARNET_CNAM;NOM_PRENOM_PATIENT;QUALITE;CODE_APCI;CODE_ACTE;LIBELLE_ACTE;MONTANT_GLOBAL_DT;TICKET_MODERATEUR_DT;PART_CNAM_DT');
          
          const items = ${JSON.stringify(m)};
          items.forEach((it, idx) => {
            const line = [
              idx + 1,
              it.date || '${r}',
              it.cnamId || '',
              '"' + (it.patientName || '').replace(/"/g, '""') + '"',
              it.quality || 'Assuré(e)',
              it.apci || '',
              it.codeActe || 'C',
              '"' + (it.nomActe || '').replace(/"/g, '""') + '"',
              (it.montantGlobal || 0).toFixed(3),
              (it.partPatient || 0).toFixed(3),
              (it.partCnam || 0).toFixed(3)
            ].join(';');
            csvLines.push(line);
          });

          csvLines.push('');
          csvLines.push('TOTAL_ACTES;' + items.length);
          csvLines.push('MONTANT_TOTAL_GLOBAL_DT;' + (${Number(e.montantTotalGlobal)||0}).toFixed(3));
          csvLines.push('TOTAL_TICKET_MODERATEUR_DT;' + (${Number(e.montantTotalPatient)||0}).toFixed(3));
          csvLines.push('TOTAL_NET_RECLAME_CNAM_DT;' + (${Number(e.montantTotalCnam)||0}).toFixed(3));

          const blob = new Blob(["\uFEFF" + csvLines.join('\\r\\n')], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = '${i}.csv';
          a.click();
          URL.revokeObjectURL(url);
        }

        function exportTxt() {
          function toDigits(dateStr) {
            if (!dateStr) return '${r.replace(/-/g,``)}';
            var clean = String(dateStr).replace(/\\D/g, '');
            if (clean.length === 8) return clean;
            var parts = String(dateStr).split('-');
            if (parts.length === 3) {
              return parts[0].padStart(4, '20') + parts[1].padStart(2, '0') + parts[2].padStart(2, '0');
            }
            return '${r.replace(/-/g,``)}';
          }

          var docCnam = '${s}'.replace(/\\D/g, '').padEnd(12, ' ').slice(0, 12);
          var rawCreation = toDigits('${r}');
          var rawDebut = toDigits('${e.periodeDebut||r}');
          var rawFin = toDigits('${e.periodeFin||r}');

          var items = ${JSON.stringify(m)};
          var nbActes = items.length;
          var totalGlobal = ${Number(e.montantTotalGlobal)||0};
          var totalPatient = ${Number(e.montantTotalPatient)||0};
          var totalCnam = ${Number(e.montantTotalCnam)||0};

          var header = '4' +
            docCnam +
            rawCreation +
            rawDebut +
            rawFin +
            rawCreation +
            docCnam +
            String(nbActes).padStart(5, '0') +
            String(Math.round(totalGlobal * 1000)).padStart(10, '0') +
            String(Math.round(totalPatient * 1000)).padStart(10, '0') +
            String(Math.round(totalCnam * 1000)).padStart(10, '0');

          var detailLines = items.map(function(it, idx) {
            var rawCnam = String(it.cnamId || '').replace(/\\D/g, '');
            var matricule = rawCnam.slice(0, 10).padStart(10, '0');
            var cle = (rawCnam.length >= 12 ? rawCnam.slice(10, 12) : '00').padStart(2, '0');
            var cleanName = (it.patientName || 'PATIENT')
              .normalize('NFD')
              .replace(/[\\u0300-\\u036f]/g, '')
              .replace(/[^a-zA-Z0-9\\s]/g, ' ')
              .toUpperCase()
              .trim()
              .slice(0, 60)
              .padEnd(60, ' ');
            var birthDate = toDigits(it.birthDate || it.birthdate || '1980-01-01');
            var acteDate = toDigits(it.date || '${r}');
            var mttGlobal = Number(it.montantGlobal) || 30.0;
            var mttPatient = Number(it.partPatient) || 0.0;
            var mttCnam = Number(it.partCnam) || (mttGlobal - mttPatient);

            var apciDigits = '0000';
            if (it.apci) {
              var m = String(it.apci).match(/\\d+/);
              if (m) apciDigits = String(m[0]).padStart(4, '0');
            }

            return '2' +
              String(idx + 1).padStart(5, '0') +
              matricule +
              cle +
              '41' +
              '00' +
              cleanName +
              birthDate +
              docCnam +
              acteDate +
              String(Math.round(mttGlobal * 1000)).padStart(10, '0') +
              String(Math.round(mttGlobal * 1000)).padStart(10, '0') +
              String(Math.round(mttPatient * 1000)).padStart(10, '0') +
              String(Math.round(mttCnam * 1000)).padStart(10, '0') +
              apciDigits;
          });

          var fullTxt = [header].concat(detailLines).join('\\r\\n') + '\\r\\n';
          var yy = rawCreation.slice(2, 4);
          var mm = rawCreation.slice(4, 6);
          var dd = rawCreation.slice(6, 8);
          var fileName = 'medecins-' + yy + '-' + mm + '-' + dd + '.txt';

          var blob = new Blob([fullTxt], { type: 'text/plain;charset=windows-1256;' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
        }
      <\/script>
    </body>
    </html>
  `;t.document.open(),t.document.write(_),t.document.close()}function m(e){if(!e)return{content:``,fileName:`medecins.txt`};let t=typeof localStorage<`u`?JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`):{},n=String(e.medecinCnamId||t.cnamId||`010002763183`).replace(/\D/g,``).padEnd(12,` `).slice(0,12);function r(e,t=new Date){if(!e){let e=t instanceof Date?t:new Date;return`${e.getFullYear()}${String(e.getMonth()+1).padStart(2,`0`)}${String(e.getDate()).padStart(2,`0`)}`}let n=String(e).replace(/\D/g,``);if(n.length===8)return n;if(e.includes(`-`)){let t=e.split(`-`);if(t.length===3)return`${t[0].padStart(4,`20`)}${t[1].padStart(2,`0`)}${t[2].padStart(2,`0`)}`}let r=new Date(e);return isNaN(r.getTime())?`20261124`:`${r.getFullYear()}${String(r.getMonth()+1).padStart(2,`0`)}${String(r.getDate()).padStart(2,`0`)}`}let i=r(e.dateCreation||new Date),a=r(e.periodeDebut||e.dateCreation),o=r(e.periodeFin||e.dateCreation),s=i,c=Array.isArray(e.lignes)?e.lignes:[],l=c.length,u=Number(e.montantTotalGlobal)||c.reduce((e,t)=>e+(Number(t.montantGlobal)||0),0),d=Number(e.montantTotalPatient)||c.reduce((e,t)=>e+(Number(t.partPatient)||0),0),f=Number(e.montantTotalCnam)||c.reduce((e,t)=>e+(Number(t.partCnam)||0),0),p=[`4`,n,i,a,o,s,n,String(l).padStart(5,`0`),String(Math.round(u*1e3)).padStart(10,`0`),String(Math.round(d*1e3)).padStart(10,`0`),String(Math.round(f*1e3)).padStart(10,`0`)].join(``),m=c.map((e,t)=>{let a=String(e.cnamId||``).replace(/\D/g,``),o=a.slice(0,10).padStart(10,`0`),s=(a.length>=12?a.slice(10,12):`00`).padStart(2,`0`),c=(e.patientName||`PATIENT`).normalize(`NFD`).replace(/[\u0300-\u036f]/g,``).replace(/[^a-zA-Z0-9\s]/g,` `).toUpperCase().trim().slice(0,60).padEnd(60,` `),l=r(e.birthDate||e.birthdate,`19800101`),u=r(e.date,i),d=Number(e.montantGlobal)||30,f=Number(e.partPatient)||0,p=Number(e.partCnam)||d-f,m=`0000`;if(e.apci){let t=String(e.apci).match(/\d+/);t&&(m=String(t[0]).padStart(4,`0`))}return[`2`,String(t+1).padStart(5,`0`),o,s,`41`,`00`,c,l,n,u,String(Math.round(d*1e3)).padStart(10,`0`),String(Math.round(d*1e3)).padStart(10,`0`),String(Math.round(f*1e3)).padStart(10,`0`),String(Math.round(p*1e3)).padStart(10,`0`),m].join(``)});return{content:[p,...m].join(`\r
`)+`\r
`,fileName:`medecins-${i.slice(2,4)}-${i.slice(4,6)}-${i.slice(6,8)}.txt`,stats:{lignesCount:m.length,totalGlobal:u,totalCnam:f}}}function h(e){let{content:t,fileName:n}=m(e);if(!t)return;let r=new Blob([t],{type:`text/plain;charset=windows-1256;`}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=n,a.click(),URL.revokeObjectURL(i)}function g(e){if(!e)return;let t=e.dateCreation||new Date().toISOString().split(`T`)[0],n=e.numBordereau||`BORD-CNAM-${new Date().getFullYear()}-001`,r=Array.isArray(e.lignes)?e.lignes:[],i=[];i.push(`N_ORDRE;DATE_SOINS;NUM_CARNET_CNAM;NOM_PRENOM_PATIENT;QUALITE;CODE_APCI;CODE_ACTE;LIBELLE_ACTE;MONTANT_GLOBAL_DT;TICKET_MODERATEUR_DT;PART_CNAM_DT`),r.forEach((e,n)=>{let r=[n+1,e.date||t,e.cnamId||``,`"`+(e.patientName||``).replace(/"/g,`""`)+`"`,e.quality||`Assuré(e)`,e.apci||``,e.codeActe||`C`,`"`+(e.nomActe||``).replace(/"/g,`""`)+`"`,(e.montantGlobal||0).toFixed(3),(e.partPatient||0).toFixed(3),(e.partCnam||0).toFixed(3)].join(`;`);i.push(r)}),i.push(``),i.push(`TOTAL_ACTES;`+r.length),i.push(`MONTANT_TOTAL_GLOBAL_DT;`+(Number(e.montantTotalGlobal)||0).toFixed(3)),i.push(`TOTAL_TICKET_MODERATEUR_DT;`+(Number(e.montantTotalPatient)||0).toFixed(3)),i.push(`TOTAL_NET_RECLAME_CNAM_DT;`+(Number(e.montantTotalCnam)||0).toFixed(3));let a=new Blob([`﻿`+i.join(`\r
`)],{type:`text/csv;charset=utf-8;`}),o=URL.createObjectURL(a),s=document.createElement(`a`);s.href=o,s.download=`${n}.csv`,s.click(),URL.revokeObjectURL(o)}var _=n();function v({isMobile:e=!1,pendingInvoices:t=[],bordereauxList:n=[],onDataChanged:f=()=>{},onDeleteInvoice:m=()=>{}}){let[v,y]=(0,d.useState)(`archives`),[b,x]=(0,d.useState)(null),[S,C]=(0,d.useState)(()=>t.map(e=>e.id)),[w,T]=(0,d.useState)(``),[E,D]=(0,d.useState)(`TOUS`),[O,k]=(0,d.useState)(`TOUTES`),[A,j]=(0,d.useState)(`TOUS`);(0,d.useEffect)(()=>{C(t.map(e=>e.id))},[t]);let M=async()=>{let e=t.filter(e=>S.includes(e.id));if(e.length===0){alert(`Veuillez cocher au moins une consultation CNAM pour générer le bordereau.`);return}let i=new Date().getFullYear(),a=n.length+1,o=`BORD-CNAM-${i}-${String(a).padStart(3,`0`)}`,s=[];e.forEach(e=>{(e.actes||[]).forEach(t=>{s.push({factureId:e.id,date:e.date,patientName:e.patientName,cnamId:e.patientCnamId,quality:`Assuré(e)`,apci:e.patientApci||``,codeActe:t.code===`C_APCI`||t.code===`C_MO`?`C`:t.code,nomActe:t.nom,montantGlobal:t.montantGlobal,partPatient:t.partPatient,partCnam:t.partCnam})})});let c=s.reduce((e,t)=>e+(t.montantGlobal||0),0),l=s.reduce((e,t)=>e+(t.partPatient||0),0),u=s.reduce((e,t)=>e+(t.partCnam||0),0),d=e.map(e=>e.date).sort(),m=JSON.parse(localStorage.getItem(`docpocket_doctor_profile`)||`{}`),h=m.nom?`Dr. ${m.nom}`:`Dr. Hamed BEN KHALIFA`,g=m.cnamId||`010002763183`,_={numBordereau:o,dateCreation:new Date().toISOString().split(`T`)[0],periodeDebut:d[0]||new Date().toISOString().split(`T`)[0],periodeFin:d[d.length-1]||new Date().toISOString().split(`T`)[0],medecinNom:h,medecinCnamId:g,caisse:O,typeBordereau:A,facturesIds:S,lignes:s,totalFactures:e.length,totalActes:s.length,montantTotalGlobal:c,montantTotalPatient:l,montantTotalCnam:u,statut:`genere`,dateDepot:null,dateReglement:null,referenceVirement:``,observations:`Bordereau de ${e.length} dossier(s) généré automatiquement.`};try{await r(_),alert(`✓ Bordereau CNAM ${o} généré avec succès ! (${s.length} actes, Total CNAM: ${u.toFixed(3)} DT)`),p(_),f()}catch(e){alert(`Erreur lors de la création du bordereau : `+e.message)}},N=async e=>{window.confirm(`Êtes-vous certain de vouloir annuler ce bordereau ? Les consultations associées redeviendront en attente.`)&&(await a(e),f())},P=async e=>{let t=Array.from(e.target.files||[]);if(t.length===0)return;let a=0,o=0,s=new Set(n.map(e=>e.numBordereau));for(let e of t)try{let t=i(await e.text(),e.name);s.has(t.numBordereau)||(await r(t),s.add(t.numBordereau),a++)}catch(t){console.error(`Erreur import bordereau:`,e.name,t),o++}a>0?(alert(`✓ ${a} bordereau(x) CNAM importé(s) avec succès !`),await f()):alert(o>0?`⚠️ Erreur lors de la lecture de ${o} fichier(s). Vérifiez le format télétransmission CNAM.`:`ℹ️ Aucun nouveau bordereau importé (les fichiers sélectionnés existent déjà dans l'historique).`),e.target.value=``},F=n&&n.length>0?n:u||[],I=F.length,L=F.reduce((e,t)=>e+(t.totalFactures||t.lignes?.length||0),0),R=F.reduce((e,t)=>e+(Number(t.montantTotalCnam)||0),0),z=t.length,B=F.filter(e=>{if(E!==`TOUS`&&(e.dateCreation||``).slice(0,4)!==E)return!1;if(w.trim()){let t=w.toLowerCase(),n=(e.numBordereau||``).toLowerCase().includes(t),r=(e.dateCreation||``).includes(t),i=(e.observations||``).toLowerCase().includes(t),a=(e.lignes||[]).some(e=>(e.patientName||``).toLowerCase().includes(t)||(e.cnamId||``).includes(t));if(!n&&!r&&!i&&!a)return!1}return!0});return(0,_.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:e?`14px`:`20px`,maxWidth:`100%`,overflowX:`hidden`},children:[(0,_.jsx)(c,{alerts:l(F),onBordereauDelivered:()=>f(),onViewBordereau:e=>x(e)}),(0,_.jsxs)(`div`,{style:{display:`grid`,gridTemplateColumns:e?`repeat(2, 1fr)`:`repeat(auto-fit, minmax(220px, 1fr))`,gap:e?`10px`:`14px`},children:[(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`12px 14px`:`16px 20px`,borderRadius:`12px`,border:`1px solid rgba(56, 189, 248, 0.25)`,display:`flex`,alignItems:`center`,gap:e?`10px`:`14px`},children:[(0,_.jsx)(`div`,{style:{fontSize:e?`1.5rem`:`2rem`,background:`rgba(56, 189, 248, 0.1)`,padding:e?`6px`:`10px`,borderRadius:`10px`},children:`📁`}),(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`div`,{style:{fontSize:e?`0.72rem`:`0.8rem`,color:`#94a3b8`,textTransform:`uppercase`,letterSpacing:`0.5px`},children:`Bordereaux`}),(0,_.jsx)(`div`,{style:{fontSize:e?`1.2rem`:`1.45rem`,fontWeight:800,color:`#38bdf8`},children:I}),(0,_.jsx)(`div`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:`2021 – 2026`})]})]}),(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`12px 14px`:`16px 20px`,borderRadius:`12px`,border:`1px solid rgba(16, 185, 129, 0.25)`,display:`flex`,alignItems:`center`,gap:e?`10px`:`14px`},children:[(0,_.jsx)(`div`,{style:{fontSize:e?`1.5rem`:`2rem`,background:`rgba(16, 185, 129, 0.1)`,padding:e?`6px`:`10px`,borderRadius:`10px`},children:`👥`}),(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`div`,{style:{fontSize:e?`0.72rem`:`0.8rem`,color:`#94a3b8`,textTransform:`uppercase`,letterSpacing:`0.5px`},children:`Actes Caisse`}),(0,_.jsx)(`div`,{style:{fontSize:e?`1.2rem`:`1.45rem`,fontWeight:800,color:`#10b981`},children:L}),(0,_.jsx)(`div`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:`Télétransmis`})]})]}),(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`12px 14px`:`16px 20px`,borderRadius:`12px`,border:`1px solid rgba(139, 92, 246, 0.25)`,display:`flex`,alignItems:`center`,gap:e?`10px`:`14px`},children:[(0,_.jsx)(`div`,{style:{fontSize:e?`1.5rem`:`2rem`,background:`rgba(139, 92, 246, 0.1)`,padding:e?`6px`:`10px`,borderRadius:`10px`},children:`💰`}),(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`div`,{style:{fontSize:e?`0.72rem`:`0.8rem`,color:`#94a3b8`,textTransform:`uppercase`,letterSpacing:`0.5px`},children:`Total CNAM`}),(0,_.jsxs)(`div`,{style:{fontSize:e?`1.2rem`:`1.45rem`,fontWeight:800,color:`#a78bfa`},children:[R.toFixed(3),` `,(0,_.jsx)(`span`,{style:{fontSize:`0.75rem`},children:`DT`})]}),(0,_.jsx)(`div`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:`Créances perçues`})]})]}),(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`12px 14px`:`16px 20px`,borderRadius:`12px`,border:z>0?`1px solid #d97706`:`1px solid rgba(255, 255, 255, 0.08)`,display:`flex`,alignItems:`center`,gap:e?`10px`:`14px`},children:[(0,_.jsx)(`div`,{style:{fontSize:e?`1.5rem`:`2rem`,background:z>0?`rgba(217, 119, 6, 0.15)`:`rgba(255, 255, 255, 0.05)`,padding:e?`6px`:`10px`,borderRadius:`10px`},children:`⏳`}),(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`div`,{style:{fontSize:e?`0.72rem`:`0.8rem`,color:`#94a3b8`,textTransform:`uppercase`,letterSpacing:`0.5px`},children:`En Attente`}),(0,_.jsx)(`div`,{style:{fontSize:e?`1.2rem`:`1.45rem`,fontWeight:800,color:z>0?`#f59e0b`:`#94a3b8`},children:z}),(0,_.jsx)(`div`,{style:{fontSize:`0.7rem`,color:`#64748b`},children:`Prochain bordereau`})]})]})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`8px`,borderBottom:`1px solid #334155`,paddingBottom:`8px`,width:`100%`},children:[(0,_.jsxs)(`button`,{type:`button`,onClick:()=>y(`archives`),style:{flex:e?1:`none`,padding:e?`8px 10px`:`9px 18px`,borderRadius:`8px`,border:`none`,background:v===`archives`?`#0284c7`:`rgba(255, 255, 255, 0.05)`,color:v===`archives`?`#fff`:`#94a3b8`,fontWeight:v===`archives`?700:500,fontSize:e?`0.8rem`:`0.9rem`,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`6px`,transition:`all 0.2s`},children:[(0,_.jsx)(`span`,{children:`🗄️`}),` Archives (`,I,`)`]}),(0,_.jsxs)(`button`,{type:`button`,onClick:()=>y(`nouveau`),style:{flex:e?1:`none`,padding:e?`8px 10px`:`9px 18px`,borderRadius:`8px`,border:`none`,background:v===`nouveau`?`#059669`:`rgba(255, 255, 255, 0.05)`,color:v===`nouveau`?`#fff`:`#94a3b8`,fontWeight:v===`nouveau`?700:500,fontSize:e?`0.8rem`:`0.9rem`,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`6px`,transition:`all 0.2s`},children:[(0,_.jsx)(`span`,{children:`➕`}),` Nouveau`,z>0&&(0,_.jsx)(`span`,{style:{background:`#f59e0b`,color:`#000`,fontWeight:800,fontSize:`0.7rem`,padding:`1px 5px`,borderRadius:`8px`},children:z})]})]}),v===`archives`&&(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`14px`:`20px`,borderRadius:`12px`,border:`1px solid rgba(255, 255, 255, 0.08)`},children:[(0,_.jsx)(`input`,{id:`cnam-archive-txt-input`,type:`file`,accept:`.txt`,multiple:!0,style:{display:`none`},onChange:P}),(0,_.jsxs)(`div`,{style:{display:`flex`,flexWrap:`wrap`,justifyContent:`space-between`,alignItems:`center`,gap:`10px`,marginBottom:`16px`,background:`#0f172a`,padding:e?`10px`:`12px 16px`,borderRadius:`10px`},children:[(0,_.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`8px`,width:e?`100%`:`auto`},children:[(0,_.jsx)(`span`,{style:{fontSize:`0.8rem`,color:`#94a3b8`},children:`Année :`}),(0,_.jsxs)(`select`,{value:E,onChange:e=>D(e.target.value),style:{flex:e?1:`none`,padding:`8px 12px`,borderRadius:`6px`,background:`#1e293b`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.85rem`,fontWeight:600},children:[(0,_.jsxs)(`option`,{value:`TOUS`,children:[`Toutes les années (`,I,`)`]}),(0,_.jsx)(`option`,{value:`2026`,children:`Année 2026`}),(0,_.jsx)(`option`,{value:`2025`,children:`Année 2025`}),(0,_.jsx)(`option`,{value:`2024`,children:`Année 2024`}),(0,_.jsx)(`option`,{value:`2023`,children:`Année 2023`}),(0,_.jsx)(`option`,{value:`2022`,children:`Année 2022`}),(0,_.jsx)(`option`,{value:`2021`,children:`Année 2021`})]})]}),(0,_.jsx)(`div`,{style:{flex:`1`,minWidth:e?`100%`:`220px`,maxWidth:e?`100%`:`380px`},children:(0,_.jsx)(`input`,{type:`text`,placeholder:`🔍 Rechercher N°, patient, date...`,value:w,onChange:e=>T(e.target.value),style:{width:`100%`,padding:`8px 12px`,borderRadius:`6px`,background:`#1e293b`,border:`1px solid #334155`,color:`#fff`,fontSize:`0.85rem`}})}),(0,_.jsxs)(`button`,{type:`button`,onClick:()=>document.getElementById(`cnam-archive-txt-input`)?.click(),style:{width:e?`100%`:`auto`,padding:`8px 14px`,borderRadius:`6px`,background:`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`,border:`none`,color:`#fff`,fontSize:`0.85rem`,fontWeight:600,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`6px`,boxShadow:`0 2px 8px rgba(2, 132, 199, 0.3)`},title:`Importer un fichier de télétransmission CNAM (.txt)`,children:[(0,_.jsx)(`span`,{children:`📥`}),` Importer fichier .txt`]})]}),B.length===0?(0,_.jsx)(`div`,{style:{textAlign:`center`,padding:`30px 20px`,color:`#94a3b8`,background:`#0f172a`,borderRadius:`8px`,fontSize:`0.85rem`},children:`Aucun bordereau ne correspond aux critères de recherche.`}):e?(0,_.jsx)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`10px`},children:B.map((t,n)=>{let r=t.totalFactures||t.lignes?.length||0,i=(Number(t.montantTotalCnam)||0).toFixed(3),a=t.statut===`regle`,c=t.statut===`depose`||t.livreCnam===!0,l=o(t);return(0,_.jsxs)(`div`,{style:{background:`#0f172a`,padding:`12px`,borderRadius:`10px`,border:l.isAlertActive?`1.5px solid ${l.colorTheme.border}`:`1px solid #334155`,display:`flex`,flexDirection:`column`,gap:`8px`,boxShadow:l.isAlertActive?l.colorTheme.glow:`none`},children:[(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`},children:[(0,_.jsxs)(`span`,{onClick:()=>x(t),style:{color:`#38bdf8`,cursor:`pointer`,fontWeight:800,fontFamily:`monospace`,fontSize:`0.92rem`},children:[`🏛️ `,t.numBordereau]}),a?(0,_.jsx)(`span`,{style:{background:`rgba(22, 163, 74, 0.2)`,color:`#4ade80`,border:`1px solid #16a34a`,padding:`2px 8px`,borderRadius:`6px`,fontSize:`0.72rem`,fontWeight:700},children:`✓ Réglé`}):c?(0,_.jsx)(`span`,{style:{background:`rgba(2, 132, 199, 0.2)`,color:`#38bdf8`,border:`1px solid #0284c7`,padding:`2px 8px`,borderRadius:`6px`,fontSize:`0.72rem`,fontWeight:600},children:`✓ Déposé CNAM`}):l.isAlertActive?(0,_.jsxs)(`span`,{style:{background:l.colorTheme.badgeBg,color:l.colorTheme.badgeText,border:`1px solid ${l.colorTheme.border}`,padding:`2px 8px`,borderRadius:`6px`,fontSize:`0.72rem`,fontWeight:900},children:[l.colorTheme.icon,` `,l.badgeLabel]}):(0,_.jsx)(`span`,{style:{background:`rgba(202, 138, 4, 0.2)`,color:`#facc15`,border:`1px solid #ca8a04`,padding:`2px 8px`,borderRadius:`6px`,fontSize:`0.72rem`,fontWeight:600},children:`En attente`})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,fontSize:`0.78rem`,color:`#94a3b8`},children:[(0,_.jsxs)(`div`,{children:[(0,_.jsxs)(`span`,{children:[`Du `,t.periodeDebut,` au `,t.periodeFin]}),(0,_.jsxs)(`div`,{style:{fontSize:`0.72rem`,color:`#64748b`},children:[`Établi le `,t.dateCreation]})]}),(0,_.jsxs)(`span`,{style:{background:`rgba(56, 189, 248, 0.12)`,color:`#38bdf8`,padding:`2px 8px`,borderRadius:`6px`,fontWeight:700},children:[r,` dossier`,r>1?`s`:``]})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,paddingTop:`6px`,borderTop:`1px solid rgba(255,255,255,0.06)`},children:[(0,_.jsx)(`span`,{style:{fontSize:`0.8rem`,color:`#94a3b8`},children:`Total CNAM :`}),(0,_.jsxs)(`strong`,{style:{fontSize:`1.15rem`,color:`#4ade80`,fontWeight:900},children:[i,` DT`]})]}),(0,_.jsxs)(`div`,{style:{display:`grid`,gridTemplateColumns:e?`1fr 1fr`:t.id?`1fr 1fr 1fr 38px`:`1fr 1fr 1fr`,gap:`6px`,marginTop:`6px`},children:[(0,_.jsx)(`button`,{type:`button`,onClick:()=>x(t),style:{padding:`6px 8px`,borderRadius:`6px`,background:`#334155`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.75rem`,fontWeight:600},children:`👁️ Détail`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>p(t),style:{padding:`6px 8px`,borderRadius:`6px`,background:`#0284c7`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.75rem`,fontWeight:600},children:`🖨️ PDF`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>g(t),style:{padding:`6px 8px`,borderRadius:`6px`,background:`#059669`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.75rem`,fontWeight:600},children:`📊 CSV`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>h(t),title:`Télécharger le fichier medecins-AA-MM-JJ.txt pour clé USB (CNAM)`,style:{padding:`6px 8px`,borderRadius:`6px`,background:`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.75rem`,fontWeight:600},children:`💾 Clé USB (TXT)`}),!c&&!a&&(0,_.jsx)(`button`,{type:`button`,onClick:async()=>{window.confirm(`Confirmez-vous que le bordereau ${t.numBordereau} a été livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)&&(await s(t),f())},style:{padding:`6px 8px`,borderRadius:`6px`,background:`#16a34a`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.75rem`,fontWeight:800,gridColumn:e?`span 2`:`auto`},title:`Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)`,children:`🚚 Livré CNAM & Archiver`}),t.id&&(0,_.jsx)(`button`,{type:`button`,onClick:()=>N(t.id),style:{background:`rgba(239, 68, 68, 0.15)`,border:`1px solid rgba(239, 68, 68, 0.3)`,color:`#ef4444`,borderRadius:`6px`,cursor:`pointer`,padding:`6px`,fontSize:`0.85rem`},title:`Supprimer ce bordereau`,children:`🗑️`})]})]},t.id||t.numBordereau||n)})}):(0,_.jsx)(`div`,{style:{overflowX:`auto`},children:(0,_.jsxs)(`table`,{style:{width:`100%`,borderCollapse:`collapse`,fontSize:`0.85rem`},children:[(0,_.jsx)(`thead`,{children:(0,_.jsxs)(`tr`,{style:{borderBottom:`2px solid #334155`,color:`#94a3b8`,textAlign:`left`,background:`#0f172a`},children:[(0,_.jsx)(`th`,{style:{padding:`12px 14px`},children:`N° Bordereau`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`},children:`Date Établissement`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`},children:`Période Couverte`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`,textAlign:`center`},children:`Actes`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`,textAlign:`right`},children:`Montant Net CNAM`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`,textAlign:`center`},children:`Statut`}),(0,_.jsx)(`th`,{style:{padding:`12px 14px`,textAlign:`center`},children:`Actions`})]})}),(0,_.jsx)(`tbody`,{children:B.map((e,t)=>{let n=e.totalFactures||e.lignes?.length||0,r=(Number(e.montantTotalCnam)||0).toFixed(3),i=e.statut===`regle`,a=e.statut===`depose`||e.livreCnam===!0,c=o(e);return(0,_.jsxs)(`tr`,{style:{borderBottom:`1px solid rgba(255, 255, 255, 0.05)`,background:t%2==0?`rgba(255, 255, 255, 0.015)`:`transparent`},children:[(0,_.jsx)(`td`,{style:{padding:`12px 14px`,fontWeight:700},children:(0,_.jsx)(`span`,{onClick:()=>x(e),style:{color:`#38bdf8`,cursor:`pointer`,textDecoration:`underline`,fontFamily:`monospace`,fontSize:`0.9rem`},title:`Cliquer pour afficher la liste des patients`,children:e.numBordereau})}),(0,_.jsx)(`td`,{style:{padding:`12px 14px`,color:`#e2e8f0`,whiteSpace:`nowrap`},children:e.dateCreation}),(0,_.jsxs)(`td`,{style:{padding:`12px 14px`,color:`#94a3b8`,fontSize:`0.8rem`,whiteSpace:`nowrap`},children:[`Du `,e.periodeDebut,` au `,e.periodeFin]}),(0,_.jsx)(`td`,{style:{padding:`12px 14px`,textAlign:`center`},children:(0,_.jsxs)(`span`,{style:{background:`rgba(56, 189, 248, 0.12)`,color:`#38bdf8`,padding:`3px 8px`,borderRadius:`6px`,fontWeight:700,fontSize:`0.8rem`},children:[n,` dossier`,n>1?`s`:``]})}),(0,_.jsxs)(`td`,{style:{padding:`12px 14px`,textAlign:`right`,fontWeight:900,color:`#4ade80`,fontSize:`0.95rem`,whiteSpace:`nowrap`},children:[r,` DT`]}),(0,_.jsx)(`td`,{style:{padding:`12px 14px`,textAlign:`center`},children:i?(0,_.jsx)(`span`,{style:{background:`rgba(22, 163, 74, 0.2)`,color:`#4ade80`,border:`1px solid #16a34a`,padding:`3px 9px`,borderRadius:`6px`,fontSize:`0.75rem`,fontWeight:700},children:`✓ Réglé`}):a?(0,_.jsx)(`span`,{style:{background:`rgba(2, 132, 199, 0.2)`,color:`#38bdf8`,border:`1px solid #0284c7`,padding:`3px 9px`,borderRadius:`6px`,fontSize:`0.75rem`,fontWeight:600},children:`✓ Déposé CNAM`}):c.isAlertActive?(0,_.jsxs)(`span`,{style:{background:c.colorTheme.badgeBg,color:c.colorTheme.badgeText,border:`1px solid ${c.colorTheme.border}`,padding:`3px 9px`,borderRadius:`6px`,fontSize:`0.75rem`,fontWeight:900,boxShadow:c.colorTheme.glow},children:[c.colorTheme.icon,` `,c.badgeLabel]}):(0,_.jsx)(`span`,{style:{background:`rgba(202, 138, 4, 0.2)`,color:`#facc15`,border:`1px solid #ca8a04`,padding:`3px 9px`,borderRadius:`6px`,fontSize:`0.75rem`,fontWeight:600},children:`En attente`})}),(0,_.jsx)(`td`,{style:{padding:`12px 14px`,textAlign:`center`},children:(0,_.jsxs)(`div`,{style:{display:`inline-flex`,alignItems:`center`,gap:`6px`},children:[(0,_.jsx)(`button`,{type:`button`,onClick:()=>x(e),style:{padding:`5px 10px`,borderRadius:`6px`,background:`#334155`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.78rem`,fontWeight:600},title:`Voir le détail des patients de ce bordereau`,children:`👁️ Détail`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>p(e),style:{padding:`5px 10px`,borderRadius:`6px`,background:`#0284c7`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.78rem`,fontWeight:600},title:`Imprimer le bordereau officiel A4 format CNAM`,children:`🖨️ PDF`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>g(e),style:{padding:`5px 10px`,borderRadius:`6px`,background:`#059669`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.78rem`,fontWeight:600},title:`Exporter au format Excel / CSV`,children:`📊 CSV`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>h(e),style:{padding:`5px 10px`,borderRadius:`6px`,background:`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.78rem`,fontWeight:600},title:`Télécharger le fichier officiel medecins-AA-MM-JJ.txt pour clé USB (CNAM)`,children:`💾 Clé USB (TXT)`}),!a&&!i&&(0,_.jsxs)(`button`,{type:`button`,onClick:async()=>{window.confirm(`Confirmez-vous que le bordereau ${e.numBordereau} a été physiquement livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)&&(await s(e),f())},style:{padding:`5px 10px`,borderRadius:`6px`,background:`#16a34a`,border:`none`,color:`#fff`,cursor:`pointer`,fontSize:`0.78rem`,fontWeight:800,display:`inline-flex`,alignItems:`center`,gap:`4px`},title:`Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)`,children:[(0,_.jsx)(`span`,{children:`🚚`}),` Livré CNAM`]}),e.id&&(0,_.jsx)(`button`,{type:`button`,onClick:()=>N(e.id),style:{background:`transparent`,border:`none`,color:`#ef4444`,cursor:`pointer`,padding:`4px`,fontSize:`0.85rem`},title:`Supprimer ce bordereau`,children:`🗑️`})]})})]},e.id||e.numBordereau||t)})})]})})]}),v===`nouveau`&&(0,_.jsxs)(`div`,{style:{background:`#1e293b`,padding:e?`14px`:`20px`,borderRadius:`12px`,border:`1.5px solid rgba(56, 189, 248, 0.3)`},children:[(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:e?`stretch`:`center`,flexDirection:e?`column`:`row`,gap:`12px`,marginBottom:`16px`},children:[(0,_.jsxs)(`div`,{children:[(0,_.jsxs)(`h3`,{style:{margin:0,fontSize:e?`1rem`:`1.15rem`,color:`#38bdf8`,display:`flex`,alignItems:`center`,gap:`8px`},children:[(0,_.jsx)(`span`,{children:`📑`}),` Créances CNAM en Attente (`,t.length,`)`]}),(0,_.jsx)(`div`,{style:{fontSize:`0.8rem`,color:`#94a3b8`,marginTop:`2px`},children:`Sélectionnez les consultations à regrouper sur le prochain bordereau officiel.`})]}),t.length>0&&(0,_.jsxs)(`button`,{type:`button`,onClick:M,style:{padding:e?`12px 16px`:`11px 22px`,borderRadius:`8px`,background:`linear-gradient(135deg, #059669 0%, #047857 100%)`,border:`none`,color:`#fff`,fontWeight:700,fontSize:`0.92rem`,cursor:`pointer`,boxShadow:`0 4px 14px rgba(5, 150, 105, 0.35)`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`8px`,width:e?`100%`:`auto`},children:[(0,_.jsx)(`span`,{children:`📄`}),` Générer Bordereau (`,S.length,`)`]})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,flexWrap:`wrap`,gap:`10px`,alignItems:`center`,marginBottom:`14px`,background:`#0f172a`,padding:e?`10px`:`10px 14px`,borderRadius:`8px`},children:[(0,_.jsxs)(`div`,{style:{flex:e?`1 1 45%`:`none`},children:[(0,_.jsx)(`label`,{style:{fontSize:`0.75rem`,color:`#94a3b8`,marginRight:`6px`},children:`Caisse :`}),(0,_.jsxs)(`select`,{value:O,onChange:e=>k(e.target.value),style:{background:`#1e293b`,border:`1px solid #334155`,color:`#fff`,padding:`6px 10px`,borderRadius:`6px`,fontSize:`0.82rem`,width:e?`100%`:`auto`},children:[(0,_.jsx)(`option`,{value:`TOUTES`,children:`Toutes (CNSS & CNRPS)`}),(0,_.jsx)(`option`,{value:`CNSS`,children:`CNSS uniquement`}),(0,_.jsx)(`option`,{value:`CNRPS`,children:`CNRPS uniquement`})]})]}),(0,_.jsxs)(`div`,{style:{flex:e?`1 1 45%`:`none`},children:[(0,_.jsx)(`label`,{style:{fontSize:`0.75rem`,color:`#94a3b8`,marginRight:`6px`},children:`Régime :`}),(0,_.jsxs)(`select`,{value:A,onChange:e=>j(e.target.value),style:{background:`#1e293b`,border:`1px solid #334155`,color:`#fff`,padding:`6px 10px`,borderRadius:`6px`,fontSize:`0.82rem`,width:e?`100%`:`auto`},children:[(0,_.jsx)(`option`,{value:`TOUS`,children:`Tous (MO & APCI)`}),(0,_.jsx)(`option`,{value:`MO`,children:`Maladie Ordinaire (MO)`}),(0,_.jsx)(`option`,{value:`APCI`,children:`APCI 100%`})]})]}),(0,_.jsxs)(`div`,{style:{marginLeft:e?0:`auto`,display:`flex`,gap:`8px`,width:e?`100%`:`auto`},children:[(0,_.jsx)(`button`,{type:`button`,onClick:()=>C(t.map(e=>e.id)),style:{flex:e?1:`none`,padding:`6px 12px`,background:`#334155`,border:`none`,color:`#fff`,borderRadius:`6px`,fontSize:`0.75rem`,cursor:`pointer`},children:`Tout cocher`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>C([]),style:{flex:e?1:`none`,padding:`6px 12px`,background:`#334155`,border:`none`,color:`#fff`,borderRadius:`6px`,fontSize:`0.75rem`,cursor:`pointer`},children:`Tout décocher`})]})]}),t.length===0?(0,_.jsxs)(`div`,{style:{textAlign:`center`,padding:`30px 15px`,color:`#94a3b8`,background:`#0f172a`,borderRadius:`8px`,fontSize:`0.85rem`},children:[(0,_.jsx)(`div`,{style:{fontSize:`1.15rem`,color:`#4ade80`,marginBottom:`6px`},children:`✓ Toutes les créances CNAM sont à jour !`}),(0,_.jsx)(`div`,{style:{fontSize:`0.8rem`,color:`#94a3b8`},children:`Aucune nouvelle consultation conventionnée en attente.`})]}):e?(0,_.jsx)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`8px`},children:t.filter(e=>!(O!==`TOUTES`&&e.patientCaisse!==O||A===`MO`&&e.modeReglement!==`cnam_mo`||A===`APCI`&&e.modeReglement!==`cnam_apci`)).map(e=>{let t=S.includes(e.id);return(0,_.jsxs)(`div`,{onClick:()=>{C(t?S.filter(t=>t!==e.id):[...S,e.id])},style:{background:t?`rgba(56, 189, 248, 0.1)`:`#0f172a`,border:t?`1.5px solid #38bdf8`:`1px solid #334155`,borderRadius:`8px`,padding:`10px 12px`,cursor:`pointer`,display:`flex`,flexDirection:`column`,gap:`6px`},children:[(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`},children:[(0,_.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`8px`},children:[(0,_.jsx)(`input`,{type:`checkbox`,checked:t,onChange:()=>{},style:{width:`18px`,height:`18px`,accentColor:`#0284c7`}}),(0,_.jsx)(`span`,{style:{fontWeight:700,color:`#f8fafc`,fontSize:`0.9rem`},children:e.patientName})]}),(0,_.jsx)(`span`,{style:{fontSize:`0.72rem`,color:`#64748b`},children:e.date})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,fontSize:`0.78rem`},children:[(0,_.jsxs)(`span`,{style:{color:`#38bdf8`,fontFamily:`monospace`},children:[`CNAM: `,e.patientCnamId||`-`]}),(0,_.jsx)(`span`,{style:{background:e.modeReglement===`cnam_apci`?`#d97706`:`#059669`,color:`#fff`,padding:`1px 6px`,borderRadius:`4px`,fontSize:`0.7rem`,fontWeight:600},children:e.modeReglement===`cnam_apci`?`★ APCI`:`🏛️ MO`})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,fontSize:`0.8rem`,paddingTop:`4px`,borderTop:`1px solid rgba(255, 255, 255, 0.05)`},children:[(0,_.jsxs)(`span`,{style:{color:`#94a3b8`},children:[`Total: `,(e.totalGlobal||0).toFixed(3)]}),(0,_.jsxs)(`span`,{style:{color:`#4ade80`},children:[`TM: `,(e.partPatient||0).toFixed(3)]}),(0,_.jsxs)(`span`,{style:{color:`#38bdf8`,fontWeight:800},children:[`CNAM: `,(e.partCnam||0).toFixed(3),` DT`]})]})]},e.id)})}):(0,_.jsx)(`div`,{style:{overflowX:`auto`},children:(0,_.jsxs)(`table`,{style:{width:`100%`,borderCollapse:`collapse`,fontSize:`0.85rem`},children:[(0,_.jsx)(`thead`,{children:(0,_.jsxs)(`tr`,{style:{borderBottom:`1px solid #334155`,color:`#94a3b8`,textAlign:`left`},children:[(0,_.jsx)(`th`,{style:{width:`40px`,padding:`8px 10px`,textAlign:`center`}}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Date`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Patient`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`N° Carnet CNAM`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Régime`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`},children:`Total`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#4ade80`},children:`TM Payé`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#38bdf8`},children:`Part CNAM`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`center`,width:`60px`},children:`Action`})]})}),(0,_.jsx)(`tbody`,{children:t.filter(e=>!(O!==`TOUTES`&&e.patientCaisse!==O||A===`MO`&&e.modeReglement!==`cnam_mo`||A===`APCI`&&e.modeReglement!==`cnam_apci`)).map(e=>{let t=S.includes(e.id);return(0,_.jsxs)(`tr`,{style:{borderBottom:`1px solid rgba(255, 255, 255, 0.05)`,background:t?`rgba(56, 189, 248, 0.08)`:`transparent`},children:[(0,_.jsx)(`td`,{style:{padding:`10px`,textAlign:`center`},children:(0,_.jsx)(`input`,{type:`checkbox`,checked:t,onChange:t=>{t.target.checked?C([...S,e.id]):C(S.filter(t=>t!==e.id))}})}),(0,_.jsx)(`td`,{style:{padding:`10px`,whiteSpace:`nowrap`},children:e.date}),(0,_.jsx)(`td`,{style:{padding:`10px`,fontWeight:600,color:`#f8fafc`},children:e.patientName}),(0,_.jsx)(`td`,{style:{padding:`10px`,fontFamily:`monospace`,color:`#38bdf8`},children:e.patientCnamId||`-`}),(0,_.jsx)(`td`,{style:{padding:`10px`},children:e.modeReglement===`cnam_apci`?(0,_.jsxs)(`span`,{style:{background:`#d97706`,color:`#fff`,padding:`2px 8px`,borderRadius:`4px`,fontSize:`0.75rem`,fontWeight:700},children:[`★ APCI `,e.patientApci||``]}):(0,_.jsx)(`span`,{style:{background:`#059669`,color:`#fff`,padding:`2px 8px`,borderRadius:`4px`,fontSize:`0.75rem`,fontWeight:600},children:`🏛️ CNAM MO`})}),(0,_.jsx)(`td`,{style:{padding:`10px`,textAlign:`right`},children:(e.totalGlobal||0).toFixed(3)}),(0,_.jsx)(`td`,{style:{padding:`10px`,textAlign:`right`,color:`#4ade80`},children:(e.partPatient||0).toFixed(3)}),(0,_.jsxs)(`td`,{style:{padding:`10px`,textAlign:`right`,color:`#38bdf8`,fontWeight:800},children:[(e.partCnam||0).toFixed(3),` DT`]}),(0,_.jsx)(`td`,{style:{padding:`10px`,textAlign:`center`},children:(0,_.jsx)(`button`,{type:`button`,onClick:()=>m(e),style:{background:`rgba(239, 68, 68, 0.12)`,border:`1px solid rgba(239, 68, 68, 0.3)`,color:`#f87171`,cursor:`pointer`,padding:`4px 8px`,borderRadius:`6px`,fontSize:`0.8rem`},title:`Supprimer ce paiement`,children:`🗑️`})})]},e.id)})})]})})]}),b&&(0,_.jsx)(`div`,{style:{position:`fixed`,top:0,left:0,right:0,bottom:0,zIndex:9999,background:`rgba(0, 0, 0, 0.75)`,backdropFilter:`blur(4px)`,display:`flex`,alignItems:`center`,justifyContent:`center`,padding:`20px`},onClick:()=>x(null),children:(0,_.jsxs)(`div`,{style:{background:`#1e293b`,borderRadius:`14px`,border:`1.5px solid #38bdf8`,maxWidth:`900px`,width:`100%`,maxHeight:`90vh`,display:`flex`,flexDirection:`column`,boxShadow:`0 20px 40px rgba(0,0,0,0.6)`,overflow:`hidden`},onClick:e=>e.stopPropagation(),children:[(0,_.jsxs)(`div`,{style:{padding:`16px 20px`,background:`#0f172a`,borderBottom:`1px solid #334155`,display:`flex`,justifyContent:`space-between`,alignItems:`center`},children:[(0,_.jsxs)(`div`,{children:[(0,_.jsxs)(`div`,{style:{fontSize:`1.15rem`,fontWeight:800,color:`#38bdf8`,display:`flex`,alignItems:`center`,gap:`8px`},children:[(0,_.jsx)(`span`,{children:`🏛️`}),` Bordereau CNAM `,b.numBordereau]}),(0,_.jsxs)(`div`,{style:{fontSize:`0.8rem`,color:`#94a3b8`,marginTop:`2px`},children:[`Date : `,(0,_.jsx)(`strong`,{children:b.dateCreation}),` • Période : `,(0,_.jsxs)(`strong`,{children:[`Du `,b.periodeDebut,` au `,b.periodeFin]})]})]}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>x(null),style:{background:`transparent`,border:`none`,color:`#94a3b8`,fontSize:`1.3rem`,cursor:`pointer`,padding:`4px 8px`},children:`✖`})]}),(0,_.jsxs)(`div`,{style:{padding:`12px 20px`,background:`rgba(56, 189, 248, 0.05)`,borderBottom:`1px solid rgba(255, 255, 255, 0.05)`,display:`flex`,justifyContent:`space-between`,alignItems:`center`,flexWrap:`wrap`,gap:`10px`},children:[(0,_.jsxs)(`div`,{style:{fontSize:`0.85rem`,color:`#cbd5e1`},children:[`Nombre de patients : `,(0,_.jsx)(`strong`,{style:{color:`#fff`},children:b.lignes?.length||b.totalFactures||0})]}),(0,_.jsxs)(`div`,{style:{fontSize:`0.85rem`,color:`#cbd5e1`},children:[`Montant Total CNAM : `,(0,_.jsxs)(`strong`,{style:{color:`#4ade80`,fontSize:`1.05rem`},children:[(Number(b.montantTotalCnam)||0).toFixed(3),` DT`]})]}),(0,_.jsxs)(`div`,{style:{display:`flex`,gap:`8px`},children:[(0,_.jsx)(`button`,{type:`button`,onClick:()=>p(b),style:{padding:`6px 12px`,borderRadius:`6px`,background:`#0284c7`,border:`none`,color:`#fff`,fontSize:`0.8rem`,fontWeight:600,cursor:`pointer`},children:`🖨️ Imprimer PDF Officiel`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>g(b),style:{padding:`6px 12px`,borderRadius:`6px`,background:`#059669`,border:`none`,color:`#fff`,fontSize:`0.8rem`,fontWeight:600,cursor:`pointer`},children:`📊 Exporter CSV`}),(0,_.jsx)(`button`,{type:`button`,onClick:()=>h(b),title:`Télécharger le fichier medecins-AA-MM-JJ.txt pour clé USB (CNAM)`,style:{padding:`6px 12px`,borderRadius:`6px`,background:`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`,border:`none`,color:`#fff`,fontSize:`0.8rem`,fontWeight:600,cursor:`pointer`},children:`💾 Clé USB (TXT)`}),!b.livreCnam&&b.statut!==`depose`&&b.statut!==`regle`?(0,_.jsxs)(`button`,{type:`button`,onClick:async()=>{if(window.confirm(`Confirmez-vous que le bordereau ${b.numBordereau} a été physiquement livré à la CNAM ? Il sera archivé et l'alerte d'échéance des 2 mois sera désactivée.`)){let e=await s(b);x(e),f()}},style:{padding:`6px 14px`,borderRadius:`6px`,background:`#16a34a`,border:`none`,color:`#fff`,fontSize:`0.8rem`,fontWeight:800,cursor:`pointer`,display:`inline-flex`,alignItems:`center`,gap:`6px`},title:`Marquer comme livré à la CNAM et archiver (désactive la notification d'échéance des 2 mois)`,children:[(0,_.jsx)(`span`,{children:`🚚`}),` Bordereau livré à la CNAM & Archiver`]}):(0,_.jsxs)(`span`,{style:{background:`rgba(34, 197, 94, 0.15)`,color:`#4ade80`,border:`1px solid rgba(34, 197, 94, 0.3)`,padding:`4px 10px`,borderRadius:`6px`,fontSize:`0.78rem`,fontWeight:700},children:[`✓ Livré à la CNAM `,b.dateDepot?`le ${b.dateDepot}`:``,` (Archivé)`]})]})]}),(0,_.jsx)(`div`,{style:{overflowY:`auto`,padding:`16px 20px`,flex:1},children:(0,_.jsxs)(`table`,{style:{width:`100%`,borderCollapse:`collapse`,fontSize:`0.82rem`},children:[(0,_.jsx)(`thead`,{children:(0,_.jsxs)(`tr`,{style:{borderBottom:`2px solid #334155`,color:`#94a3b8`,textAlign:`left`,background:`#0f172a`},children:[(0,_.jsx)(`th`,{style:{padding:`8px 10px`,width:`35px`,textAlign:`center`},children:`N°`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Date`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Patient`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`N° Carnet CNAM`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`},children:`Régime / APCI`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`},children:`Total`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#4ade80`},children:`Part Patient`}),(0,_.jsx)(`th`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#38bdf8`},children:`Part CNAM`})]})}),(0,_.jsx)(`tbody`,{children:(b.lignes||[]).map((e,t)=>(0,_.jsxs)(`tr`,{style:{borderBottom:`1px solid rgba(255, 255, 255, 0.05)`,background:t%2==0?`rgba(255, 255, 255, 0.02)`:`transparent`},children:[(0,_.jsx)(`td`,{style:{padding:`8px 10px`,textAlign:`center`,color:`#94a3b8`,fontWeight:700},children:t+1}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`,whiteSpace:`nowrap`},children:e.date}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`,fontWeight:600,color:`#f8fafc`},children:e.patientName}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`,fontFamily:`monospace`,color:`#38bdf8`},children:e.cnamId||`-`}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`},children:e.apci?(0,_.jsxs)(`span`,{style:{background:`#d97706`,color:`#fff`,padding:`2px 7px`,borderRadius:`4px`,fontSize:`0.72rem`,fontWeight:700},children:[`★ `,e.apci]}):(0,_.jsx)(`span`,{style:{background:`#059669`,color:`#fff`,padding:`2px 7px`,borderRadius:`4px`,fontSize:`0.72rem`,fontWeight:600},children:`Maladie Ordinaire`})}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`,textAlign:`right`},children:(e.montantGlobal||0).toFixed(3)}),(0,_.jsx)(`td`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#4ade80`},children:(e.partPatient||0).toFixed(3)}),(0,_.jsxs)(`td`,{style:{padding:`8px 10px`,textAlign:`right`,color:`#38bdf8`,fontWeight:800},children:[(e.partCnam||0).toFixed(3),` DT`]})]},t))})]})}),(0,_.jsx)(`div`,{style:{padding:`12px 20px`,background:`#0f172a`,borderTop:`1px solid #334155`,display:`flex`,justifyContent:`flex-end`},children:(0,_.jsx)(`button`,{type:`button`,onClick:()=>x(null),style:{padding:`8px 18px`,borderRadius:`6px`,background:`#334155`,border:`none`,color:`#fff`,fontSize:`0.85rem`,fontWeight:600,cursor:`pointer`},children:`Fermer`})})]})})]})}export{v as default};