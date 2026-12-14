const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./BillingEncaissementTab-D6JiBJQm.js","./rolldown-runtime-QTnfLwEv.js","./vendor-react-CVaUQXZF.js","./patientStorage-C-7JWHdp.js","./practitionerService-CGL25feh.js","./preload-helper-HclGiUj8.js","./receiptReportGenerator-COSioMw_.js","./BillingBordereauxCnamTab-CK7eCDH9.js","./index-BesgnV1B.js","./smsLicenseService-BsYcCvoD.js","./index-C54XAKK3.css","./data-cnam-archives-Cga1DP1F.js","./BillingJournalCaisseTab-PLYzKJ1Q.js"])))=>i.map(i=>d[i]);
import{r as e}from"./rolldown-runtime-QTnfLwEv.js";import{i as t,t as n}from"./vendor-react-CVaUQXZF.js";import{t as r}from"./preload-helper-HclGiUj8.js";import{h as i,k as a,u as o,v as s,y as c}from"./patientStorage-C-7JWHdp.js";var l=e(t(),1),u=n(),d=(0,l.lazy)(()=>r(()=>import(`./BillingEncaissementTab-D6JiBJQm.js`),__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url)),f=(0,l.lazy)(()=>r(()=>import(`./BillingBordereauxCnamTab-CK7eCDH9.js`),__vite__mapDeps([7,1,2,3,4,5,8,9,10,11]),import.meta.url)),p=(0,l.lazy)(()=>r(()=>import(`./BillingJournalCaisseTab-PLYzKJ1Q.js`),__vite__mapDeps([12,1,2,3,4,5,6]),import.meta.url));function m({initialPatient:e=null,initialConsultation:t=null,onFinished:n=null,isMobile:r=void 0}){let[m,h]=(0,l.useState)(`encaissement`),[g,_]=(0,l.useState)([]),[v,y]=(0,l.useState)(e||null),[b,x]=(0,l.useState)([]),[S,C]=(0,l.useState)([]),[w,T]=(0,l.useState)([]),E=()=>{if(r!==void 0)return r;if(typeof window>`u`)return!1;let e=window.innerWidth<1024,t=`ontouchstart`in window||navigator&&navigator.maxTouchPoints>0,n=/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator?.userAgent||``);return e||t&&n},[D,O]=(0,l.useState)(E);(0,l.useEffect)(()=>{if(r!==void 0){O(r);return}let e=()=>O(E());return window.addEventListener(`resize`,e),()=>window.removeEventListener(`resize`,e)},[r]);let k=async()=>{try{let[e,t,n,r]=await Promise.all([c(),s(),a(),i()]);_(e),T(t),x(n),C(r)}catch(e){console.error(`Erreur chargement données facturation:`,e)}};(0,l.useEffect)(()=>{k()},[]),(0,l.useEffect)(()=>{e&&y(e)},[e]);let A=async e=>{let t=typeof e==`object`?e:w.find(t=>t.id===e),n=t?.numFacture||`FAC-${t?.id||e}`,r=`Êtes-vous certain de vouloir supprimer définitivement le paiement N° ${n} de ${t?.patientName||`ce patient`} (${t?(t.totalGlobal||0).toFixed(3)+` DT`:``}) ?`;if(t?.bordereauId&&(r+=`\n\n⚠️ Attention : Ce paiement est rattaché au bordereau N° ${t.bordereauId}. Sa suppression mettra automatiquement à jour le montant et les lignes du bordereau.`),window.confirm(r))try{await o(t?t.id:e),alert(`✓ Le paiement N° ${n} a été supprimé avec succès.`),await k()}catch(e){alert(`Erreur lors de la suppression du paiement : `+e.message)}};return(0,u.jsxs)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:D?`14px`:`20px`,maxWidth:`100%`,overflowX:`hidden`,boxSizing:`border-box`},children:[(0,u.jsx)(`style`,{children:`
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
      `}),t&&(0,u.jsxs)(`div`,{style:{background:`linear-gradient(135deg, rgba(124, 58, 237, 0.2) 0%, rgba(109, 40, 217, 0.2) 100%)`,border:`1.5px solid #7c3aed`,padding:D?`10px 14px`:`12px 18px`,borderRadius:`10px`,display:`flex`,justifyContent:`space-between`,alignItems:D?`stretch`:`center`,flexDirection:D?`column`:`row`,gap:`10px`,boxShadow:`0 4px 14px rgba(124, 58, 237, 0.2)`},children:[(0,u.jsxs)(`div`,{style:{display:`flex`,alignItems:`center`,gap:`10px`},children:[(0,u.jsx)(`span`,{style:{fontSize:`1.4rem`},children:`🩺`}),(0,u.jsxs)(`div`,{children:[(0,u.jsxs)(`div`,{style:{fontWeight:700,color:`#c084fc`,fontSize:`0.9rem`},children:[`Quittance & Facturation rattachées à la consultation du `,t.date||`jour`]}),(0,u.jsxs)(`div`,{style:{fontSize:`0.78rem`,color:`#cbd5e1`},children:[`Patient : `,(0,u.jsx)(`strong`,{style:{color:`#fff`},children:v?v.fullname||`${v.nom} ${v.prenom}`:``}),t.diagnostic&&(0,u.jsxs)(`span`,{children:[` • Diagnostic : `,(0,u.jsx)(`strong`,{style:{color:`#38bdf8`},children:t.diagnostic})]})]})]})]}),n&&(0,u.jsxs)(`button`,{type:`button`,onClick:n,style:{padding:`8px 16px`,borderRadius:`8px`,background:`#7c3aed`,border:`none`,color:`#fff`,fontWeight:600,fontSize:`0.85rem`,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`6px`,boxShadow:`0 2px 8px rgba(124, 58, 237, 0.4)`},title:`Revenir à l'examen clinique de la consultation`,children:[(0,u.jsx)(`span`,{children:`⬅️`}),` Revenir à la Consultation`]})]}),(0,u.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,flexWrap:`wrap`,gap:`10px`,background:`#1e293b`,padding:D?`8px 10px`:`10px 16px`,borderRadius:`12px`,border:`1px solid rgba(255, 255, 255, 0.08)`},children:[(0,u.jsxs)(`div`,{style:{display:`flex`,flexWrap:`wrap`,gap:D?`6px`:`8px`,width:D?`100%`:`auto`},children:[(0,u.jsxs)(`button`,{onClick:()=>h(`encaissement`),style:{flex:D?1:`none`,padding:D?`8px 6px`:`9px 14px`,borderRadius:`8px`,border:`none`,background:m===`encaissement`?`linear-gradient(135deg, #0284c7 0%, #0369a1 100%)`:`transparent`,color:m===`encaissement`?`#fff`:`#94a3b8`,fontWeight:m===`encaissement`?700:500,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`5px`,fontSize:D?`0.78rem`:`0.85rem`},children:[(0,u.jsx)(`span`,{children:`💳`}),` `,D?`Encaissement`:`Encaissement & Saisie`]}),(0,u.jsxs)(`button`,{onClick:()=>h(`bordereaux`),style:{flex:D?1:`none`,padding:D?`8px 6px`:`9px 14px`,borderRadius:`8px`,border:`none`,background:m===`bordereaux`?`linear-gradient(135deg, #059669 0%, #047857 100%)`:`transparent`,color:m===`bordereaux`?`#fff`:`#94a3b8`,fontWeight:m===`bordereaux`?700:500,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`5px`,fontSize:D?`0.78rem`:`0.85rem`},children:[(0,u.jsx)(`span`,{children:`🏛️`}),` Bordereaux`,b.length>0&&(0,u.jsx)(`span`,{style:{background:`#d97706`,color:`#fff`,fontSize:`0.7rem`,padding:`1px 6px`,borderRadius:`10px`,fontWeight:800},children:b.length})]}),(0,u.jsxs)(`button`,{onClick:()=>h(`journal`),style:{flex:D?1:`none`,padding:D?`8px 6px`:`9px 14px`,borderRadius:`8px`,border:`none`,background:m===`journal`?`linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)`:`transparent`,color:m===`journal`?`#fff`:`#94a3b8`,fontWeight:m===`journal`?700:500,cursor:`pointer`,display:`flex`,alignItems:`center`,justifyContent:`center`,gap:`5px`,fontSize:D?`0.78rem`:`0.85rem`},children:[(0,u.jsx)(`span`,{children:`📊`}),` Journal Finances`]})]}),!D&&(0,u.jsx)(`div`,{style:{fontSize:`0.8rem`,color:`#64748b`},children:`DocPocket Cab • Facturation`})]}),(0,u.jsxs)(l.Suspense,{fallback:(0,u.jsx)(`div`,{style:{padding:`24px`,color:`#94a3b8`},children:`Chargement du module facturation...`}),children:[m===`encaissement`&&(0,u.jsx)(d,{patients:g,selectedPatient:v,setSelectedPatient:y,initialConsultation:t,onFinished:n,isMobile:D,invoicesList:w,onDataChanged:k,onDeleteInvoice:A}),m===`bordereaux`&&(0,u.jsx)(f,{isMobile:D,pendingInvoices:b,bordereauxList:S,onDataChanged:k,onDeleteInvoice:A}),m===`journal`&&(0,u.jsx)(p,{patients:g,isMobile:D,invoicesList:w,setInvoicesList:T,onDataChanged:k,onDeleteInvoice:A})]})]})}var h=l.memo(m);export{h as default};