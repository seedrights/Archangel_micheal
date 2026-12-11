import Admin from './Admin.jsx';
import Result from './Result.jsx';
import Sanctuary from './Sanctuary.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const signs = [
  ['Capricorn','♑','December 22 – January 19','Your steady spirit is a gift. Give yourself permission to rest as you build the life you desire.'],
  ['Aquarius','♒','January 20 – February 18','Your unique perspective brings light to the world. Trust that belonging never requires you to be less yourself.'],
  ['Pisces','♓','February 19 – March 20','Your tender heart holds deep wisdom. Protect your peace and let your intuition guide your next gentle step.'],
  ['Aries','♈','March 21 – April 19','Your courage can open new doors. Let patience walk beside your fire, and trust that small beginnings matter.'],
  ['Taurus','♉','April 20 – May 20','There is strength in your grounded heart. Welcome the comfort you deserve and leave room for beautiful change.'],
  ['Gemini','♊','May 21 – June 20','Your curious spirit is ready for a fresh perspective. Give your thoughts room to settle and listen to what feels true.'],
  ['Cancer','♋','June 21 – July 22','The care you give so freely is something you deserve, too. Let yourself receive the warmth and support around you.'],
  ['Leo','♌','July 23 – August 22','Your light shines most brightly when you are simply yourself. Make space for joy, generosity, and a little tenderness.'],
  ['Virgo','♍','August 23 – September 22','Your thoughtful nature is a quiet blessing. Release the need for perfection and honor how far you have already come.'],
  ['Libra','♎','September 23 – October 22','Your heart seeks harmony and connection. Remember that your own needs belong in the balance, too.'],
  ['Scorpio','♏','October 23 – November 21','Your depth carries the power to transform. Trust yourself to release what is heavy and welcome a gentler chapter.'],
  ['Sagittarius','♐','November 22 – December 21','Your hopeful spirit knows there is more to discover. Let your next adventure begin with kindness toward yourself.']
];
function getSign(date) { const [,m,d] = date.split('-').map(Number); const cutoffs = [20,19,21,20,21,21,23,23,23,23,22,22]; return signs[m - (d < cutoffs[m-1] ? 1 : 0)] || signs[0]; }
const questions = [
  { eyebrow:'A LITTLE ABOUT YOU', title:'When were you born?', description:'The stars can offer a little perspective on the beautiful soul you are.', key:'birth', type:'date' },
  { eyebrow:'YOUR HEART’S DIRECTION', title:'What brings you here today?', description:'Choose the part of your life that is calling for a little light.', key:'focus', options:[['Love & relationships','For matters close to the heart','♡'],['Inner peace','To feel more grounded and at ease','☾'],['Life’s path','For clarity on what comes next','✧'],['Family & connection','To nurture the bonds that matter','⌂']] },
  { eyebrow:'A LITTLE CLOSER', title:'How is your heart feeling?', description:'There is no right answer. Simply choose what feels closest.', key:'relationship', options:[['Hopeful','I’m open to what may come','✧'],['Seeking connection','I’m longing to feel closer to someone','♡'],['Healing','I’m finding my way through a difficult season','☾'],['Uncertain','I’m not quite sure where I stand','✦']] },
  { eyebrow:'LAY DOWN YOUR WORRIES', title:'What feels heavy right now?', description:'You don’t have to carry everything alone.', key:'challenge', options:[['Heartbreak or loss','I’m holding pain from the past','♡'],['Fear of the unknown','I’m worried about what lies ahead','☾'],['Feeling stuck','I’m ready for something to change','✧'],['Feeling alone','I could use a little more support','✦']] },
  { eyebrow:'A WISH FOR YOUR SOUL', title:'What does your heart need?', description:'Let this be a small intention for the days ahead.', key:'need', options:[['Peace','A quieter mind and a gentler heart','☾'],['Courage','Strength to take the next step','✦'],['Love','Warmth, connection, and belonging','♡'],['Clarity','A little light for the road ahead','✧']] }
];
const focusText = {'Love & relationships':'In matters of the heart, may you remember that you are worthy of a love that feels kind, honest, and safe.','Inner peace':'May you find small moments of stillness, and the grace to meet yourself with patience.','Life’s path':'Even when the way ahead feels unclear, you are allowed to take it one gentle step at a time.','Family & connection':'May the bonds that nourish you grow stronger, and may compassion guide the conversations ahead.'};
const challengeText = {'Heartbreak or loss':'What you have carried deserves tenderness. Healing can unfold at its own pace.','Fear of the unknown':'You do not need to see the whole path to take your next step.','Feeling stuck':'A quiet season is not a wasted one. New beginnings often start gently.','Feeling alone':'You deserve care and connection. Consider reaching out to someone you trust.'};
const relationshipText = {'Hopeful':'Let that hope be a small light to carry with you.','Seeking connection':'May you find the courage to invite genuine connection into your life.','Healing':'Be gentle with yourself as you heal; there is no timetable for your heart.','Uncertain':'It is okay not to have every answer today.'};
const needText = {'Peace':'a peaceful heart and moments of rest','Courage':'courage for the next step','Love':'loving connection and a sense of belonging','Clarity':'clarity and light for the path ahead'};
function Brand({onClick}) { return <button className="brand" onClick={onClick} aria-label="Archangel Michael, return to beginning"><span className="brand-symbol" aria-hidden="true">✥</span><span>Archangel Michael</span></button> }
function App() {
 const [birthStage,setBirthStage]=useState(0); const birthTimer=useRef(null); const [birthParts,setBirthParts]=useState({year:'',month:'',day:''}); const [screen,setScreen]=useState(-1); const [answers,setAnswers]=useState({}); const [note,setNote]=useState(''); const [error,setError]=useState(false); const [leaving,setLeaving]=useState(false); const timer=useRef(null); const heading=useRef(null);
 useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(birthTimer.current)},[]);
 useEffect(()=>{ if(screen>=0) heading.current?.focus({preventScroll:true}); else {setAnswers({});setNote('');setBirthStage(0);setBirthParts({year:'',month:'',day:''})} },[screen,birthStage]);
 const [enteringLight, setEnteringLight] = useState(false);
 const go = (n, stage = birthStage) => {
   if (leaving) return;
   clearTimeout(birthTimer.current);
   setError(false);
   setLeaving(true);
   const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const crossing = n === questions.length && !reduced;
   setEnteringLight(crossing);
   timer.current = setTimeout(() => {
     setBirthStage(stage);
     setScreen(n);
     setLeaving(false);
     setEnteringLight(false);
     window.scrollTo(0, 0);
   }, reduced ? 0 : crossing ? 1100 : 320);
 };
 const reset=()=>go(-1);
 const next=()=>{if(!answers[questions[screen].key]){setError(true);return} if(screen===0 && (answers.birth > new Date().toLocaleDateString('en-CA') || answers.birth < '1900-01-01')){setError(true);return} go(screen+1)};
 const autoBirth=(part,value)=>{clearTimeout(birthTimer.current); const updated={...birthParts,[part]:value};setBirthParts(updated);setError(false);const now=new Date();if(part==='year' && /^\d{4}$/.test(value) && +value>=1900 && +value<=now.getFullYear())birthTimer.current=setTimeout(()=>go(0,1),500);if(part==='month' && value)birthTimer.current=setTimeout(()=>go(0,2),350);};
 const birthNext=()=>{const {year,month,day}=birthParts; const now=new Date(); if(birthStage===0){if(!/^\d{4}$/.test(year)||+year<1900||+year>now.getFullYear()){setError(true);return}setError(false);go(0,1);return} if(birthStage===1){if(!month){setError(true);return}setError(false);go(0,2);return} const date=new Date(+year,+month-1,+day); if(!day||date.getFullYear()!==+year||date.getMonth()!==+month-1||date.getDate()!==+day||date>now){setError(true);return} setAnswers({...answers,birth:`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`});go(1)};
 const select=(key,value)=>{if(leaving)return;setAnswers({...answers,[key]:value});setError(false);if(key!=='birth')go(screen+1)};
 const q=questions[screen]; const sign=screen===5 ? getSign(answers.birth) : null;
 return <div className="app"><Sanctuary step={screen} birthStage={birthStage} enteringLight={enteringLight} /><header><Brand onClick={reset}/></header><div inert={leaving ? '' : undefined} aria-busy={leaving} className={`experience ${leaving ? 'is-leaving' : ''}`}>
 {screen===-1 ? <main className="hero"><div className="hero-aura" aria-hidden="true"/><div className="hero-copy"><h1>Protection of<br/><em>Archangel</em></h1><p className="intro">Bring what’s on your heart. Take a moment with God.</p><button className="primary" onClick={()=>go(0)}>Begin your journey <span>→</span></button></div></main> : screen<5 ? <main className="journey"><div className="journey-top"><button className="back" onClick={()=>{if(screen===0 && birthStage>0){clearTimeout(birthTimer.current);setError(false);go(0,birthStage-1)}else go(screen-1)}}>← <span>Go back</span></button><div className="step-label">{screen+1} <span>of</span> 5</div></div><div className="progress" aria-label={`Question ${screen+1} of 5`}><div style={{width:`${(screen+1)*20}%`}}/></div><section className="question"><div className="question-glow" aria-hidden="true"/><h1 ref={heading} tabIndex="-1">{screen===0 ? ["What year were you born?","What month were you born?","And what day?"][birthStage] : q.title}</h1>{q.type==='date' ? <div className="date-wrap">{birthStage===0 ? <><label htmlFor="birth-year">Year of birth</label><input id="birth-year" type="number" inputMode="numeric" placeholder="e.g. 1975" min="1900" max={new Date().getFullYear()} value={birthParts.year} onChange={e=>autoBirth('year',e.target.value)} onKeyDown={e=>{if(e.key==='Enter')birthNext()}} /></> : birthStage===1 ? <><label htmlFor="birth-month">Month of birth</label><select id="birth-month" value={birthParts.month} onChange={e=>autoBirth('month',e.target.value)}><option value="">Choose your month</option>{Array.from({length:12},(_,i)=><option key={i} value={String(i+1)}>{new Date(2000,i,1).toLocaleString('en',{month:'long'})}</option>)}</select></> : <><label htmlFor="birth-day">Day of birth</label><input id="birth-day" type="number" inputMode="numeric" placeholder="e.g. 15" min="1" max="31" value={birthParts.day} onChange={e=>autoBirth('day',e.target.value)} onKeyDown={e=>{if(e.key==='Enter')birthNext()}} /><button className="day-next" type="button" onClick={birthNext} disabled={leaving} aria-label="Continue to the next question">→</button></>}</div> : <div className="options" role="group" aria-label={q.title}>{q.options.map(([value,desc,icon])=><button key={value} disabled={leaving} className={`option ${answers[q.key]===value?'selected':''}`} aria-pressed={answers[q.key]===value} onClick={()=>select(q.key,value)}><span className="option-copy"><strong>{value}</strong></span><span className="radio"/></button>)}</div>}{error && <p className="error" role="alert">{screen===0?'Please enter a valid '+['year','month','day'][birthStage]+'.':'Please choose an answer to continue.'}</p>}{screen > 0 && <p className="selection-hint">Choose one to continue</p>}</section></main> : <Result
   heading={heading}
   sign={sign}
   reset={reset}
   reflection={[focusText[answers.focus], challengeText[answers.challenge], relationshipText[answers.relationship]].join(' ')}
   prayer={needText[answers.need]}
 /> }
 </div><a className="admin-star" href="/admin" target="_blank" rel="noopener noreferrer" aria-label="Open admin portal in a new tab" title="Admin sign-in">✦</a></div>
}

const isAdmin = /^\/admin\/?$/.test(window.location.pathname);
createRoot(document.getElementById('root')).render(isAdmin ? <Admin /> : <App />);
