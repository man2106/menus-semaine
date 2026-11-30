// ===================== Équilibre de la semaine (onglet Menu) =====================
// Compte, sur les soirs cuisinés, le type de plat (végé, poisson, volaille, viande rouge ou porc, plats lourds, légumes)
// et donne 2 ou 3 conseils courts. Les soirs sans repas (restaurant, « à décider ») sont ignorés.
const EQ_REPERES = {poisson:1, vege:1, rouge:2, legumes:4};
const EQ_SANS_LEGUME = /^(pommes? de terre|oignons?|ail|citrons?|citrons? verts?|persil|pommes?|avocats?)$/;
const EQ_LOURD = /frite|croquette|pan[ée]e?s?\b|cordon|burger|tartiflette|raclette|fondue|gratin|lasagne|pizza|vol-au-vent|dauphinois|pinsa/i;
// Type de la recette : le champ p ; sinon (recette de famille) on le devine avec les ingrédients
function eqType(r){ if(!r) return null; let p=r.p;
  if(!p){ const t=norm((r.nom||"")+" "+(r.ing||[]).map(i=>i[0]).join(" "));
    p=/saumon|cabillaud|thon|colin|merlu|poisson|crevette|scampi|moule|maquereau|gambas|truite/.test(t)?"poisson"
     :/poulet|dinde|volaille|canard/.test(t)?"volaille"
     :/boeuf|steak|hache|veau|americain/.test(t)?"boeuf"
     :/porc|lardon|jambon|saucisse|bacon|chipolata|boudin|merguez/.test(t)?"porc"
     :(r.ing||[]).some(i=>i[3]==="bou")?null:"vege"; }
  return p; }
const eqGroupe = p => p==="poisson"?"poisson":p==="volaille"?"volaille":(p==="vege"||p==="oeufs")?"vege":(p==="boeuf"||p==="porc"||p==="veau")?"rouge":"autre";
const eqLegumes = r => r.f==="legumes" || (r.ing||[]).some(i=>i[3]==="fl" && !EQ_SANS_LEGUME.test(norm(i[0])));
const eqLourd = r => EQ_LOURD.test(r.nom||"") || r.f==="pdt"&&/frite/i.test((r.nom||"")+(r.acc||""));
function eqCompte(w){ const out=outList(w.exterieur), c={soirs:0,vege:0,poisson:0,volaille:0,rouge:0,lourd:0,legumes:0};
  (w.menu||[]).forEach((id,d)=>{ const r=BYID[id]; if(!r||out.includes(d)) return; c.soirs++;
    const g=eqGroupe(eqType(r)); if(c[g]!==undefined) c[g]++; if(eqLourd(r)) c.lourd++; if(eqLegumes(r)) c.legumes++; });
  return c; }
function eqConseils(c){ const l=[], n=c.soirs, s=(k,u,p)=>k>1?p:u;
  if(!n) return l;
  if(!c.poisson) l.push("Pas de poisson cette semaine : pensez à en ajouter un.");
  if(c.rouge>EQ_REPERES.rouge) l.push(c.rouge+" soirs de viande rouge ou de porc : un peu beaucoup. Deux au plus, c'est bien.");
  if(!c.vege) l.push("Aucun soir végétarien : essayez-en un, c'est léger et pas cher.");
  if(c.legumes<Math.min(EQ_REPERES.legumes,n)) l.push("Des légumes seulement "+c.legumes+" soir"+s(c.legumes,"","s")+" sur "+n+" : ajoutez-en dans un ou deux plats.");
  if(c.lourd>=3) l.push(c.lourd+" plats lourds (frites, gratin, pané…) : variez avec un plat plus léger.");
  if(!l.length) l.push("Bravo, c'est bien équilibré : du poisson, du végétarien et des légumes presque tous les soirs.");
  else if(c.legumes>=Math.min(EQ_REPERES.legumes,n)&&l.length<3) l.push("Bien : des légumes presque tous les soirs.");
  return l.slice(0,3); }
function eqHtml(w,titre){ const c=eqCompte(w); if(!c.soirs) return "";
  const lignes=[["Végétarien","vege",EQ_REPERES.vege,"au moins 1","min"],["Poisson","poisson",EQ_REPERES.poisson,"au moins 1","min"],["Volaille","volaille",null,"",""],
    ["Viande rouge ou porc","rouge",EQ_REPERES.rouge,"2 au plus","max"],["Plats lourds","lourd",null,"",""],["Avec des légumes","legumes",EQ_REPERES.legumes,"au moins 4","min"]];
  const rows=lignes.map(([lab,k,rep,txt,sens])=>{ const v=c[k]; const mauvais=rep!=null&&(sens==="min"?v<Math.min(rep,c.soirs):v>rep);
    return `<div class="eqrow"><span class="eqlab">${lab}</span><span class="eqtrack" aria-hidden="true"><i class="${rep==null?"":mauvais?"warn":"ok"}" style="width:${Math.round(100*v/c.soirs)}%"></i></span><b class="eqval ${mauvais?"warn":""}">${v}<small> / ${c.soirs}</small></b></div>`; }).join("");
  return `<div class="panel eqpanel"><h3 class="eqtitre">${esc(titre)}</h3>${rows}
    <ul class="eqtips">${eqConseils(c).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
    <p class="note">Repères : au moins 1 poisson, au moins 1 végétarien, viande rouge 2 au plus, légumes au moins 4 soirs. Les soirs sans repas ne comptent pas.</p></div>`; }
function renderEquilibre(){
  const cet=$("msec-cette"), suiv=$("msec-suivante"); if(!cet||!suiv) return;
  const place=(id,parent,apres)=>{ let d=$(id); if(!d){ d=document.createElement("div"); d.id=id; d.className="eqbox"; parent.insertBefore(d,apres?apres.nextSibling:null); } return d; };
  const a=place("equilibre-cette",cet,$("days")), b=place("equilibre-suivante",suiv,$("nextweek"));
  const off=state.weekOffset, w0=donneesSemaine(off);
  a.innerHTML=w0?eqHtml(w0,"Équilibre de la semaine"):"";
  const w1=off===0?donneesSemaine(1):null; b.innerHTML=w1?eqHtml(w1,"Équilibre de la semaine prochaine"):""; }
