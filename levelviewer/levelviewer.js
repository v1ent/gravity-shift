// ================= Gravity Shift — level viewer =================
// Built into levelviewer.html by build_levelviewer.py together with the game's own code (unchanged), so a seed
// shows exactly the arena the game generates: blocks, panels, machinery, decals, furniture and pickups.
// Free-flying camera (no collision) and 90° turns of the whole arena around any axis.
window.VIEWER=true;window.__noHud=true; // (the game's HUD needs a fighter; the viewer has none)
const LV={shell:true,look:'hold',seed:'',yaw:.6,pitch:-.25,pos:null,speed:420,keys:{},locked:false,drag:null,furniture:true,turns:0,hist:[]};
const LQ=id=>document.getElementById(id);
// the viewer is silent: the game's audio start-up (on the first click / key) is switched off here
initAudio=function(){};wakeAudio=function(){};musicStart=function(){};audioRebuild=function(){};

// the game only ever turns around x and z (that is all gravity needs); the viewer adds the turns around y
ROT['+y']={vox:(i,j,k)=>[k,j,N-1-i],pt:(x,y,z)=>[z,y,L-x],vec:(x,y,z)=>[z,y,-x],axis:V(0,1,0),a0:-Math.PI/2};
ROT['-y']={vox:(i,j,k)=>[N-1-k,j,i],pt:(x,y,z)=>[L-z,y,x],vec:(x,y,z)=>[-z,y,x],axis:V(0,1,0),a0:Math.PI/2};

// ---------- level + decoration meshes, with or without the outer shell ----------
// the shell is the boundary layer of blocks; hiding it keeps the panels set into it (and their live / dormant look)
function lvOnShell(i,j,k){return i===0||j===0||k===0||i===N-1||j===N-1||k===N-1;}
function lvBuild(){
  if(LV.shell){buildLevelMesh();buildDecoMesh();return;}
  const g0=grid.slice();
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++)if(lvOnShell(i,j,k)&&grid[gi(i,j,k)]!==2)grid[gi(i,j,k)]=0;
  buildLevelMesh();grid.set(g0);
  // decoration and decals fixed to the shell's inner face go with it
  const on=(lo,hi)=>lo<=T+1||hi>=L-T-1;
  const keepD=deco,keepC=decals;
  deco=deco.filter(d=>{const h=[d.s[0]/2,d.s[1]/2,d.s[2]/2];return !(on(d.c.x-h[0],d.c.x+h[0])||on(d.c.y-h[1],d.c.y+h[1])||on(d.c.z-h[2],d.c.z+h[2]));});
  decals=decals.filter(d=>!(on(d.c.x,d.c.x)||on(d.c.y,d.c.y)||on(d.c.z,d.c.z)));
  buildDecoMesh();deco=keepD;decals=keepC;
}

// ---------- load a level ----------
function lvLoad(seed){
  seed=String(seed==null?'':seed).trim();if(!seed)seed=String((Math.random()*1e6)|0);
  newMatch(seed);
  gameState='viewer';paused=false;chars=[];player=null;spiders=[];bullets=[];rockets=[];parts=[];dolls=[];corpses=[];gibs=[];drones=[];feed=[];hardFX=[];
  world.rot=null;world.xflash=null;world.shake=0;world.flash=0;world.panelOff=0;
  if(!LV.shell)lvBuild();
  LV.seed=world.seedLabel;LV.turns=0;LV.hist=[];
  // start in a corner, high up, looking across the arena
  LV.pos=lvStartSpot();LV.yaw=Math.atan2(L/2-LV.pos.x,L/2-LV.pos.z);LV.pitch=-.42;
  LQ('lvseed').value=LV.seed;lvInfo();
}

// open air high up, as close to a corner as possible: a good overview to start from
function lvStartSpot(){
  const open=(i,j,k)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const t=tile(i+a,j+b,k+c);if(t)return false;}return true;};
  let best=null,bs=-1e9;
  for(let j=Math.floor(N*.45);j<N-2;j++)for(let i=2;i<N-2;i++)for(let k=2;k<N-2;k++){if(!open(i,j,k))continue;
    const sc=j*2-Math.min(i,N-1-i)-Math.min(k,N-1-k);if(sc>bs){bs=sc;best=V((i+.5)*T,(j+.5)*T,(k+.5)*T);}}
  return best||V(L/2,L*.7,L/2);
}

// ---------- turn the whole arena 90° (grid, decoration, decals, furniture), with the game's own easing ----------
function lvTurn(key){
  if(world.rot)return;
  const r=ROT[key];
  rotateGridOnly(key);rotateDeco(key);lvBuild();
  const P=(x,y,z)=>{const q=r.pt(x,y,z);return V(q[0],q[1],q[2]);},Vv=(x,y,z)=>{const q=r.vec(x,y,z);return V(q[0],q[1],q[2]);};
  const ex=[Vv(1,0,0),Vv(0,1,0),Vv(0,0,1)].map(v=>V(Math.round(v.x),Math.round(v.y),Math.round(v.z))),qr=qFromR(ex);
  for(const b of props){if(b.dead)continue;const c=P(b.x,b.y+b.h/2,b.z);
    if(b.rb){b.x=c.x;b.z=c.z;b.y=c.y-b.h/2;rbTurn(b,qr);b.av=V(0,0,0);}
    else{if(key[1]==='x'){const t=b.w;b.w=b.h;b.h=t;}else if(key[1]==='z'){const t=b.d;b.d=b.h;b.h=t;}else{const t=b.w;b.w=b.d;b.d=t;}b.x=c.x;b.y=c.y-b.h/2;b.z=c.z;}
    b.vx=b.vy=b.vz=0;}
  world.rot={t:0,dur:.8,axis:r.axis,a0:r.a0,pivot:V(L/2,L/2,L/2),kicker:null};
  LV.turns++;LV.hist.push(key);lvInfo();
}

// ---------- the frame ----------
function viewerFrame(dt){
  dt=Math.min(dt,.1);
  world.time+=dt;
  if(world.rot){world.rot.t+=dt;if(world.rot.t>=world.rot.dur)world.rot=null;}
  // free-flying camera: WASD, Space / C (or E / Q) up and down, Shift = fast, Alt = slow
  lvEdgeTurn(dt);
  const k=LV.keys,sp=LV.speed*(k.shift?3:1)*(k.alt?.25:1)*dt;
  const cp=Math.cos(LV.pitch),fw=V(Math.sin(LV.yaw)*cp,Math.sin(LV.pitch),Math.cos(LV.yaw)*cp),rt=V(-Math.cos(LV.yaw),0,Math.sin(LV.yaw));
  let m=V(0,0,0);
  if(k.w)m=vadd(m,fw);if(k.s)m=vsub(m,fw);if(k.d)m=vadd(m,rt);if(k.a)m=vsub(m,rt);
  if(k[' ']||k.e)m=vadd(m,V(0,1,0));if(k.c||k.q)m=vsub(m,V(0,1,0));
  const ml=vlen(m);if(ml>0)LV.pos=vadd(LV.pos,vscale(m,sp/ml));
  cam.pos=LV.pos;cam.fwd=fw;cam.yaw=LV.yaw;cam.pitch=LV.pitch;cam.zoom=1;cam.back=200;
  const keep=props;if(!LV.furniture)props=[];
  render();
  props=keep;
  if((LV.fr=(LV.fr||0)+1)%10===0)lvInfo();
}

// without mouse capture (some embedded previews block it) the cursor stops at the screen edge:
// while looking, holding the cursor near the edge of the view keeps turning that way
function lvEdgeTurn(dt){
  if(LV.locked||!LV.mx||!(LV.drag||LV.look==='always'))return;
  const x0=280,w=innerWidth-x0,h=innerHeight,ex=Math.min(80,w*.08),ey=Math.min(60,h*.08);
  const fx=LV.mx<x0+ex?-(x0+ex-LV.mx)/ex:LV.mx>innerWidth-ex?(LV.mx-innerWidth+ex)/ex:0;
  const fy=LV.my<ey?-(ey-LV.my)/ey:LV.my>h-ey?(LV.my-h+ey)/ey:0;
  if(LV.mx<x0)return;
  LV.yaw-=clamp(fx,-1,1)*2.2*dt;LV.pitch=clamp(LV.pitch-clamp(fy,-1,1)*1.4*dt,-1.55,1.55);
}

// ---------- info panel ----------
function lvInfo(){
  const el=LQ('lvinfo');if(!el)return;
  const c=V(Math.floor(LV.pos.x/T),Math.floor(LV.pos.y/T),Math.floor(LV.pos.z/T));
  let live=0,dormant=0;const seen=new Set();
  for(const s of panelSpots){if(s.wall)live++;else dormant++;}
  el.innerHTML=`seed <b>${LV.seed}</b>${FIXED_ARENAS.includes(LV.seed)?` (Arena ${FIXED_ARENAS.indexOf(LV.seed)+1})`:''}<br>`+
    `turns <b>${LV.turns}</b>${LV.hist.length?' · '+LV.hist.slice(-8).join(' '):''}<br>`+
    `panels <b>${live}</b> live on walls · ${dormant} on floor / ceiling<br>`+
    `camera cell ${c.x}, ${c.y}, ${c.z}${c.x<0||c.y<0||c.z<0||c.x>=N||c.y>=N||c.z>=N?' (outside)':''}<br>`+
    `fly speed ${Math.round(LV.speed)}`;
}

// ---------- input ----------
(function(){
  const cv=document.getElementById('c');
  const look=(dx,dy)=>{LV.yaw-=dx*.0028;LV.pitch=clamp(LV.pitch-dy*.0028,-1.55,1.55);};
  // the cursor is captured (pointer lock) while looking, so turning never stops at the edge of the screen
  const lock=()=>{if(document.pointerLockElement===cv||!cv.requestPointerLock)return;try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{LV.noLock=true;lvHint();});}catch(e){LV.noLock=true;lvHint();}};
  const unlock=()=>{if(document.pointerLockElement===cv)document.exitPointerLock();};
  window.lvLock=lock;window.lvUnlock=unlock;
  document.addEventListener('pointerlockchange',()=>{LV.locked=document.pointerLockElement===cv;LV.keys={};lvHint();});
  addEventListener('mousemove',e=>{LV.mx=e.clientX;LV.my=e.clientY;
    if(Math.abs(e.movementX)>250||Math.abs(e.movementY)>250)return; // (browsers sometimes send one huge jump right after capture)
    if(LV.locked||LV.drag||(LV.look==='always'&&e.clientX>280))look(e.movementX,e.movementY);});
  document.addEventListener('pointerlockerror',()=>{LV.noLock=true;lvHint();});
  // HOLD mode: look while a mouse button is held on the view; ALWAYS mode: click the view once, the mouse always looks (Esc frees it)
  cv.addEventListener('mousedown',e=>{e.preventDefault();if(LV.look==='hold'){LV.drag=true;lock();}else lock();});
  addEventListener('mouseup',()=>{if(LV.drag){LV.drag=false;if(LV.look==='hold')unlock();}});
  addEventListener('contextmenu',e=>{if(e.target===cv||LV.locked)e.preventDefault();});
  addEventListener('wheel',e=>{if(e.target===cv||LV.locked){LV.speed=clamp(LV.speed*(e.deltaY<0?1.15:1/1.15),60,3000);lvInfo();e.preventDefault();}},{passive:false});
  const typing=()=>document.activeElement&&document.activeElement.tagName==='INPUT';
  addEventListener('keydown',e=>{
    if(typing()){if(e.key==='Enter'){lvLoad(LQ('lvseed').value);LQ('lvseed').blur();}return;}
    const k=lvKey(e);LV.keys[k]=true;LV.keys.shift=e.shiftKey;LV.keys.alt=e.altKey;
    const turns={'1':'+x','2':'-x','3':'+y','4':'-y','5':'+z','6':'-z'};
    if(turns[k]&&!e.repeat)lvTurn(turns[k]);
    if(k==='r'&&!e.repeat)lvLoad(LV.seed);
    if(k==='n'&&!e.repeat)lvLoad('');
    if(k==='f'&&!e.repeat){LV.furniture=!LV.furniture;lvSync();}
    if(k==='o'&&!e.repeat)lvShell();
    if(k==='m'&&!e.repeat)lvLook();
    if([' ','alt','tab'].includes(k))e.preventDefault();
  });
  addEventListener('keyup',e=>{LV.keys[lvKey(e)]=false;LV.keys.shift=e.shiftKey;LV.keys.alt=e.altKey;});
  // a key released while the page wasn't listening would keep the camera flying: forget all keys whenever focus goes
  const forget=()=>{LV.keys={};LV.drag=false;};
  addEventListener('blur',forget);document.addEventListener('visibilitychange',forget);document.addEventListener('focusout',forget);
  document.documentElement.addEventListener('mouseleave',()=>{if(!LV.locked)LV.keys={};});
  // panel
  // panel buttons don't keep keyboard focus (Space would press them again)
  LQ('lvpanel').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)b.blur();});
  LQ('lvgo').onclick=()=>lvLoad(LQ('lvseed').value);
  LQ('lvrand').onclick=()=>lvLoad('');
  LQ('lvreset').onclick=()=>lvLoad(LV.seed);
  for(const b of document.querySelectorAll('#lvarenas button'))b.onclick=()=>lvLoad(FIXED_ARENAS[+b.dataset.i]);
  for(const b of document.querySelectorAll('#lvturns button'))b.onclick=()=>lvTurn(b.dataset.k);
  LQ('lvfurn').onclick=()=>{LV.furniture=!LV.furniture;lvSync();};
  LQ('lvshell').onclick=()=>lvShell();
  LQ('lvlook').onclick=()=>lvLook();
})();
// keys by physical position (Shift / Alt / layouts can't change them, so a key-up always matches its key-down)
function lvKey(e){const c=e.code||'';if(c.startsWith('Key'))return c.slice(3).toLowerCase();if(c.startsWith('Digit'))return c.slice(5);if(c==='Space')return ' ';return (e.key||'').toLowerCase();}
function lvShell(){LV.shell=!LV.shell;lvBuild();lvSync();}
function lvLook(){LV.look=LV.look==='hold'?'always':'hold';lvSync();if(LV.look==='always')lvLock();else lvUnlock();}
function lvHint(){const h=LQ('lvhint');if(!h)return;
  if(LV.noLock&&!LV.locked){h.textContent='mouse capture is blocked here · hold the cursor at the edge of the view to keep turning (open in its own browser tab for full mouse look)';h.style.display='';return;}
  h.textContent=LV.look==='always'?(LV.locked?'mouse look ON · Esc frees the cursor':'click the view for mouse look · WASD to fly'):'hold a mouse button on the view to look · WASD to fly';
  h.style.display=LV.locked&&LV.look==='hold'?'none':'';}
function lvSync(){
  LQ('lvfurn').textContent='FURNITURE: '+(LV.furniture?'ON':'OFF');LQ('lvfurn').classList.toggle('on',LV.furniture);
  LQ('lvshell').textContent='OUTER WALL: '+(LV.shell?'ON':'OFF');LQ('lvshell').classList.toggle('on',LV.shell);
  LQ('lvlook').textContent='MOUSE LOOK: '+(LV.look==='always'?'ALWAYS':'HOLD BUTTON');LQ('lvlook').classList.toggle('on',LV.look==='always');
  lvHint();
}

// start on a seed from the address (levelviewer.html#12345), or a random one
(function wait(){if(!R||!R.ok||typeof newMatch!=='function'){setTimeout(wait,50);return;}
  const h=decodeURIComponent((location.hash||'').slice(1));lvLoad(h||'');lvSync();})();
