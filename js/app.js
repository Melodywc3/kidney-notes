{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- 題庫 ---------- */
const Q=window.QUESTIONS||[];

const TN={mc:'單選',mm:'多選',tf:'是非',fill:'填空',num:'計算',order:'排序',match:'配對',flash:'回想卡'};
let ST=LS.get('kq',{});
const shuf=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const norm=s=>String(s).toLowerCase().replace(/[\s\-_（）()·・]/g,'').replace(/ｕ/g,'u');

function qHTML(q,n){
  const L='ABCDEFGH';let body='';
  if(q.type==='mc'||q.type==='mm')body='<div class="opts">'+q.opts.map((o,i)=>`<button class="opt" data-i="${i}" aria-pressed="false"><span class="l">${L[i]}</span><span>${esc(o)}</span></button>`).join('')+'</div><div class="row"><button class="btn chk">檢查答案</button><button class="btn o rd">重做</button></div>';
  if(q.type==='tf')body='<div class="opts"><button class="opt" data-i="1" aria-pressed="false"><span class="l">○</span><span>正確</span></button><button class="opt" data-i="0" aria-pressed="false"><span class="l">✕</span><span>錯誤</span></button></div><div class="row"><button class="btn chk">檢查答案</button><button class="btn o rd">重做</button></div>';
  if(q.type==='fill'||q.type==='num')body=`<div class="row"><input class="in" ${q.type==='num'?'inputmode="decimal"':''} aria-label="作答" placeholder="${q.type==='num'?'輸入數字':'輸入答案'}">${q.unit?'<span>'+esc(q.unit)+'</span>':''}<button class="btn chk">檢查答案</button><button class="btn o rd">重做</button></div>`;
  if(q.type==='order'){const sh=shuf(q.items.map((t,i)=>i));body='<div class="ord">'+sh.map(i=>`<button class="chip" data-i="${i}">${esc(q.items[i])}</button>`).join('')+'</div><div class="seq"></div><div class="row"><button class="btn chk">檢查順序</button><button class="btn o rd">重排</button></div>'}
  if(q.type==='match'){const rs=shuf(q.pairs.map(p=>p[1]));body=q.pairs.map((p,i)=>`<div class="mrow"><span>${esc(p[0])}</span><select class="in" data-i="${i}" aria-label="${esc(p[0])}"><option value="">— 選擇 —</option>${rs.map(r=>`<option>${esc(r)}</option>`).join('')}</select></div>`).join('')+'<div class="row"><button class="btn chk">檢查配對</button><button class="btn o rd">重做</button></div>'}
  if(q.type==='flash')body=`<div class="row"><button class="btn chk">翻開答案</button></div><div class="card">${esc(q.ans)}<div class="row"><button class="btn sg" data-g="1">我答得出來</button><button class="btn o sg" data-g="0">還不熟</button></div></div>`;
  const tag=(q.src==='自訂'?'<span class="tag c">自訂</span>':`<span class="tag">${esc(q.src)}</span>`)+(q.lv?`<span class="tag lv">${esc(q.lv)}</span>`:'');
  return `<div class="q mk" data-mk="q-${q.id}" data-qid="${q.id}" data-title="題 ${n}：${esc(q.q.slice(0,30))}"><div class="qt"><span class="ty">${n}・${TN[q.type]}</span>${tag}${esc(q.q)}</div>${body}<div class="fb"></div></div>`;
}

function setFb(el,q,ok,extra){const fb=$('.fb',el);fb.className='fb show '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'答對了！':'再想想。'}</b>${extra?' '+extra:''}<br>${esc(q.exp||'')}`}

function grade(el,q,restore){
  const s=restore?ST[q.id]:null;let ok=false,v;
  if(q.type==='mc'||q.type==='mm'||q.type==='tf'){
    const opts=$$('.opt',el);
    if(s)opts.forEach(o=>o.setAttribute('aria-pressed',(s.v||[]).includes(+o.dataset.i)));
    v=opts.filter(o=>o.getAttribute('aria-pressed')==='true').map(o=>+o.dataset.i);
    if(!v.length)return;
    const ans=q.type==='mm'?q.ans:q.type==='tf'?[q.ans?1:0]:[q.ans];
    ok=v.length===ans.length&&ans.every(a=>v.includes(a));
    opts.forEach(o=>{const i=+o.dataset.i;if(ans.includes(i))o.classList.add('good');else if(v.includes(i))o.classList.add('wrong')});
    setFb(el,q,ok,ok?'':'正確答案：'+(q.type==='tf'?(q.ans?'正確':'錯誤'):ans.map(a=>'ABCDEFGH'[a]).join('、')));
  }else if(q.type==='fill'){
    const inp=$('.in',el);if(s)inp.value=s.v;v=inp.value.trim();if(!v)return;
    ok=q.ans.some(a=>norm(a)===norm(v));setFb(el,q,ok,ok?'':'參考答案：'+esc(q.ans[0]));
  }else if(q.type==='num'){
    const inp=$('.in',el);if(s)inp.value=s.v;v=inp.value.trim().replace(/[−–]/g,'-');if(v===''||isNaN(+v))return;
    ok=Math.abs(+v-q.ans)<=q.tol;setFb(el,q,ok,ok?'':'正確答案：'+q.ans+' '+esc(q.unit||''));
  }else if(q.type==='order'){
    if(s){el._seq=s.v.slice();drawSeq(el,q)}v=el._seq||[];if(v.length<q.items.length)return;
    ok=v.every((x,i)=>x===i);setFb(el,q,ok,ok?'':'正確順序：'+q.items.map(esc).join(' → '));
  }else if(q.type==='match'){
    const sels=$$('select',el);if(s)sels.forEach((x,i)=>x.value=s.v[i]||'');v=sels.map(x=>x.value);if(v.some(x=>!x))return;
    ok=v.every((x,i)=>x===q.pairs[i][1]);sels.forEach((x,i)=>x.style.borderColor=x.value===q.pairs[i][1]?'var(--ok)':'var(--bad)');
    setFb(el,q,ok,ok?'':'正確配對：'+q.pairs.map(p=>esc(p[0])+' → '+esc(p[1])).join('；'));
  }
  if(!restore){ST[q.id]={v,ok};LS.set('kq',ST);stats()}
}
function drawSeq(el,q){const seq=el._seq||[];$('.seq',el).innerHTML=seq.map(i=>`<div>${esc(q.items[i])}</div>`).join('');$$('.chip',el).forEach(c=>c.classList.toggle('used',seq.includes(+c.dataset.i)))}

function renderQuiz(){
  let n=0;
  $$('.quiz').forEach(box=>{
    const qs=Q.filter(q=>q.sec===box.dataset.sec);if(!qs.length)return;
    box.innerHTML='<div class="qz-h">檢核站<span class="qp"><span class="pbar" aria-hidden="true"><i></i></span><span class="qpt"></span></span></div>'+qs.map(q=>qHTML(q,++n)).join('');
    qs.forEach(q=>{
      const el=box.querySelector(`[data-qid="${q.id}"]`);el._seq=[];
      el.addEventListener('click',e=>{
        const o=e.target.closest('.opt');
        if(o&&!$('.fb.show',el)){if(q.type!=='mm')$$('.opt',el).forEach(x=>x.setAttribute('aria-pressed','false'));o.setAttribute('aria-pressed',o.getAttribute('aria-pressed')==='true'?'false':'true')}
        const c=e.target.closest('.chip');if(c&&!$('.fb.show',el)&&!el._seq.includes(+c.dataset.i)){el._seq.push(+c.dataset.i);drawSeq(el,q)}
        if(e.target.closest('.chk')){if(q.type==='flash'){$('.card',el).classList.add('show')}else grade(el,q,false)}
        const g=e.target.closest('.sg');if(g){ST[q.id]={v:'flash',ok:g.dataset.g==='1'};LS.set('kq',ST);stats();const fb=$('.fb',el);fb.className='fb show '+(g.dataset.g==='1'?'ok':'no');fb.textContent=g.dataset.g==='1'?'已記錄為會。':'已記錄為還不熟，建議加上「再複習」標記。'}
        if(e.target.closest('.rd')){delete ST[q.id];LS.set('kq',ST);stats();const tmp=document.createElement('div');tmp.innerHTML=qHTML(q,+el.querySelector('.ty').textContent.split('・')[0]);el.replaceWith(tmp.firstChild);renderQuizOne(q);applyMarks()}
      });
      el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input'))grade(el,q,false)});
      if(ST[q.id]){if(q.type==='flash'){$('.card',el).classList.add('show');const fb=$('.fb',el);fb.className='fb show '+(ST[q.id].ok?'ok':'no');fb.textContent=ST[q.id].ok?'已會。':'還不熟。'}else grade(el,q,true)}
    });
  });
}
function renderQuizOne(){renderQuiz()}
function stats(){const ids=Q.filter(q=>q.type!=='flash').map(q=>q.id);const a=ids.filter(i=>ST[i]);$('#stN').textContent=ids.length;$('#stA').textContent=a.length;$('#stC').textContent=a.filter(i=>ST[i].ok).length;$('#stBar').style.width=(ids.length?a.length/ids.length*100:0)+'%';
  $$('.quiz').forEach(box=>{const qs=Q.filter(q=>q.sec===box.dataset.sec);const qp=$('.qp',box);if(!qp)return;const d=qs.filter(q=>ST[q.id]).length,c=qs.filter(q=>ST[q.id]&&ST[q.id].ok).length;$('i',qp).style.width=(qs.length?d/qs.length*100:0)+'%';$('.qpt',qp).textContent=`已作答 ${d}/${qs.length}・答對 ${c}`});
  $$('#toc a[data-s]').forEach(a=>{const qs=Q.filter(q=>q.sec===a.dataset.s);if(!qs.length)return;const d=qs.filter(q=>ST[q.id]).length;$('.c',a).textContent=`${d}/${qs.length} 題`;a.classList.toggle('done',d===qs.length)})}
function rdProg(){const h=document.documentElement,m=h.scrollHeight-h.clientHeight;$('#rdBar').style.width=(m>0?h.scrollTop/m*100:0)+'%'}
addEventListener('scroll',rdProg,{passive:true});addEventListener('resize',rdProg);

/* ---------- 目錄 ---------- */
function toc(){
  const secs=$$('.sec');
  $('#toc').innerHTML=secs.map((s,i)=>{const qn=Q.filter(q=>q.sec===s.id).length;return `<a href="#${s.id}" data-s="${s.id}"><span class="n">${i===0?'◎':i}</span><span>${esc(s.dataset.t)}</span><span class="c">${qn?qn+' 題':''}</span></a>`}).join('')+'<div class="legend"><b>標記顏色</b><br><span style="background:var(--hl);color:var(--hlInk);padding:0 6px;border-radius:4px">重點</span> <span style="background:var(--acc);color:var(--onc);padding:0 6px;border-radius:4px">不懂</span> <span style="background:var(--blu);color:var(--onc);padding:0 6px;border-radius:4px">再複習</span><br>★★ 國考與期末常考・★ 重點</div>';
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){$$('#toc a').forEach(a=>a.classList.toggle('on',a.dataset.s===e.target.id))}})},{rootMargin:'-30% 0px -60% 0px'});
  secs.forEach(s=>io.observe(s));
  $('#toc').addEventListener('click',e=>{if(e.target.closest('a'))$('#toc').classList.remove('open')});
}

/* ---------- 標記 ---------- */
let MK=LS.get('kmarks',{}),cur=null,flt='0',dbApi=null;
const TL={1:'重點',2:'不懂',3:'再複習'},TC={1:'var(--hl)',2:'var(--acc)',3:'var(--blu)'};
function applyMarks(){
  $$('.mk').forEach(el=>{
    const k=el.dataset.mk,m=MK[k];
    el.classList.remove('mk-1','mk-2','mk-3');
    const h=el.matches('.blk')?el.querySelector(':scope>h3'):null;let b=(h||el).querySelector(':scope>.mkb');if(!b){b=document.createElement('button');b.className='mkb';b.dataset.k=k;if(h){if(!h.querySelector(':scope>.t')){const t=document.createElement('span');t.className='t';t.append(...h.childNodes);h.append(t)}h.append(b)}else el.prepend(b)}
    b.className='mkb'+(m?' on'+m.tag:'');b.textContent=m?'★ '+TL[m.tag]:'☆ 標記';b.setAttribute('aria-label',(m?'修改標記：':'標記：')+(el.dataset.title||''));
    let nt=el.querySelector(':scope>.mknote');
    if(m){el.classList.add('mk-'+m.tag);if(m.note){if(!nt){nt=document.createElement('div');nt.className='mknote';el.append(nt)}nt.textContent='筆記：'+m.note}else if(nt)nt.remove()}else if(nt)nt.remove();
  });
  $('#mkN').textContent=Object.keys(MK).length;drawList();
}
function drawList(){
  const ks=Object.keys(MK).filter(k=>flt==='0'||(flt==='q'?k.startsWith('q-'):String(MK[k].tag)===flt)).sort((a,b)=>(MK[b].t||0)-(MK[a].t||0));
  $('#mlist').innerHTML=ks.length?ks.map(k=>`<button class="mi" data-k="${esc(k)}"><span class="d" style="background:${TC[MK[k].tag]}"></span>${esc(MK[k].title||k)}${MK[k].note?'<small>'+esc(MK[k].note)+'</small>':''}</button>`).join(''):'<p class="empty">還沒有標記。按段落或題目右上角的「☆ 標記」開始。</p>';
}
function openPop(btn){
  cur=btn.dataset.k;const m=MK[cur];const pop=$('#pop');
  $$('.tg button',pop).forEach(b=>b.style.borderColor=m&&+b.dataset.t===m.tag?'var(--ink)':'transparent');
  pop.dataset.tag=m?m.tag:1;$('#popNote').value=m?m.note||'':'';
  const r=btn.getBoundingClientRect();pop.classList.add('show');
  pop.style.top=Math.min(r.bottom+8,innerHeight-pop.offsetHeight-10)+'px';pop.style.left=Math.max(10,Math.min(r.right-pop.offsetWidth,innerWidth-pop.offsetWidth-10))+'px';
  $$('.tg button',pop).forEach(b=>{if(+b.dataset.t===+pop.dataset.tag)b.style.borderColor='var(--ink)'});
  $('#popNote').focus();
}
function saveMark(k,val){if(val)MK[k]=val;else delete MK[k];LS.set('kmarks',MK);applyMarks();pushDb(k,val)}

document.addEventListener('click',e=>{
  const b=e.target.closest('.mkb');if(b){e.stopPropagation();openPop(b);return}
  const pop=$('#pop');if(pop.classList.contains('show')&&!e.target.closest('#pop'))pop.classList.remove('show');
});
$('#pop').addEventListener('click',e=>{
  const t=e.target.closest('.tg button');const pop=$('#pop');
  if(t){pop.dataset.tag=t.dataset.t;$$('.tg button',pop).forEach(b=>b.style.borderColor=b===t?'var(--ink)':'transparent')}
  if(e.target.id==='popSave'){const el=document.querySelector(`[data-mk="${CSS.escape(cur)}"]`);saveMark(cur,{tag:+pop.dataset.tag||1,note:$('#popNote').value.trim().slice(0,1000),t:Date.now(),title:el?el.dataset.title:cur});pop.classList.remove('show')}
  if(e.target.id==='popDel'){saveMark(cur,null);pop.classList.remove('show')}
  if(e.target.id==='popX')pop.classList.remove('show');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#pop').classList.remove('show');$('#drawer').classList.remove('open')}});
$('#mkBtn').onclick=()=>$('#drawer').classList.add('open');$('#drX').onclick=()=>$('#drawer').classList.remove('open');
$('#flt').onclick=e=>{const b=e.target.closest('button');if(!b)return;flt=b.dataset.f;$$('#flt button').forEach(x=>x.setAttribute('aria-pressed',x===b));drawList()};
$('#mlist').onclick=e=>{const b=e.target.closest('.mi');if(!b)return;const el=document.querySelector(`[data-mk="${CSS.escape(b.dataset.k)}"]`);if(el){if(innerWidth<900)$('#drawer').classList.remove('open');el.scrollIntoView({behavior:'smooth',block:'start'});el.animate([{outline:'3px solid var(--pri)'},{outline:'3px solid transparent'}],{duration:1600})}};
$('#onlyMk').onclick=function(){const on=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',on);$('#main').classList.toggle('only',on)};
$('#resetQ').onclick=function(){if(this.dataset.c){ST={};LS.set('kq',ST);renderQuiz();applyMarks();stats();this.textContent='已清除';delete this.dataset.c}else{this.dataset.c=1;this.textContent='再按一次確認清除'}};
/* 目錄收合：寬螢幕收合整欄（記住狀態），窄螢幕為抽屜 */
{const mq=matchMedia('(min-width:1001px)'),tb=$('#tocBtn');let tc=LS.get('ktoc',false);
const sync=()=>{$('#wrap').classList.toggle('tc',tc);tb.setAttribute('aria-expanded',mq.matches?!tc:$('#toc').classList.contains('open'))};
tb.onclick=()=>{if(mq.matches){tc=!tc;LS.set('ktoc',tc)}else $('#toc').classList.toggle('open');sync()};
$('#toc').addEventListener('click',e=>{if(e.target.closest('a'))setTimeout(sync)});
mq.addEventListener('change',sync);sync()}

/* ---------- 字體 ---------- */
let fs=LS.get('kfs3',null);if(fs==null)fs=LS.get('kfs2',LS.get('kfs',19)+1)+1;const setFs=v=>{fs=Math.max(15,Math.min(26,v));document.documentElement.style.setProperty('--fs',fs+'px');LS.set('kfs3',fs)};
$('#fsUp').onclick=()=>setFs(fs+1);$('#fsDn').onclick=()=>setFs(fs-1);setFs(fs);

/* ---------- 跨裝置同步（可用時） ---------- */
async function pushDb(k,val){if(!dbApi)return;try{const d=dbApi.col.doc(k);if(val)await d.set(val);else await d.delete()}catch(e){}}
(async()=>{
  try{
    if(!window.claude||!claude.use)return;
    const db=await claude.use('db'),user=await claude.use('user');if(!db||!user)return;
    const id=await user.id();if(!id)return;
    const col=db.collection('data/users/'+id);const snap=await col.get();
    if(snap.docs&&snap.docs.length){const r={};snap.docs.forEach(d=>{const v=d.data();if(v&&v.tag)r[d.id]=Object.assign({},v)});MK=r;LS.set('kmarks',MK);applyMarks()}
    else if(!(snap.metadata&&snap.metadata.fromCache)){for(const k of Object.keys(MK)){try{await col.doc(k).set(MK[k])}catch(e){}}}
    dbApi={col};$('#sync').textContent='標記已同步到你的 Claude 帳號，換裝置也看得到。';
  }catch(e){}
})();


/* ---------- 共筆圖庫 ---------- */
const FIGS=window.FIGURES||[];let lbI=0;
function renderGal(){
  const by={};FIGS.forEach((f,i)=>{(by[f.blk]=by[f.blk]||[]).push(i)});
  Object.keys(by).forEach(k=>{
    const blk=document.querySelector(`.blk[data-mk="${k}"]`);if(!blk)return;
    const g=document.createElement('div');g.className='gal';
    g.innerHTML=`<div class="gal-h">圖（${by[k].length}）・點圖放大</div><div class="gal-g">`+by[k].map(i=>`<figure><button data-fi="${i}" aria-label="放大：${esc(FIGS[i].cap)}"><img loading="lazy" src="${esc(FIGS[i].file)}" alt="${esc(FIGS[i].cap)}"></button><figcaption>${esc(FIGS[i].cap)}</figcaption></figure>`).join('')+'</div>';
    blk.append(g);
  });
}
function lbShow(i){lbI=(i+FIGS.length)%FIGS.length;$('#lbImg').src=FIGS[lbI].file;$('#lbImg').alt=FIGS[lbI].cap;$('#lbCap').textContent=FIGS[lbI].cap;$('#lb').classList.add('show')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fi]');if(b)lbShow(+b.dataset.fi)});
$('#lbX').onclick=()=>$('#lb').classList.remove('show');$('#lbPrev').onclick=()=>lbShow(lbI-1);$('#lbNext').onclick=()=>lbShow(lbI+1);
$('#lb').addEventListener('click',e=>{if(e.target.id==='lb')$('#lb').classList.remove('show')});
document.addEventListener('keydown',e=>{if(!$('#lb').classList.contains('show'))return;if(e.key==='ArrowLeft')lbShow(lbI-1);if(e.key==='ArrowRight')lbShow(lbI+1);if(e.key==='Escape')$('#lb').classList.remove('show')});

/* 窄螢幕表格：每格標上欄名 */
$$('table.stack').forEach(t=>{const h=$$('thead th',t).map(x=>x.textContent);$$('tbody tr',t).forEach(r=>[...r.children].forEach((c,i)=>{if(h[i])c.dataset.l=h[i]}))});
renderGal();renderQuiz();toc();applyMarks();stats();rdProg();
}
