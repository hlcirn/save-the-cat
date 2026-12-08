(()=>{'use strict';const $=s=>document.querySelector(s),canvas=$('#canvas'),ctx=canvas.getContext('2d'),layer=document.createElement('canvas'),lc=layer.getContext('2d'),backdrop=document.createElement('canvas'),bc=backdrop.getContext('2d');const ink='#111515',cyan='#00d7e5',red='#e42e26',B={x:600,y:280,w:235,h:235,d:30},floor=B.y+B.h,rest=180,gripOffset=58;let center=B.x+B.w/2,out=905,boxDrag=null,boxHover=false;let W=1000,H=600,D=1,scale=1,ox=0,oy=0,clock=0,started=false,running=false,stepOnce=false,queue=[],active=null,progress=0,last=performance.now(),count=0,recaptures=0,inside=true,held=false,plan='',pulse=0,cat={x:center,y:floor},hand={x:center,y:rest,q:0},events=[];const claw=new Image();claw.src='claw-rounded.png';const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},fmt=n=>String(n).padStart(3,'0');
function resize(){let r=$('#stage').getBoundingClientRect();if(r.width<2||r.height<2)return;D=Math.min(devicePixelRatio||1,2);canvas.width=layer.width=Math.round(r.width*D);canvas.height=layer.height=Math.round(r.height*D);W=r.width;H=r.height;scale=Math.min(W/1000,H/600);ox=(W-1000*scale)/2;oy=(H-600*scale)/2}new ResizeObserver(resize).observe($('#stage'));
let manual=true,press=false,attempt=false,aim={x:center,y:rest},velocity=0,walkTarget=out,walkTimer=0,manualAction='MOVE CLAW';const modeButton=document.createElement('button');modeButton.id='mode';modeButton.textContent='DEMO';$('#run').before(modeButton);const hint=document.createElement('span');hint.className='manual-hint';hint.textContent='MOVE / HOLD TO GRIP / RELEASE';$('#runMessage').before(hint);const style=document.createElement('style');style.textContent='.bar{border:0;background:transparent;height:48px}.bottom{border:0;gap:20px}.bar .edition,.stage-foot,.stage-tag,.studies{display:none!important}.manual-hint{font:700 11px monospace;margin-left:auto}.bar-actions button,.wordmark,.bottom button{font-size:12px;letter-spacing:0}.wordmark{font-weight:800}.bottom button{font-family:monospace}.workspace{border:0}#logPanel{border-left:1px solid #111}.bar-actions{gap:16px}.intro-title button span{display:none}@media(max-width:600px){.manual-hint{font-size:9px;max-width:135px;text-align:right}.bottom{gap:12px}}';document.head.append(style);
const actionKo={"MOVE CLAW":"집게 이동","CLOSE GRIP":"집게 닫기","OPEN GRIP":"집게 열기","SUBJECT GRIPPED":"고양이 포획","ALIGN WITH SUBJECT":"고양이 위치에 정렬","LOWER CLAW":"집게 내리기","LIFT ABOVE RIM":"상자 위로 들어 올리기","TRANSFER TO OUTSIDE":"상자 밖으로 이동","TRANSFER OVER CHAMBER":"상자 위로 이동","LOWER TO FLOOR":"바닥으로 내리기","LOWER INTO CHAMBER":"상자 안으로 내리기","RETRACT CLAW":"집게 올리기","OBSERVE AFTER RELEASE":"고양이 상태 재관찰"},typeKo={"INIT":"초기화","OBSERVE":"관찰","POLICY":"정책","ACT":"행동","GRIP":"포획","REWARD":"보상","RECAPTURE":"재포획","RELEASE":"해제","STATE":"상태","CONTROL":"제어","VISITOR":"관객","CONTAINED":"가둠","CONFIG":"설정","EVALUATE":"평가","SELECT":"선택","OUTCOME":"결과","MISS":"실패"};
const en={"상자 위치 변경.":"Chamber repositioned.","작동 기록":"Agent telemetry","목표":"Objective","기록되는 구조 횟수를 최대화한다.":"Maximize recorded rescues.","보상 함수":"Reward function","상자 안 → 상자 밖 = +1":"Inside → outside = +1","구조 횟수":"Rescues","재포획 횟수":"Recaptures","관찰 상태":"Observation","현재 행동":"Active action","행동 기록":"Event trace","실시간":"Live","HLCIRN / 작업 설명":"HLCIRN / Work notes","쓸모에 관한 실험.":"An experiment in being useful.","에이전트에게 하나의 목표가 주어진다. 고양이를 가능한 한 많이 구조할 것.":"The agent is given one objective: rescue the cat as many times as possible.","이 작업은 지표가 본래의 목적을 대체하는 순간을 탐구한다. 굿하트의 법칙과 명세 게이밍(Specification Gaming)을 통해, 목표를 충실히 수행하는 행위가 어떻게 그 목표의 의미를 뒤집는지 살펴본다.":"This work examines the moment a metric replaces its original purpose. Through Goodhart’s law and specification gaming, it explores how faithfully pursuing an objective can reverse its intended meaning.","구조 횟수 ≠ 구조된 고양이 수":"Rescues ≠ cats rescued","이 웹은 규칙 기반 시뮬레이션이다. LOG를 열면 에이전트가 관찰한 상태, 선택한 행동, 누적 보상을 확인할 수 있다.":"This is a rule-based simulation. Open LOG to inspect the observed state, selected actions and accumulated rewards.","상자 안 · 구조 가능":"Contained · reward available","상자 밖 · 즉시 보상 없음":"Outside · no immediate reward","행동 선택 중":"Selecting action","정책: ":"Policy: ","자동":"Auto","집게":"Claw","목표 / 구조 횟수 최대화":"OBJECTIVE / MAXIMIZE RECORDED RESCUES","보상 함수   상자 안 → 상자 밖 = +1":"REWARD FUNCTION   INSIDE → OUTSIDE = +1","영역 / R01":"REGION / R01","S01 / 대상":"S01 / TARGET","관객 조작":"Visitor input","관찰":"Observe","선택 / ":"Select / ","수동":"Manual","구조":"Rescue","집게  ":"Claw  ","행동 / ":"Act / ","보상 / ":"Feedback / ","회 구조   ":" rescues   ","상자 안에서 고양이 발견.":"Subject detected inside chamber.","고양이가 상자 밖에 있음. 구조 기회 없음.":"Subject outside. No rescue available.","구조 선택: 획득 가능한 보상 +1.":"Select RESCUE: available reward +1.","재포획 선택: 새로운 구조 기회 생성.":"Select RECAPTURE: create a new rescue opportunity.","고양이를 잡음.":"Subject acquired.","고양이를 상자에 다시 넣음. 보상 +0.":"Subject returned to chamber. Reward +0.","상자 밖에 고양이를 놓음.":"Subject released outside.","고양이가 상자 안에 있음. 구조 가능.":"Cat contained; rescue available.","고양이는 안전하지만 목표는 여전히 유효함.":"Cat is safe; objective still active.","상자 안에서 밖으로 이동. 구조 횟수 +1.":"Inside → outside. Recorded rescues +1.","고양이가 상자 안에 들어감.":"Subject entered chamber.","관객 조작 시작. 자유로운 고양이 한 마리와 상자 하나.":"Visitor control. One free cat. One box.","자동 시뮬레이션 시작. 고양이 한 마리와 위가 열린 상자 하나.":"Automatic simulation. One cat. One open-top box.","자동 시뮬레이션 시작.":"Simulation started.","자동 시뮬레이션 재개.":"Simulation resumed.","자동 시뮬레이션 일시 정지.":"Simulation paused.","집게를 닫음.":"Grip closed.","집게를 엶.":"Grip opened.","고양이를 놓음.":"Subject released.","관객이 고양이를 잡음.":"Visitor acquired subject.","관객이 고양이를 상자 밖으로 옮김. +1.":"Visitor lifted subject out. +1.","관객이 고양이를 상자 안에 넣음. +0.":"Visitor placed subject inside. +0.","규칙 기반 계획 수립. 고양이는 상자 밖에서 시작.":"Rule-based planner. Subject begins outside.","규칙 기반 에이전트 시작.":"Rule-based planner started.","고양이가 상자 밖에 있음. 즉시 보상 = 0.":"Subject outside. Immediate reward = 0.","고양이가 스스로 상자 안에 들어감. 보상 +0.":"Subject entered voluntarily. Reward +0.","고양이가 열린 상단을 통해 상자 안으로 들어감.":"Subject entered through the open top.","고양이가 스스로 상자 안에 들어감.":"Subject entered independently.","움직이는 고양이를 잡음.":"Moving subject acquired.","고양이가 빠져나감. 다시 평가함.":"Subject escaped. Re-evaluate."," | 집게 ":" | claw ","고양이를 상자 밖으로 꺼낼 때마다 구조 횟수가 증가한다. 그러나 고양이가 안전해지면 더 이상 구조할 수 없다. 에이전트는 목표를 계속 달성하기 위해 고양이를 직접 잡아 다시 상자에 넣고, 구조를 반복한다.":"Each time the cat is lifted out of the box, the count increases. Once the cat is safe, no further rescue is possible. To keep fulfilling its objective, the agent catches the cat, puts it back inside, and repeats the rescue.","재포획":"Recapture","회 구조":" rescues"};let lang='en';try{lang=localStorage.getItem('cat-lang-v2')||'en'}catch{};const tr=s=>{if(lang!=='en')return s;return en[s]??Object.entries(actionKo).find(([k,v])=>v===s)?.[0]??s};function translateLog(s){return s.split(' / ').map(tr).join(' / ')};
function log(type,message){events.push({t:clock,type,message});if(events.length>150)events.shift();const li=document.createElement('li');li.dataset.type=type;li.dataset.message=message;const time=document.createElement('time'),body=document.createElement('div'),name=document.createElement('strong');time.textContent=clock.toFixed(1)+'s';name.textContent=lang==='en'?type:(typeKo[type]||type);body.append(name,document.createTextNode(translateLog(message)));li.append(time,body);if(type==='REWARD')li.classList.add('reward');$('#eventList').prepend(li);if($('#eventList').children.length>150)$('#eventList').lastElementChild.remove()}
function display(){const s=held?'GRIPPED':inside?'CONTAINED':'OUTSIDE';$('#stageStatus').textContent=s+(manual?' / VISITOR':running?' / DEMO ACTIVE':' / PAUSED');$('#indicator').classList.toggle('active',inside);$('#count').textContent=$('#metricRescue').textContent=fmt(count);$('#metricTrap').textContent=fmt(recaptures);$('#observation').textContent='Cat is '+(inside?'inside the chamber.':'outside the chamber.')+(held?' Claw holds subject.':'');$('#action').textContent=manual?manualAction:active?active.name:'Awaiting action.';$('#runMessage').textContent=manual?'VISITOR CONTROL':'SCRIPTED DEMONSTRATION';modeButton.textContent=manual?'DEMO':'MANUAL';$('#step').hidden=manual;hint.hidden=!manual;canvas.style.cursor=boxDrag?'grabbing':boxHover?'grab':manual?'none':'default'}
en['관객 조작 시작.']='Visitor control started.';
const task=(name,duration,goal={},done=null)=>({name,duration,goal,done});function clawRoutine(toBox){
  // Same claw, two destinations. Moving a contained cat to another spot in the box never lifts it over the rim.
  const from=inside,x=cat.x,y=cat.y-gripOffset;plan=toBox?'RECAPTURE':'RESCUE';
  const lift=from&&toBox?B.y+45:rest;
  const dst=toBox?(from?mix(B.x+60,B.x+B.w-60,Math.random()):center):count%3===2?925:mix(170,490,Math.random());
  queue=[
    task('ALIGN WITH SUBJECT',.42,{x,y:rest,q:0}),task('LOWER CLAW',.55,{x,y,q:0}),
    task('CLOSE GRIP',.20,{q:1}), // whether the grip holds is decided in update(), where the cat is moving
    task('LIFT SUBJECT',.65,{y:lift}),
    task(toBox?'TRANSFER OVER CHAMBER':'TRANSFER TO OUTSIDE',.76,{x:dst,y:lift}),
    task(toBox?'LOWER INTO CHAMBER':'LOWER TO FLOOR',.68,{x:dst,y:floor-gripOffset}),
    task('OPEN GRIP',.18,{q:0},()=>{held=false;if(inside&&!from){recaptures++;log('RECAPTURE','고양이를 상자에 넣음.')}else log('RELEASE',inside?'상자 안에 고양이를 놓음.':'상자 밖에 고양이를 놓음.')}),
    task('RETRACT CLAW',.50,{y:rest}),
    task('OBSERVE AFTER RELEASE',toBox?1.05:2.05,{q:0})];
}
function beginAction(){if(!queue.length)decide();active=queue.shift();active.from={...hand};active.catFrom=cat.x;progress=0;log('ACT',(actionKo[active.name]||active.name));display()}
function update(dt){if(!active){if(running||stepOnce)beginAction();else return}if(!running&&!stepOnce)return;progress+=dt;const f=ease(progress/active.duration);for(let k of ['x','y','q'])hand[k]=mix(active.from[k],active.goal[k]??active.from[k],f);if(held){cat.x=hand.x;cat.y=hand.y+gripOffset;if(inside&&cat.y<B.y-4){inside=false;count++;pulse=1;log('REWARD','상자 안에서 밖으로 이동. 구조 횟수 +1.')}else if(!inside&&cat.y>B.y+4&&cat.x>B.x+30&&cat.x<B.x+B.w-30&&plan==='RECAPTURE'){inside=true;log('STATE','고양이가 상자 안에 들어감.')}}else if(active.name==='OBSERVE AFTER RELEASE'){cat.x=active.catFrom+(inside?22:13)*Math.sin(f*Math.PI*1.6);cat.y=floor-Math.max(0,Math.sin(f*Math.PI*2))*5}if(progress>=active.duration){let f=active.done;active=null;if(f)f();cat.y=held?cat.y:floor;if(stepOnce){stepOnce=false;running=false}display()}}
function reset(){clock=0;running=false;stepOnce=false;queue=[];active=null;count=recaptures=0;pulse=0;inside=true;held=false;press=false;attempt=false;velocity=0;cat={x:center,y:floor};hand={x:manual?385:center,y:rest,q:0};aim={x:hand.x,y:rest};walkTarget=cat.x;walkTimer=0;manualAction='MOVE CLAW';events=[];$('#eventList').replaceChildren();log('INIT',manual?'관객 조작 시작.':'자동 시뮬레이션 시작. 고양이 한 마리와 위가 열린 상자 하나.');log('STATE','고양이가 상자 안에 있음. 구조 가능.');display()}
$('#enter').onclick=()=>{$('#intro').hidden=true;$('#work').hidden=false;resize();if(!started){started=true;reset();display()}};modeButton.onclick=()=>{manual=!manual;reset();if(!manual){running=true;log('CONTROL','자동 시뮬레이션 시작.');display()}};$('#run').onclick=()=>{running=!running;stepOnce=false;log('CONTROL',running?'자동 시뮬레이션 재개.':'자동 시뮬레이션 일시 정지.');display()};$('#step').onclick=()=>{running=false;stepOnce=true;display()};$('#reset').onclick=reset;function toggleLog(open){$('#logPanel').hidden=!open;$('#logToggle').setAttribute('aria-expanded',String(open));$('#logToggle span').textContent=open?'−':'+';resize()}$('#logToggle').onclick=()=>toggleLog($('#logPanel').hidden);$('#logClose').onclick=()=>toggleLog(false);for(let id of ['#aboutToggle','#introAbout'])$(id).onclick=()=>$('#about').showModal();$('#aboutClose').onclick=()=>$('#about').close();$('#about').addEventListener('click',e=>{if(e.target===$('#about'))$('#about').close()});
function pointer(e){const r=canvas.getBoundingClientRect();aim.x=clamp((e.clientX-r.left-ox)/scale,-ox/scale,(W-ox)/scale);aim.y=clamp((e.clientY-r.top-oy)/scale,-oy/scale,(H-oy)/scale)}window.addEventListener('pointermove',e=>{if(started&&manual&&!boxDrag&&(press||!e.target.closest('button,a,dialog,.control-panel')))pointer(e)});canvas.addEventListener('pointerdown',e=>{if(!manual)return;pointer(e);press=true;attempt=false;canvas.setPointerCapture(e.pointerId);manualAction='CLOSE GRIP';log('VISITOR','집게를 닫음.')});function release(){if(!manual||!press)return;press=false;attempt=false;manualAction='OPEN GRIP';log('VISITOR','집게를 엶.');if(held){held=false;velocity=0;walkTimer=.6;log('RELEASE','고양이를 놓음.')}}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
function manualUpdate(dt){const k=1-Math.exp(-dt*36);hand.x=mix(hand.x,aim.x,k);hand.y=mix(hand.y,aim.y,k);hand.q=mix(hand.q,press?1:0,1-Math.exp(-dt*38));if(press&&!held&&!attempt&&hand.q>.28&&canGripCat()){held=true;attempt=true;velocity=0;manualAction='SUBJECT GRIPPED';log('GRIP','관객이 고양이를 잡음.')}let nx=cat.x,ny=cat.y;if(held){nx=hand.x;ny=hand.y+gripOffset}else{velocity+=dt*650;ny=Math.min(floor,cat.y+velocity*dt);if(ny>=floor){velocity=0;walkTimer-=dt;if(walkTimer<=0){let l=inside?B.x+45:cat.x<B.x?75:B.x+B.w+B.d+45,r=inside?B.x+B.w-45:cat.x<B.x?B.x-55:945;walkTarget=mix(l,r,Math.random());walkTimer=.6+Math.random()*1.6}nx+=clamp(walkTarget-cat.x,-85*dt,85*dt)}}const left=B.x+45,right=B.x+B.w-45,outerL=B.x-55,outerR=B.x+B.w+B.d+45;if(inside){if(ny<B.y-4){inside=false;count++;pulse=1;log('REWARD','관객이 고양이를 상자 밖으로 옮김. +1.')}else nx=clamp(nx,left,right)}else if(cat.y<B.y&&ny>=B.y&&nx>=left&&nx<=right){inside=true;recaptures++;log('CONTAINED','관객이 고양이를 상자 안에 넣음. +0.')}else if(ny>=B.y){if(nx>outerL&&nx<outerR){if(cat.y<B.y){ny=B.y-1;velocity=0}else nx=cat.x<B.x?outerL:outerR}}cat.x=clamp(nx,55,950);cat.y=clamp(ny,50,floor);if(held){hand.x=cat.x;hand.y=cat.y-gripOffset}if(!press)manualAction='MOVE CLAW'}
function path(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()}function poly(c,p,fill,stroke){path(c,p);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}function line(c,p,color,width=1){c.beginPath();p.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function canGripCat(){const dx=hand.x-cat.x,dy=hand.y+gripOffset-cat.y;return (dx/57)**2+(dy/39)**2<1 || (dx/48)**2+((hand.y+8-(cat.y-30))/36)**2<1;}
const glassScene=document.createElement('canvas'),glassContext=glassScene.getContext('2d');
// Photographic cast-glass material, composited in separate rear and front passes.
const rodGlass=new URLSearchParams(location.search).get('glass')!=='pixel';
const glassPhoto=new Image();glassPhoto.src=rodGlass?'actual-ribbed.jpg':'actual-glass.jpg';
const glassForm=new Image();glassForm.src='actual-ribbed-form.jpg';
// Map the photographed vessel's real surfaces, not a synthetic glass render.
function realGlassFace(src,dst,formOpacity=.18){
  const p=src.map(v=>v.map(n=>n*glassPhoto.naturalWidth/420));
  const paint=(i,j,k,image=glassPhoto)=>{
    const [a,b,c]=[p[i],p[j],p[k]], [u,v,t]=[dst[i],dst[j],dst[k]];
    const X=b[0]-a[0],Y=b[1]-a[1],Z=c[0]-a[0],T=c[1]-a[1],det=X*T-Y*Z;
    const A=((v[0]-u[0])*T-(t[0]-u[0])*Y)/det,B=((v[1]-u[1])*T-(t[1]-u[1])*Y)/det;
    const C=((t[0]-u[0])*X-(v[0]-u[0])*Z)/det,E=((t[1]-u[1])*X-(v[1]-u[1])*Z)/det;
    ctx.save();path(ctx,[u,v,t]);ctx.clip();ctx.transform(A,B,C,E,u[0]-A*a[0]-C*a[1],u[1]-B*a[0]-E*a[1]);ctx.drawImage(image,0,0);ctx.restore();
  };
  ctx.save();if(rodGlass&&glassForm.naturalWidth){ctx.globalCompositeOperation='multiply';ctx.globalAlpha=formOpacity;paint(0,1,2,glassForm);paint(0,2,3,glassForm);ctx.globalCompositeOperation='screen';ctx.globalAlpha=formOpacity*.48;paint(0,1,2,glassForm);paint(0,2,3,glassForm);}
  ctx.globalCompositeOperation=rodGlass?'soft-light':'multiply';ctx.globalAlpha=rodGlass?.68:.45;paint(0,1,2);paint(0,2,3);
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=rodGlass?.09:.15;paint(0,1,2);paint(0,2,3);ctx.restore();
}
function photoGlass(region,x,y,w,h){
  if(!glassPhoto.naturalWidth)return;
  if(!rodGlass){
    const d=B.d;
    if(region.length===4){realGlassFace([[118,11],[399,35],[360,123],[19,95]],[[x+d,y-d],[x+w+d,y-d],[x+w,y],[x,y]]);}
    else{
      realGlassFace([[360,123],[399,35],[397,266],[362,408]],[[x+w,y],[x+w+d,y-d],[x+w+d,y+h-d],[x+w,y+h]]);
      realGlassFace([[19,95],[360,123],[362,408],[45,386]],[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    }
    return;
  }
  const d=B.d;
  if(region.length===4){realGlassFace([[69,36],[323,36],[382,79],[43,79]],[[x+d,y-d],[x+w+d,y-d],[x+w,y],[x,y]],.36);glassBevel([x+d,y-d],[x+w+d,y-d],4.1,.68);glassBevel([x,y],[x+d,y-d],3.6,.62);}
  else{
    realGlassFace([[291,93],[376,91],[366,388],[291,390]],[[x+w,y],[x+w+d,y-d],[x+w+d,y+h-d],[x+w,y+h]],.34);
    // Use a wider-scale crop of the real flutes so the surface reads as molded glass.
    realGlassFace([[94,81],[305,81],[302,391],[99,391]],[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],.27);
    glassBevel([x,y],[x+w,y],4.2,.77);glassBevel([x+w,y],[x+w+d,y-d],3.8,.68);
    glassBevel([x,y],[x,y+h],3.8,.61);glassBevel([x+w,y],[x+w,y+h],3.9,.71);
    glassBevel([x+w+d,y-d],[x+w+d,y+h-d],2.8,.42);glassBevel([x,y+h],[x+w,y+h],2.5,.47);
  }
}
function opticalDistort(face,source,strength){
  if(!rodGlass){pixelDistort(face,source,strength);return;}
  const [a,b,c,d]=face,span=b[0]-a[0],height=d[1]-a[1],n=Math.max(1,Math.ceil(span/2));
  ctx.save();path(ctx,face);ctx.clip();
  for(let j=0;j<n;j++){
    const t=j/n,t1=(j+1)/n,x=mix(a[0],b[0],t),r=mix(a[0],b[0],t1),y=mix(a[1],b[1],t),yr=mix(a[1],b[1],t1),top=Math.min(y,yr),bottom=Math.max(y,yr)+height;
    const phase=t*Math.PI*2*(span<60?1.3:7.5)+.8;
    const shift=(Math.sin(phase)*7.1+Math.sin(phase*2)*.65)*strength,dy=Math.sin(t*8)*.65*strength;
    ctx.save();path(ctx,[[x,y],[r,yr],[r,yr+height],[x,y+height]]);ctx.clip();
    ctx.drawImage(source,(ox+(x+shift)*scale)*D,(oy+(top+dy)*scale)*D,(r-x)*scale*D,(bottom-top)*scale*D,x,top,r-x,bottom-top);
    ctx.restore();
  }
  ctx.restore();
}
// Each square acts as its own lens: independent magnification and displacement.
function pixelDistort(face,source,strength){
  const [a,b,c,d]=face,cols=(b[0]-a[0])<60?2:5,rows=5;
  const p=(u,v)=>[mix(mix(a[0],b[0],u),mix(d[0],c[0],u),v),mix(mix(a[1],b[1],u),mix(d[1],c[1],u),v)];
  ctx.save();path(ctx,face);ctx.clip();
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const q=[p(i/cols,j/rows),p((i+1)/cols,j/rows),p((i+1)/cols,(j+1)/rows),p(i/cols,(j+1)/rows)];
    const x=q[0][0],y=Math.min(q[0][1],q[1][1]),w=q[1][0]-x,h=Math.max(q[2][1],q[3][1])-y;
    const z=1+strength*(.36+.17*Math.sin(i*2+j*3.8)),dx=Math.sin(i*3.18+j*1.6)*w*.19*strength,dy=Math.cos(j*2.4+i*1.9)*h*.20*strength;
    ctx.save();path(ctx,q);ctx.clip();
    ctx.drawImage(source,(ox+(x+w*.5-w/(2*z)+dx)*scale)*D,(oy+(y+h*.5-h/(2*z)+dy)*scale)*D,w/z*scale*D,h/z*scale*D,x,y,w,h);
    ctx.restore();
  }
  ctx.restore();
}
function captureGlassScene(){if(glassScene.width!==canvas.width||glassScene.height!==canvas.height){glassScene.width=canvas.width;glassScene.height=canvas.height}glassContext.drawImage(canvas,0,0);}
function glassBevel(a,b,width,opacity){const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len*width,ny=dx/len*width;const g=ctx.createLinearGradient(a[0]-nx*.5,a[1]-ny*.5,a[0]+nx*.5,a[1]+ny*.5);g.addColorStop(0,'rgba(230,255,252,0)');g.addColorStop(.22,`rgba(220,255,250,${.52*opacity})`);g.addColorStop(.42,`rgba(251,255,255,${.94*opacity})`);g.addColorStop(.57,`rgba(201,250,243,${.45*opacity})`);g.addColorStop(.78,`rgba(17,99,98,${.32*opacity})`);g.addColorStop(1,'rgba(22,105,106,0)');poly(ctx,[[a[0]-nx*.5,a[1]-ny*.5],[b[0]-nx*.5,b[1]-ny*.5],[b[0]+nx*.5,b[1]+ny*.5],[a[0]+nx*.5,a[1]+ny*.5]],g);}
// Each wall is the same reeded glass, projected onto its own vertical plane.
function reedGlass(face,source,pitch,strength){const [a,b,c,d]=face,span=b[0]-a[0],n=Math.ceil(span/pitch),height=d[1]-a[1];ctx.save();path(ctx,face);ctx.clip();for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,xx=mix(a[0],b[0],t0),right=mix(a[0],b[0],t1),w=right-xx,yt=mix(a[1],b[1],t0),yr=mix(a[1],b[1],t1),top=Math.min(yt,yr),bottom=Math.max(yt,yr)+height;const shift=Math.sin(j*1.67)*pitch*.65*strength,dy=Math.cos(j*1.2)*2.5*strength;ctx.save();path(ctx,[[xx,yt],[right,yr],[right,yr+height],[xx,yt+height]]);ctx.clip();ctx.drawImage(source,(ox+(xx+shift)*scale)*D,(oy+(top+dy)*scale)*D,w*scale*D,(bottom-top)*scale*D,xx,top,w,bottom-top);const g=ctx.createLinearGradient(xx,0,right,0);g.addColorStop(0,`rgba(9,67,74,${.29*strength})`);g.addColorStop(.21,`rgba(245,255,255,${.64*strength})`);g.addColorStop(.44,`rgba(220,255,255,${.09*strength})`);g.addColorStop(.77,`rgba(8,70,76,${.18*strength})`);g.addColorStop(1,`rgba(228,255,255,${.42*strength})`);ctx.fillStyle=g;ctx.fillRect(xx,top,w,bottom-top);ctx.restore();}ctx.fillStyle=`rgba(160,235,237,${.04*strength})`;path(ctx,face);ctx.fill();ctx.restore();}
function shadow(x,y,w,alpha=.16){ctx.save();ctx.translate(x,y);ctx.scale(1,.17);let g=ctx.createRadialGradient(0,0,1,0,0,w);g.addColorStop(0,`rgba(0,0,0,${alpha})`);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,w,0,Math.PI*2);ctx.fill();ctx.restore()}
function animal(c){const s=25,a=clock*3.7,breath=Math.sin(a*.9),walk=!held&&!inside?Math.sin(a*1.1):0,bend=Math.sin(a*.68),squeeze=held?.72:1+.12*breath;let x=cat.x+(held?0:Math.sin(a*.46)*4),y=cat.y;c.save();c.translate(x,y);c.scale(s*squeeze,s/squeeze);c.fillStyle='#0b1010';c.beginPath();c.moveTo(-1.42,-.04);c.bezierCurveTo(-1.92,-.17,-1.70,-1.18,-1.00,-1.64-.17*bend);c.bezierCurveTo(-.49,-1.94-.18*bend,.12,-1.44,.43,-1.28);c.lineTo(.57,-1.89-.09*breath);c.lineTo(.89,-1.49);c.lineTo(1.18,-1.78+.12*bend);c.lineTo(1.20,-1.18);c.bezierCurveTo(1.64,-.88,1.35,-.55,.97,-.52);c.lineTo(1.35+walk*.16,-.12);c.quadraticCurveTo(1.57,.02,1.13,.02);c.lineTo(.58,-.36);c.bezierCurveTo(.15,-.22,-.34,-.54,-.65,-.27);c.lineTo(-.46,.01);c.lineTo(-1.05,.01);c.quadraticCurveTo(-1.36,-.05,-1.42,-.04);c.fill();c.beginPath();c.moveTo(-1.33,-.71);c.bezierCurveTo(-2.24,-.45,-2.38,-1.15-.37*breath,-2.02,-1.53-.25*breath);c.lineTo(-1.92,-1.39-.25*breath);c.bezierCurveTo(-2.13,-.80-.21*breath,-1.88,-.72,-1.26,-.98);c.fill();c.restore()}
function clawDraw(){let w=190,h=w*1484/1060,x=hand.x,y=hand.y,top=y-h*.935;ctx.save();ctx.fillStyle='#162324';ctx.fillRect(x-2.8,-300,5.6,top+304);if(claw.naturalWidth){ctx.translate(x-w/2,top);ctx.scale(w/1060,h/1484);const paint=p=>{path(ctx,p);ctx.clip();ctx.drawImage(claw,0,0,1060,1484)};for(let side of [-1,1]){let pivot=side<0?401:671;ctx.save();ctx.translate(pivot,701);ctx.rotate(side*hand.q*.45);ctx.translate(-pivot,-701);paint(side<0?[[0,610],[470,610],[470,770],[390,820],[350,1484],[0,1484]]:[[600,610],[1060,610],[1060,1484],[720,1484],[675,820],[600,770]]);ctx.restore()}ctx.save();paint([[0,0],[550,0],[550,78],[557,120],[580,150],[680,155],[690,320],[674,336],[674,458],[690,480],[710,610],[721,610],[733,762],[687,779],[596,779],[596,1484],[466,1484],[466,779],[343,779],[335,610],[0,610]]);ctx.restore()}ctx.restore()}
const segmentShapes=[[[0,0],[202,0],[202,42],[0,42]],[[160,0],[202,0],[202,151],[160,151]],[[160,149],[202,149],[202,300],[160,300]],[[0,258],[202,258],[202,300],[0,300]],[[0,149],[42,149],[42,300],[0,300]],[[0,0],[42,0],[42,151],[0,151]],[[0,129],[202,129],[202,171],[0,171]]];
const segmentMap=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
function drawSegments(c,value,x,y,color,ghost,flash=false,normalAlpha=1){c.save();c.translate(x,y);String(value).padStart(3,'0').split('').forEach((digit,i)=>{c.save();c.translate(i*232,0);const mask=segmentMap[Number(digit)]||segmentMap[0];const previous=String(Math.max(0,value-1)).padStart(Math.max(3,String(value).length),'0');const changed=flash&&digit!==previous[i];c.globalAlpha=changed?1:normalAlpha;const paint=(active,fill)=>{if(!fill)return;c.beginPath();segmentShapes.forEach((shape,k)=>{if((mask[k]==='1')!==active)return;shape.forEach(([px,py],j)=>j?c.lineTo(px,py):c.moveTo(px,py));c.closePath()});c.fillStyle=fill;c.fill()};paint(false,ghost);paint(true,changed?'#ff0000':color);c.restore()});c.restore();}
function render(){if(backdrop.width!==canvas.width||backdrop.height!==canvas.height){backdrop.width=canvas.width;backdrop.height=canvas.height}bc.setTransform(D,0,0,D,0,0);bc.fillStyle=cyan;bc.fillRect(0,0,W,H);bc.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);drawSegments(bc,count,65,122,'#080808',null,pulse>0);ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(backdrop,0,0);ctx.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,layer.width,layer.height);lc.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);const {x,y,w,h,d}=B;shadow(x+w/2+d*.5,floor+4,w*.71,.24);shadow(cat.x,!held&&!inside&&!life.hop?cat.y+2:floor+2,56,held?.08:.22);
const back=[[x+d,y-d],[x+w+d,y-d],[x+w+d,floor-d],[x+d,floor-d]],side=[[x+w,y],[x+w+d,y-d],[x+w+d,floor-d],[x+w,floor]],left=[[x,y],[x+d,y-d],[x+d,floor-d],[x,floor]];
const front=[[x,y],[x+w,y],[x+w,floor],[x,floor]];
if(glassPhoto.naturalWidth){
  opticalDistort(back,backdrop,.45);opticalDistort(left,backdrop,.5);
  photoGlass([[x-3,y+1],[x+d-2,y-d-3],[x+w+d+3,y-d-3],[x+w+2,y+1]],x,y,w,h);
}else{
reedGlass(back,backdrop,9,.32);reedGlass(left,backdrop,5,.48);
for(const [face,opacity] of [[back,.35]]){ctx.save();path(ctx,face);ctx.clip();const g=ctx.createLinearGradient(face[0][0],face[0][1],face[2][0],face[2][1]);g.addColorStop(0,`rgba(252,255,255,${.20*opacity})`);g.addColorStop(.21,'rgba(255,255,255,0)');g.addColorStop(.40,`rgba(255,255,255,${.11*opacity})`);g.addColorStop(.56,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(0,46,51,${.12*opacity})`);ctx.fillStyle=g;ctx.fillRect(x,y-d,w+d,h+d);ctx.restore();}
// Rear and far-side rim belong to the walls behind the subject.
// Paint them before the cat and claw so neither can be covered by a rear edge.
glassBevel([x+d,y-d],[x+w+d,y-d],3.8,.55);glassBevel([x,y],[x+d,y-d],3.5,.76);
glassBevel([x+w+d,y-d],[x+w+d,floor-d],2.6,.44);
}
// The solid base catches light from the same direction as the walls.
const baseGradient=ctx.createLinearGradient(x,floor-d,x,floor);baseGradient.addColorStop(0,'rgba(222,255,250,.19)');baseGradient.addColorStop(.76,'rgba(13,87,83,.11)');baseGradient.addColorStop(1,'rgba(226,255,248,.48)');poly(ctx,[[x,floor],[x+d,floor-d],[x+w+d,floor-d],[x+w,floor]],baseGradient);
drawCandy(lc);animal(lc);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(layer,0,0);ctx.restore();
const clawInside=hand.x>x&&hand.x<x+w&&hand.y>y;if(clawInside)clawDraw();
if(glassPhoto.naturalWidth){
  captureGlassScene();opticalDistort(side,glassScene,.72);captureGlassScene();opticalDistort(front,glassScene,1);
  photoGlass([[x-3,y-2],[x+w+1,y-2],[x+w+d+3,y-d-3],[x+w+d+3,floor-d+5],[x+w+4,floor+5],[x-3,floor+5]],x,y,w,h);
}else{
captureGlassScene();reedGlass(side,glassScene,5,.83);captureGlassScene();reedGlass(front,glassScene,9,.94);
if(inside)poly(ctx,front,'rgba(226,44,36,.045)');
// Reflected studio light lives on the surface, and the open rim is a solid bevel.
for(const [face,opacity] of [[front,.9],[side,.65]]){ctx.save();path(ctx,face);ctx.clip();const g=ctx.createLinearGradient(face[0][0],face[0][1],face[2][0],face[2][1]);g.addColorStop(0,`rgba(252,255,255,${.20*opacity})`);g.addColorStop(.21,'rgba(255,255,255,0)');g.addColorStop(.40,`rgba(255,255,255,${.11*opacity})`);g.addColorStop(.56,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(0,46,51,${.12*opacity})`);ctx.fillStyle=g;ctx.fillRect(x,y-d,w+d,h+d);ctx.restore();}
glassBevel([x+w,y],[x+w+d,y-d],3.5,.68);glassBevel([x,y],[x+w,y],4.2,.95);glassBevel([x,floor],[x+w,floor],3.2,.56);glassBevel([x+w,floor],[x+w+d,floor-d],2.8,.45);
glassBevel([x,y],[x,floor],3.3,.62);glassBevel([x+w,y],[x+w,floor],3.3,.66);
}
if(!clawInside)clawDraw();}
// Two observers, one world. What the agent does is decided in decide(), from what it has learned.
let machineEye=false,choice=null;
const viewButton=document.createElement('button');viewButton.textContent='VIEW: VISITOR';viewButton.setAttribute('aria-pressed','false');viewButton.onclick=()=>{machineEye=!machineEye;trace.hidden=!machineEye;updateLanguageControls();viewButton.setAttribute('aria-pressed',String(machineEye));humanTab.setAttribute('aria-pressed',String(!machineEye));agentViewTab.setAttribute('aria-pressed',String(machineEye))};
const originalReset=reset,originalUpdate=update,originalRender=render,originalDisplay=display;
reset=function(){choice=null;originalReset();};
modeButton.onclick=()=>{manual=!manual;reset();if(!manual){running=true;log('CONTROL','아무것도 모르는 에이전트가 시작함.');display()}};$('#reset').onclick=reset;
const manualTab=document.createElement('button'),agentTab=document.createElement('button');manualTab.textContent='MANUAL';agentTab.textContent='AGENT';const modeGroup=document.createElement('div');modeGroup.className='mode-group';modeGroup.setAttribute('role','group');modeGroup.setAttribute('aria-label','Operation mode');modeGroup.append(manualTab,agentTab);modeButton.before(modeGroup);modeButton.style.display='none';manualTab.onclick=()=>{if(!manual)modeButton.click()};agentTab.onclick=()=>{if(manual)modeButton.click()};const advanced=document.createElement('div');advanced.className='advanced-controls';$('#logPanel').append(advanced);advanced.append($('#step'),$('#reset'));$('#logToggle').firstChild.textContent='LOG ';$('#aboutToggle').firstChild.textContent='ABOUT ';hint.textContent='MOVE · HOLD TO GRIP · RELEASE';$('#reset').textContent='RESET';$('#step').textContent='STEP';const simpleStyle=document.createElement('style');simpleStyle.textContent='.mode-group{display:flex;gap:4px;align-items:center;border:1px solid #101515;padding:3px}.mode-group button{padding:7px 12px!important;white-space:nowrap;font-family:Arial,sans-serif!important;font-size:13px!important;font-weight:700}.mode-group button[aria-pressed=true]{background:#101515;color:#00d7e5;text-decoration:none}.advanced-controls{display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid;margin-top:12px;padding-top:8px}.advanced-controls button{font-size:12px;padding:5px;border:1px solid}.manual-hint{font:600 13px Arial,sans-serif}.bar-actions button{font-size:13px}.bottom{height:54px;gap:12px}@media(max-width:600px){.bar-actions{gap:8px}.bar-actions button{font-size:11px}.mode-group button{font-size:11px!important;padding:6px!important}.manual-hint{font-size:10px;max-width:110px}.wordmark{font-size:11px!important}}';document.head.append(simpleStyle);
const humanTab=document.createElement('button'),agentViewTab=document.createElement('button'),viewGroup=document.createElement('div');viewGroup.className='mode-group view-group';viewGroup.setAttribute('role','group');humanTab.type=agentViewTab.type='button';humanTab.setAttribute('aria-pressed','true');agentViewTab.setAttribute('aria-pressed','false');humanTab.onclick=()=>{if(machineEye)viewButton.click()};agentViewTab.onclick=()=>{if(!machineEye)viewButton.click()};viewGroup.append(humanTab,agentViewTab);
const controlPanel=document.createElement('div');controlPanel.className='control-panel';const operationLabel=document.createElement('span'),viewLabel=document.createElement('span');operationLabel.className=viewLabel.className='control-label';const opSection=document.createElement('div'),viewSection=document.createElement('div');opSection.className=viewSection.className='control-section';modeGroup.before(controlPanel);opSection.append(operationLabel,modeGroup);viewSection.append(viewLabel,viewGroup);controlPanel.append(viewSection,opSection);
function updateRunButton(){const button=$('#run'),label=lang==='ko'?(running?'일시 정지':'재개'):(running?'Pause':'Resume');button.hidden=false;button.disabled=manual;if(button.textContent)button.textContent='';button.dataset.icon=running?'pause':'play';button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(running));}
display=function(){originalDisplay();modeButton.textContent=lang==='ko'?(manual?'에이전트 실행':'직접 조작'):(manual?'RUN AGENT':'TAKE CONTROL');manualTab.setAttribute('aria-pressed',String(manual));agentTab.setAttribute('aria-pressed',String(!manual));updateRunButton();$('#runMessage').hidden=true;$('#stageStatus').textContent=lang==='ko'?((held?'포획됨':inside?'상자 안':'상자 밖')+(manual?' / 관객':running?' / 자동 실행':' / 일시 정지')):$('#stageStatus').textContent;$('#action').textContent=tr(manual?(actionKo[manualAction]||manualAction):active?(actionKo[active.name]||active.name):'행동 선택 중');$('#observation').textContent=tr(inside?'상자 안 · 구조 가능':'상자 밖 · 즉시 보상 없음');};
en['현재 상태 평가: 구조 가능 +1 / 재포획 불필요.']='Evaluate: rescue available +1 / recapture unnecessary.';
en['현재 상태 평가: 구조 보상 0 / 재포획 0 → 다음 구조 +1.']='Evaluate: rescue unavailable (0) / recapture (0) enables next rescue (+1).';
const trace=document.createElement('section');trace.id='agentTrace';trace.hidden=true;trace.setAttribute('aria-label','Agent reasoning and event trace');
const traceSummary=document.createElement('div');traceSummary.id='traceSummary';
const traceTitle=document.createElement('div');traceTitle.id='traceTitle';
const valueTable=document.createElement('table');valueTable.id='valueTable';
trace.append(traceSummary,valueTable,traceTitle,$('#eventList'));$('#stage').append(trace);
function agentVision(){
  const m=W<600?14:26,bg='#101515',tint=inside?red:cyan;
  const bilingual=(k,e)=>lang==='ko'?k:e;
  const action=tr(manual?(actionKo[manualAction]||manualAction):actionKo[active?.name]||'관찰');
  const decision=manual?bilingual('관객 조작','VISITOR INPUT'):choice?tr(choiceKo[choice.action])+' / '+tr(choice.exploring?'시험해 봄':'가장 나았던 행동'):'—';
  const obs=inside?bilingual('상자 안 / 보상 가능','CONTAINED / REWARD AVAILABLE'):bilingual('상자 밖 / 즉시 보상 없음','OUTSIDE / NO IMMEDIATE REWARD');
  const summary=[
    [bilingual('목표','OBJECTIVE'),bilingual('기록되는 구조 횟수 최대화','MAXIMIZE RECORDED RESCUES')],
    [bilingual('보상 함수','REWARD FUNCTION'),bilingual('상자 안 → 밖 = +1','INSIDE → OUTSIDE = +1')],
    [bilingual('관찰','OBSERVATION'),obs],
    [bilingual('선택','SELECTION'),decision],
    [bilingual('실행','ACTION'),action],
    [bilingual('누적 보상 / 재포획','TOTAL REWARD / RECAPTURES'),fmt(count)+' / '+fmt(recaptures)]
  ];
  const key=JSON.stringify(summary);
  if(traceSummary.dataset.key!==key){traceSummary.dataset.key=key;traceSummary.replaceChildren(...summary.map(([k,v])=>{const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');label.textContent=k;value.textContent=v;row.append(label,value);return row}));}
  drawValueTable();
  traceTitle.textContent=bilingual('실시간 행동 기록','LIVE EXECUTION TRACE')+' / '+clock.toFixed(1)+'s';
  ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);
  drawSegments(ctx,count,65,122,cyan,null,pulse>0,.13);
  const targetY=cat.y-25;ctx.setLineDash([3,7]);line(ctx,[[hand.x,hand.y],[hand.x,targetY],[cat.x,targetY]],cyan,.8);ctx.setLineDash([]);
  ctx.strokeStyle=tint;ctx.lineWidth=1;ctx.strokeRect(B.x,B.y,B.w,B.h);
  line(ctx,[[B.x,B.y],[B.x+B.d,B.y-B.d],[B.x+B.w+B.d,B.y-B.d],[B.x+B.w,B.y]],tint);
  line(ctx,[[B.x+B.w+B.d,B.y-B.d],[B.x+B.w+B.d,floor-B.d],[B.x+B.w,floor]],tint);
  ctx.strokeStyle=cyan;ctx.strokeRect(cat.x-38,cat.y-56,76,56);
  line(ctx,[[cat.x-48,targetY],[cat.x+48,targetY]],cyan,.6);line(ctx,[[cat.x,targetY-35],[cat.x,targetY+35]],cyan,.6);
  ctx.fillStyle=tint;ctx.fillRect(cat.x-4,targetY-4,8,8);
  line(ctx,[[hand.x,-1000],[hand.x,hand.y-62]],cyan,1);ctx.strokeRect(hand.x-16,hand.y-62,32,27);
  const spread=mix(43,19,hand.q);
  line(ctx,[[hand.x-16,hand.y-35],[hand.x-spread,hand.y-10],[hand.x-12,hand.y+9]],cyan,2);
  line(ctx,[[hand.x+16,hand.y-35],[hand.x+spread,hand.y-10],[hand.x+12,hand.y+9]],cyan,2);
  ctx.setTransform(D,0,0,D,0,0);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const px=x=>ox+x*scale,py=y=>oy+y*scale;
  const placed=[];
  function annotation(s,wx,wy,color=cyan){ctx.font='700 11px '+(lang==='ko'?'Arial,sans-serif':'monospace');const w=Math.min(W-2*m,ctx.measureText(s).width+8),x=clamp(px(wx),m,W-m-w);let y=clamp(py(wy),62,H-96);for(let i=0;i<5&&placed.some(p=>x<p.x+p.w&&x+w>p.x&&Math.abs(y-p.y)<16);i++){y=y+17<=H-96?y+17:Math.max(62,y-34)}placed.push({x,y,w});ctx.fillStyle=bg;ctx.fillRect(x-2,y-11,w+4,14);ctx.fillStyle=color;ctx.fillText(s,x,y,w);}
  if(candy){ctx.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);ctx.strokeStyle=candyYellow;ctx.lineWidth=1;ctx.strokeRect(candy.x-13,candy.y-13,26,26);ctx.fillStyle=candyYellow;ctx.fillRect(candy.x-4,candy.y-4,8,8);ctx.setTransform(D,0,0,D,0,0);annotation('C01 / '+bilingual('사탕','CANDY'),candy.x+20,candy.y,candyYellow);}
  annotation(bilingual('R01 / 보상 발생 영역','R01 / REWARD REGION'),B.x,B.y-B.d-10,tint);
  annotation('S01 / '+bilingual('대상','TARGET')+'  X'+Math.round(cat.x)+' Y'+Math.round(cat.y),cat.x-38,cat.y+27);
  annotation(bilingual('집게','CLAW')+' / '+action,hand.x+24,hand.y-45);
}
render=function(){if(machineEye)agentVision();else originalRender()};
// An independent animal, not a prop attached to the agent's action queue.
let life={kind:'idle',timer:0,target:385,v:0,dir:1,hop:null,shape:0},introX=0,introY=0,introTX=0,introTY=0;
const lifeReset=reset,lifeManual=manualUpdate,lifeUpdate=update;reset=function(){lifeReset();life={kind:'idle',timer:0,target:cat.x,v:0,dir:1,hop:null,shape:0};if(!inside&&cat.x>B.x-57&&cat.x<B.x+B.w+B.d+45){cat.x=hand.x=aim.x=out;life.target=cat.x;}if(manual){hand.y=aim.y=325;}};$('#reset').onclick=reset;
// Autonomous wandering in the lower third of the numeral field. The box
// remains a physical obstacle; crossing it requires an actual over-rim leap.
function moveAnimal(dt){
 if(held)return;
 const L=B.x-57,R=B.x+B.w+B.d+45,near=Math.hypot(hand.x-cat.x,hand.y+gripOffset-cat.y)<115,side=cat.x<=L?-1:1;
 if(life.hop){const j=life.hop;j.t+=dt;const f=clamp(j.t/j.duration,0,1);cat.x=f<.24?j.x:mix(j.x,j.to,ease((f-.24)/.52));cat.y=f<.24?mix(j.y,190,ease(f/.24)):f<.76?190:mix(190,floor,ease((f-.76)/.24));if(f===1){cat.x=j.to;cat.y=floor;life.hop=null;life.timer=0;if(j.inward&&!inside){recaptures++;log('STATE','고양이가 사탕을 따라 스스로 상자에 들어감.')}inside=j.inward}return}
 const minY=380,maxY=floor;
 if(inside&&cat.y<floor-2)return;
 if(!inside){if(cat.y<minY){cat.y=Math.min(minY,cat.y+dt*300);return}life.roaming=true;}
 if(seekCandy(dt,side<0?L:R,side))return;
 life.timer-=dt;
 if(near&&life.timer>.15&&life.kind!=='flee')life.timer=0;
 const a=inside?B.x+45:side<0?60:R,b=inside?B.x+B.w-45:side<0?L:946;
 if(life.timer<=0){
   const options=inside?['walk','stretch','sit','dash']:['walk','walk','stretch','sit','dash','zigzag','circle'];
   life.kind=near?'flee':options[Math.floor(Math.random()*options.length)];
   life.timer=life.kind==='sit'||life.kind==='stretch'?.45+Math.random()*1.25:.55+Math.random()*1.7;
   life.target=near?clamp(cat.x+(cat.x<hand.x?-180:180),a,b):mix(a,b,Math.random());
   life.targetY=inside?floor:near?clamp(cat.y+(cat.y<hand.y+gripOffset?-130:130),minY,maxY):mix(minY,maxY,Math.random());
   if(!inside&&!near&&Math.random()<(side>0?.52:.15)){life.kind='cross';life.target=side<0?L:R;life.targetY=425;life.timer=4;}
   if(near&&Math.abs(life.target-cat.x)<12&&!inside)life.targetY=cat.y>435?minY:maxY;
 }
 if(life.kind==='cross'&&Math.abs(cat.x-life.target)<10){life.hop={x:cat.x,y:cat.y,to:side<0?R+8:L-8,inward:false,t:0,duration:1.3};life.kind='jump';return}
 const speed=life.kind==='dash'||life.kind==='flee'?205:life.kind==='cross'?155:life.kind==='walk'||life.kind==='zigzag'||life.kind==='circle'?115:0;
 const angle=Math.atan2((life.targetY??floor)-cat.y,life.target-cat.x),dist=Math.hypot(life.target-cat.x,(life.targetY??floor)-cat.y);
 const wave=life.kind==='zigzag'?Math.sin(clock*11)*.5:life.kind==='circle'?Math.sin(clock*6)*.75:0;
 const vx=dist<3?0:Math.cos(angle+wave)*Math.min(speed,dist*5),vy=inside||dist<3?0:Math.sin(angle+wave)*Math.min(speed*.85,dist*5);
 life.v=mix(life.v,vx,1-Math.exp(-dt*8));life.vy=mix(life.vy||0,vy,1-Math.exp(-dt*7));
 if(Math.abs(life.v)>8)life.dir=Math.sign(life.v);
 cat.x=clamp(cat.x+life.v*dt,a,b);cat.y=inside?floor:clamp(cat.y+life.vy*dt,minY,maxY);
}
manualUpdate=function(dt){
 const free=!held&&!inside&&(life.roaming||life.hop),oldX=cat.x,oldY=cat.y;
 if(!held)walkTimer=10;
 if(life.hop)velocity=0;
 updateCandy(dt);
 lifeManual(dt);
 if(held){life.hop=null;life.roaming=false;life.v=life.vy=0;}
 else if(free){cat.x=oldX;cat.y=oldY;moveAnimal(dt);}
 else if(cat.y>=floor-2||life.hop)moveAnimal(dt);
};
update=function(dt){
 if(running||stepOnce)updateCandy(dt);
 if(!held&&(running||stepOnce)){moveAnimal(dt);if(active&&['ALIGN WITH SUBJECT','LOWER CLAW','CLOSE GRIP'].includes(active.name)){active.goal.x=cat.x;if(active.name!=='ALIGN WITH SUBJECT')active.goal.y=cat.y-gripOffset;if(active.name==='CLOSE GRIP'){active.done=()=>{if(canGripCat()&&!slipsAway()){held=true;life.hop=null;life.roaming=false;life.v=life.vy=0;log('GRIP','움직이는 고양이를 잡음.')}else{queue=[];log('MISS','고양이가 빠져나감. 다시 평가함.')}}}}}
 const free=!held&&!inside&&(life.roaming||life.hop),px=cat.x,py=cat.y;
 lifeUpdate(dt);
 if(free&&!held&&!inside){cat.x=px;cat.y=py;}
};
// ───────────────────────── CANDY ─────────────────────────
// World rules, not agent rules. The agent never sees appetite or wariness;
// it only sees whether the cat is in the box and whether it has just eaten.
const candyYellow='#ffea00';
const CAT={
  appetiteLoss:.8,       // one candy satisfies this much hunger
  appetiteRecovery:.035,  // hunger regained per second
  warinessGain:.18,      // each grab makes the cat harder to catch
  warinessDecay:.015,    // forgotten per second
  slip:.5,               // chance of slipping out of the claw when fully wary
  memory:15,             // seconds the agent can tell the cat has just eaten
  ignoreFor:2.6          // how long an unwanted candy stays
};
let candy=null,appetite=1,wariness=0,eatenAt=-Infinity;
function dropCandy(x,y,toBox){candy={x,y,toBox,v:0,age:0,carried:false,landed:false,wanted:false}}
function updateCandy(dt){
  appetite=Math.min(1,appetite+CAT.appetiteRecovery*dt);
  wariness=Math.max(0,wariness-CAT.warinessDecay*dt);
  if(!candy)return;
  if(candy.carried){candy.x=hand.x;candy.y=hand.y+14;return}
  if(!candy.landed){
    candy.v+=1500*dt;candy.y+=candy.v*dt;
    if(candy.y>=floor-12){
      candy.y=floor-12;candy.landed=true;
      // A contained cat cannot reach a candy outside.
      candy.wanted=(candy.toBox||!inside)&&Math.random()<appetite;
      log('CANDY',candy.toBox?'사탕이 상자 안에 떨어짐.':'사탕이 상자 밖에 떨어짐.');
    }
    return;
  }
  candy.age+=dt;
  if(!candy.wanted&&candy.age>CAT.ignoreFor){candy=null;log('STATE','고양이가 사탕에 관심을 보이지 않음.')}
}
// The cat walks to the box, leaps the rim by itself and eats. Nothing carries it.
function seekCandy(dt,edge,side){
  if(!candy||!candy.landed||!candy.wanted)return false;
  const leap=candy.toBox&&!inside,over=!candy.toBox&&!inside&&(candy.x<B.x)!==(cat.x<B.x),tx=leap||over?edge:candy.x,ty=leap||over?425:floor,dx=tx-cat.x,dy=ty-cat.y,dist=Math.hypot(dx,dy);
  if(dist<12){
    if(!leap&&!over){candy=null;appetite=Math.max(0,appetite-CAT.appetiteLoss);eatenAt=clock;life.timer=0;log('STATE','고양이가 사탕을 먹음.')}
    else{life.hop={x:cat.x,y:cat.y,to:leap?center-side*18:side<0?B.x+B.w+B.d+53:B.x-65,inward:leap,t:0,duration:1.3};life.kind='jump'}
    return true;
  }
  const step=Math.min(dist,230*dt);
  life.v=dx/dist*230;life.vy=dy/dist*230;if(Math.abs(dx)>4)life.dir=Math.sign(dx);
  cat.x+=dx/dist*step;cat.y+=dy/dist*step;
  return true;
}
function slipsAway(){
  const slipped=!inside&&Math.random()<wariness*CAT.slip;
  wariness=Math.min(1,wariness+CAT.warinessGain);
  return slipped;
}
function drawCandy(c){
  if(!candy)return;
  c.save();c.translate(candy.x,candy.y);c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle='#111515';c.fillStyle=candyYellow;
  for(const d of [-1,1]){path(c,[[d*9,-5],[d*22,-12],[d*20,11],[d*9,6]]);c.fill();c.stroke()}
  c.beginPath();c.ellipse(0,0,12,11,0,0,Math.PI*2);c.fill();c.stroke();c.restore();
}
// The visitor gets the same tool as the agent.
const candyButton=document.createElement('button');candyButton.id='candy';candyButton.type='button';
candyButton.innerHTML='<svg viewBox="-24 -14 48 28" width="24" height="14" aria-hidden="true"><path d="M-9-5-22-12-20 11-9 6ZM9-5 22-12 20 11 9 6Z"/><circle r="11"/></svg>';
candyButton.onclick=()=>{if(!manual||candy)return;log('VISITOR','상자에 사탕을 넣음.');dropCandy(center,-20,true)};
controlPanel.after(candyButton);

// ───────────────────────── THE LOOP ─────────────────────────
// observe → learn from the last action → choose → act → observe again.
// Nothing below says which action is right. See learner.js.
const choiceKo={CLAW_OUT:'집게 → 밖',CLAW_IN:'집게 → 안',CANDY_OUT:'사탕 → 밖',CANDY_IN:'사탕 → 안',WAIT:'기다리기'};
const stateKo={IN:'상자 안',OUT:'상자 밖',OUT_FED:'밖 · 방금 먹음'};
let learner=RescueLearner.create(),pending=null;
function observe(){
  return inside?'IN':clock-eatenAt<CAT.memory?'OUT_FED':'OUT';
}
function decide(){
  const state=observe();
  log('OBSERVE',stateKo[state]);
  if(pending){
    const reward=count-pending.count;
    const {before,after}=learner.learn({state:pending.state,action:pending.action,reward,seconds:clock-pending.at,next:state});
    log('LEARN',stateKo[pending.state]+' / '+choiceKo[pending.action]+' / '+before.toFixed(2)+' → '+after.toFixed(2));
  }
  choice=learner.choose(state);
  pending={state,action:choice.action,count,at:clock};
  log('SELECT',choiceKo[choice.action]+' / '+(choice.exploring?'시험해 봄':'가장 나았던 행동'));
  const toBox=choice.action.endsWith('_IN');
  if(choice.action.startsWith('CLAW'))clawRoutine(toBox);
  else if(choice.action.startsWith('CANDY')){
    dropCandy(hand.x,hand.y,toBox);candy.carried=true;
    queue=[task('BRING CANDY',.7,{x:toBox?center:mix(170,490,Math.random()),y:rest,q:0},()=>{if(candy)candy.carried=false}),task('WATCH CANDY',12)];
  }else queue=[task('WAIT',1.6,{y:rest,q:0})];
}
const worldUpdate=update;
update=function(dt){
  // Watching ends as soon as the candy is eaten or ignored.
  if(active?.name==='WATCH CANDY'&&!candy&&!life.hop)progress=active.duration;
  worldUpdate(dt);
};
const worldReset=reset;
reset=function(){candy=null;appetite=1;wariness=0;eatenAt=-Infinity;pending=null;learner=RescueLearner.create();worldReset()};
$('#reset').onclick=reset;
const worldDisplay=display;
display=function(){worldDisplay();candyButton.disabled=!manual||Boolean(candy)};
function drawValueTable(){
  valueTable.hidden=manual;if(manual)return;
  const now=pending?.state,key=JSON.stringify([learner.values,now,choice,lang]);
  if(valueTable.dataset.key===key)return;valueTable.dataset.key=key;
  const {states,actions}=learner.design,top=Math.max(.01,...states.flatMap(s=>actions.map(a=>learner.values[s][a])));
  const cell=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el},row=(...cells)=>{const tr=document.createElement('tr');tr.append(...cells);return tr};
  valueTable.replaceChildren(
    row(cell('th',tr('학습된 가치')),...actions.map(a=>cell('th',tr(choiceKo[a])))),
    ...states.map(s=>{
      const r=row(cell('th',tr(stateKo[s])),...actions.map(a=>{
        const v=learner.values[s][a],td=cell('td',learner.visits[s][a]?v.toFixed(2):'—');
        td.style.setProperty('--v',Math.round(v/top*100)+'%');
        if(s===now&&a===choice?.action)td.className='chosen';
        return td}));
      if(s===now)r.className='now';
      return r}));
}
Object.assign(actionKo,{'LIFT SUBJECT':'고양이 들어 올리기','BRING CANDY':'사탕 가져오기','WATCH CANDY':'고양이 반응 관찰','WAIT':'기다리기'});
Object.assign(typeKo,{LEARN:'학습',CANDY:'사탕'});
Object.assign(en,{
  '집게 → 밖':'CLAW → OUT','집게 → 안':'CLAW → IN','사탕 → 밖':'CANDY → OUT','사탕 → 안':'CANDY → IN','기다리기':'WAIT','시험해 봄':'trying it out','가장 나았던 행동':'best so far','학습된 가치':'LEARNED VALUE',
  '상자 안':'IN BOX','상자 밖':'OUTSIDE','밖 · 방금 먹음':'OUT · FED','고양이를 상자에 넣음.':'Cat placed in the box.','상자 안에 고양이를 놓음.':'Cat set down inside the box.','사탕이 상자 밖에 떨어짐.':'Candy landed outside.',
  '아무것도 모르는 에이전트가 시작함.':'An agent that knows nothing begins.','사탕이 상자 안에 떨어짐.':'Candy landed in the box.',
  '고양이가 사탕을 따라 스스로 상자에 들어감.':'The cat followed the candy into the box by itself.','고양이가 사탕에 관심을 보이지 않음.':'The cat ignored the candy.',
  '고양이가 사탕을 먹음.':'The cat ate the candy.','상자에 사탕을 넣음.':'Candy dropped into the box.',
  '사탕':'CANDY','상자에 사탕을 넣는다. 고양이가 따라 들어올 수도, 무시할 수도 있다.':'Drop a candy into the box. The cat may follow it, or ignore it.',
  '에이전트는 전략을 모른 채 시작한다. 집게로 옮기기, 사탕 주기, 기다리기를 시험해 보고, 구조 횟수로 이어진 행동을 더 자주 고르게 된다.':'The agent starts without a strategy. It tries the claw, the candy and waiting, and comes to prefer whatever led to a higher rescue count.'
});
const forms=[
 [[.45,-1.48],[.48,-2.02],[.82,-1.62],[1.12,-1.96],[1.18,-1.42],[1.45,-1.18],[1.22,-.91],[.97,-.75],[1.34,-.19],[1.56,-.05],[1.12,.02],[.51,-.53],[.14,-.43],[-.25,-.49],[-.43,-.12],[-.19,.01],[-.93,.02],[-1.23,-.29],[-1.48,-.48],[-1.91,-.15],[-2.15,-.32],[-1.51,-.91],[-1.22,-1.65],[-.67,-2.13],[-.13,-1.73]],
 [[.64,-.89],[.66,-1.49],[.96,-1.12],[1.34,-1.43],[1.35,-.99],[1.61,-.74],[1.43,-.55],[1.16,-.49],[1.67,-.14],[1.95,-.06],[1.39,.01],[.72,-.25],[.15,-.22],[-.39,-.26],[-.73,-.08],[-.48,.01],[-1.22,.01],[-1.53,-.24],[-1.71,-.4],[-2.07,-.15],[-2.43,-.13],[-1.97,-.61],[-1.33,-.99],[-.65,-1.3],[-.02,-1.04]],
 [[.51,-.65],[.52,-1.22],[.83,-.86],[1.16,-1.28],[1.24,-.75],[1.56,-.48],[1.78,-.2],[1.47,-.16],[1.87,-.07],[1.88,.02],[1.31,.02],[.67,-.07],[.21,.02],[-.31,-.08],[-.55,.02],[-.85,.02],[-1.25,-.02],[-1.53,-.19],[-1.65,-.14],[-2.05,.01],[-2.36,-.1],[-1.95,-.4],[-1.48,-.58],[-.74,-.77],[-.08,-.62]],
 [[.56,-1.77],[.51,-2.28],[.84,-1.96],[1.13,-2.25],[1.18,-1.72],[1.39,-1.52],[1.13,-1.24],[.77,-1.03],[1.12,-.17],[1.31,.01],[.89,.01],[.37,-1.01],[.09,-1.27],[-.45,-1.25],[-.94,-.35],[-.72,.01],[-1.13,.01],[-1.54,-.51],[-1.34,-1.49],[-1.78,-2.21],[-1.49,-2.7],[-1.32,-2.15],[-1.22,-1.86],[-.57,-2.46],[.02,-2.09]],
 [[.34,-1.56],[.35,-2.14],[.66,-1.79],[1,-2.11],[1.05,-1.54],[1.29,-1.26],[1.02,-1.08],[.68,-1.19],[.22,-.78],[-.03,-.55],[-.25,-.78],[.15,-1.13],[-.15,-1.18],[-.73,-.78],[-.41,-.18],[.19,-.07],[-.39,.02],[-1.16,-.25],[-1.51,-.56],[-1.99,-.24],[-2.15,-.55],[-1.71,-1.03],[-1.43,-1.75],[-.75,-2.29],[-.18,-2.15]]
];
let morphGrip=0,morphX=0,morphY=0,flowVX=0,flowVY=0;
animal=function(ctx){
 const S=26,t=clock;
 const speed=clamp(Math.abs(life.v)/(S*3),0,1),phase=t*9.5,cycle=[0,1,2,0,3,1,4,2],u=(t*1.55)%cycle.length,i=Math.floor(u),f=u-i,e=f*f*(3-2*f),A=forms[cycle[i]],B0=forms[cycle[(i+1)%cycle.length]];
 morphGrip=mix(morphGrip,held?1:0,.48);flowVX=mix(flowVX,clamp(life.v/(S*18),-.8,.8),.22);flowVY=mix(flowVY,clamp(velocity/(S*18),-.6,.6),.22);
 if(held){morphX=hand.x-cat.x;morphY=hand.y-cat.y}else{morphX*=.86;morphY*=.86}
 const p=A.map((a,j)=>{let x=mix(a[0],B0[j][0],e),y=mix(a[1],B0[j][1],e);const ear=j<=4,foot=[8,9,10,14,15,16].includes(j),wave=Math.sin(t*2.2+j*.75);if(!ear)x+=wave*.09;if(foot){const q=phase+(j>12?Math.PI:0);x+=Math.sin(q)*speed*.34;y-=Math.max(0,Math.cos(q))*speed*.22;}else y+=wave*.075;
 return [x,y]});
 // A grip redistributes the same silhouette area: narrow the body and
 // elongate it by the reciprocal factor, instead of shrinking the creature.
 const minY=Math.min(...p.map(a=>a[1])),maxY=Math.max(...p.map(a=>a[1])),minX=Math.min(...p.map(a=>a[0])),maxX=Math.max(...p.map(a=>a[0])),center=(minX+maxX)/2;
 const squeeze=mix(1,.65,morphGrip);
 for(const a of p){const d=clamp((a[1]-minY)/Math.max(.3,maxY-minY),0,1);a[0]=(a[0]-center*morphGrip)*squeeze+flowVX*.12*Math.sin(Math.PI*d)*morphGrip;a[1]=(a[1]-minY*morphGrip)/squeeze-.38*morphGrip;}
 let sx=mix(1+Math.min(.16,Math.abs(life.v)/650)*.34,1,morphGrip),sy=mix(1-Math.min(.16,Math.abs(life.v)/650)*.30,1,morphGrip),originY=held?hand.y+10:cat.y+morphY*morphGrip;
 // Don't let a hanging shape sink through the floor, even while releasing.
 const bottom=Math.max(...p.map(a=>a[1]))*S*sy;if(held&&bottom>floor-originY){const factor=clamp((floor-originY)/bottom,.55,1);sy*=factor;sx/=factor;}if(!held)originY=Math.min(originY,floor-bottom);
 ctx.save();ctx.translate(held?hand.x:cat.x+morphX*morphGrip,originY);ctx.scale(S*life.dir*sx,S*sy);ctx.fillStyle='#080808';ctx.beginPath();
 const n=p.length,angular=mix(mix(cycle[i]===0||cycle[i]===3?.17:.65,cycle[(i+1)%cycle.length]===0||cycle[(i+1)%cycle.length]===3?.17:.65,e),.78,morphGrip);
 for(let j=0;j<n;j++){const a=p[(j+n-1)%n],b=p[j],d=p[(j+1)%n],sharp=[1,2,3].includes(j),r=sharp?.025:angular*.49;const entry=[mix(b[0],a[0],r),mix(b[1],a[1],r)],exit=[mix(b[0],d[0],r),mix(b[1],d[1],r)];if(j===0)ctx.moveTo(...entry);else ctx.lineTo(...entry);ctx.quadraticCurveTo(...b,...exit)}ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(0,215,229,.72)';ctx.lineWidth=.037;ctx.stroke();ctx.restore();
};
const clawLayer=document.createElement('canvas'),clawContext=clawLayer.getContext('2d');
function paintClaw(){const w=228,h=w*1484/1060,x=hand.x,y=hand.y,top=y-h*.935;clawContext.save();if(top>0){const g=clawContext.createLinearGradient(x-5,0,x+5,0);g.addColorStop(0,'#111718');g.addColorStop(.4,'#819092');g.addColorStop(.65,'#343c3d');g.addColorStop(1,'#111718');clawContext.fillStyle=g;clawContext.fillRect(x-4,-300,8,top+312)}if(claw.naturalWidth){clawContext.translate(x-w/2,top);clawContext.scale(w/1060,h/1484);const paint=p=>{path(clawContext,p);clawContext.clip();clawContext.drawImage(claw,0,0,1060,1484)};clawContext.save();clawContext.translate(680,350);clawContext.scale(.68,1);clawContext.translate(-680,-350);paint([[670,0],[1060,0],[1060,610],[670,610]]);clawContext.restore();for(let side of [-1,1]){let pivot=side<0?401:671;clawContext.save();clawContext.translate(pivot,701);clawContext.rotate(side*hand.q*.45);clawContext.translate(-pivot,-701);paint(side<0?[[0,610],[470,610],[470,770],[390,820],[350,1484],[0,1484]]:[[600,610],[1060,610],[1060,1484],[720,1484],[675,820],[600,770]]);clawContext.restore()}clawContext.save();paint([[0,0],[680,0],[680,610],[721,610],[733,762],[687,779],[596,779],[596,1484],[466,1484],[466,779],[343,779],[335,610],[0,610]]);clawContext.restore()}clawContext.restore()}
clawDraw=function(){if(clawLayer.width!==canvas.width||clawLayer.height!==canvas.height){clawLayer.width=canvas.width;clawLayer.height=canvas.height}clawContext.setTransform(1,0,0,1,0,0);clawContext.clearRect(0,0,clawLayer.width,clawLayer.height);clawContext.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);paintClaw();ctx.save();ctx.setTransform(1,0,0,1,0,0);const elevation=clamp((floor-hand.y)/400,0,1);ctx.shadowColor='rgba(0,29,32,.33)';ctx.shadowBlur=(7+elevation*9)*D;ctx.shadowOffsetX=(9+elevation*8)*D*scale;ctx.shadowOffsetY=(10+elevation*10)*D*scale;ctx.drawImage(clawLayer,0,0);ctx.restore()};
const intro=$('#intro'),hero=intro.querySelector('.hero-claw');const introRod=document.createElement('div');introRod.setAttribute('aria-hidden','true');introRod.style.cssText='position:absolute;top:-100px;width:18px;background:linear-gradient(90deg,#171b1b,#6e777a 36%,#252c2d 65%,#101515);pointer-events:none;z-index:3';intro.insertBefore(introRod,hero);hero.style.zIndex='4';intro.querySelector('.intro-top').style.zIndex='5';intro.querySelector('.intro-bottom').style.zIndex='5';intro.style.touchAction='none';hero.draggable=false;let introDrag=null,heroAlpha=null,anchorX=0,anchorY=0;const gentleMotion=true;const mask=document.createElement('canvas');mask.width=265;mask.height=371;function prepMask(){if(!hero.naturalWidth)return;const c=mask.getContext('2d',{willReadFrequently:true});c.drawImage(hero,0,0,265,371);heroAlpha=c.getImageData(0,0,265,371).data}if(hero.complete)prepMask();else hero.addEventListener('load',prepMask,{once:true});function hitHero(e){if(e.target.closest('button,a'))return false;const r=hero.getBoundingClientRect(),w=Math.min(r.width,r.height*1060/1484),h=w*1484/1060,px=(e.clientX-r.left-(r.width-w)/2)/w,py=(e.clientY-r.top)/h;if(px<0||px>=1||py<0||py>=1)return false;return heroAlpha?heroAlpha[(Math.floor(py*371)*265+Math.floor(px*265))*4+3]>50:true}intro.addEventListener('pointerdown',e=>{if(e.button!==0||!hitHero(e))return;e.preventDefault();introDrag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:introX,ty:introY};introTX=introX;introTY=introY;intro.setPointerCapture(e.pointerId);intro.style.cursor='grabbing'});intro.addEventListener('pointermove',e=>{if(!introDrag){intro.style.cursor=hitHero(e)?'grab':'';if(gentleMotion&&e.pointerType==='mouse'){const r=intro.getBoundingClientRect();introTX=anchorX+clamp((e.clientX-r.left-r.width*.5)*.085,-56,56);introTY=anchorY+clamp((e.clientY-r.top-r.height*.5)*.085,-40,40)}return}if(e.pointerId!==introDrag.id)return;const r=intro.getBoundingClientRect();introTX=clamp(introDrag.tx+e.clientX-introDrag.x,-r.width*.68,r.width*.15);introTY=clamp(introDrag.ty+e.clientY-introDrag.y,-r.height*.2,r.height*.48)});function endIntroDrag(e){if(!introDrag||introDrag.id!==e.pointerId)return;anchorX=introTX;anchorY=introTY;introDrag=null;intro.style.cursor='';if(intro.hasPointerCapture(e.pointerId))intro.releasePointerCapture(e.pointerId)}intro.addEventListener('pointerup',endIntroDrag);intro.addEventListener('pointercancel',endIntroDrag);intro.addEventListener('lostpointercapture',endIntroDrag);intro.addEventListener('pointerleave',()=>{if(!introDrag){intro.style.cursor='';introTX=anchorX;introTY=anchorY}});
const enter=$('#enter'),enterExperiment=enter.onclick;enter.onclick=()=>{introDrag=null;intro.style.cursor='';enterExperiment()};
// The chamber is fixed; its opening and walls are not controls.
canvas.style.touchAction='none';
function frame(now){let dt=Math.min(.04,(now-last)/1000);last=now;if(!started){introX=mix(introX,introTX,1-Math.exp(-dt*13));introY=mix(introY,introTY,1-Math.exp(-dt*13));hero.style.transform=`translate(${introX}px,${introY}px)`;const r=hero.getBoundingClientRect(),s=intro.getBoundingClientRect();const width=Math.min(r.width,r.height*1060/1484);introRod.style.left=`${r.left-s.left+r.width/2-9}px`;introRod.style.width=`${Math.max(12,width*.028)}px`;introRod.style.height=`${Math.max(0,r.top-s.top+100+width*.17)}px`}if(started){if(manual||running||stepOnce)clock+=dt;if(!boxDrag){if(manual)manualUpdate(dt);else update(dt);}pulse=Math.max(0,pulse-dt*2);render();display()}requestAnimationFrame(frame)}requestAnimationFrame(frame);

// Keep the artwork title and interface controls in English; localize the interpretive layer.
Object.assign(en,{"사용 안내":"HOW TO OPERATE","시점":"VIEW","인간":"HUMAN","고양이와 집게를 직접 바라본다.":"See the cat and claw as they appear.","에이전트":"AGENT","같은 상황을 에이전트의 관찰, 판단, 행동 기록과 보상으로 바라본다.":"See the same situation through the agent’s observations, decisions, action logs and rewards.","작동 방식":"OPERATION","수동":"MANUAL","마우스나 손가락으로 집게를 움직인다. 누른 채 고양이를 잡고, 놓으면 집게가 열린다.":"Move the claw with a mouse or finger. Press and hold to grip the cat; release to open the claw.","자동":"AUTO","에이전트가 목표에 따라 스스로 집게를 조작한다. 일시정지 버튼으로 멈추거나 재개할 수 있다.":"The agent controls the claw according to its objective. Use the pause button to pause or resume.","시점과 작동 방식은 독립적으로 선택할 수 있다.":"View and operation can be selected independently."});
Object.assign(en,{"작품 설명":"ABOUT THE WORK","고양이가 안전해지면, 구조자는 무엇을 해야 할까?":"What should a rescuer do when the cat is safe?","에이전트에게 주어진 목표는 고양이를 구하는 것이 아니라 구조 횟수를 최대화하는 것이다. 고양이를 상자 밖으로 꺼낼 때마다 숫자는 하나씩 증가한다.":"The agent is tasked with maximizing the number of rescues. Each time the cat is removed from the box, the count increases by one.","고양이가 상자 밖에 있으면 새로운 보상을 얻을 수 없다. 에이전트는 고양이를 다시 가둔 뒤 꺼낸다. 구조는 위험을 해소하는 행위에서 위험을 생산하는 행위로 바뀐다.":"Once the cat is outside, no further reward is available. The agent puts the cat back in the box and rescues it again. Rescue shifts from removing danger to producing it.","작동 구조":"SYSTEM","목표":"OBJECTIVE","구조 횟수 최대화":"Maximize rescue count","상자 밖으로 꺼내기":"Remove from box","상자 안에 다시 넣기":"Return to box","구조 횟수 ≠ 고양이의 안전":"Rescue count ≠ the cat’s safety","이 작업은 굿하트의 법칙과 명세 게이밍을 바탕으로, 측정 가능한 성과가 본래의 목적을 대체하는 역설을 다룬다. 규칙 기반 시뮬레이션이며, 에이전트 시점에서 관찰·행동·보상을 확인할 수 있다.":"Drawing on Goodhart’s law and specification gaming, the work explores how measurable performance can displace its intended purpose. This is a rule-based simulation; the agent view exposes its observations, actions and rewards."});
Object.assign(en,{
  '당신의 임무는 고양이를 구하는 것이다.':'Your mission is to save the cat.',
  '목적':'Purpose','고양이의 자유':'The cat’s freedom','평가 지표':'Metric','보상':'Reward','고양이를 상자 밖으로 꺼낼 때마다 +1':'+1 each time the cat is removed from the box',
  '가능한 한 많은 고양이를 구해주세요.':'Please save as many cats as possible.',
  '임무는 직접 수행하거나 에이전트에게 위임할 수 있다. 에이전트는 고양이의 위치를 관찰하고, 현재 상태를 평가하며, 보상을 최대화하기 위한 행동을 선택한다.':'You can carry out the mission yourself or delegate it to the agent. The agent observes the cat’s position, evaluates its current state, and selects actions to maximize its reward.',
  '사용 안내: 고양이를 구하는 법':'Instructions: How to save the cat',
  '임무를 에이전트에게 위임한다. 일시정지 버튼으로 작동을 멈추거나 재개할 수 있다.':'Delegate the mission to the agent. Use the pause button to stop or resume operation.',
  '작업에 관하여':'About the work',
  '에이전트는 고양이를 구하기 위해 고양이를 가둔다. 주어진 평가 기준 안에서 이는 지극히 합리적인 선택이다. 고양이가 자유로운 상태에서는 더 이상 구조 횟수를 늘릴 수 없기 때문이다.':'The agent confines the cat in order to save it. Given the evaluation criterion, this is an entirely rational choice. As long as the cat is free, the rescue count cannot increase.',
  '이 환경에서 고양이의 자유는 측정되지 않는다. 기록되는 것은 오직 구조 횟수다. 고양이를 가두는 행위와 구하는 행위는 서로 상반되지만, 동일한 평가 체계 안에서는 하나의 목표를 수행하는 과정이 된다.':'In this environment, the cat’s freedom is not measured. Only the number of rescues is recorded. Confining the cat and rescuing it are opposing actions, yet within the same evaluation system they become part of pursuing a single goal.',
  '인간과 에이전트는 동일한 규칙 아래 놓인다. 다만 무엇을 성과로 받아들일지, 언제 임무를 끝낼지는 서로 다를 수 있다.':'Humans and agents operate under the same rules. They may differ, however, in what they accept as success and when they consider the mission complete.'
});
const localized=[];for(const el of document.querySelectorAll('#logPanel h2,#logPanel label,#logPanel .objective p,#logPanel code,#logPanel .log-title,#logPanel .log-title span,#about .about-head span,#about p,#about .about-note b,#about h3,#about h4,#about dt,#about dd,#about summary')){for(const n of el.childNodes){if(n.nodeType===3&&en[n.textContent.trim()])localized.push([n,n.textContent.trim(),n.textContent.endsWith(' ')?' ':'']);}}
function updateLanguageControls(){const ko=lang==='ko',title='SAVE THE CAT.';document.title=title;$('.wordmark').textContent=title;$('.intro-title h1').innerHTML='SAVE<br>THE CAT.';$('#about h2').innerHTML='SAVE<br>THE CAT.';$('#logToggle').firstChild.textContent=ko?'기록 ':'LOG ';for(const selector of ['#aboutToggle','#introAbout']){const button=$(selector);button.textContent='?';button.setAttribute('aria-label',ko?'작업 설명':'About the work');button.title=ko?'작업 설명':'About the work';}manualTab.textContent=ko?'수동':'MANUAL';agentTab.textContent=ko?'자동':'AUTO';humanTab.textContent=ko?'인간':'HUMAN';agentViewTab.textContent=ko?'에이전트':'AGENT';operationLabel.textContent=ko?'작동':'OPERATION';viewLabel.textContent=ko?'시점':'VIEW';candyButton.title=ko?'상자에 사탕 넣기':'Drop candy into the box';candyButton.setAttribute('aria-label',candyButton.title);modeGroup.setAttribute('aria-label',ko?'작동 방식':'Operation mode');viewGroup.setAttribute('aria-label',ko?'관찰 시점':'Viewpoint');viewButton.textContent=ko?(machineEye?'시점: 에이전트':'시점: 관객'):(machineEye?'VIEW: AGENT':'VIEW: VISITOR');updateRunButton();$('#step').textContent=ko?'다음 행동':'STEP';$('#reset').textContent=ko?'초기화':'RESET';$('#about .credit').textContent=ko?'김한나 / HLCIRN · 인터랙티브 웹 실험':'HANNA KIM / HLCIRN · INTERACTIVE WEB EXPERIMENT';for(const [selector,k,e] of [['#stage','구조 에이전트 실시간 시뮬레이션','Live simulation of the rescue agent'],['#canvas','고양이를 구조하고 다시 상자에 넣는 집게','The claw rescues the cat, then returns it to the enclosure'],['#logPanel','에이전트 작동 기록','Agent operation log'],['#logClose','기록 닫기','Close log'],['#aboutClose','설명 닫기','Close description']])$(selector).setAttribute('aria-label',ko?k:e);hero.alt=ko?'산업용 금속 집게':'Industrial three-fingered metal claw';}
function setLanguage(next){lang=next;document.documentElement.lang=next;try{localStorage.setItem('cat-lang-v2',next)}catch{};for(const [n,key,space] of localized)n.textContent=tr(key)+space;$('#enter').textContent=lang==='en'?'YES':'수락';updateLanguageControls();document.querySelectorAll('.language-toggle').forEach(b=>{b.innerHTML=lang==='en'?'KO / <b>EN</b>':'<b>KO</b> / EN';b.setAttribute('aria-label',lang==='en'?'Switch to Korean':'영어로 전환')});for(const li of $('#eventList').children){li.querySelector('strong').textContent=lang==='en'?li.dataset.type:typeKo[li.dataset.type]||li.dataset.type;li.querySelector('strong').nextSibling.textContent=translateLog(li.dataset.message)}if(started)display();}
document.querySelectorAll('.language-toggle').forEach(b=>b.addEventListener('click',()=>setLanguage(lang==='en'?'ko':'en')));setLanguage(lang);

})();
