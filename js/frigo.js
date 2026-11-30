// ===================== Frigo → recette : « Qu'est-ce qui reste au frigo ? » (onglet Recettes) =====================
// On tape les ingrédients qui restent ; la liste des recettes est classée par nombre d'ingrédients du frigo utilisés,
// puis par nombre d'ingrédients manquants (le moins possible). Les choix sont gardés sur l'appareil (localStorage).
const CLE_FRIGO = KEY + "-frigo";
let frigoListe = [];      // ingrédients choisis (texte affiché)
let frigoSaisie = "";     // texte en cours de frappe
let frigoTout = false;    // « Voir toutes les recettes » (sinon les 12 premières)
try{ const s=JSON.parse(localStorage.getItem(CLE_FRIGO)||"[]"); if(Array.isArray(s)) frigoListe=s.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim().slice(0,40)).slice(0,30); }catch(e){}
function frigoSauve(){ try{ localStorage.setItem(CLE_FRIGO,JSON.stringify(frigoListe)); }catch(e){} }

// Mot simplifié : sans accent, minuscules, pluriel simple retiré (poireaux → poireau, carottes → carotte)
const frigoMot = w => w.length>3 ? w.replace(/(s|x)$/,"") : w;
const frigoCle = t => norm(t).split(" ").filter(Boolean).map(frigoMot).join(" ");
// Un ingrédient du frigo correspond à un ingrédient de recette si ses mots se retrouvent au début d'un mot de l'ingrédient
function frigoCorrespond(cle, ing){
  if(!cle) return false; const n=" "+frigoCle(ing)+" ";
  if(cle.length<3) return n.includes(" "+cle+" ");
  if(cle==="pomme" && /pomme de terre|pomme dauphine/.test(n)) return false;
  return n.includes(" "+cle);
}
// Tous les noms d'ingrédients connus (une fois chacun), pour les suggestions
function frigoConnus(){ const m=new Map();
  RECETTES.forEach(r=>(r.ing||[]).forEach(i=>{ const k=frigoCle(i[0]); if(k&&!m.has(k)) m.set(k,i[0]); }));
  return [...m.values()].sort((a,b)=>a.localeCompare(b,"fr")); }
function frigoSuggestions(){ const k=frigoCle(frigoSaisie); if(!k) return [];
  const deja=new Set(frigoListe.map(frigoCle));
  return frigoConnus().filter(n=>!deja.has(frigoCle(n))&&(" "+frigoCle(n)).includes(" "+k)).slice(0,8); }
// Recettes classées
function frigoResultats(){ const cles=frigoListe.map(frigoCle).filter(Boolean); if(!cles.length) return [];
  const out=[];
  RECETTES.forEach(r=>{ const noms=[...new Set((r.ing||[]).map(i=>i[0]))]; const utilise=[], manque=[];
    noms.forEach(n=>{ (cles.some(c=>frigoCorrespond(c,n))?utilise:manque).push(n); });
    const trouves=cles.filter(c=>noms.some(n=>frigoCorrespond(c,n))).length;
    if(utilise.length) out.push({r,utilise,manque,trouves}); });
  return out.sort((a,b)=>b.utilise.length-a.utilise.length||a.manque.length-b.manque.length||a.r.nom.localeCompare(b.r.nom,"fr")); }
const listeCourte = (l,max) => l.length<=max?l.join(", "):l.slice(0,max).join(", ")+" et "+(l.length-max)+" autre"+(l.length-max>1?"s":"");

function renderFrigo(){ const box=$("frigo"); if(!box) return;
  const ouvert=box.querySelector("details")?box.querySelector("details").open:frigoListe.length>0;
  const res=frigoResultats(), sug=frigoSuggestions(), vue=frigoTout?res:res.slice(0,12);
  box.innerHTML=`<details class="panel frigopanel"${ouvert?" open":""}><summary>Qu'est-ce qui reste au frigo ?${frigoListe.length?` <span class="frigon">${frigoListe.length}</span>`:""}</summary>
    <p class="note">Tapez ce qu'il vous reste : on vous propose les recettes qui s'en servent le plus.</p>
    <div class="frigoadd"><input id="frigoq" class="gsearch" type="text" placeholder="Ex. poireau, lardons, œufs…" aria-label="Ajouter un ingrédient du frigo" autocomplete="off" enterkeyhint="done" value="${esc(frigoSaisie)}">
      <button class="btn" type="button" data-frigoajout>Ajouter</button></div>
    ${sug.length?`<div class="frigosug" role="group" aria-label="Suggestions">${sug.map(n=>`<button class="chip" type="button" data-frigosug="${esc(n)}">+ ${esc(n)}</button>`).join("")}</div>`:""}
    ${frigoListe.length?`<div class="frigopuces" role="group" aria-label="Dans le frigo">${frigoListe.map((n,i)=>`<span class="chip on frigopuce">${esc(n)}<button type="button" data-frigoretire="${i}" aria-label="Retirer ${esc(n)}">×</button></span>`).join("")}</div>
      <div class="actions"><button class="btn" type="button" data-frigovide>Vider</button></div>`:""}
    ${frigoListe.length?(res.length?`<p class="note">${res.length} recette${res.length>1?"s":""} possible${res.length>1?"s":""}. Touchez une recette pour la voir.</p>
      <div class="recipes frigores">${vue.map(x=>`<button class="rrow" type="button" data-frigoopen="${esc(x.r.id)}"><img class="rthumb" src="${photoSrc(x.r.id)}" alt="" loading="lazy" decoding="async"><span class="rinfo"><span class="rtitle">${esc(x.r.nom)}</span>
        <span class="rmeta frigouse">utilise : ${esc(listeCourte(x.utilise,3))}</span>
        <span class="rmeta">${x.manque.length?"il manque : "+esc(listeCourte(x.manque,3)):"rien ne manque"}</span></span><span class="dchev" aria-hidden="true">›</span></button>`).join("")}</div>
      ${res.length>12?`<div class="actions"><button class="btn" type="button" data-frigotout>${frigoTout?"Voir moins":"Voir les "+res.length+" recettes"}</button></div>`:""}`
      :`<p class="note">Aucune recette ne s'en sert pour l'instant. Essayez un autre ingrédient.</p>`):""}
  </details>`;
  const inp=$("frigoq"); if(inp&&frigoFocus){ inp.focus(); const n=inp.value.length; try{ inp.setSelectionRange(n,n); }catch(e){} } }
let frigoFocus=false;
function frigoAjoute(txt){ String(txt||"").split(/[,;]+/).forEach(t=>{ t=t.replace(/\s+/g," ").trim().slice(0,40); if(!t) return;
    const k=frigoCle(t); if(!k||frigoListe.some(x=>frigoCle(x)===k)||frigoListe.length>=30) return;
    const connu=frigoConnus().find(n=>frigoCle(n)===k); frigoListe.push(connu||t.charAt(0).toUpperCase()+t.slice(1)); });
  frigoSaisie=""; frigoTout=false; frigoSauve(); renderFrigo(); }
function montageFrigo(){ const v=$("view-recettes"); if(!v||$("frigo")) return;
  const d=document.createElement("div"); d.id="frigo"; const ref=v.querySelector(".recpanel"); v.insertBefore(d,ref||null); renderFrigo();
  d.addEventListener("input",e=>{ if(e.target.id!=="frigoq") return; frigoSaisie=e.target.value; const pos=e.target.selectionStart;
    const ouvert=d.querySelector("details").open; frigoFocus=true; renderFrigo(); frigoFocus=false; const i=$("frigoq"); if(i){ i.focus(); try{ i.setSelectionRange(pos,pos); }catch(x){} } });
  d.addEventListener("keydown",e=>{ if(e.target.id==="frigoq"&&e.key==="Enter"){ e.preventDefault(); frigoFocus=true; frigoAjoute(e.target.value); frigoFocus=false; } });
  d.addEventListener("click",e=>{ const t=e.target;
    const s=t.closest("[data-frigosug]"); if(s){ frigoAjoute(s.dataset.frigosug); const i=$("frigoq"); if(i) i.focus(); return; }
    if(t.closest("[data-frigoajout]")){ const i=$("frigoq"); frigoAjoute(i?i.value:""); return; }
    const r=t.closest("[data-frigoretire]"); if(r){ frigoListe.splice(+r.dataset.frigoretire,1); frigoSauve(); renderFrigo(); return; }
    if(t.closest("[data-frigovide]")){ frigoListe=[]; frigoSaisie=""; frigoTout=false; frigoSauve(); renderFrigo(); return; }
    if(t.closest("[data-frigotout]")){ frigoTout=!frigoTout; renderFrigo(); return; }
    const o=t.closest("[data-frigoopen]"); if(o){ openMeal(o.dataset.frigoopen,null); } }); }
montageFrigo();
