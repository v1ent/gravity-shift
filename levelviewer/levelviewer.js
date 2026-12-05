// ================= Gravity Shift — level viewer =================
// Built into levelviewer.html by build_levelviewer.py together with the game's own code (unchanged), so a seed
// shows exactly the arena the game generates: blocks, panels, machinery, decals, furniture and pickups.
// Free-flying camera (no collision) and 90° turns of the whole arena around any axis.
window.VIEWER=true;window.__noHud=true; // (the game's HUD needs a fighter; the viewer has none)
const LV={seed:'',yaw:.6,pitch:-.25,pos:null,speed:420,keys:{},locked:false,drag:null,furniture:true,turns:0,hist:[]};
const LQ=id=>document.getElementById(id);

// the game only ever turns around x and z (that is all gravity needs); the viewer adds the turns around y
ROT['+y']={vox:(i,j,k)=>[k,j,N-1-i],pt:(x,y,z)=>[z,y,L-x],vec:(x,y,z)=>[z,y,-x],axis:V(0,1,0),a0:-Math.PI/2};
ROT['-y']={vox:(i,j,k)=>[N-1-k,j,i],pt:(x,y,z)=>[L-z,y,x],vec:(x,y,z)=>[-z,y,x],axis:V(0,1,0),a0:Math.PI/2};

// ---------- load a level ----------
function lvLoad(seed){
  seed=String(seed==null?'':seed).trim();if(!seed)seed=String((Math.random()*1e6)|0);
  newMatch(seed);
  gameState='viewer';paused=false;chars=[];player=null;spiders=[];bullets=[];rockets=[];parts=[];dolls=[];corpses=[];gibs=[];drones=[];feed=[];hardFX=[];
  world.rot=null;world.xflash=null;world.shake=0;world.flash=0;world.panelOff=0;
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
  rotateGridOnly(key);rotateDeco(key);buildLevelMesh();buildDecoMesh();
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
  cv.addEventListener('click',()=>{if(!LV.locked&&cv.requestPointerLock)cv.requestPointerLock();});
  document.addEventListener('pointerlockchange',()=>{LV.locked=document.pointerLockElement===cv;LQ('lvhint').style.display=LV.locked?'none':'';});
  addEventListener('mousemove',e=>{if(LV.locked)look(e.movementX,e.movementY);else if(LV.drag)look(e.movementX,e.movementY);});
  cv.addEventListener('mousedown',e=>{if(e.button===2){LV.drag=true;e.preventDefault();}});
  addEventListener('mouseup',()=>{LV.drag=false;});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('wheel',e=>{if(e.target===cv||LV.locked){LV.speed=clamp(LV.speed*(e.deltaY<0?1.15:1/1.15),60,3000);lvInfo();e.preventDefault();}},{passive:false});
  const typing=()=>document.activeElement&&document.activeElement.tagName==='INPUT';
  addEventListener('keydown',e=>{
    if(typing()){if(e.key==='Enter'){lvLoad(LQ('lvseed').value);LQ('lvseed').blur();}return;}
    const k=e.key.toLowerCase();LV.keys[k]=true;LV.keys.shift=e.shiftKey;LV.keys.alt=e.altKey;
    const turns={'1':'+x','2':'-x','3':'+y','4':'-y','5':'+z','6':'-z'};
    if(turns[k]&&!e.repeat)lvTurn(turns[k]);
    if(k==='r'&&!e.repeat)lvLoad(LV.seed);
    if(k==='n'&&!e.repeat)lvLoad('');
    if(k==='f'&&!e.repeat){LV.furniture=!LV.furniture;lvSync();}
    if([' ','alt','tab'].includes(k))e.preventDefault();
  });
  addEventListener('keyup',e=>{LV.keys[e.key.toLowerCase()]=false;LV.keys.shift=e.shiftKey;LV.keys.alt=e.altKey;});
  addEventListener('blur',()=>{LV.keys={};});
  // panel
  LQ('lvgo').onclick=()=>lvLoad(LQ('lvseed').value);
  LQ('lvrand').onclick=()=>lvLoad('');
  LQ('lvreset').onclick=()=>lvLoad(LV.seed);
  for(const b of document.querySelectorAll('#lvarenas button'))b.onclick=()=>lvLoad(FIXED_ARENAS[+b.dataset.i]);
  for(const b of document.querySelectorAll('#lvturns button'))b.onclick=()=>lvTurn(b.dataset.k);
  LQ('lvfurn').onclick=()=>{LV.furniture=!LV.furniture;lvSync();};
})();
function lvSync(){LQ('lvfurn').textContent='FURNITURE: '+(LV.furniture?'ON':'OFF');LQ('lvfurn').classList.toggle('on',LV.furniture);}

// start on a seed from the address (levelviewer.html#12345), or a random one
(function wait(){if(!R||!R.ok||typeof newMatch!=='function'){setTimeout(wait,50);return;}
  const h=decodeURIComponent((location.hash||'').slice(1));lvLoad(h||'');lvSync();})();
