/* 腎元溶質處理互動模型（第十六章 #s12）。顏色用 css/style.css 的 .simx 變數，亮暗主題自動切換。 */
{
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
if($('neph')){
const NORMAL={GFR:125,PNa:140,Glu:100,pct:100,talh:100,dct:100,cd:100,Vu:1};
const PARAMS=[
  ['GFR','腎絲球過濾率（GFR）',30,180,1,'ml/min'],
  ['PNa','血漿 Na⁺',120,160,1,'mmol/L'],
  ['Glu','血糖',50,600,5,'mg/dL'],
  ['pct','PCT 再吸收活性（NHE3 等）',0,150,1,'%'],
  ['talh','TALH 再吸收活性（NKCC2）',0,150,1,'%'],
  ['dct','DCT 再吸收活性（NCC）',0,150,1,'%'],
  ['cd','CD 再吸收活性（ENaC）',0,200,1,'%'],
  ['Vu','尿量（ADH 決定）',.5,20,.1,'ml/min']];
// 分子：再吸收佔過濾量 % [PCT, TALH, DCT, CD]；act = 各段受哪個活性影響（null = 不受影響）
const SOL=[
  {k:'na',n:'Na⁺',col:'var(--c-na)',Pn:140,P:()=>p.PNa,u:'mmol',f:[60,30,7,2.5],act:['pct','talh','dct','cd'],tr:['NHE3','NKCC2','NCC','ENaC']},
  {k:'cl',n:'Cl⁻',col:'var(--c-cl)',Pn:105,P:()=>105,u:'mmol',f:[48,40,7,4],act:['pct','talh','dct','cd'],tr:['旁細胞路徑、Cl⁻/鹼交換','NKCC2','NCC','旁細胞、pendrin']},
  {k:'k',n:'K⁺',col:'var(--c-k)',Pn:4,P:()=>4,u:'mmol',f:[57,33,0,3],act:['pct','talh',null,null],tr:['旁細胞路徑','NKCC2','—','再吸收：H⁺/K⁺-ATPase；分泌：ROMK'],sec:8},
  {k:'hco3',n:'HCO₃⁻',col:'var(--c-hco3)',Pn:24,P:()=>24,u:'mmol',f:[91,8,0,.95],act:['pct',null,null,null],tr:['NHE3 分泌 H⁺ + 碳酸酐酶','NHE3','—','間介細胞 H⁺-ATPase']},
  {k:'glu',n:'葡萄糖',col:'var(--c-glu)',Pn:100/18,P:()=>p.Glu/18,u:'mmol',f:[100,0,0,0],act:['pct',null,null,null],tr:['SGLT2、SGLT1（有 Tm）','—','—','—'],tm:375/180},
  {k:'aa',n:'胺基酸',col:'var(--c-aa)',Pn:2.5,P:()=>2.5,u:'mmol',f:[99,0,0,0],act:['pct',null,null,null],tr:['Na⁺ 共同轉運','—','—','—']},
  {k:'in',n:'菊糖',col:'var(--c-in)',Pn:200,P:()=>200,u:'mg',f:[0,0,0,0],act:[null,null,null,null],tr:['—','—','—','—']}];
const SK=['pct','talh','dct','cd'];
// 下游各段：吸走「流入量」的固定比例 + 上限（正常量 × 1.5 × 活性）
SOL.forEach(s=>{let rem=100;s.dfr=s.f.map(v=>{const r=rem>0?v/rem:0;rem-=v;return r;});s.cap=s.f.map(v=>v/100*1.5);});
const DLHW=.375,UMAX=.25,PCTW=.62,NA_CD0=.525;
let p={...NORMAL},playing=true,sp=1,focus='na',show={na:true};
$('ctl').innerHTML=PARAMS.map(([k,l,a,b,s])=>`<label>${l}<output id="o${k}"></output><input type="range" id="i${k}" min="${a}" max="${b}" step="${s}"></label>`).join('');
const syncCtl=()=>PARAMS.forEach(([k,,,,s,u])=>{$('i'+k).value=p[k];$('o'+k).textContent=(+p[k]).toFixed(s<1?1:0)+' '+u;});
PARAMS.forEach(([k])=>$('i'+k).addEventListener('input',e=>{p[k]=+e.target.value;syncCtl();upd();}));
syncCtl();

// ---- 生理計算
const calc=()=>{
  const a=k=>k?p[k]/100:1,Q0=p.GFR,Q1=Q0*(1-Math.min(PCTW*a('pct'),.98)),Q2=Q1*(1-DLHW*Math.min(a('talh'),1));
  const out={Q0,Q1,Q2,sol:{}};
  // 先算 Na（決定尿量與 K⁺ 分泌）
  const run=(s,F0n,naCD)=>{
    const P=s.P(),F0=P*Q0/1000,seg={};let F=F0;
    SK.forEach((k,j)=>{const ak=a(s.act[j]);let R;
      if(j===0)R=s.tm!=null?Math.min(F,s.tm*ak):Math.min(s.f[0]/100*ak,s.f[0]?.98:0)*F;
      else R=Math.min(s.dfr[j]*ak*F,s.cap[j]*F0n*ak,.98*F);
      let X=0;if(k==='cd'&&s.sec)X=s.sec/100*F0*a('cd')*Math.min(Math.sqrt(Math.max(naCD,0)/NA_CD0),3);
      seg[k]={Fi:F,R,X,Fo:F-R+X};F=F-R+X;});
    return {P,F0,seg,Fu:F};};
  const na=SOL[0],rNa=run(na,na.Pn*125/1000,NA_CD0);
  const naCD=rNa.seg.cd.Fi;
  out.V=Math.min(Math.max(p.Vu,rNa.Fu/UMAX),Q2*.98);
  SOL.forEach(s=>out.sol[s.k]=s.k==='na'?rNa:run(s,s.Pn*125/1000,naCD));
  return out;
};
const segQ=c=>({pct:[c.Q0,c.Q1],dlh:[c.Q1,c.Q2],talt:[c.Q2,c.Q2],talh:[c.Q2,c.Q2],dct:[c.Q2,c.Q2],cd:[c.Q2,c.V],ur:[c.V,c.V]});
const segF=(r,k)=>k==='dlh'||k==='talt'?{Fi:r.seg.pct.Fo,R:0,X:0,Fo:r.seg.pct.Fo}:k==='ur'?{Fi:r.Fu,R:0,X:0,Fo:r.Fu}:r.seg[k];

// ---- 幾何
const segEls=[...document.querySelectorAll('#paths path')],pts=[],SEGS=[];
segEls.forEach(el=>{const k=el.dataset.k,len=el.getTotalLength(),s0=pts.length,n=Math.max(1,Math.round(len));
  for(let i=0;i<n;i++){const a=el.getPointAtLength(i/n*len),b=el.getPointAtLength(Math.min((i+1)/n*len,len)),c=el.getPointAtLength(Math.max((i-1)/n*len,0));
    const dx=b.x-c.x,dy=b.y-c.y,m=Math.hypot(dx,dy)||1;pts.push({x:a.x,y:a.y,nx:-dy/m,ny:dx/m,k,f:(i+.5)/n});}
  SEGS.push({k,s0,s1:pts.length});});
const TOT=pts.length,segOf={};SEGS.forEach(s=>segOf[s.k]=s);
const wOf=Q=>3+1.6*Math.sqrt(Math.max(Q,0));
let c;const Qa=new Float32Array(TOT),Wa=new Float32Array(TOT),A={};
SOL.forEach(s=>A[s.k]={F:new Float32Array(TOT),R:new Float32Array(TOT),X:new Float32Array(TOT),Xtot:0,parts:[],fx:[],acc:0,xacc:0});
const build=()=>{
  const SQ=segQ(c);
  for(let i=0;i<TOT;i++){const q=pts[i],[qi,qo]=SQ[q.k];Qa[i]=qi+(qo-qi)*q.f;Wa[i]=wOf(Qa[i]);}
  SOL.forEach(s=>{const r=c.sol[s.k],a=A[s.k];a.Xtot=0;a.xseg=null;
    SEGS.forEach(g=>{const sf=segF(r,g.k),L=g.s1-g.s0;if(sf.X>0){a.Xtot=sf.X;a.xseg=g;}
      for(let i=g.s0;i<g.s1;i++){const f=pts[i].f;a.F[i]=sf.Fi+(sf.X-sf.R)*f;a.R[i]=sf.R/L;}});});
  let L='',R='';for(let i=0;i<TOT;i+=2){const q=pts[i],h=Wa[i]/2;L+=`${(q.x+q.nx*h).toFixed(1)},${(q.y+q.ny*h).toFixed(1)} `;R=`${(q.x-q.nx*h).toFixed(1)},${(q.y-q.ny*h).toFixed(1)} `+R;}
  $('tube').setAttribute('d','M'+L+'L'+R+'Z');
};

// ---- 分子勾選與焦點
$('mol').innerHTML='<span class="muted" style="align-self:center">動畫顯示</span>'+SOL.map(s=>`<label><input type="checkbox" data-k="${s.k}" ${show[s.k]?'checked':''}><i style="background:${s.col}"></i>${s.n}</label>`).join('');
$('mol').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;show[k]=e.target.checked;if(show[k]){fillOne(k);setFocus(k);}});
$('foc').innerHTML=SOL.map(s=>`<button type="button" data-k="${s.k}"><i style="background:${s.col}"></i>${s.n}</button>`).join('');
const setFocus=k=>{focus=k;$('foc').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));upd();};
$('foc').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setFocus(b.dataset.k);});

// ---- 箭頭（再吸收向外；分泌向內）
const ARW={pct:[190,240,-1,0,'end',125,232],talh:[318,350,1,0,'start',372,344],dct:[480,160,0,1,'end',505,232],cd:[568,300,1,0,'start',624,294],sec:[620,440,-1,0,'start',624,468]};
$('arrows').innerHTML=Object.entries(ARW).map(([k,[x,y,dx,dy]])=>k==='sec'?`<line id="ar_sec" x1="${x}" y1="${y}" x2="${x-42}" y2="${y}"/>`:`<line id="ar_${k}" x1="${x}" y1="${y}" x2="${x+dx*42}" y2="${y+dy*42}"/>`).join('');
$('alabels').innerHTML=Object.entries(ARW).map(([k,[,, , ,an,x,y]])=>`<text x="${x}" y="${y}" text-anchor="${an}" class="st" id="al1_${k}"></text><rect id="al2_${k}h" rx="2"/><text x="${x}" y="${y+20}" text-anchor="${an}" class="ss" id="al2_${k}"><tspan id="al2_${k}p"></tspan><tspan id="al2_${k}v"></tspan></text>`).join('');

// ---- 關鍵點 A–F 與標記線
const KP=[['A','過濾液',segOf.pct.s0+14,'pct','i',[380,74,'start']],
  ['B','PCT 末',segOf.pct.s1-1,'pct','o',[185,322,'end']],
  ['C','環頂端',segOf.dlh.s1-1,'dlh','o',[255,600,'middle']],
  ['D','TALH 末',segOf.talh.s1-1,'talh','o',[322,282,'start']],
  ['E','DCT 末',segOf.dct.s1-1,'dct','o',[630,140,'start']],
  ['F','尿液',TOT-2,'ur','o',[575,560,'start']]];
const kpVal=(r,[, , ,k,io],cc=c)=>{const sf=segF(r,k),q=segQ(cc)[k][io==='i'?0:1],m=io==='i'?sf.Fi:sf.Fo;return [m/q*1000,q,m];};
$('klabels').innerHTML=KP.map(([id,,,,,[x,y,an]])=>`<text x="${x}" y="${y}" text-anchor="${an}" class="st" id="k1${id}"></text><rect id="k2${id}h" rx="2"/><text x="${x}" y="${y+20}" text-anchor="${an}" class="ss" id="k2${id}"><tspan id="k2${id}p"></tspan><tspan id="k2${id}v"></tspan></text>`).join('');
const gates=KP.map(([,,s])=>{const l=document.createElementNS(NS,'line');$('gates').append(l);return {s,l,fl:0};});

// ---- 數值顯示
const f=(v,d)=>v.toFixed(d),fm=v=>Math.abs(v)<1e-6?'0':v>=10?v.toFixed(1):v>=1?v.toFixed(2):v>=.01?v.toFixed(3):v.toFixed(4);
const fc=v=>v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2);
const txt=(id,s)=>{$(id).textContent=s;};
// ---- 偏離正常值的配色：比值 = (目前 + 底數) ÷ (正常 + 底數)，底數 = 正常過濾量的 1%
const TOL={na:1.5,cl:1.5,k:1.3,hco3:1.5,glu:1.3,aa:1.5,in:1.25};
const N0=['var(--m1)','var(--ink)'];
const HI=[N0,['#F4CFC5','#231f20'],['#E0806B','#231f20'],['#BB4430','#fff'],['#6E1F14','#fff']];
const LO=[N0,['#D3F0D6','#231f20'],['#96D3A0','#231f20'],['#3F9A5C','#fff'],['#1C5E35','#fff']];
let cN=null;
const lvl=(v,n,k)=>{const sol=cN.sol[k],fl=sol.F0*.01,r=(Math.max(v,0)+fl)/(Math.max(n,0)+fl),L=Math.min(Math.floor(Math.abs(Math.log(r))/Math.log(TOL[k])+1e-9),4);return r>=1?HI[L]:LO[L];};
const hv=(v,n,k,t)=>{const [bg,fg]=lvl(v,n,k);return `<span class="hv" style="background:${bg};color:${fg}">${t}</span>`;};
const hl=(id,pre,val,cl)=>{txt(id+'p',pre);txt(id+'v',val);const b=$(id+'v').getBBox(),r=$(id+'h');cl=cl||HI[0];r.style.fill=cl[0];$(id+'v').style.fill=cl[1];
  r.setAttribute('x',b.x-2);r.setAttribute('y',b.y);r.setAttribute('width',b.width+4);r.setAttribute('height',b.height);};
const bar=(parts,max)=>`<div class="bar">${parts.map(([v,col])=>`<i style="width:${Math.max(v/max*100,0).toFixed(2)}%;background:${col}"></i>`).join('')}</div>`;
const SEGN={pct:'PCT（含 PST）',talh:'TALH',dct:'DCT',cd:'CD'};
const upd=()=>{
  if(!cN){const sv=p;p={...NORMAL};cN=calc();p=sv;}
  c=calc();build();
  const s=SOL.find(x=>x.k===focus),r=c.sol[focus],rN=cN.sol[focus],H=(v,n,t)=>hv(v,n,focus,t),u=s.u,cu=u+'/L',mu=u+'/min',pc=v=>r.F0>0?f(v/r.F0*100,v/r.F0<.1?1:0)+'%':'—';
  $('arrows').style.stroke=s.col;$('ahP').style.fill=s.col;
  SK.forEach((k,j)=>{const R0=r.seg[k].R,R=R0>1e-9||rN.seg[k].R>1e-9?Math.max(R0,2e-9):0;txt('al1_'+k,R>1e-9?`${k.toUpperCase()} ${pc(R)}`:'');hl('al2_'+k,R>1e-9?s.tr[j].replace(/^再吸收：/,'').split(/[、；（ ]/)[0]+' · ':'',R>1e-9?`${fm(R)} ${mu}`:'',lvl(R,rN.seg[k].R,focus));
    $('ar_'+k).setAttribute('opacity',R0>1e-9?1:.12);});
  const X=r.seg.cd.X;$('ar_sec').setAttribute('opacity',X>0?1:0);
  txt('al1_sec',X>0?`CD 分泌 ${pc(X)}`:'');hl('al2_sec',X>0?'ROMK · ':'',X>0?`${fm(X)} ${mu}`:'',lvl(X,rN.seg.cd.X,focus));
  KP.forEach(kp=>{const [x,q,m]=kpVal(r,kp);txt('k1'+kp[0],`${kp[0]} ${kp[1]} ${fc(x)} ${cu}`);hl('k2'+kp[0],`× ${f(q,q<10?1:0)} ml/min = `,`${fm(m)} ${mu}`,lvl(m,kpVal(rN,kp,cN)[2],focus));});
  const rows=[['pct',0],['dlh'],['talt'],['talh',1],['dct',2],['cd',3]];
  $('tSeg').innerHTML=`<tr><td>腎絲球</td><td>過濾</td><td class="n">—</td><td class="n">—</td><td class="n">—</td><td class="n">${H(r.F0,rN.F0,fm(r.F0))}</td><td class="n">100%</td></tr>`+
    rows.map(([k,j])=>{const sf=segF(r,k),sn=segF(rN,k);return `<tr><td>${SEGN[k]||(k==='dlh'?'DLH':'tALH')}</td><td>${j==null?(k==='dlh'?'只吸水':'—'):s.tr[j]}</td><td class="n">${H(sf.Fi,sn.Fi,fm(sf.Fi))}</td><td class="n">${H(sf.R,sn.R,fm(sf.R))}</td><td class="n">${H(sf.X,sn.X,fm(sf.X))}</td><td class="n">${H(sf.Fo,sn.Fo,fm(sf.Fo))}</td><td class="n">${pc(sf.R-sf.X)}</td></tr>`;}).join('')+
    `<tr><td><b>尿液排出</b></td><td></td><td class="n"></td><td class="n"></td><td class="n"></td><td class="n">${H(r.Fu,rN.Fu,fm(r.Fu))}</td><td class="n">${pc(r.Fu)}</td></tr>`;
  txt('lgT',`${s.n}：每一級 ×${TOL[focus]}`);
  txt('uSeg',`單位：${mu}。「佔過濾量」是（再吸收 − 分泌）÷ 腎絲球過濾量，分泌大於再吸收時為負值。`);
  $('tPos').innerHTML=KP.map(kp=>{const [x,q,m]=kpVal(r,kp),mn=kpVal(rN,kp,cN)[2];return `<tr><td>${kp[0]} ${kp[1]}</td><td class="n">${fc(x)} ${cu}</td><td class="n">${f(x/r.P,2)}</td><td class="n">${f(q,1)}</td><td class="n">${H(m,mn,fm(m)+' '+mu)}</td></tr>`;}).join('');
  txt('fF',`${s.n} 過濾量 = GFR × P = ${p.GFR} ml/min × ${fc(r.P)} ${cu} = ${fm(r.F0)} ${mu}`);
  const Rt=SK.reduce((a,k)=>a+r.seg[k].R,0),Xt=r.seg.cd.X;
  txt('fE',`過濾 ${fm(r.F0)} + 分泌 ${fm(Xt)} = 再吸收 ${fm(Rt)} + 尿液排出 ${fm(r.Fu)}；FE = ${fm(r.Fu)} ÷ ${fm(r.F0)} = ${f(r.Fu/r.F0*100,2)}%`);
  $('tAll').innerHTML=SOL.map(x=>{const q=c.sol[x.k],qn=cN.sol[x.k],b=q.seg.pct.Fo/c.Q1*1000/q.P;return `<tr><td><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${x.col};margin-inline-end:6px"></i>${x.n}</td><td class="n">${fc(q.P)} ${x.u}/L</td><td class="n">${hv(q.F0,qn.F0,x.k,fm(q.F0)+' '+x.u+'/min')}</td><td class="n">${f(b,2)}</td><td class="n">${hv(q.Fu,qn.Fu,x.k,fm(q.Fu)+' '+x.u+'/min')}</td><td class="n">${f(q.Fu/q.F0*100,q.Fu/q.F0<.01?2:1)}%</td></tr>`;}).join('');
  const shades=['var(--sh1)','var(--sh2)','var(--sh3)','var(--sh4)'];
  $('led').innerHTML=`<p class="muted">每分鐘 ${s.n} 質量平衡：過濾（和分泌）進來的量最後去了哪裡</p>
  <div class="row"><span>過濾 + 分泌</span>${bar([[r.F0,'var(--tubeS)'],[Xt,s.col]],r.F0+Xt)}<span class="n">${fm(r.F0+Xt)} ${mu}</span></div>
  <div class="row"><span>各段再吸收</span>${bar(SK.map((k,j)=>[r.seg[k].R,shades[j]]),r.F0+Xt)}<span class="n">${fm(Rt)} ${mu}</span></div>
  <div class="row"><span>尿液排出</span>${bar([[r.Fu,s.col]],r.F0+Xt)}<span class="n">${H(r.Fu,rN.Fu,fm(r.Fu)+' '+mu)}</span></div>
  <p class="muted">藍色由深到淺依序是 PCT、TALH、DCT、CD。FE = <mark>${f(r.Fu/r.F0*100,2)}%</mark>${c.V>p.Vu+.05?`；Na⁺ 排出太多，尿量被帶到 ${f(c.V,1)} ml/min（滲透性利尿）`:''}。</p>`;
};

// ---- 顆粒：每種分子在濾液中密度相同（D0），之後的密度 = TF/P × D0
const SPD=5,D0=.04,MAXP=3000;
const g=$('dots'),el={};
SOL.forEach(s=>{const a=document.createElementNS(NS,'path'),b=document.createElementNS(NS,'path');a.style.stroke=s.col;b.style.stroke=s.col;b.setAttribute('opacity',.45);g.append(b,a);el[s.k]=[a,b];});
const k1=s=>1000/s.Pn*D0*SPD; // 每 (單位/min) 對應每秒顆粒數
const fillOne=k=>{const s=SOL.find(x=>x.k===k),a=A[k];a.parts=[];a.fx=[];
  for(let i=0;i<TOT;i++){let n=a.F[i]/Qa[i]*1000/s.Pn*D0*Wa[i];while(n>0){if(Math.random()<n)a.parts.push({s:i+Math.random(),o:Math.random()-.5});n--;}}};
const fill=()=>SOL.forEach(s=>show[s.k]&&fillOne(s.k));
const pos=(i,o)=>{const pt=pts[i],h=(Wa[i]-2.6)*o;return [pt.x+pt.nx*h,pt.y+pt.ny*h];};
const tick=dt=>{
  const st=dt*sp;
  SOL.forEach(s=>{const a=A[s.k],[pe,xe]=el[s.k];
    if(!show[s.k]){if(a.parts.length){a.parts=[];a.fx=[];}pe.setAttribute('d','');xe.setAttribute('d','');return;}
    if(playing){
      a.acc+=c.sol[s.k].F0*k1(s)*st;while(a.acc>=1){if(a.parts.length<MAXP)a.parts.push({s:0,o:Math.random()-.5});a.acc--;}
      if(a.Xtot>0){a.xacc+=a.Xtot*k1(s)*st;while(a.xacc>=1){const G=a.xseg,i=G.s0+Math.floor(Math.random()*(G.s1-G.s0));a.fx.push({i,o:Math.random()-.5,t:0,in:1});a.xacc--;}}
      const keep=[];
      for(const q of a.parts){const i=Math.min(Math.floor(q.s),TOT-1),ds=Qa[i]/Wa[i]*SPD*st;
        if(a.R[i]>0&&Math.random()<a.R[i]*ds/Math.max(a.F[i],1e-9)){a.fx.push({i,o:q.o,t:0,in:0});continue;}
        const s1=q.s+ds;for(const gt of gates)if(q.s<gt.s&&s1>=gt.s)gt.fl=1;
        if(s1<TOT){q.s=s1;keep.push(q);}}
      a.parts=keep;
      const fk=[];for(const x of a.fx){x.t+=st;if(x.t<1){fk.push(x);}else if(x.in&&a.parts.length<MAXP)a.parts.push({s:x.i+Math.random(),o:x.o});}a.fx=fk;}
    let d='';for(const q of a.parts){const [x,y]=pos(Math.min(Math.floor(q.s),TOT-1),q.o);d+=`M${x.toFixed(1)} ${y.toFixed(1)}h0`;}pe.setAttribute('d',d);
    let e='';for(const x of a.fx){const [px,py]=pos(x.i,x.o),ar=ARW[x.in?'sec':pts[x.i].k],dx=ar?(x.in?-ar[2]:ar[2]):pts[x.i].nx,dy=ar?(x.in?-ar[3]:ar[3]):pts[x.i].ny,m=x.in?6+(1-x.t)*40:6+x.t*40;
      e+=`M${(px+dx*m).toFixed(1)} ${(py+dy*m).toFixed(1)}h0`;}xe.setAttribute('d',e);});
  for(const gt of gates){const i=Math.min(Math.floor(gt.s),TOT-1),pt=pts[i],h=Wa[i]/2+6;
    gt.l.setAttribute('x1',pt.x-pt.nx*h);gt.l.setAttribute('y1',pt.y-pt.ny*h);gt.l.setAttribute('x2',pt.x+pt.nx*h);gt.l.setAttribute('y2',pt.y+pt.ny*h);
    gt.fl=Math.max(gt.fl-dt*5,0);gt.l.setAttribute('opacity',.2+.8*gt.fl);}
};

// ---- 情境與控制
const SC=[['正常',{...NORMAL},'回到講義的基礎值。'],
  ['Loop diuretic（阻斷 NKCC2）',{talh:0},'Furosemide 類：TALH 的 Na⁺、Cl⁻、K⁺ 再吸收都不見了；更多 Na⁺ 流到 CD，K⁺ 分泌增加（低血鉀）。'],
  ['Thiazide（阻斷 NCC）',{dct:0},'DCT 的 7% 不見了，CD 補回一點；流到 CD 的 Na⁺ 增加，K⁺ 分泌也增加。'],
  ['Amiloride（阻斷 ENaC）',{cd:0},'CD 的 Na⁺ 再吸收不見了，K⁺ 分泌也跟著停（保鉀利尿劑）。'],
  ['Aldosterone 增加（ENaC ×1.8）',{cd:180},'CD 吸更多 Na⁺、分泌更多 K⁺。'],
  ['高血糖（400 mg/dL）',{Glu:400},'葡萄糖過濾量超過 Tm，多出來的全部出現在尿中。'],
  ['GFR 降到 60',{GFR:60},'過濾量變少，各段按比例少吸，尿中排出也跟著變少。']];
$('scen').innerHTML=SC.map((s,i)=>`<button type="button" data-i="${i}">${s[0]}</button>`).join('');
$('scen').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=SC[b.dataset.i];
  if(b.dataset.i==='0')p={...NORMAL};else Object.assign(p,s[1]);txt('scNote',s[2]);syncCtl();upd();});
$('reset').onclick=()=>{p={...NORMAL};txt('scNote','');syncCtl();upd();fill();};
$('fill').onclick=fill;
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'暫停':'播放';$('play').classList.toggle('on',playing);};
$('spd').className='btns';$('spd').style.margin='0';
$('spd').innerHTML=[.5,1,2,4].map(v=>`<button type="button" data-v="${v}" class="${v===1?'on':''}">×${v}</button>`).join('');
$('spd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sp=+b.dataset.v;$('spd').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));});

$('lg').innerHTML='與正常值相比　偏低'+[...LO].reverse().slice(0,4).map(c=>`<i style="background:${c[0]}"></i>`).join('')+`<i style="background:${HI[0][0]}"></i> 正常 `+HI.slice(1).map(c=>`<i style="background:${c[0]}"></i>`).join('')+'偏高　<span id="lgT"></span>';
setFocus('na');fill();
document.fonts&&document.fonts.ready.then(upd);
setInterval(()=>document.querySelectorAll('#neph rect[id$="h"]').forEach(r=>{const v=$(r.id.slice(0,-1)+'v');if(!v)return;const b=v.getBBox();r.setAttribute('x',b.x-2);r.setAttribute('y',b.y);r.setAttribute('width',b.width+4);r.setAttribute('height',b.height);}),1000);
// 圖不在畫面上時不跑動畫
let vis=true;if('IntersectionObserver' in window)new IntersectionObserver(es=>{vis=es[0].isIntersecting;}).observe($('neph'));
let last=performance.now();
const loop=now=>{const dt=Math.min(Math.max((now-last)/1000,0),.1);last=now;if(vis)tick(dt);requestAnimationFrame(loop);};
requestAnimationFrame(loop);
}
}
