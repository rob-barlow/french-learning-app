import "./style.css";
import VERBS from "./data/verbs.js";

const $ = id => document.getElementById(id);
const PERSONS = ['je','tu','il/elle','nous','vous','ils/elles'];
const TENSES = {present:'présent',imparfait:'imparfait',passe_compose:'passé composé',futur_simple:'futur simple'};
const KEY = 'frverbs.v1';

// ---- persistence (localStorage may be unavailable) ----
let store = {settings:{mode:'meaning',dir:'fr-en',tier:'100',pile:'all'},piles:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.settings)store=Object.assign(store,s)}catch(e){}
store.piles = store.piles || {};
store.settings.pile = store.settings.pile || 'all';
const PILES = {dont:"Don't know",sometimes:'Know sometimes',always:'Know every time'};
const save = () => {try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};

// ---- text helpers ----
const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const norm = s => s.toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const meanings = en => en.split(/[,;]/).map(m=>norm(m.replace(/\([^)]*\)/g,'')).replace(/^to /,'')).filter(Boolean);
const dropPronoun = s => s.replace(/^(je|j'|tu|il|elle|on|nous|vous|ils|elles)\s*/,'');

// ---- state ----
let cur=null,last=null,answered=false,wasCorrect=false;
const sess = {c:0,t:0,streak:0};

function inPool(v){
  const p=$('pile').value,n=+$('tier').value;
  if(p==='all')return v.rank<=n;
  if(p==='notmastered')return v.rank<=n&&store.piles[v.verb]!=='always';
  return store.piles[v.verb]===p; // a specific pile ignores the tier limit
}
function pool(){return VERBS.filter(inPool)}
// Deck: every verb appears once per pass; wrong answers are re-queued once, a few cards later.
let deck=[];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(){
  while(deck.length&&!inPool(deck[0]))deck.shift(); // drop cards moved out of this pile
  if(!deck.length){
    deck=shuffle(pool().slice());
    if(deck.length>1&&deck[0].verb===last)deck.push(deck.shift());
  }
  return deck.shift();
}
function newCard(){
  const v=pick();answered=false;
  $('pileBtns').textContent='';
  if(!v){
    cur=null;
    $('tag').textContent='';$('prompt').textContent='Nothing here yet';
    $('sub').textContent='No verbs in this selection. Pick another pile, or answer some cards first.';
    $('answer').value='';$('answer').disabled=true;
    $('result').className='hidden';$('actions2').classList.add('hidden');
    $('actions1').classList.add('hidden');$('submit').classList.add('hidden');
    return;
  }
  last=v.verb;
  const mode=$('mode').value;
  cur={v,mode};
  if(mode==='conj'){
    const ts=Object.keys(TENSES).filter(t=>v.conjugations[t].some(x=>x));
    const t=ts[Math.floor(Math.random()*ts.length)];
    const ps=v.conjugations[t].map((x,i)=>x?i:-1).filter(i=>i>=0);
    const pi=ps[Math.floor(Math.random()*ps.length)];
    cur.t=t;cur.pi=pi;cur.expected=v.conjugations[t][pi];
    $('tag').textContent='Conjugate · '+TENSES[t];
    $('prompt').textContent=v.verb;
    $('sub').textContent=v.english+' — '+PERSONS[pi];
  }else if($('dir').value==='fr-en'){
    $('tag').textContent='French → English';
    $('prompt').textContent=v.verb;
    $('sub').textContent='#'+v.rank;
  }else{
    $('tag').textContent='English → French';
    $('prompt').textContent=v.english;
    $('sub').textContent='Type the infinitive · #'+v.rank;
  }
  $('answer').value='';$('answer').disabled=false;
  $('result').className='hidden';$('actions2').classList.add('hidden');
  $('actions1').classList.remove('hidden');$('submit').classList.remove('hidden');
  $('answer').focus();
}

function grade(input){
  const a=norm(input);if(!a)return null;
  if(cur.mode==='conj'){
    const exp=norm(cur.expected),expB=dropPronoun(exp);
    const cand=[a,dropPronoun(a)];
    if(cand.some(x=>x===exp||x===expB))return'ok';
    if(cand.some(x=>strip(x)===strip(exp)||strip(x)===strip(expB)))return'near';
    return'bad';
  }
  if($('dir').value==='fr-en'){
    const m=meanings(cur.v.english),x=a.replace(/^to /,'');
    if(m.includes(x))return'ok';
    if(m.map(strip).includes(strip(x)))return'near';
    return'bad';
  }
  const exp=norm(cur.v.verb);
  if(a===exp)return'ok';
  if(strip(a)===strip(exp))return'near';
  return'bad';
}

function expectedText(){
  if(cur.mode==='conj')return cur.expected;
  return $('dir').value==='fr-en'?cur.v.english:cur.v.verb;
}

function show(g){
  answered=true;
  wasCorrect=g!=='bad';
  const r=$('result');
  const label=g==='ok'?'Correct!':g==='near'?'Nearly — watch the accents':g==='skip'?'The answer is':'Not quite';
  const cls=g==='skip'?'bad':g;
  r.className='result '+cls;
  const v=cur.v,cj=v.conjugations;
  let h='<div>'+label+'</div><div class="big"></div>';
  h+='<div class="ex"><div class="fr"></div><div class="en"></div></div>';
  h+='<details class="conj"><summary>Conjugations</summary><table>'+Object.keys(TENSES).map(t=>'<tr><td>'+TENSES[t]+'</td><td>'+cj[t].map(x=>x||'—').join(', ')+'</td></tr>').join('')+
     '<tr><td>participe passé</td><td>'+v.past_participle+' (aux. '+v.auxiliary+')</td></tr></table></details>';
  r.innerHTML=h;
  r.querySelector('.big').textContent=expectedText()+(cur.mode==='meaning'?'   ('+(($('dir').value==='fr-en')?v.verb:v.english)+')':'');
  r.querySelector('.fr').textContent=v.example_fr;
  r.querySelector('.en').textContent=v.example_en;
  $('answer').disabled=true;$('submit').classList.add('hidden');
  $('actions1').classList.add('hidden');$('actions2').classList.remove('hidden');
  $('override').classList.toggle('hidden',wasCorrect);
  sess.t++;
  if(wasCorrect){sess.c++;sess.streak++}else sess.streak=0;
  cur.prev=store.piles[v.verb]; // pile before this answer
  if(!wasCorrect){
    store.piles[v.verb]='dont';
    if(!deck.some(d=>d.verb===v.verb))deck.splice(Math.min(deck.length,6),0,v);
  }
  renderOffer();
  save();stats();renderPanel();
  $('next').focus();
}

function stats(){
  $('sCorrect').textContent=sess.c;$('sTotal').textContent=sess.t;$('sStreak').textContent=sess.streak;
  const c=Object.values(store.piles);
  $('sLearned').textContent=c.filter(p=>p==='always').length;
  $('sDont').textContent=c.filter(p=>p==='dont').length;
}

// ---- piles ----
function setPile(verb,pile){
  store.piles[verb]=pile;
  save();stats();renderPanel();
}
// After a correct answer, offer to promote the verb. Nothing leaves "dont" unless the user clicks.
function renderOffer(){
  const box=$('pileBtns');box.textContent='';
  if(!cur||!wasCorrect)return;
  const targets=!cur.prev?['always']:cur.prev==='dont'?['sometimes']:cur.prev==='sometimes'?['always']:[];
  targets.forEach(t=>{
    const verb=cur.v.verb,prev=cur.prev;
    const label=document.createElement('label');label.className='pilecheck';
    const cb=document.createElement('input');cb.type='checkbox'; // unchecked by default
    cb.addEventListener('change',()=>{
      if(cb.checked)setPile(verb,t);
      else if(prev)setPile(verb,prev); // unticking puts it back where it was
      else{delete store.piles[verb];save();stats();renderPanel()}
    });
    label.append(cb,t==='always'?' I know it every time':' Move to Know sometimes');
    box.appendChild(label);
  });
}

function renderPanel(){
  const root=$('pilesPanel');
  if(!$('piles').open)return;
  root.textContent='';
  Object.keys(PILES).forEach(p=>{
    const verbs=VERBS.filter(v=>store.piles[v.verb]===p);
    const h=document.createElement('h3');h.textContent=PILES[p]+' ('+verbs.length+')';root.appendChild(h);
    if(!verbs.length){const e=document.createElement('p');e.className='empty';e.textContent='Empty';root.appendChild(e);return}
    verbs.forEach(v=>{
      const row=document.createElement('div');row.className='prow';
      const t=document.createElement('span');t.className='ptxt';
      const b=document.createElement('b');b.textContent=v.verb;
      t.append(b,' — '+v.english);row.appendChild(t);
      Object.keys(PILES).filter(q=>q!==p).forEach(q=>{
        const btn=document.createElement('button');btn.type='button';btn.className='ghost small';
        btn.textContent='→ '+PILES[q];
        btn.addEventListener('click',()=>setPile(v.verb,q));
        row.appendChild(btn);
      });
      root.appendChild(row);
    });
  });
}
$('piles').addEventListener('toggle',renderPanel);

// ---- events ----
$('form').addEventListener('submit',e=>{
  e.preventDefault();
  if(!cur)return;
  if(answered){newCard();return}
  const g=grade($('answer').value);
  if(g)show(g);
});
$('dunno').addEventListener('click',()=>{if(cur&&!answered)show('skip')});
$('next').addEventListener('click',newCard);
$('override').addEventListener('click',()=>{
  if(wasCorrect)return;
  wasCorrect=true;sess.c++;sess.streak++;
  // the failure was a mistake: restore the previous pile and offer promotion
  if(cur.prev)store.piles[cur.v.verb]=cur.prev;else delete store.piles[cur.v.verb];
  deck=deck.filter(d=>d.verb!==cur.v.verb);
  save();stats();renderPanel();renderOffer();$('override').classList.add('hidden');
});
$('reset').addEventListener('click',()=>{
  if(!confirm('Reset all learning progress?'))return;
  store.piles={};deck=[];save();renderPanel();sess.c=sess.t=sess.streak=0;stats();newCard();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&answered&&!['override','reset','next'].includes(document.activeElement.id)){e.preventDefault();newCard()}
});
function syncSettings(){
  $('dirWrap').classList.toggle('hidden',$('mode').value==='conj');
  store.settings={mode:$('mode').value,dir:$('dir').value,tier:$('tier').value,pile:$('pile').value};save();
}
['mode','dir','tier','pile'].forEach(id=>$(id).addEventListener('change',()=>{syncSettings();deck=[];newCard()}));

// ---- init ----
if(!VERBS.length){
  document.querySelector('main').innerHTML='<p>Could not load verb data.</p>';
}else{
  $('mode').value=store.settings.mode;$('dir').value=store.settings.dir;$('tier').value=store.settings.tier;$('pile').value=store.settings.pile;
  syncSettings();stats();newCard();
}

// ---- sign-in (shared auth service; the session cookie is scoped to the parent domain) ----
const AUTH_URL = (import.meta.env.VITE_AUTH_URL || '').replace(/\/$/,'');
async function loadUser(){
  // wire the links first so they are never clickable in their placeholder state
  $('signin').href=AUTH_URL+'/login?return_to='+encodeURIComponent(location.href);
  $('signoutForm').action=AUTH_URL+'/logout';
  $('signoutReturn').value=location.href;
  let user=null;
  if(AUTH_URL){
    try{const r=await fetch(AUTH_URL+'/me',{credentials:'include'});if(r.ok)user=(await r.json()).user}catch(e){}
  }
  $('signin').classList.toggle('hidden',!AUTH_URL||!!user);
  $('who').classList.toggle('hidden',!user);
  $('signoutForm').classList.toggle('hidden',!user);
  $('who').textContent=user?user.name:'';
}
loadUser();
