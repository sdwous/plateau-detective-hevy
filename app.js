'use strict';
/* Plateau Detective — pure analysis core (testable in Node) + browser UI. */
const e1rm=(w,r)=>r<=1?w:w*(1+r/30); // Epley
function slopePctPerWeek(pts){ // pts: [{t:ms,y}] least squares, % of mean per week
  if(pts.length<2)return 0;const t0=pts[0].t,x=pts.map(p=>(p.t-t0)/6048e5),y=pts.map(p=>p.y);
  const mx=x.reduce((a,b)=>a+b)/x.length,my=y.reduce((a,b)=>a+b)/y.length;
  let n=0,d=0;x.forEach((v,i)=>{n+=(v-mx)*(y[i]-my);d+=(v-mx)**2});return d? (n/d)/my*100:0;}
function analyse(sessions){ // sessions sorted asc: {date,topWeight,topReps,volumeKg,sets}
  const s=[...sessions].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const pts=s.map(x=>({t:+new Date(x.date),y:e1rm(x.topWeight,x.topReps)}));
  const recent=pts.slice(-6),slope=slopePctPerWeek(recent);
  const plateau=s.length>=5&&Math.abs(slope)<=0.5;
  const half=Math.floor(s.length/2),avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
  const volNow=avg(s.slice(half).map(x=>x.volumeKg)),volPrev=avg(s.slice(0,half).map(x=>x.volumeKg));
  const volDelta=volPrev?(volNow-volPrev)/volPrev*100:0;
  const lastE=pts.length?pts[pts.length-1].y:0;
  const intensity=s.length?avg(s.slice(-4).map(x=>x.topWeight/Math.max(1,e1rm(x.topWeight,x.topReps)))):0;
  const gaps=[];for(let i=1;i<s.length;i++)gaps.push((new Date(s[i].date)-new Date(s[i-1].date))/864e5);
  const gapNow=avg(gaps.slice(-3)),gapPrev=avg(gaps.slice(0,-3))||gapNow;
  const causes=[
    {id:'fatigue',label:'Volume spike / accumulated fatigue',score:Math.max(0,volDelta-10),
     evidence:`Weekly volume ${volDelta>=0?'+':''}${volDelta.toFixed(0)}% vs previous block`,
     fix:'Deload one week: keep top set, cut back-off sets by 40%, then retest.'},
    {id:'intensity',label:'Intensity creep (grinding near-max too often)',score:Math.max(0,(intensity-0.88)*300),
     evidence:`Top sets average ${(intensity*100).toFixed(0)}% of estimated 1RM`,
     fix:'Cap top set at RPE 8 (≈88% e1RM) for 3 sessions; add one back-off set instead.'},
    {id:'frequency',label:'Frequency drop',score:Math.max(0,(gapNow-gapPrev)*8),
     evidence:`Gap between sessions ${gapPrev.toFixed(1)}d → ${gapNow.toFixed(1)}d`,
     fix:'Add one light technique session (+48h from heavy day), 60% load, 4×5.'},
    {id:'stale',label:'Stale stimulus (same variation too long)',score:s.length>10?18:0,
     evidence:`${s.length} sessions of the same variation logged`,
     fix:'Swap to a close variation for 4 weeks (pause / tempo / different grip), keep load progression.'}
  ].sort((a,b)=>b.score-a.score);
  const top=causes[0],confidence=s.length>=10?'High':s.length>=6?'Medium':'Low — log more sessions';
  const nextLoad=s.length?Math.round((s[s.length-1].topWeight*(plateau?0.95:1.025))/2.5)*2.5:0;
  return {sessions:s.length,slopePctPerWeek:+slope.toFixed(2),plateau,volDelta:+volDelta.toFixed(1),
    latestE1rm:+lastE.toFixed(1),causes,verdict:plateau?top:null,confidence,
    prescription:plateau?{action:top.fix,topSetKg:nextLoad,rule:'Change ONE variable; judge after 3 sessions.'}
      :{action:'Progressing — add 2.5% to top set, keep everything else.',topSetKg:nextLoad,rule:'Do not fix what is moving.'}};}
/* Synthetic judge-demo data (labelled): bench stalls while volume climbs. */
function demoData(){const out=[],start=new Date('2026-09-07');
  for(let i=0;i<14;i++){const d=new Date(start);d.setDate(d.getDate()+i*4);
    const w=i<7?80+i*2.5:95,vol=4200+i*260;
    out.push({date:d.toISOString().slice(0,10),exercise:'Bench Press',topWeight:w,topReps:i<7?5:4,volumeKg:vol,sets:5});}
  for(let i=0;i<12;i++){const d=new Date(start);d.setDate(d.getDate()+i*5+1);
    out.push({date:d.toISOString().slice(0,10),exercise:'Squat',topWeight:110+i*2.5,topReps:5,volumeKg:6000+i*120,sets:5});}
  return out;}
/* Map Hevy API workouts -> sessions for one exercise title. */
function fromHevyWorkouts(workouts,title){const out=[];
  for(const wk of workouts||[])for(const ex of wk.exercises||[]){
    if(title&&ex.title!==title)continue;const sets=(ex.sets||[]).filter(s=>s.weight_kg&&s.reps);
    if(!sets.length)continue;const top=sets.reduce((a,b)=>e1rm(b.weight_kg,b.reps)>e1rm(a.weight_kg,a.reps)?b:a);
    out.push({date:(wk.start_time||wk.created_at||'').slice(0,10),exercise:ex.title,
      topWeight:top.weight_kg,topReps:top.reps,sets:sets.length,
      volumeKg:sets.reduce((a,s)=>a+s.weight_kg*s.reps,0)});}
  return out;}
if(typeof module!=='undefined')module.exports={e1rm,slopePctPerWeek,analyse,demoData,fromHevyWorkouts};
/* ---- Browser UI ---- */
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id);let data=demoData();
  function render(){const lifts=[...new Set(data.map(d=>d.exercise))];
    if(!$('lift').options.length)lifts.forEach(l=>$('lift').add(new Option(l)));
    const rows=data.filter(d=>d.exercise===$('lift').value||d.exercise===lifts[0]);
    const a=analyse(rows);
    $('kpis').innerHTML=[['Sessions',a.sessions],['Latest e1RM',a.latestE1rm+' kg'],
      ['Trend',a.slopePctPerWeek+'%/wk'],['Plateau?',a.plateau?'YES':'No']]
      .map(([k,v])=>`<div class="card"><div class="mut">${k}</div><div class="big">${v}</div></div>`).join('');
    $('verdict').innerHTML=a.verdict?`<p><b>${a.verdict.label}</b> (confidence: ${a.confidence})</p><p>${a.verdict.evidence}.</p>`
      +a.causes.map(c=>`<p class="mut">${c.label}<span class="bar"><i style="width:${Math.min(100,c.score)}%"></i></span>${c.evidence}</p>`).join('')
      :`<p>No plateau detected (confidence: ${a.confidence}). Keep progressing.</p>`;
    $('rx').innerHTML=`<p>${a.prescription.action}</p><p class="big">${a.prescription.topSetKg} kg</p><p class="mut">${a.prescription.rule}</p>`;
    $('evidence').innerHTML='<table><tr><th>Date</th><th>Top set</th><th>e1RM</th><th>Volume</th></tr>'
      +rows.slice(-8).map(r=>`<tr><td>${r.date}</td><td>${r.topWeight}×${r.topReps}</td><td>${e1rm(r.topWeight,r.topReps).toFixed(1)}</td><td>${Math.round(r.volumeKg)} kg</td></tr>`).join('')+'</table>';
    const c=$('chart'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
    const ys=rows.map(r=>e1rm(r.topWeight,r.topReps)),mn=Math.min(...ys)*.97,mx=Math.max(...ys)*1.02;
    ctx.strokeStyle='#3fb950';ctx.lineWidth=3;ctx.beginPath();
    ys.forEach((y,i)=>{const x=40+i*(c.width-80)/(ys.length-1||1),yy=c.height-30-(y-mn)/(mx-mn)*(c.height-60);
      i?ctx.lineTo(x,yy):ctx.moveTo(x,yy);ctx.fillStyle='#58a6ff';ctx.fillRect(x-3,yy-3,6,6);});ctx.stroke();}
  $('demo').onclick=()=>{data=demoData();$('lift').innerHTML='';$('status').textContent='Synthetic demo data loaded.';render();};
  $('lift').onchange=render;
  const HEVY_CLIENT_ID='92459869ccf092b2ab1ff1267baeb77a';
  const HEVY_REDIRECT_URI='https://sdwous.github.io/plateau-detective-hevy/';
  function hevyAuthorizeUrl(state){return 'https://hevy.com/oauth/authorize?client_id='+encodeURIComponent(HEVY_CLIENT_ID)
    +'&redirect_uri='+encodeURIComponent(HEVY_REDIRECT_URI)+'&state='+encodeURIComponent(state);}
  $('connect').onclick=()=>{const state=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now());
    sessionStorage.setItem('hevy_oauth_state',state);location.href=hevyAuthorizeUrl(state);};
  const params=new URLSearchParams(location.search);
  if(params.get('code')){const ok=params.get('state')&&params.get('state')===sessionStorage.getItem('hevy_oauth_state');
    $('status').textContent='Hevy authorization code received'+(ok?' (state verified)':'')+'. Exchanging it for an access token requires a backend, because the client secret must never live in the browser — so live account data is not loaded here yet. The labelled demo data below still works, and JSON import stays fully local.';
    history.replaceState(null,'',location.pathname);}
  document.querySelector('label').onclick=()=>$('file').click();
  $('file').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{
    const j=JSON.parse(t);data=fromHevyWorkouts(j.workouts||j);$('lift').innerHTML='';
    $('status').textContent=`Imported ${data.length} sessions from your file — nothing was uploaded.`;render();});};
  render();}
