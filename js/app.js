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
  const HLs=HL;
  const ks=flt==='h'?[]:Object.keys(MK).filter(k=>flt==='0'||(flt==='q'?k.startsWith('q-'):String(MK[k].tag)===flt));
  const hs=(flt==='0'||flt==='h')?Object.keys(HLs):[];
  const all=ks.map(k=>({k,t:MK[k].t||0})).concat(hs.map(k=>({k,t:HLs[k].t||0,h:1}))).sort((a,b)=>b.t-a.t);
  $('#mlist').innerHTML=all.length?all.map(o=>{if(o.h){const h=HLs[o.k];return `<button class="mi" data-h="${esc(o.k)}"><span class="d hl-${esc(h.c)}"></span>${esc(h.q.length>120?h.q.slice(0,120)+'…':h.q)}<small>${esc(h.title||'')}${h.lost?'（原文已修改，找不到這段文字）':''}</small></button>`}const k=o.k;return `<button class="mi" data-k="${esc(k)}"><span class="d" style="background:${TC[MK[k].tag]}"></span>${esc(MK[k].title||k)}${MK[k].note?'<small>'+esc(MK[k].note)+'</small>':''}</button>`}).join(''):(flt==='h'?'<p class="empty">還沒有螢光筆。在內文選取一段文字，再點選顏色。</p>':'<p class="empty">還沒有標記。按段落或題目右上角的「☆ 標記」開始；選取內文可以畫螢光筆。</p>');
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
$('#mlist').onclick=e=>{const b=e.target.closest('.mi');if(!b)return;const el=b.dataset.h?document.querySelector(`mark.hl[data-h="${CSS.escape(b.dataset.h)}"]`):document.querySelector(`[data-mk="${CSS.escape(b.dataset.k)}"]`);if(el){if(innerWidth<900)$('#drawer').classList.remove('open');el.scrollIntoView({behavior:'smooth',block:b.dataset.h?'center':'start'});el.animate([{outline:'3px solid var(--pri)'},{outline:'3px solid transparent'}],{duration:1600})}};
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

/* ---------- 螢光筆 ---------- */
let HL=LS.get('khl',{}),hlMode=null,hlTimer=0,lastTouch=false;
const HLN={y:'黃',b:'藍',p:'紅'};
const topH=()=>{const t=$('.top');return t?t.offsetHeight:0};
function hlNodes(b){
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('svg,button,.mknote,.quiz,.gal,script,style')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const a=[];let n;while((n=w.nextNode()))a.push(n);return a;
}
function hlOff(nodes,node,off){
  let c=0;
  if(node.nodeType===3){for(const t of nodes){if(t===node)return c+off;c+=t.data.length}}
  const r=document.createRange();r.setStart(node,off);c=0;
  for(const t of nodes){if(r.comparePoint(t,0)>=0)return c;c+=t.data.length}
  return c;
}
function hlLocate(b,h){
  const txt=hlNodes(b).map(n=>n.data).join('');
  if(txt.slice(h.s,h.e)===h.q)return[h.s,h.e];
  let best=-1,bd=Infinity,i=txt.indexOf(h.q);
  while(i>=0){let sc=Math.abs(i-h.s);if(h.pre&&txt.slice(Math.max(0,i-h.pre.length),i)===h.pre)sc-=1e7;if(h.suf&&txt.substr(i+h.q.length,h.suf.length)===h.suf)sc-=1e7;if(sc<bd){bd=sc;best=i}i=txt.indexOf(h.q,i+1)}
  return best<0?null:[best,best+h.q.length];
}
function hlWrap(b,s,e,id,c){
  let pos=0;
  for(const t of hlNodes(b)){
    const L=t.data.length,a=pos;pos+=L;if(pos<=s||a>=e)continue;
    let n=t;const st=Math.max(s,a)-a,en=Math.min(e,pos)-a;
    if(en<L)n.splitText(en);if(st>0)n=n.splitText(st);
    if(!n.data.trim())continue;
    const m=document.createElement('mark');m.className='hl hl-'+c;m.dataset.h=id;
    n.parentNode.insertBefore(m,n);m.appendChild(n);
  }
}
function hlUnwrap(id){
  $$(`mark.hl[data-h="${CSS.escape(id)}"]`).forEach(m=>{const p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);m.remove();p.normalize()});
}
function hlApplyAll(){
  $$('mark.hl').forEach(m=>hlUnwrap(m.dataset.h));
  Object.keys(HL).sort((a,b)=>HL[a].t-HL[b].t).forEach(id=>{
    const h=HL[id],b=document.querySelector(`.blk[data-mk="${CSS.escape(h.b)}"]`);h.lost=true;if(!b)return;
    const r=hlLocate(b,h);if(!r)return;h.lost=false;hlWrap(b,r[0],r[1],id,h.c);
  });
  hlFlag();
}
function hlFlag(){
  $$('.blk').forEach(b=>b.classList.toggle('mk-h',!!b.querySelector('mark.hl')));
  $('#mkN').textContent=Object.keys(MK).length+Object.keys(HL).length;
}
function hlSave(id,v){if(v)HL[id]=v;else delete HL[id];LS.set('khl',HL);pushDb(id,v?{hl:1,b:v.b,s:v.s,e:v.e,q:v.q,pre:v.pre,suf:v.suf,c:v.c,t:v.t,title:v.title}:null);hlFlag();drawList()}
function hlRange(){
  const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
  const r=sel.getRangeAt(0),b1=(r.startContainer.nodeType===3?r.startContainer.parentElement:r.startContainer).closest('.blk'),b2=(r.endContainer.nodeType===3?r.endContainer.parentElement:r.endContainer).closest('.blk');
  if(!b1||b1!==b2)return null;
  const anc=r.commonAncestorContainer.nodeType===3?r.commonAncestorContainer.parentElement:r.commonAncestorContainer;
  if(anc.closest('svg,button,.quiz,.gal,textarea'))return null;
  const nodes=hlNodes(b1),s=hlOff(nodes,r.startContainer,r.startOffset),e=hlOff(nodes,r.endContainer,r.endOffset);
  const txt=nodes.map(n=>n.data).join(''),q=txt.slice(s,e);if(!q.trim()||e<=s)return null;
  return{b:b1,s,e,q,txt,rect:r.getBoundingClientRect()};
}
function hlShow(rect,mode){
  const bar=$('#hlBar');hlMode=mode;bar.classList.add('show');bar.classList.toggle('edit',mode!=='new');
  $$('[data-c]',bar).forEach(x=>x.setAttribute('aria-pressed',mode!=='new'&&HL[mode]&&HL[mode].c===x.dataset.c));
  const w=bar.offsetWidth,h=bar.offsetHeight;let y=lastTouch?rect.bottom+12:rect.top-h-8;
  if(y<topH()+6)y=rect.bottom+8;if(y+h>innerHeight-6)y=Math.max(topH()+6,rect.top-h-8);
  bar.style.top=y+'px';bar.style.left=Math.max(8,Math.min(rect.left+rect.width/2-w/2,innerWidth-w-8))+'px';
}
function hlHide(){$('#hlBar').classList.remove('show');hlMode=null}
function hlCheck(){const r=hlRange();if(r)hlShow(r.rect,'new');else if(hlMode==='new')hlHide()}
document.addEventListener('mouseup',e=>{if(e.target.closest('#hlBar'))return;lastTouch=false;clearTimeout(hlTimer);hlTimer=setTimeout(hlCheck,10)});
document.addEventListener('keyup',e=>{if(e.shiftKey||e.key==='Shift'){clearTimeout(hlTimer);hlTimer=setTimeout(hlCheck,10)}});
document.addEventListener('touchstart',()=>{lastTouch=true},{passive:true});
document.addEventListener('selectionchange',()=>{if(!lastTouch)return;clearTimeout(hlTimer);hlTimer=setTimeout(hlCheck,250)});
addEventListener('scroll',()=>{if(hlMode==='new'){const r=hlRange();if(r)hlShow(r.rect,'new');else hlHide()}else if(hlMode)hlHide()},{passive:true});
document.addEventListener('click',e=>{
  if(e.target.closest('#hlBar'))return;
  const m=e.target.closest('mark.hl');
  if(m&&getSelection().isCollapsed){hlShow(m.getBoundingClientRect(),m.dataset.h);return}
  if(hlMode&&hlMode!=='new')hlHide();
});
$('#hlBar').addEventListener('mousedown',e=>e.preventDefault());
$('#hlBar').addEventListener('click',e=>{
  const x=e.target.closest('button');if(!x)return;
  if(hlMode==='new'){
    const r=hlRange();if(!r||!x.dataset.c){hlHide();return}
    const id='h-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    const v={b:r.b.dataset.mk,s:r.s,e:r.e,q:r.q.slice(0,2000),pre:r.txt.slice(Math.max(0,r.s-30),r.s),suf:r.txt.slice(r.e,r.e+30),c:x.dataset.c,t:Date.now(),title:r.b.dataset.title||r.b.dataset.mk};
    getSelection().removeAllRanges();hlWrap(r.b,r.s,r.e,id,v.c);hlSave(id,v);hlHide();
  }else if(hlMode&&HL[hlMode]){
    const id=hlMode;
    if(x.dataset.a==='del'){hlUnwrap(id);hlSave(id,null)}
    else if(x.dataset.c){const v=Object.assign({},HL[id],{c:x.dataset.c});$$(`mark.hl[data-h="${CSS.escape(id)}"]`).forEach(m=>m.className='hl hl-'+v.c);hlSave(id,v)}
    hlHide();
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hlHide()});

/* ---------- 閱讀位置 ---------- */
let POS=LS.get('kpos',null),POS0=POS,posMoved=false,posTimer=0,posDbTimer=0;
function posNow(){
  const y=topH()+8;
  for(const b of $$('.blk')){const r=b.getBoundingClientRect();if(r.bottom>y&&b.offsetParent!==null)return{k:b.dataset.mk,f:Math.max(0,Math.min(1,(y-r.top)/r.height)),t:Date.now(),title:b.dataset.title||''}}
  return null;
}
function posGo(p){
  const b=document.querySelector(`.blk[data-mk="${CSS.escape(p.k)}"]`);if(!b)return false;
  const go=()=>{const r=b.getBoundingClientRect();scrollTo({top:scrollY+r.top+r.height*(p.f||0)-topH()-8,behavior:'instant'})};go();setTimeout(go,400);setTimeout(go,1200);return true;
}
function posSave(){
  const p=posNow();if(!p)return;POS=p;LS.set('kpos',p);
  clearTimeout(posDbTimer);posDbTimer=setTimeout(()=>pushDb('pos',{pos:1,k:p.k,f:p.f,t:p.t,title:p.title}),4000);
}
function posOffer(p){
  if(!p||location.hash)return;
  const now=posNow();if(now&&now.k===p.k)return;
  const b=document.querySelector(`.blk[data-mk="${CSS.escape(p.k)}"]`);if(!b)return;
  const sec=b.closest('section'),h2=sec?sec.querySelector('h2'):null;
  let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.append(t)}
  t.innerHTML='<span class="m"></span><button class="btn" data-a="go">繼續閱讀</button><button class="btn o" data-a="x" aria-label="關閉">✕</button>';
  $('.m',t).textContent='上次讀到：'+(h2?h2.textContent.split('：')[0].replace(/[★☆]/g,'').trim()+'・':'')+(b.dataset.title||'');
  t.classList.add('show');
  t.onclick=e=>{const a=e.target.closest('button');if(!a)return;if(a.dataset.a==='go')posGo(p);t.classList.remove('show')};
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),15000);
}
addEventListener('scroll',()=>{if(scrollY>200)posMoved=true;clearTimeout(posTimer);posTimer=setTimeout(posSave,600)},{passive:true});
addEventListener('pagehide',posSave);

/* ---------- 跨裝置同步（可用時） ---------- */
async function pushDb(k,val){if(!dbApi)return;try{const d=dbApi.col.doc(k);if(val)await d.set(val);else await d.delete()}catch(e){}}
(async()=>{
  try{
    if(!window.claude||!claude.use)return;
    const db=await claude.use('db'),user=await claude.use('user');if(!db||!user)return;
    const id=await user.id();if(!id)return;
    const col=db.collection('data/users/'+id);const snap=await col.get();
    const cache=snap.metadata&&snap.metadata.fromCache,r={},h={};let p=null,nm=0;
    (snap.docs||[]).forEach(d=>{const v=d.data();if(!v)return;if(v.tag){r[d.id]=Object.assign({},v);nm++}else if(v.hl)h[d.id]=Object.assign({},v);else if(v.pos&&d.id==='pos')p=v});
    if(nm){MK=r;LS.set('kmarks',MK);applyMarks()}
    else if(!cache){for(const k of Object.keys(MK)){try{await col.doc(k).set(MK[k])}catch(e){}}}
    if(Object.keys(h).length){HL=h;LS.set('khl',HL);hlApplyAll();drawList()}
    else if(!cache){for(const k of Object.keys(HL)){const v=HL[k];try{await col.doc(k).set({hl:1,b:v.b,s:v.s,e:v.e,q:v.q,pre:v.pre,suf:v.suf,c:v.c,t:v.t,title:v.title})}catch(e){}}}
    if(p&&(!POS0||p.t>POS0.t)&&!posMoved){POS0=p;posOffer(p)}
    dbApi={col};$('#sync').textContent='標記、螢光筆與閱讀位置已同步到你的 Claude 帳號，換裝置也看得到。';
  }catch(e){}
})();


/* ---------- 共筆圖庫 ---------- */
const FIGS=window.FIGURES||[];let lbI=0;
function capHTML(f){const c=esc(f.cap);if(!f.doi||!f.cite)return c;const k=esc(f.cite),l=`<a href="https://doi.org/${esc(f.doi)}" target="_blank" rel="noopener">${k}</a>`;return c.includes(k)?c.replace(k,l):c+`（${l}）`}
function renderGal(){
  const nz=s=>s.replace(/\s+/g,''),fig=i=>`<figure><button data-fi="${i}" aria-label="放大：${esc(FIGS[i].cap)}"><img loading="lazy" src="${esc(FIGS[i].file)}" alt="${esc(FIGS[i].cap)}"></button><figcaption>${capHTML(FIGS[i])}</figcaption></figure>`;
  const inl=new Map(),rest={};
  FIGS.forEach((f,i)=>{
    const blk=document.querySelector(`.blk[data-mk="${f.blk}"]`);if(!blk)return;
    let el=null;
    if(f.at)el=[...blk.querySelectorAll('p,.f,table,dl,ul,ol,figure.fig')].find(x=>!x.parentElement.closest('figure.fig,table,dl,ul,ol,.gal,.quiz')&&nz(x.textContent).startsWith(f.at));
    if(el){if(f.hide&&el.matches('figure.fig'))el.hidden=true;if(!inl.has(el))inl.set(el,[]);inl.get(el).push(i)}else(rest[f.blk]=rest[f.blk]||[]).push(i);
  });
  inl.forEach((ids,el)=>{
    const g=document.createElement('div');g.className='gal inl';
    g.innerHTML=`<div class="gal-h">${ids.every(i=>FIGS[i].local)?'課本圖':'共筆圖'}・點圖放大</div><div class="gal-g">`+ids.map(fig).join('')+'</div>';
    const t=el.parentElement.classList.contains('scroll')?el.parentElement:el;t.after(g);
  });
  Object.keys(rest).forEach(k=>{
    const blk=document.querySelector(`.blk[data-mk="${k}"]`);
    const g=document.createElement('div');g.className='gal';
    g.innerHTML=`<div class="gal-h">本節其他共筆圖（${rest[k].length}）・點圖放大</div><div class="gal-g">`+rest[k].map(fig).join('')+'</div>';
    blk.append(g);
  });
}
function lbShow(i){lbI=(i+FIGS.length)%FIGS.length;$('#lbImg').src=FIGS[lbI].file;$('#lbImg').alt=FIGS[lbI].cap;$('#lbCap').innerHTML=capHTML(FIGS[lbI]);$('#lb').classList.add('show')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fi]');if(b)lbShow(+b.dataset.fi)});
$('#lbX').onclick=()=>$('#lb').classList.remove('show');$('#lbPrev').onclick=()=>lbShow(lbI-1);$('#lbNext').onclick=()=>lbShow(lbI+1);
$('#lb').addEventListener('click',e=>{if(e.target.id==='lb')$('#lb').classList.remove('show')});
document.addEventListener('keydown',e=>{if(!$('#lb').classList.contains('show'))return;if(e.key==='ArrowLeft')lbShow(lbI-1);if(e.key==='ArrowRight')lbShow(lbI+1);if(e.key==='Escape')$('#lb').classList.remove('show')});

/* 窄螢幕表格：每格標上欄名 */
$$('table.stack').forEach(t=>{const h=$$('thead th',t).map(x=>x.textContent);$$('tbody tr',t).forEach(r=>[...r.children].forEach((c,i)=>{if(h[i])c.dataset.l=h[i]}))});
const boot=()=>{renderGal();renderQuiz();toc();applyMarks();hlApplyAll();drawList();stats();rdProg();setTimeout(()=>posOffer(POS0),500)};
/* 本機版：有 local/figures.js（不上傳）時加入課本圖，hide 的自繪圖改顯示課本圖 */
if(location.protocol==='file:'){const s=document.createElement('script');s.src='local/figures.js';s.onload=()=>{(window.LOCAL_FIGS||[]).forEach(f=>FIGS.push(Object.assign({},f,{local:1})));boot()};s.onerror=boot;document.head.append(s)}else boot();
}
