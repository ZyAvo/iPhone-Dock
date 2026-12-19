// mon-ecran-version: 7ed30588
// QM27 (v200) : ce que rapportent quatre façons de répondre à la presse sur une saison (gentil, attentif au contexte, au hasard, esquive). Usage : node outils/dev/qm27-presse-essai.mjs
import fs from 'fs';import vm from 'vm';
const R=new URL('../../', import.meta.url).pathname;const c={console,Date,Math,JSON};c.globalThis=c;vm.createContext(c);
const L=['qm27-donnees.js','qm27-monde.js','qm27-noms-monde.js','qm27.js','qm27-club.js','qm27-carriere.js','qm27-domaine.js','qm27-vestiaire.js','qm27-presse.js','qm27-tactique.js','qm27-bureau.js','qm27-prix.js','qm27-europe.js','qm27-nations.js','qm27-caves.js','qm27-mondial.js', 'qm27-etranger.js'];for(const f of L)vm.runInContext(fs.readFileSync(R+f,'utf8'),c,{filename:f});
const {QM,QMP}=c;const G=['calme','humble','collectif','elogieux','respectueux','protecteur','confiant','drole','ambitieux','combatif','franc'];
const som=f=>{const w={eq:2.5,j:.5,aut:1.5,conf:1.5,supp:.7,rep:4,pr:.5};return Object.entries(f).reduce((s,[k,v])=>s+v*(w[k]||0),0)};
let sujets=0,lib=0;for(const s of Object.values(QMP.SUJETS)){sujets++;if(s.r.some(a=>a[0]!=='evasif'&&Object.keys(a[2]).length&&Object.values(a[2]).every(v=>v>=0)))lib++;}console.log('sujets avec réponse gratuite',lib,'/',sujets);
for(const pol of ['gentil','attentif','hasard','esquive']){const D={conf:0,supp:0,pr:0,rep:0,eq:0};let nq=0,use=0,prom=[0,0],rel=0,val=0;
 for(const g of [11,12,13,14]){const M=QM.nouveauMonde(g);const ids=Object.keys(M.clubs);const cl=ids[g*3];
  if(!M.clubs[cl].dom)M.clubs[cl].dom={supp:50};M.manager={club:cl,nom:'Test',confiance:60,rep:50,presse:50,objectif:{vise:8,txt:'top 8'},libre:false};const r=QM.hasard(g);let n=0;
  for(const S of M.calendrier){const m=S.matchs.find(m=>m.dom===cl||m.ext===cl);if(!m||m.ligue==='sixn'||m.ligue==='eu')continue;M.semaine=M.calendrier.indexOf(S);
   for(const o of S.matchs){if(o.ligue==='sixn'||!M.clubs[o.dom]||o.res)continue;const Y=QM.simulerMatch(M,o);o.res={score:Y.score};const T=M.tables[M.clubs[o.dom].ligue];
     for(const [id,k] of [[o.dom,0],[o.ext,1]]){const t=T&&T[id];if(!t)continue;const d=Y.score[k]-Y.score[1-k];t.pts=(t.pts||0)+(d>0?3:d===0?1:0);(t.forme=t.forme||[]).push(d>0?'V':d<0?'D':'N');}
     if(o===m){var X=Y;X.joueur=m.dom===cl?0:1;X.idMatch=m.id;}}
   const P=QMP.conference(M,X,3);for(const f of P.faits){prom[f.note==='Promesse tenue.'?0:1]++;for(const [l,v] of f.puces)maj(l,v);}
   while(!P.fin){const q=P.qs[P.i];let i=0;if(q.k==='relance')rel++;if(pol==='gentil'){i=q.r.map((a,i)=>[G.indexOf(a.ton)<0?99:G.indexOf(a.ton),i]).sort((a,b)=>a[0]-b[0])[0][1];}
     else if(pol==='attentif'){i=q.r.map((a,i)=>[som(QMP.ajuster?QMP.ajuster(M,P,q,a.ton,a.fx).fx:a.fx),i]).sort((a,b)=>b[0]-a[0])[0][1];}else if(pol==='hasard')i=Math.floor(r()*q.r.length);else i=-1;
     const pu=QMP.repondre(M,X,i)||[];nq++;const f=P.faits[P.faits.length-1];if(f.note&&/entendu|chanson/.test(f.note))use++;for(const [l,v] of pu)maj(l,v);}
   if(++n>=30)break;}}
 function maj(l,v){if(l==='Moral du groupe')D.eq+=v;else if(l==='Président')D.conf+=v;else if(l==='Supporters')D.supp+=v;else if(l==='Presse')D.pr+=v;else if(l==='Réputation')D.rep+=v;}
 console.log(pol.padEnd(9),'par saison :',Object.entries(D).map(([k,v])=>k+' '+(v/4).toFixed(0)).join(' · '),'| questions',(nq/4).toFixed(0),'usées',use,'promesses +/-',prom.join('/'),'relances',rel);}
