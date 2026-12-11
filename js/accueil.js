// ===================== Onglet Menu : la semaine en cours et la proposition de la semaine suivante =====================
// L'onglet Menu ne montre que deux rubriques :
//  1. « Cette semaine » : les soirs (cartes), le soir même en évidence, les jours passés repliés ;
//  2. « Semaine prochaine » : liste compacte des 7 soirs, état de la validation, boutons « Voir et modifier » et « Valider ».
// « Voir et modifier » bascule la page sur la semaine suivante (goWeek) ; une flèche « Retour à cette semaine » ramène à la semaine en cours.
// Tout le reste (retours, à compléter, nouveautés, budget, affichage, PDF…) est dans les onglets Famille et Plus.
const isoSemaine = off => { const d=new Date(BASE_MONDAY); d.setDate(d.getDate()+7*off); return isoOf(d); };
const dateSemaine = (off,d=0) => { const x=new Date(BASE_MONDAY); x.setDate(x.getDate()+7*off+d); return x; };
function labelSemaine(off){ const a=dateSemaine(off,0), b=dateSemaine(off,6);
  return `${a.getDate()} ${a.getMonth()!==b.getMonth()?a.toLocaleDateString("fr-BE",{month:"long"})+" ":""}au ${b.getDate()} ${b.toLocaleDateString("fr-BE",{month:"long"})}`; }
// Données d'une semaine déjà préparée, au format de l'application (celles de la base partagée si elles existent, sinon la copie de cet appareil)
function weekFromDoc(d){ return {menu:d.menu,cooks:d.cuisiniers,checked:d.coches,statut:d.statut,journal:d.journal,absents:d.absents,invites:d.invites,approbations:d.approbations,exterieur:d.exterieur,extras:d.ajouts,quantites:d.quantites,lieux:d.lieux,tickets:d.tickets,annules:d.annules}; }
const menuLisible = m => Array.isArray(m)&&m.length===7;
function semaineSource(off){ const iso=isoSemaine(off), sv=(typeof SEMAINES==="object"&&SEMAINES[iso])||null, lo=state.weeks[iso]||null;
  if(DB&&sv&&menuLisible(sv.menu)) return {iso,doc:sv,menu:sv.menu,cooks:sv.cuisiniers,approbations:sv.approbations,exterieur:sv.exterieur,statut:sv.statut,serveur:true};
  if(lo&&menuLisible(lo.menu)) return {iso,doc:null,menu:lo.menu,cooks:lo.cooks,approbations:lo.approbations,exterieur:lo.exterieur,statut:lo.statut,serveur:false};
  return null; }
function donneesSemaine(off){ const iso=isoSemaine(off);
  if(off===state.weekOffset) return {iso,menu:state.week,cooks:state.cooks,approbations:state.approbations,exterieur:state.exterieur,statut:state.statut,courante:true};
  const s=semaineSource(off); if(!s) return null;
  const a=(s.approbations&&typeof s.approbations==="object")?s.approbations:{}, ext=cleanDays(s.exterieur);
  return {...s,approbations:a,exterieur:ext,cooks:Array.isArray(s.cooks)?s.cooks:Array(7).fill(null),statut:(DB?VALID[iso]==="valide":s.statut==="valide")?"valide":"proposition"}; }
const cleKey = w => (w.menu||[]).join(",")+"|"+outList(w.exterieur).join("");
// Même règle que la validation de la semaine affichée (approvalStats) : une validation compte si elle porte sur le menu actuel
function validationsDe(w){ const key=cleKey(w);
  const ok=state.family.filter(n=>{ const a=w.approbations&&w.approbations[n]; return !!a&&a.menu===key; });
  return {ok,key,total:state.family.length}; }
// Qui est « moi » parmi les membres de la famille : le prénom de l'accès, ou le seul membre quand l'application n'est pas partagée
function monNom(){ let nom=""; try{ nom=(window.__acces&&window.__acces()&&window.__acces().nom)||""; }catch(e){}
  const k=norm(nom), m=k?state.family.find(n=>norm(n)===k):null; if(m) return m;
  return (!DB&&state.family.length===1)?state.family[0]:null; }
// Bascule la validation de « moi » pour une semaine : celle qui est affichée (même chemin que le bouton de la barre de validation) ou une autre (écriture directe dans sa fiche)
function basculerApprobation(n){ const a=approvalOf(n), all={...state.approbations};
  if(a&&!a.ancienne) delete all[n]; else all[n]={quand:new Date().toISOString(),menu:menuKey(),par:ME};
  state.approbations=all; save(); render(); toast(all[n]?`${n} a validé le menu`:`Validation de ${n} retirée`); }
let validationEnCours=false;
async function validerSemaine(off){ const n=monNom();
  if(!n){ toast("Choisissez votre prénom : touchez « Voir et modifier », puis « Valider pour… » à côté de votre nom"); if(off>0&&off!==state.weekOffset) goWeek(off); return; }
  if(off===state.weekOffset){ basculerApprobation(n); return; }
  if(validationEnCours) return; const w=donneesSemaine(off); if(!w){ toast("Préparez d'abord le menu de la semaine prochaine"); return; }
  const {ok,key}=validationsDe(w), deja=ok.includes(n), a={...w.approbations};
  if(deja) delete a[n]; else a[n]={quand:new Date().toISOString(),menu:key,par:ME};
  const quand=new Date().toISOString(), texte=deja?`${n} a retiré sa validation`:`${n} a validé le menu`;
  const lo=state.weeks[w.iso]; if(lo){ lo.approbations=a; lo.journal=[{par:ME,quand,texte},...(lo.journal||[])].slice(0,15); }
  if(DB&&CAN_WRITE!==false){ validationEnCours=true;
    // On repart de la fiche partagée telle qu'elle est : seules les validations changent
    const base=w.doc?JSON.parse(JSON.stringify(w.doc)):{menu:w.menu,cuisiniers:w.cooks,absents:(lo&&lo.absents)||{},invites:(lo&&lo.invites)||[0,0,0,0,0,0,0],exterieur:w.exterieur,coches:(lo&&lo.checked)||{},ajouts:(lo&&lo.extras)||[],quantites:(lo&&lo.quantites)||{},lieux:(lo&&lo.lieux)||{},tickets:(lo&&lo.tickets)||[]};
    const body={...base,approbations:a,journal:[{par:ME,quand,texte},...(Array.isArray(base.journal)?base.journal:[])].slice(0,15),maj:quand};
    try{ await DB.doc("semaines/"+w.iso).set(body); SEMAINES[w.iso]=body; saveLocal(); toast(deja?"Validation retirée":"Merci, votre validation est enregistrée"); }
    catch(e){ toast("La validation n'a pas pu être enregistrée : réessayez"); }
    validationEnCours=false; }
  else { saveLocal(); toast(deja?"Validation retirée":"Votre validation est enregistrée sur cet appareil"); }
  renderMenuPage(); }

// ---- Aperçu « Cette semaine » : la semaine réellement en cours (lundi au dimanche), 7 soirs compacts, toujours en haut de l'onglet Menu ----
// Du vendredi au dimanche, la semaine planifiée est déjà la suivante : l'aperçu montre quand même la semaine qui se termine (fiche enregistrée sur cet appareil ou dans la base partagée).
function semaineReelle(){ const iso=isoOf(REAL_MONDAY);
  if(state.weekOffset+DECAL===0) return {iso,menu:state.week,exterieur:state.exterieur,statut:state.statut,annules:state.annules||{},vivante:true};
  const sv=(typeof SEMAINES==="object"&&SEMAINES[iso])||null, lo=state.weeks[iso]||null;
  if(DB&&sv&&menuLisible(sv.menu)) return {iso,menu:sv.menu,exterieur:cleanDays(sv.exterieur),annules:cleanAnnules(sv.annules),statut:VALID[iso]==="valide"||sv.statut==="valide"?"valide":"proposition"};
  if(lo&&menuLisible(lo.menu)) return {iso,menu:lo.menu,exterieur:cleanDays(lo.exterieur),annules:cleanAnnules(lo.annules),statut:lo.statut==="valide"?"valide":"proposition"};
  return null; }
function renderApercu(){ const sec=$("msec-apercu"), box=$("apercu"); if(!sec||!box) return;
  const edit=state.weekOffset+DECAL>0&&DECAL===0; sec.hidden=edit; if(edit) return; // en modification d'une autre semaine : on ne pousse pas l'écran, la flèche « Retour » suffit
  const a=new Date(REAL_MONDAY), b=new Date(REAL_MONDAY); b.setDate(b.getDate()+6);
  const lab=`${a.getDate()} ${a.getMonth()!==b.getMonth()?a.toLocaleDateString("fr-BE",{month:"long"})+" ":""}au ${b.getDate()} ${b.toLocaleDateString("fr-BE",{month:"long"})}`;
  const w=semaineReelle();
  const etat=w?`<span class="st ${w.statut==="valide"?"on":"soon"}">${w.statut==="valide"?"Menu validé":"Proposition"}</span>`:"";
  let corps;
  if(!w) corps=`<p class="note apvide">Aucun menu n'est enregistré pour cette semaine sur cet appareil.</p>`;
  else { const out=outList(w.exterieur);
    // Mêmes cartes que la semaine suivante (photo, plat, temps, budget), en lecture seule : pas de poignée ni d'annulation
    corps=`<div class="days apdays">`+w.menu.map((id,d)=>{ const r=BYID[id], date=new Date(REAL_MONDAY); date.setDate(date.getDate()+d);
      const today=date.getTime()===TODAY.getTime(), passe=date.getTime()<TODAY.getTime(), dehors=out.includes(d), an=(w.annules||{})[d];
      const cls=`day${today?" today":""}${passe?" passe":""}${an?" annule":""}${dehors?" out":""}`;
      const jourTxt=`${JOURS[d]} ${fmtShort(date)}`;
      if(dehors) return `<article class="${cls}" id="ap-${d}"><div class="dcard"><span class="dthumbbox outbox" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 3-3 7h3v11"/></svg></span><span class="dinfo"><span class="dday">${jourTxt}</span><b class="dish">Repas à l'extérieur</b><span class="dmeta">Pas de cuisine ni de courses ce soir</span></span></div></article>`;
      if(!r) return `<article class="${cls} manque${today?" today":""}" id="ap-${d}"><div class="dcard"><span class="dinfo"><span class="dday">${jourTxt}</span><b class="dish">${id?"Recette en chargement…":"À décider"}</b><span class="dmeta">Aucun plat prévu</span></span></div></article>`;
      const hc=headcount(d), pc=promoCount(r);
      const tagJour=today?` <span class="tonight">Ce soir</span>`:"";
      const vtag=an?` <span class="jstat annule">Annulé</span>`:"";
      const meta=an?`<span class="dmeta dmannule">${an.raison?esc(an.raison):"Repas annulé"}${an.texte?" : "+esc(an.texte):""}${an.par?" · par "+esc(an.par):""}</span>`
        :`<span class="dmeta"><span class="bdg b-${budgetOf(r)}">${BUDGETS[budgetOf(r)].court}</span> ${hc?`${r.t} min · ${hc} à table`:"Personne à table"}${state.cooks[d]?` · <span class="dcook">${esc(state.cooks[d])} cuisine</span>`:(hc?` · <span class="dnocook">pas de cuisinier</span>`:"")}${pc&&hc?` · <span class="promo">promo</span>`:""}</span>`;
      return `<article class="${cls}" id="ap-${d}"><button type="button" class="dcard" data-apopen="${d}" aria-label="${JOURS[d]} ${fmtShort(date)} : ${esc(r.nom)}${today?", ce soir":""}, ouvrir la recette">
        <span class="dthumbbox"><img class="dthumb" src="${photoSrc(id)}" alt="" loading="lazy" data-cache-err="1" decoding="async"></span>
        <span class="dinfo"><span class="dday">${jourTxt}${tagJour}${vtag}</span><b class="dish">${esc(r.nom)}</b>${meta}</span>
        <span class="dchev" aria-hidden="true">›</span></button></article>`; }).join("")+`</div>`; }
  box.innerHTML=`<div class="apent"><div class="mstxt"><small>${DECAL===0?"Cette semaine":"Semaine en cours"}</small><h2>Du ${esc(lab)}</h2></div>${etat}</div>${corps}`; }
// Toucher un plat de l'aperçu ouvre sa recette (avec le contexte du jour quand c'est la semaine affichée en dessous)
document.addEventListener("click",e=>{ const o=e.target.closest("[data-apopen]"); if(!o) return; const d=+o.dataset.apopen, w=semaineReelle(); if(!w) return;
  openMeal(w.menu[d], w.vivante?d:null, w.vivante?null:{iso:w.iso,jour:d}); });

// ---- En-tête de « Cette semaine » (ou de la semaine ouverte en modification) ----
function renderMenuHeader(){ const box=$("mshead"); if(!box) return;
  const off=state.weekOffset, valide=state.statut==="valide", {ok}=approvalStats(), n=state.family.length, moi=monNom(), aValide=!!moi&&ok.includes(moi);
  box.className="mshead"+(off>0?" edit":"");
  box.innerHTML=`${off>0?`<div class="mback"><button class="btn" type="button" data-week="0">← Retour à cette semaine</button></div>`:""}
    <div class="mstitle">${off>0?`<button class="wnav" type="button" data-week="${off-1}" aria-label="Semaine précédente">‹</button>`:""}
      <div class="mstxt"><small>${DECAL===0&&off===0?"Détail de la semaine":relWeek()}</small><h2>Du ${esc(weekLabel())}</h2></div>
      ${off>0?`<button class="wnav" type="button" data-week="${off+1}" ${off>=3?"disabled":""} aria-label="Semaine suivante">›</button>`:""}</div>
    <div class="msstate"><span class="st ${valide?"on":"soon"}">${valide?"Menu validé":"Proposition à discuter"}</span>${n?`<span class="msvalid">Validé par ${ok.length} sur ${n}</span>`:""}<span class="sync ${syncState}" id="sync"></span></div>
    <p class="note kindtxt">${valide?(verrouille()?"Verrouillé : la semaine a commencé, les jours passés sont figés.":"Menu figé. Rouvrez-le pour modifier."):"À discuter en famille avant validation."}</p>
    ${n&&moi?`<div class="actions"><button class="btn ${aValide?"":"primary"} edit-ctl" type="button" data-mevalider="${off}">${aValide?"Retirer ma validation":"Valider ce menu"}</button></div>`:""}`;
  setSync(syncState); }

// ---- Semaine prochaine : liste compacte, état de la validation, deux boutons ----
function renderSemaineProchaine(){ const sec=$("msec-suivante"), head=$("nwhead"), body=$("nextweek"); if(!sec||!head||!body) return;
  const edit=state.weekOffset>0; sec.hidden=edit; const cet=$("msec-cette"); if(cet) cet.classList.toggle("edit-pleine",edit); if(edit) return;
  head.className="mshead";
  const w=donneesSemaine(1), moi=monNom();
  const V=w?validationsDe(w):null, valide=!!w&&w.statut==="valide", aValide=!!(V&&moi&&V.ok.includes(moi));
  head.innerHTML=`<div class="mstitle"><div class="mstxt"><small>${relWeek(1)}</small><h2>Du ${esc(labelSemaine(1))}</h2></div></div>
    ${w?`<div class="msstate"><span class="st ${valide?"on":"soon"}">${valide?"Menu validé":"Proposition"}</span>${V.total?`<span class="msvalid">Validé par ${V.ok.length} sur ${V.total}</span>`:""}</div>`:""}`;
  if(!w){ body.innerHTML=`<div class="panel nwvide"><p>Le menu de la semaine prochaine n'est pas encore préparé. Une proposition est faite automatiquement, selon les goûts de la famille et les promos.</p>
      <button class="btn primary big edit-only" type="button" data-nwedit="1">Préparer la proposition</button></div>`; return; }
  const out=outList(w.exterieur);
  const rows=w.menu.map((id,d)=>{ const r=BYID[id], date=dateSemaine(1,d), jour=`<span class="nwday"><b>${JOURS[d].slice(0,3)}</b> ${fmtShort(date)}</span>`;
    const plat=out.includes(d)?`<span class="nwdish out">Repas à l'extérieur</span>`:r?`<span class="nwdish">${esc(r.nom)}</span>`:id?`<span class="nwdish out">Recette en chargement…</span>`:`<span class="nwdish manque">À décider</span>`;
    return `<li><button type="button" class="nwrow" data-nwopen="${d}" aria-label="${JOURS[d]} ${fmtShort(date)} : ${out.includes(d)?"repas à l'extérieur":r?esc(r.nom):"à décider"}, ouvrir">${jour}${plat}<span class="dchev" aria-hidden="true">›</span></button></li>`; }).join("");
  body.innerHTML=`<div class="panel nwpanel">
    <ul class="nwlist">${rows}</ul>
    <div class="nwvalid"><b>${V.total?`Validé par ${V.ok.length} sur ${V.total}`:"Aucun membre dans la famille"}</b>${V.ok.length?`<small>${V.ok.map(esc).join(", ")}</small>`:""}${V.total&&V.ok.length<V.total?`<small>En attente : ${state.family.filter(x=>!V.ok.includes(x)).map(esc).join(", ")}</small>`:""}</div>
    <div class="actions nwact"><button class="btn big" type="button" data-nwedit="1">Voir et modifier</button>${V.total?`<button class="btn big ${aValide?"":"primary"} edit-ctl" type="button" data-mevalider="1">${aValide?"Retirer ma validation":"Valider"}</button>`:""}</div>
  </div>`; }
function renderMenuPage(){ try{ renderApercu(); renderMenuHeader(); renderSemaineProchaine(); if(typeof renderEquilibre==="function") renderEquilibre(); }catch(e){ console.error(e); } }
// Ouvre la semaine suivante dans l'écran de modification habituel ; la flèche « Retour à cette semaine » revient en arrière
function voirEtModifier(jour){ const dep=state.weekOffset; if(dep!==1) goWeek(1); if(typeof jour==="number") openMeal(state.week[jour],jour); else { toast("Semaine prochaine : modifiez les plats, puis revenez avec la flèche en haut"); window.scrollTo(0,0); } }
document.addEventListener("click",e=>{
  const w=e.target.closest("#view-menu [data-week]"); if(w&&!w.disabled){ goWeek(+w.dataset.week); window.scrollTo(0,0); toast(relWeek()+" : semaine du "+weekLabel()); return; }
  if(e.target.closest("[data-nwedit]")){ voirEtModifier(); return; }
  const o=e.target.closest("[data-nwopen]"); if(o){ voirEtModifier(+o.dataset.nwopen); return; }
  const v=e.target.closest("[data-mevalider]"); if(v){ validerSemaine(+v.dataset.mevalider); return; }
  const p=e.target.closest("[data-passes]"); if(p){ passesOuverts=!passesOuverts; renderDays(); return; }
});

// ---- Annuler / rétablir un repas (même quand la date est dépassée : imprévus) ----
// La fiche de la semaine porte « annules » = {"<jour 0-6>": {raison, texte, par, quand}}. Le plat n'est pas touché : on peut rétablir.
// Le verrou du menu (semaine commencée, validée par tous) protège le CHOIX des plats, pas l'annulation : cette action n'est jamais bloquée par lui.
const jourIso = (iso,d) => { const x=isoDate(iso); x.setDate(x.getDate()+d); return x; };
const etatIso = (iso,d) => { const t=jourIso(iso,d).getTime(); return t<TODAY.getTime()?"passe":t===TODAY.getTime()?"today":"avenir"; };
const moiNom = () => { let n=monNom(); if(!n){ try{ n=propre((window.__acces&&window.__acces()&&window.__acces().nom)||"",30); }catch(e){} } return n||""; };
function ouvrirAnnuler(iso,d,id){ if(!BYID[id]) return; if(CAN_WRITE===false){ toast("Cet appareil est en lecture seule"); return; } openSheet({type:"annuler",iso,d,id,raison:"",texte:""}); }
function renderAnnuler(){ const c=sheetCtx, r=BYID[c.id]; if(!r){ closeSheet(); return; }
  const courses=c.iso===curIso()&&etatIso(c.iso,c.d)==="avenir"&&tripDate(0).getTime()>=TODAY.getTime();
  $("seyebrow").textContent=`${JOURS[c.d]} ${fmtShort(jourIso(c.iso,c.d))}`; $("stitle").textContent="Annuler ce repas ?"; $("sextra").innerHTML="";
  $("sbody").innerHTML=`<p class="annplat"><b>${esc(r.nom)}</b></p>
    <p class="note">Le repas n'est pas supprimé : il reste affiché comme « Annulé » et n'importe qui dans la famille peut le rétablir.</p>
    <h3 class="annh">Pourquoi ? <small>(facultatif)</small></h3>
    <div class="gfilters wrapchips" role="group" aria-label="Raison de l'annulation">${RAISONS.map(x=>`<button class="chip${c.raison===x?" on":""}" type="button" data-araison="${esc(x)}" aria-pressed="${c.raison===x}">${esc(x)}</button>`).join("")}</div>
    <input type="text" class="anninput" maxlength="60" data-atxt="1" value="${esc(c.texte)}" placeholder="Un mot de plus (facultatif)" aria-label="Précision sur l'annulation" autocomplete="off">
    ${courses?`<p class="note anncourses">Les ingrédients de ce repas seront retirés de la liste de courses.</p>`:""}`;
  $("sfoot").innerHTML=`<button class="btn big" type="button" data-ano="1">Garder le repas</button><button class="btn primary big" type="button" data-aok="1">Annuler ce repas</button>`; }
document.addEventListener("input",e=>{ const i=e.target; if(!i||!i.dataset||i.dataset.atxt==null||!sheetCtx||sheetCtx.type!=="annuler") return; sheetCtx.texte=i.value.slice(0,60); });
// Écrit l'annulation (entry) ou son retrait (entry=null) dans la fiche de la semaine : seul ce champ (et le journal) change.
let annulationEnCours=false;
async function changerAnnulation(iso,d,entry){
  if(CAN_WRITE===false){ toast("Cet appareil est en lecture seule"); return false; }
  const nomJ=JOURS[d].toLowerCase();
  if(iso===curIso()){   // semaine affichée : chemin habituel (enregistrement local, puis partage + journal par shareSync)
    const a={...(state.annules||{})}; if(entry) a[d]=entry; else delete a[d];
    state.annules=a; save(); render(); if(modalCtx) renderModal(); return true; }
  // une autre semaine (ex. semaine qui se termine, vue du vendredi au dimanche) : on repart de la fiche partagée, comme pour « Valider »
  if(annulationEnCours) return false;
  const quand=new Date().toISOString(), texte=entry?`a annulé le repas du ${nomJ}${entry.raison?` (${entry.raison})`:""}`:`a rétabli le repas du ${nomJ}`;
  const lo=state.weeks[iso]||null, sv=(DB&&typeof SEMAINES==="object"&&SEMAINES[iso])||null;
  const base=sv?JSON.parse(JSON.stringify(sv)):lo?{menu:lo.menu,cuisiniers:lo.cooks,absents:lo.absents||{},invites:lo.invites||[0,0,0,0,0,0,0],exterieur:lo.exterieur,coches:lo.checked||{},ajouts:lo.extras||[],quantites:lo.quantites||{},lieux:lo.lieux||{},tickets:lo.tickets||[],approbations:lo.approbations||{},statut:lo.statut,journal:lo.journal||[]}:null;
  if(!base){ toast("Cette semaine n'est pas enregistrée : impossible d'annuler"); return false; }
  const a=cleanAnnules(base.annules||(lo&&lo.annules)); if(entry) a[d]=entry; else delete a[d];
  const journal=[{par:ME,quand,texte},...(Array.isArray(base.journal)?base.journal:[])].slice(0,15);
  if(DB){ annulationEnCours=true;
    try{ const body={...base,annules:a,journal,maj:quand}; await DB.doc("semaines/"+iso).set(body); SEMAINES[iso]=body; }
    catch(e){ annulationEnCours=false; toast("L'annulation n'a pas pu être enregistrée : réessayez"); return false; }
    annulationEnCours=false; }
  if(lo){ lo.annules=a; lo.journal=journal; }
  saveLocal(); renderMenuPage(); if(modalCtx) renderModal(); return true; }
async function annulerRepas(iso,d,entry){ const ok=await changerAnnulation(iso,d,entry);
  if(ok) toast(`Repas du ${JOURS[d].toLowerCase()} annulé`,()=>{ changerAnnulation(iso,d,null).then(r=>{ if(r) toast("Repas rétabli"); }); },"Rétablir"); }
async function retablirRepas(iso,d){ const ok=await changerAnnulation(iso,d,null); if(ok) toast(`Repas du ${JOURS[d].toLowerCase()} rétabli`); }
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-annuler]"); if(a){ const d=+a.dataset.annuler, iso=a.dataset.iso||curIso(); ouvrirAnnuler(iso,d,a.dataset.plat||(iso===curIso()?state.week[d]:null)); return; }
  const r=e.target.closest("[data-retablir]"); if(r){ retablirRepas(r.dataset.iso||curIso(),+r.dataset.retablir); } });
