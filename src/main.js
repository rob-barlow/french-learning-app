import "./style.css";
import VERBS from "./data/verbs.js";

const $ = id => document.getElementById(id);
const PERSONS = ['je','tu','il/elle','nous','vous','ils/elles'];
const TENSES = {present:'présent',imparfait:'imparfait',passe_compose:'passé composé',futur_simple:'futur simple'};
const KEY = 'frverbs.v1';

// ---- persistence (localStorage may be unavailable) ----
let store = {settings:{mode:'meaning',dir:'fr-en',tier:'100'},boxes:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.settings)store=Object.assign(store,s)}catch(e){}
const save = () => {try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};

// ---- text helpers ----
const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const norm = s => s.toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const meanings = en => en.split(/[,;]/).map(m=>norm(m.replace(/\([^)]*\)/g,'')).replace(/^to /,'')).filter(Boolean);
const dropPronoun = s => s.replace(/^(je|j'|tu|il|elle|on|nous|vous|ils|elles)\s*/,'');

// ---- state ----
let cur=null,last=null,answered=false,wasCorrect=false;
const sess = {c:0,t:0,streak:0};

function pool(){const n=+$('tier').value;return VERBS.filter(v=>v.rank<=n)}
// Deck: every verb appears once per pass; wrong answers are re-queued once, a few cards later.
let deck=[];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(){
  if(!deck.length){
    deck=shuffle(pool().slice());
    if(deck.length>1&&deck[0].verb===last)deck.push(deck.shift());
  }
  return deck.shift();
}
function newCard(){
  const v=pick();last=v.verb;answered=false;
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
  h+='<table>'+Object.keys(TENSES).map(t=>'<tr><td>'+TENSES[t]+'</td><td>'+cj[t].map(x=>x||'—').join(', ')+'</td></tr>').join('')+
     '<tr><td>participe passé</td><td>'+v.past_participle+' (aux. '+v.auxiliary+')</td></tr></table>';
  r.innerHTML=h;
  r.querySelector('.big').textContent=expectedText()+(cur.mode==='meaning'?'   ('+(($('dir').value==='fr-en')?v.verb:v.english)+')':'');
  r.querySelector('.fr').textContent=v.example_fr;
  r.querySelector('.en').textContent=v.example_en;
  $('answer').disabled=true;$('submit').classList.add('hidden');
  $('actions1').classList.add('hidden');$('actions2').classList.remove('hidden');
  $('override').classList.toggle('hidden',wasCorrect);
  sess.t++;
  if(wasCorrect){sess.c++;sess.streak++}else sess.streak=0;
  const b=store.boxes[v.verb]||0;
  store.boxes[v.verb]=wasCorrect?Math.min(4,b+1):0;
  if(!wasCorrect&&!deck.some(d=>d.verb===v.verb))deck.splice(Math.min(deck.length,6),0,v);
  save();stats();
  $('next').focus();
}

function stats(){
  $('sCorrect').textContent=sess.c;$('sTotal').textContent=sess.t;$('sStreak').textContent=sess.streak;
  $('sLearned').textContent=Object.values(store.boxes).filter(b=>b>=3).length;
}

// ---- events ----
$('form').addEventListener('submit',e=>{
  e.preventDefault();
  if(answered){newCard();return}
  const g=grade($('answer').value);
  if(g)show(g);
});
$('dunno').addEventListener('click',()=>{if(!answered)show('skip')});
$('next').addEventListener('click',newCard);
$('override').addEventListener('click',()=>{
  if(wasCorrect)return;
  wasCorrect=true;sess.c++;sess.streak++;
  store.boxes[cur.v.verb]=1;deck=deck.filter(d=>d.verb!==cur.v.verb);save();stats();$('override').classList.add('hidden');
});
$('reset').addEventListener('click',()=>{
  if(!confirm('Reset all learning progress?'))return;
  store.boxes={};deck=[];save();sess.c=sess.t=sess.streak=0;stats();newCard();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&answered&&!['override','reset','next'].includes(document.activeElement.id)){e.preventDefault();newCard()}
});
function syncSettings(){
  $('dirWrap').classList.toggle('hidden',$('mode').value==='conj');
  store.settings={mode:$('mode').value,dir:$('dir').value,tier:$('tier').value};save();
}
['mode','dir','tier'].forEach(id=>$(id).addEventListener('change',()=>{syncSettings();deck=[];newCard()}));

// ---- init ----
if(!VERBS.length){
  document.querySelector('main').innerHTML='<p>Could not load verb data.</p>';
}else{
  $('mode').value=store.settings.mode;$('dir').value=store.settings.dir;$('tier').value=store.settings.tier;
  syncSettings();stats();newCard();
}
