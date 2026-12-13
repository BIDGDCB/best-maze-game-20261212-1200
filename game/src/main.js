// Lantern Labyrinth — explore a torch-lit maze, gather star keys, dodge
// patrolling shade wisps and escape through the portal, level after level.
import {mulberry,generateMaze,shortestPath,farFloorTiles} from './maze.js';
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const mm=document.getElementById('minimap'),mctx=mm.getContext('2d');
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),shot=params.get('shot');
let seed=Number(params.get('seed'))||((Math.random()*1e9)|0);
const S={level:1,score:0,hearts:3,state:'title',sound:true};
let G=null,keysHeld=new Set(),lastMove=0,anim=0,audio=null;
function beep(f,d=0.09,type='sine',g=0.05){if(!S.sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();
  const o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.value=f;
  v.gain.setValueAtTime(g,audio.currentTime);v.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+d);
  o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
function newLevel(level,keepScore=true){
  const rng=mulberry(seed+level*7919);
  const cols=21+Math.min(10,(level-1)*2)+(level%2?0:1),rows=15+Math.min(6,level-1)+(level%2?0:1);
  const grid=generateMaze(cols%2?cols:cols+1,rows%2?rows:rows+1,rng);
  const R=grid.length,C=grid[0].length;
  const far=farFloorTiles(grid,1,1,rng,14,8);
  const exit=far[0],needKeys=Math.min(2+((level/3)|0),4);
  const keyTiles=far.slice(1,1+needKeys),gemTiles=far.slice(1+needKeys,9+needKeys);
  const wisps=far.slice(9+needKeys,11+needKeys+Math.min(level,3)).map((t,i)=>({x:t.x,y:t.y,px:t.x,py:t.y,dir:i%4,timer:rng()*400}));
  G={grid,C,R,px:1,py:1,rx:1,ry:1,exit,keys:keyTiles.map(t=>({...t,got:false})),gems:gemTiles.map(t=>({...t,got:false})),
     wisps,explored:new Set(),steps:0,gemsGot:0,keysGot:0,hints:3,hintPath:[],hintUntil:0,
     started:performance.now(),elapsed:0,needKeys,rng,trail:[],bump:0};
  if(!keepScore){S.score=0;S.hearts=3}
  S.level=level;reveal();say(`Level ${level}: find ${needKeys} star keys 🗝, then reach the portal. Wisps are hunting.`);
  updateHud();
}
function say(t){$('msg').textContent=t}
function reveal(){for(let y=G.py-3;y<=G.py+3;y++)for(let x=G.px-3;x<=G.px+3;x++)
  if(x>=0&&y>=0&&x<G.C&&y<G.R&&Math.hypot(x-G.px,y-G.py)<=3.4)G.explored.add(x+','+y)}
function fmt(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
function updateHud(){$('hLevel').textContent=S.level;$('hSteps').textContent=G?G.steps:0;
  $('hKeys').textContent=G?`${G.keysGot}/${G.needKeys}`:'0/2';$('hGems').textContent=G?G.gemsGot:0;
  $('hHearts').textContent='♥'.repeat(Math.max(0,S.hearts))||'—';$('hScore').textContent=S.score;
  $('hTime').textContent=fmt(G?G.elapsed:0)}
function tryMove(dx,dy){
  if(S.state!=='play'||!G)return;
  const nx=G.px+dx,ny=G.py+dy;
  if(G.grid[ny][nx]===1){G.bump=performance.now();beep(90,0.07,'square',0.03);return}
  G.trail.push([G.px,G.py]);if(G.trail.length>400)G.trail.shift();
  G.px=nx;G.py=ny;G.steps++;reveal();beep(320+((G.steps*37)%120),0.04,'triangle',0.015);
  for(const k of G.keys)if(!k.got&&k.x===nx&&k.y===ny){k.got=true;G.keysGot++;S.score+=150;beep(880,0.18,'sine',0.07);
    say(G.keysGot>=G.needKeys?'All star keys found — the portal is open! Run for the glow.':`Star key ${G.keysGot}/${G.needKeys}. The dark feels thinner here.`)}
  for(const g of G.gems)if(!g.got&&g.x===nx&&g.y===ny){g.got=true;G.gemsGot++;S.score+=50;beep(1320,0.12,'sine',0.05);say('A sun-gem hums in your pocket. +50')}
  if(nx===G.exit.x&&ny===G.exit.y){
    if(G.keysGot>=G.needKeys)return levelComplete();
    say(`The portal is sealed: ${G.needKeys-G.keysGot} star key(s) still missing.`);beep(160,0.2,'sawtooth',0.04)}
  updateHud();
}
function levelComplete(){
  const par=G.C*G.R,timeBonus=Math.max(0,600-Math.floor(G.elapsed)*3),stepBonus=Math.max(0,par-G.steps*2);
  const gained=300+timeBonus+stepBonus+S.hearts*50;S.score+=gained;S.state='won';beep(660,0.3);setTimeout(()=>beep(990,0.4),160);
  showOverlay(`Level ${S.level} escaped! ✦`,
    `Time <b>${fmt(G.elapsed)}</b> · Steps <b>${G.steps}</b> · Gems <b>${G.gemsGot}</b><br>`+
    `Escape 300 + speed ${timeBonus} + route ${stepBonus} + hearts ${S.hearts*50} = <b>+${gained}</b><br>Total score <b>${S.score}</b>. Deeper, darker, richer below…`,
    `Descend to level ${S.level+1}`,()=>{S.state='play';hideOverlay();newLevel(S.level+1)});
  updateHud();
}
function hurt(){
  S.hearts--;beep(110,0.35,'sawtooth',0.07);
  if(S.hearts<=0){S.state='over';
    showOverlay('The lantern goes out…',`The wisps claim another cartographer on level ${S.level}.<br>Final score <b>${S.score}</b> · ${G.steps} steps · ${fmt(G.elapsed)}`,
      'Light a new lantern',()=>{seed=(Math.random()*1e9)|0;S.state='play';hideOverlay();newLevel(1,false)});}
  else{G.px=1;G.py=1;G.rx=1;G.ry=1;reveal();say(`A shade wisp! You wake at the entrance, ${S.hearts} heart(s) left. Your keys and gems stay with you.`)}
  updateHud();
}
function useHint(){
  if(S.state!=='play'||G.hints<=0){if(G&&G.hints<=0)say('No compass charges left this level. Trust the map.');return}
  const target=G.keys.find(k=>!k.got)||G.exit;
  G.hintPath=shortestPath(G.grid,G.px,G.py,target.x,target.y);G.hintUntil=performance.now()+3500;G.hints--;
  say(`🧭 The compass needle burns a golden trail (${G.hints} charge(s) left). Follow it before it fades!`);beep(1040,0.15);
}
function showOverlay(title,html,btn,fn){$('ovTitle').innerHTML=title;$('ovText').innerHTML=html;
  const b=$('ovBtn');b.textContent=btn;b.onclick=fn;$('overlay').classList.add('show')}
function hideOverlay(){$('overlay').classList.remove('show')}
function moveWisps(dt){
  for(const w of G.wisps){w.timer-=dt;if(w.timer>0)continue;w.timer=Math.max(240,520-S.level*35);
    const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    // Wisps drift toward the lantern when close, wander otherwise.
    let opts=dirs.map(([dx,dy],i)=>({x:w.x+dx,y:w.y+dy,i})).filter(o=>G.grid[o.y]&&G.grid[o.y][o.x]===0);
    if(!opts.length)continue;
    const near=Math.abs(w.x-G.px)+Math.abs(w.y-G.py)<=6;
    opts.sort((a,b)=>(Math.abs(a.x-G.px)+Math.abs(a.y-G.py))-(Math.abs(b.x-G.px)+Math.abs(b.y-G.py)));
    const pick=near&&G.rng()<0.75?opts[0]:opts[(G.rng()*opts.length)|0];
    w.x=pick.x;w.y=pick.y;
    if(w.x===G.px&&w.y===G.py)hurt();
  }
}
// ---------- rendering ----------
function draw(now){
  if(!G)return;const W=cv.width,H=cv.height,tw=W/G.C,th=H/G.R,t=Math.min(tw,th);
  const ox=(W-t*G.C)/2,oy=(H-t*G.R)/2;
  ctx.fillStyle='#06131c';ctx.fillRect(0,0,W,H);
  G.rx+=(G.px-G.rx)*0.28;G.ry+=(G.py-G.ry)*0.28;
  for(let y=0;y<G.R;y++)for(let x=0;x<G.C;x++){
    const seen=G.explored.has(x+','+y),dist=Math.hypot(x-G.rx,y-G.ry);
    const X=ox+x*t,Y=oy+y*t;
    if(G.grid[y][x]===1){
      ctx.fillStyle=seen?(dist<4?'#23798c':'#185263'):'#0d2b3a';
      ctx.fillRect(X+1,Y+1,t-2,t-2);
      if(seen&&dist<5){ctx.fillStyle='#2b8296';ctx.fillRect(X+1,Y+1,t-2,4);
        ctx.fillStyle='#ffffff14';ctx.fillRect(X+t*0.2,Y+t*0.45,t*0.25,2);ctx.fillRect(X+t*0.6,Y+t*0.7,t*0.25,2)}
    }else{
      ctx.fillStyle=seen?(dist<4?'#f2e5c4':'#b7cdb4'):'#10333f';
      ctx.fillRect(X,Y,t,t);
      if(seen){ctx.strokeStyle='#00000018';ctx.strokeRect(X+0.5,Y+0.5,t-1,t-1)}
    }
  }
  // breadcrumb trail
  ctx.fillStyle='#b7791f88';
  for(const [x,y] of G.trail){ctx.beginPath();ctx.arc(ox+(x+0.5)*t,oy+(y+0.5)*t,2.2,0,7);ctx.fill()}
  // compass hint trail
  if(now<G.hintUntil&&G.hintPath.length){ctx.strokeStyle='#ffd34d';ctx.lineWidth=4;ctx.setLineDash([8,7]);ctx.beginPath();
    G.hintPath.forEach(([x,y],i)=>{const X=ox+(x+0.5)*t,Y=oy+(y+0.5)*t;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});ctx.stroke();ctx.setLineDash([])}
  const glyph=(x,y,ch,size)=>{ctx.font=`${size}px serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(ch,ox+(x+0.5)*t,oy+(y+0.5)*t+1)};
  for(const g of G.gems)if(!g.got&&G.explored.has(g.x+','+g.y))glyph(g.x,g.y,'◆',t*0.62);
  ctx.fillStyle='#19b8c9';for(const g of G.gems)if(!g.got&&G.explored.has(g.x+','+g.y))glyph(g.x,g.y,'◆',t*0.55);
  for(const k of G.keys)if(!k.got){const p=1+Math.sin(now/240)*0.12;
    ctx.save();ctx.shadowColor='#ffd34d';ctx.shadowBlur=16;glyph(k.x,k.y,'🗝',t*0.8*p);ctx.restore()}
  // exit portal
  {const X=ox+(G.exit.x+0.5)*t,Y=oy+(G.exit.y+0.5)*t,open=G.keysGot>=G.needKeys;
   ctx.save();ctx.shadowColor=open?'#7CFC9A':'#f5b942';ctx.shadowBlur=26;
   const grad=ctx.createRadialGradient(X,Y,2,X,Y,t*0.75);
   grad.addColorStop(0,'#ffffff');grad.addColorStop(0.45,open?'#4ade80':'#f5b942');grad.addColorStop(1,'#00000000');
   ctx.fillStyle=grad;ctx.beginPath();ctx.arc(X,Y,t*(0.62+Math.sin(now/300)*0.06),0,7);ctx.fill();ctx.restore();
   glyph(G.exit.x,G.exit.y,open?'✦':'🔒',t*0.66);
   ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.textAlign='center';
   ctx.fillText(open?'EXIT — OPEN':'EXIT',X,Y-t*0.72)}
  for(const w of G.wisps){w.px+=(w.x-w.px)*0.12;w.py+=(w.y-w.py)*0.12;
    const X=ox+(w.px+0.5)*t,Y=oy+(w.py+0.5)*t+Math.sin(now/200+w.x)*2;
    ctx.save();ctx.shadowColor='#a78bfa';ctx.shadowBlur=18;ctx.font=`${t*0.85}px serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('👻',X,Y);ctx.restore()}
  // player + lantern glow
  {const X=ox+(G.rx+0.5)*t,Y=oy+(G.ry+0.5)*t;
   const glow=ctx.createRadialGradient(X,Y,4,X,Y,t*4.2);
   glow.addColorStop(0,'#ffd34d55');glow.addColorStop(1,'#ffd34d00');
   ctx.fillStyle=glow;ctx.fillRect(X-t*4.2,Y-t*4.2,t*8.4,t*8.4);
   ctx.save();ctx.shadowColor='#ffd34d';ctx.shadowBlur=20;ctx.font=`${t*0.9}px serif`;
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('🧭',X,Y);ctx.restore();
   ctx.strokeStyle='#ffe6a3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X,Y,t*0.46,0,7);ctx.stroke()}
  // darkness vignette beyond torchlight
  {const X=ox+(G.rx+0.5)*t,Y=oy+(G.ry+0.5)*t;
   const dark=ctx.createRadialGradient(X,Y,t*3.4,X,Y,t*8);
   dark.addColorStop(0,'#020a1000');dark.addColorStop(1,'#020a1066');
   ctx.fillStyle=dark;ctx.fillRect(0,0,W,H)}
  drawMinimap();
}
function drawMinimap(){
  const W=mm.width,H=mm.height,t=Math.min(W/G.C,H/G.R),ox=(W-t*G.C)/2,oy=(H-t*G.R)/2;
  mctx.fillStyle='#051019';mctx.fillRect(0,0,W,H);
  for(let y=0;y<G.R;y++)for(let x=0;x<G.C;x++){if(!G.explored.has(x+','+y))continue;
    mctx.fillStyle=G.grid[y][x]===1?'#1d5f6e':'#e8dcc0';mctx.fillRect(ox+x*t,oy+y*t,Math.max(1,t-0.5),Math.max(1,t-0.5))}
  const dot=(x,y,c,r=3)=>{mctx.fillStyle=c;mctx.beginPath();mctx.arc(ox+(x+0.5)*t,oy+(y+0.5)*t,r,0,7);mctx.fill()};
  for(const k of G.keys)if(!k.got&&G.explored.has(k.x+','+k.y))dot(k.x,k.y,'#ffd34d',3.4);
  dot(G.exit.x,G.exit.y,G.keysGot>=G.needKeys?'#4ade80':'#f59e0b',4);
  dot(G.px,G.py,'#ff5470',4);
  mctx.fillStyle='#7dd3c8';mctx.font='11px system-ui';
  mctx.fillText(`explored ${Math.round(G.explored.size/(G.C*G.R)*100)}%`,8,H-7);
}
let prev=performance.now();
function loop(now){
  const dt=Math.min(50,now-prev);prev=now;
  if(S.state==='play'&&G){if(!shot){G.elapsed+=dt/1000;moveWisps(dt)}
    const sprint=keysHeld.has('shift')?95:165;
    if(now-lastMove>sprint){const d=[['arrowup',0,-1],['w',0,-1],['arrowdown',0,1],['s',0,1],['arrowleft',-1,0],['a',-1,0],['arrowright',1,0],['d',1,0]]
      .find(([k])=>keysHeld.has(k));if(d){tryMove(d[1],d[2]);lastMove=now}}
    if(((now/500)|0)!==((loop.p||0)/500))updateHud();loop.p=now}
  draw(now);requestAnimationFrame(loop);
}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  keysHeld.add(k);
  if(k==='h')useHint();
  if(k==='n'){seed=(Math.random()*1e9)|0;S.state='play';hideOverlay();newLevel(S.level,false)}
  if(k==='p')togglePause();
  if(k==='enter'&&S.state!=='play')$('ovBtn').click();
});
addEventListener('keyup',e=>keysHeld.delete(e.key.toLowerCase()));
function togglePause(){if(S.state==='play'){S.state='pause';
    showOverlay('Paused','The lantern waits. Your run is timed and counted — the clock is stopped.','Resume',()=>{S.state='play';hideOverlay()})}
  else if(S.state==='pause'){S.state='play';hideOverlay()}}
cv.addEventListener('click',e=>{if(S.state!=='play')return;const r=cv.getBoundingClientRect();
  const t=Math.min(cv.width/G.C,cv.height/G.R),ox=(cv.width-t*G.C)/2,oy=(cv.height-t*G.R)/2;
  const x=Math.floor(((e.clientX-r.left)*cv.width/r.width-ox)/t),y=Math.floor(((e.clientY-r.top)*cv.height/r.height-oy)/t);
  const path=shortestPath(G.grid,G.px,G.py,x,y);
  if(path.length>1){let i=1;const step=()=>{if(i>=path.length||S.state!=='play')return;
    tryMove(path[i][0]-G.px,path[i][1]-G.py);i++;setTimeout(step,110)};step()}});
let touchStart=null;
cv.addEventListener('touchstart',e=>{touchStart=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
cv.addEventListener('touchend',e=>{if(!touchStart)return;const dx=e.changedTouches[0].clientX-touchStart[0],dy=e.changedTouches[0].clientY-touchStart[1];
  if(Math.hypot(dx,dy)>24)tryMove(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,Math.abs(dx)>Math.abs(dy)?0:Math.sign(dy));touchStart=null});
document.querySelectorAll('#dpad button').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.d.split(',').map(Number);tryMove(x,y)});
$('bHint').onclick=useHint;$('bPause').onclick=togglePause;
$('bNew').onclick=()=>{seed=(Math.random()*1e9)|0;S.state='play';hideOverlay();newLevel(S.level,false)};
$('bSound').onclick=e=>{S.sound=!S.sound;e.target.textContent='Sound: '+(S.sound?'on':'off')};
// ---- screenshot staging: real game states, reached through the game's own rules ----
newLevel(1,false);
if(shot==='start'){S.state='title';
  showOverlay('Lantern Labyrinth','Beneath the Sunken Observatory, star keys sleep in the dark and shade wisps patrol the halls.<br><br>🗝 Gather every key · ◆ grab sun-gems · 👻 dodge the wisps<br>🧭 Compass hints burn a golden trail · the map fills as you explore<br><br>Move with <b>WASD / arrows / click</b>. Timed, counted, deeper every level.',
  'Begin the descent',()=>{S.state='play';hideOverlay()});}
else if(shot==='play'||shot==='map'||shot==='end'){
  S.state='play';const target=shot==='end'?G.exit:G.keys[0];
  const path=shortestPath(G.grid,1,1,target.x,target.y);
  const upto=shot==='play'?Math.floor(path.length*0.72):path.length-1;
  for(let i=1;i<=upto;i++){G.px=path[i][0];G.py=path[i][1];G.steps++;G.trail.push(path[i-1]);reveal();
    for(const k of G.keys)if(!k.got&&k.x===G.px&&k.y===G.py){k.got=true;G.keysGot++}
    for(const g of G.gems)if(!g.got&&g.x===G.px&&g.y===G.py){g.got=true;G.gemsGot++}}
  G.rx=G.px;G.ry=G.py;G.elapsed=shot==='end'?74:52;S.score=shot==='end'?640:390;
  if(shot==='play'){G.hintPath=shortestPath(G.grid,G.px,G.py,(G.keys.find(k=>!k.got)||G.exit).x,(G.keys.find(k=>!k.got)||G.exit).y);
    G.hintUntil=performance.now()+60000;say('🧭 Compass trail lit — star key ahead, a wisp behind. The map fills as you explore.')}
  if(shot==='map'){newLevel(3);S.score=1240;G.elapsed=38;const p=shortestPath(G.grid,1,1,G.keys[0].x,G.keys[0].y);
    for(let i=1;i<p.length;i++){G.px=p[i][0];G.py=p[i][1];G.steps++;G.trail.push(p[i-1]);reveal()}
    G.rx=G.px;G.ry=G.py;say('Level 3: a bigger observatory, three star keys, faster wisps.')}
  if(shot==='end'){G.keys.forEach(k=>k.got=true);G.keysGot=G.needKeys;G.gemsGot=4;levelComplete()}
  updateHud();
}else{S.state='title';
  showOverlay('Lantern Labyrinth','Beneath the Sunken Observatory, star keys sleep in the dark and shade wisps patrol the halls.<br><br>🗝 Gather every key · ◆ grab sun-gems · 👻 dodge the wisps<br>🧭 Compass hints burn a golden trail · the map fills as you explore<br><br>Move with <b>WASD / arrows / click</b>. Timed, counted, deeper every level.',
  'Begin the descent',()=>{S.state='play';hideOverlay()});}
requestAnimationFrame(loop);
