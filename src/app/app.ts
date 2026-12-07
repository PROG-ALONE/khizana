// @ts-nocheck
/* محرّك خِزانة الأصلي — نُقل حرفياً من index.html إلى وحدة Vite دون تغيير منطق الحسابات */
'use strict';
/* =====================================================================
   خِزانة — core: utils, state, aggregates, UI kit, charts, router
   ===================================================================== */
const APP='خِزانة', LS='khizana_v1', APP_VER='1', APP_DATE='تشرين الأول 2026', DEV='حيدر نصيف', DEV_URL='https://github.com/PROG-ALONE';
const SIGN=`${APP} · الإصدار ${APP_VER} · تصميم وتطوير ${DEV}`;
try{console.log('%c'+APP+' v'+APP_VER+' — تصميم وتطوير '+DEV,'color:#c99a3a;font-weight:bold;font-size:13px')}catch(e){}
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const TODAY=()=>ymd(new Date());
const NOWK=()=>TODAY().slice(0,7);
const mkey=(y,m)=>`${y}-${pad(m)}`;
const parseD=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addM=(y,m,n)=>{const k=y*12+(m-1)+n;return [Math.floor(k/12),k%12+1]};
const monthRange=(y,m)=>[mkey(y,m)+'-01',mkey(y,m)+'-'+pad(new Date(y,m,0).getDate())];
const inRange=(d,f,t)=>d>=f&&d<=t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normNum=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,\s]/g,'').replace('٫','.');
const toNum=s=>{const n=parseFloat(normNum(s));return isFinite(n)?n:0};
const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+(+f(x)||0),0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- digits & money ---------- */
const toAr=s=>String(s).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]).replace(/,/g,'٬').replace(/\./g,'٫');
const dg=s=>(S&&S.settings.digits==='ar')?toAr(s):String(s);
const fmtN=(n,dec=0)=>dg(Number(n||0).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:dec}));
const money=(n,cur='IQD')=>{n=+n||0;const s=n<0?'−':'';return cur==='USD'?s+'$'+fmtN(Math.abs(n),2):s+fmtN(Math.abs(n))};
const mLabel=(y,m)=>MONTHS[m-1]+' '+dg(y);
const mShort=(y,m)=>MONTHS[m-1].replace('كانون ','ك').replace('تشرين ','ت').replace('الثاني','٢').replace('الأول','١');
const dLabel=s=>{if(!s)return '';const d=parseD(s);return dg(d.getDate())+' '+MONTHS[d.getMonth()]};
const dLabelY=s=>{if(!s)return '';const d=parseD(s);return dg(d.getDate())+' '+MONTHS[d.getMonth()]+' '+dg(d.getFullYear())};
const kLabel=k=>{const [y,m]=k.split('-').map(Number);return mLabel(y,m)};

/* ---------- state ---------- */
let S=null;
const CAT_DEF=[
  ['e_home','تسوق البيت','🛒','expense','need'],['e_fuel','بنزين وسيارة','⛽','expense','need'],['e_food','مطاعم وطلعات','🍽️','expense','want'],
  ['e_health','صحة وعلاج','💊','expense','need'],['e_tel','اتصالات وإنترنت','📱','expense','need'],['e_bills','فواتير ومولدة','💡','expense','need'],
  ['e_cloth','ملابس','👕','expense','want'],['e_edu','تعليم','📚','expense','need'],['e_family','العائلة','👨‍👩‍👦','expense','need'],
  ['e_gift','هدايا ومناسبات','🎁','expense','want'],['e_sadaqa','صدقات','🤲','expense','need'],['e_zakat','زكاة','🕌','expense','need'],['e_fix','صيانة','🔧','expense','need'],['e_other','أخرى','📦','expense','want'],
  ['i_salary','الراتب','💼','income',''],['i_rent','إيجارات العقارات','🏢','income',''],['i_car','عائد السيارة','🚗','income',''],
  ['i_stock','أرباح الأسهم','📈','income',''],['i_other','دخل آخر','💰','income','']];
function blank(){return {v:1,demo:false,lastWallet:null,
  settings:{rate:1450,digits:'en',theme:'auto',budget:'free',mode:'simple',fixedSalary:0,user:'',sadaqaPct:0,sadaqaBase:'income'},
  zakat:{base:'gold',goldPrice:0,silverPrice:0,priceDate:'',hawlStart:'',jewelry:false,deduct:true,receivables:true,jam:true,goals:true,trade:0,otherCash:0,silverGrams:0,gold:[],history:[]},
  wallets:[],cats:CAT_DEF.map(([id,name,icon,kind,group])=>({id,name,icon,kind,group,limit:0})),
  tx:[],commits:[],people:[],jams:[],props:[],invs:[],debts:[],goals:[]}}
function load(){try{S=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){S=null}
  if(!S||!S.settings){S=blank()}
  else{const st=S.settings;if(st.mode===undefined)st.mode='advanced';if(S.demo){S=blank();S.settings={...S.settings,...st,user:''};S.zakat=blank().zakat}}
  normalize();if(S.settings.mode==='simple')ensureSimpleWallet();save()}
function normalize(){const b=blank();for(const k in b) if(S[k]===undefined) S[k]=b[k];
  for(const k in b.settings) if(S.settings[k]===undefined) S.settings[k]=b.settings[k];
  if(!['simple','advanced'].includes(S.settings.mode))S.settings.mode='advanced';
  S.settings.fixedSalary=Math.max(0,+S.settings.fixedSalary||0);
  for(const k in b.zakat) if(S.zakat[k]===undefined) S.zakat[k]=b.zakat[k];
  b.cats.forEach(c=>{if(!S.cats.some(x=>x.id===c.id))S.cats.push(c)});
  S.people.forEach(p=>{if(!p.group)p.group='family'});
  S.jams.forEach(j=>{if(j.mode==='manage'){j.members=j.members||[];j.turns=j.turns||[];j.pay=j.pay||{};j.delivered=j.delivered||{};j.cover=j.cover||{};while(j.turns.length<j.months)j.turns.push([])}})}
const SAVE_HOOKS=[];
function onSave(fn){SAVE_HOOKS.push(fn)}
function save(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){toast('تعذّر الحفظ على الجهاز')}for(const f of SAVE_HOOKS){try{f(S)}catch(e){}}}
function ensureSimpleWallet(){
  let w=S.wallets.find(item=>item.id==='simple-ledger');
  if(!w){w={id:'simple-ledger',name:'مصروفات الراتب',type:'cash',currency:'IQD',opening:0,color:'#287b58'};S.wallets.unshift(w)}
  return w;
}

/* ---------- lookups ---------- */
const wById=id=>S.wallets.find(w=>w.id===id);
const catById=id=>S.cats.find(c=>c.id===id);
const personById=id=>S.people.find(p=>p.id===id);
const jamById=id=>S.jams.find(j=>j.id===id);
const propById=id=>S.props.find(p=>p.id===id);
const invById=id=>S.invs.find(p=>p.id===id);
const debtById=id=>S.debts.find(p=>p.id===id);
const goalById=id=>S.goals.find(p=>p.id===id);
const commitById=id=>S.commits.find(p=>p.id===id);
const catOpts=kind=>S.cats.filter(c=>c.kind===kind).map(c=>[c.id,`${c.icon} ${c.name}`]);
const walletOpts=()=>S.wallets.map(w=>[w.id,`${w.name} (${w.currency==='USD'?'$':'د.ع'})`]);
const lastWallet=()=>(S.lastWallet&&wById(S.lastWallet))?S.lastWallet:(S.wallets[0]||{}).id;
const refIs=(t,kind,o={})=>t.ref&&t.ref.kind===kind&&Object.keys(o).every(k=>t.ref[k]===o[k]);

/* ---------- money aggregates ---------- */
const IN_TYPES=['income','unsave','borrow','collect'];
const TYPE_L={expense:'مصروف',income:'دخل',transfer:'تحويل',save:'ادخار',unsave:'سحب من الادخار',lend:'إقراض',borrow:'استدانة',collect:'تحصيل دين',repay:'تسديد دين'};
const toIQD=(n,cur)=>cur==='USD'?n*S.settings.rate:n;
const fromIQD=(n,cur)=>cur==='USD'?Math.round(n/S.settings.rate*100)/100:n;
const curOf=t=>{const w=wById(t.walletId);return w?w.currency:'IQD'};
const txIQD=t=>toIQD(+t.amount||0,curOf(t));
function walletDelta(t,wid){let d=0;if(t.walletId===wid)d+=(IN_TYPES.includes(t.type)?1:-1)*(+t.amount||0);
  if(t.type==='transfer'&&t.toWalletId===wid)d+=+(t.toAmount??t.amount)||0;return d}
const bal=(w,upto)=>(+w.opening||0)+sum(S.tx.filter(t=>!upto||t.date<=upto),t=>walletDelta(t,w.id));
const totalBalance=()=>sum(S.wallets,w=>toIQD(bal(w),w.currency));
const monthEnd=()=>monthRange(...VM)[1];
const isCurMonth=()=>mkey(...VM)===NOWK();
const balAt=(w,d)=>d>=TODAY()?bal(w):bal(w,d);
const totalAt=d=>sum(S.wallets,w=>toIQD(balAt(w,d),w.currency));
const sumTx=pred=>sum(S.tx.filter(pred),txIQD);
function totals(f,t){const r=x=>inRange(x.date,f,t);
  return {income:sumTx(x=>r(x)&&x.type==='income'),expense:sumTx(x=>r(x)&&x.type==='expense'),
    save:sumTx(x=>r(x)&&x.type==='save'),unsave:sumTx(x=>r(x)&&x.type==='unsave')}}
const lastMonths=(y,m,n)=>Array.from({length:n},(_,i)=>addM(y,m,i-n+1));
function addTx(o){const t={id:uid(),date:TODAY(),note:'',...o};S.tx.push(t);return t}
function removeTx(id){const t=S.tx.find(x=>x.id===id);if(!t)return;
  if(t.ref&&t.ref.kind==='jamme'){const j=jamById(t.ref.id);if(j&&j.pay[t.ref.idx])delete j.pay[t.ref.idx][t.ref.mid]}
  if(t.ref&&t.ref.kind==='jamrecv'){const j=jamById(t.ref.id);if(j)delete j.delivered[t.ref.idx]}
  S.tx=S.tx.filter(x=>x.id!==id)}

/* ---------- UI kit ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2300)}
function openSheet(html){$('#sheetBody').innerHTML=html;$('#sheet').classList.add('on');$('#sheet .sheet').scrollTop=0}
function closeSheet(){$('#sheet').classList.remove('on');FORM=null}
const sheetHead=t=>`<div class="sh-h"><h3>${t}</h3><button class="x" data-act="close" aria-label="إغلاق">✕</button></div>`;
const cnt=(v,o={})=>`<span class="num" data-count="${+v||0}"${o.pre?` data-pre="${o.pre}"`:''}${o.suf?` data-suf="${o.suf}"`:''}${o.dec?` data-dec="${o.dec}"`:''}>0</span>`;
const cntM=(v,cur='IQD')=>cur==='USD'?cnt(v,{pre:'$',dec:2}):cnt(v);
const nm=v=>`<span class="num">${v}</span>`;
const barH=(p,color)=>`<div class="bar"><i data-w="${clamp(+p||0,0,100).toFixed(1)}"${color?` style="background:${color}"`:''}></i></div>`;
const sec=(title,link,body)=>`<div class="sec"><div class="sec-h"><h2>${title}</h2>${link||''}</div>${body}</div>`;
const lnk=(label,act,attrs='')=>`<a class="link" data-act="${act}" ${attrs}>${label}</a>`;
const kpi=(label,val,cls='')=>`<div class="kpi"><small>${label}</small><b class="${cls}">${val}</b></div>`;
const empty=(msg,act,label)=>`<div class="card flat empty"><div class="ei">✦</div><p>${msg}</p>${act?`<button class="mini-btn" data-act="${act}">＋ ${label}</button>`:''}</div>`;
const repBtn=(scope,id)=>`<button class="mini-btn" data-act="report" data-s="${scope}"${id?` data-id="${id}"`:''}>📄 تقرير</button>`;
const pageHead=(title,btns='')=>`<div class="page-title"><h1>${title}</h1><div class="ph-btns">${btns}</div></div>`;
const backTo=(v,label,p)=>`<a class="back" data-act="go" data-v="${v}"${p?` data-p="${p}"`:''}>→ ${label}</a>`;
const monthBar=()=>`<div class="month"><button data-act="mprev" aria-label="الشهر السابق">›</button><span>${mLabel(VM[0],VM[1])}</span><button data-act="mnext" aria-label="الشهر التالي">‹</button></div>`;
const PAL=['var(--em)','var(--gold)','var(--blue)','var(--expense)','var(--violet)','var(--warn)','#3fb8c4','#c45a9b','#8aa13f','#9a8f78'];
const WCOLORS=['#0f5e46','#1f3768','#6e2a55','#6b5216','#7a2e2e','#2d5c63','#4b3a78','#3d4a2a','#3a3a3a'];
const shade=(h,p=.55)=>{const n=parseInt(String(h).replace('#',''),16);if(isNaN(n))return h;const f=c=>Math.round(c*(1-p));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};

/* ---------- form builder ---------- */
let FORM=null;
function field(x,val){
  const id='f_'+x.k, hint=x.hint?`<div class="hint">${x.hint}</div>`:'';
  let inner='';
  switch(x.type){
    case 'amount': inner=`<input id="${id}" name="${x.k}" class="amt-in num" inputmode="decimal" data-amt value="${val??''}" placeholder="0"${x.focus?' autofocus':''}><div class="hint num"></div>`;break;
    case 'number': inner=`<input id="${id}" name="${x.k}" class="num" inputmode="decimal" data-amt value="${val??''}" placeholder="${esc(x.ph||'')}"><div class="hint num"></div>`;break;
    case 'int': inner=`<input id="${id}" name="${x.k}" class="num" inputmode="numeric" value="${val??''}" placeholder="${esc(x.ph||'')}">`;break;
    case 'date': inner=`<input id="${id}" name="${x.k}" type="date" value="${val===undefined?TODAY():esc(val)}">`;break;
    case 'month': inner=`<input id="${id}" name="${x.k}" type="month" value="${esc(val||NOWK())}">`;break;
    case 'select': inner=`<select id="${id}" name="${x.k}">${x.options.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(val??'')?' selected':''}>${esc(l)}</option>`).join('')}</select>`;break;
    case 'chips': case 'colors':{const sel=(x.multi?(val||[]):[val]).map(String);
      inner=`<div class="chipsel${x.type==='colors'?' colors':''}" data-k="${x.k}"${x.multi?' data-multi="1"':''}>${x.options.map(([v,l])=>`<button type="button" data-v="${esc(v)}" class="${sel.includes(String(v))?'on':''}"${x.type==='colors'?` style="background:${v}" aria-label="لون"`:''}>${x.type==='colors'?'':l}</button>`).join('')}</div>`;break}
    case 'check': return `<div class="f" data-f="${x.k}"${x.hide?' style="display:none"':''}><label class="check"><input type="checkbox" name="${x.k}"${val?' checked':''}> ${esc(x.label)}</label>${hint}</div>`;
    case 'textarea': inner=`<textarea id="${id}" name="${x.k}" rows="2" placeholder="${esc(x.ph||'')}">${esc(val||'')}</textarea>`;break;
    case 'list': inner=`<input id="${id}" name="${x.k}" list="${id}_l" value="${esc(val??'')}" placeholder="${esc(x.ph||'')}"><datalist id="${id}_l">${(x.options||[]).map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`;break;
    case 'html': return `<div class="f" data-f="${x.k}">${x.html}</div>`;
    case 'password': inner=`<input id="${id}" name="${x.k}" type="password" autocomplete="off" value="${esc(val??'')}" placeholder="${esc(x.ph||'')}">`;break;
    default: inner=`<input id="${id}" name="${x.k}" value="${esc(val??'')}" placeholder="${esc(x.ph||'')}"${x.focus?' autofocus':''}>`;
  }
  return `<div class="f" data-f="${x.k}"${x.hide?' style="display:none"':''}><label for="${id}">${esc(x.label)}</label>${inner}${hint}</div>`;
}
function readForm(fields){const fr=$('#frm'),o={};
  for(const x of fields){if(!x||x.type==='html')continue;const el=fr.elements[x.k];
    if(x.type==='chips'||x.type==='colors'){const c=fr.querySelector(`.chipsel[data-k="${x.k}"]`);const on=$$('button.on',c).map(b=>b.dataset.v);o[x.k]=x.multi?on:(on[0]??'')}
    else if(x.type==='check')o[x.k]=!!(el&&el.checked);
    else if(['amount','number','int'].includes(x.type))o[x.k]=(!el||el.value.trim()==='')?'':toNum(el.value);
    else o[x.k]=el?el.value.trim():''}
  return o}
const showF=(k,on)=>{const f=$(`#frm [data-f="${k}"]`);if(f)f.style.display=on?'':'none'};
const visF=k=>{const f=$(`#frm [data-f="${k}"]`);return !!f&&f.style.display!=='none'};
function form(o){
  const fields=o.fields.filter(Boolean); o.fields=fields; const v=o.values||{};
  openSheet(`${sheetHead(esc(o.title))}${o.top||''}<form id="frm" autocomplete="off" novalidate>${fields.map(x=>field(x,v[x.k])).join('')}
    <button class="btn gold" style="margin-top:18px" type="submit">${o.submit||'حفظ'}</button>
    ${o.danger?`<button class="btn danger" type="button" data-act="formDanger" style="margin-top:8px">${o.danger.label}</button>`:''}</form>`);
  FORM=o; const fr=$('#frm');
  fr.addEventListener('click',e=>{const b=e.target.closest('.chipsel button');if(!b)return;e.preventDefault();const c=b.parentElement;
    if(c.dataset.multi)b.classList.toggle('on');else $$('button',c).forEach(x=>x.classList.toggle('on',x===b));
    fr.dispatchEvent(new Event('change'))});
  fr.addEventListener('input',e=>{const i=e.target;if(i.dataset&&i.dataset.amt!==undefined){const h=i.nextElementSibling;if(h)h.textContent=i.value?('= '+fmtN(toNum(i.value),2)):''}});
  $$('input[data-amt]',fr).forEach(i=>{const h=i.nextElementSibling;if(h&&i.value)h.textContent='= '+fmtN(toNum(i.value),2)});
  if(o.onInput){const h=()=>o.onInput(readForm(fields),fr);fr.addEventListener('input',h);fr.addEventListener('change',h)}
  fr.onsubmit=e=>{e.preventDefault();if(fr.dataset.busy==='1')return;const vals=readForm(fields);
    for(const x of fields){if(!x.req||!visF(x.k))continue;const val=vals[x.k];
      if(val===''||val==null||(Array.isArray(val)&&!val.length)||(['amount','number','int'].includes(x.type)&&!(val>0))){toast('أكمل: '+x.label);return}}
    // حاجز إرسال مزدوج: نقرة مزدوجة/إرسال متكرر كان يسجّل الحركة مرتين
    fr.dataset.busy='1';const btn=fr.querySelector('button[type="submit"]');if(btn)btn.disabled=true;
    if(o.onSave(vals)!==false)closeSheet();else{delete fr.dataset.busy;if(btn)btn.disabled=false}};
  if(o.after)o.after(fr);
  if(o.onInput)o.onInput(readForm(fields),fr);
}
function pickWallet(title,amountIQD,cb,def,defDate){
  if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  form({title,fields:[{k:'w',label:'المحفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{w:def||lastWallet(),date:defDate||TODAY()},top:amountIQD!=null?`<div class="kv"><div style="grid-column:1/-1"><small>المبلغ</small><b class="num">${money(amountIQD)} د.ع</b></div></div>`:'',
    submit:'تأكيد',onSave:v=>{cb(v.w,v.date);}})
}

/* ---------- charts ---------- */
function barChart(data,series,o={}){
  const W=320,H=o.h||150,pb=20,pt=8,ih=H-pb-pt;
  const max=Math.max(1,...data.flatMap(d=>d.v));
  const n=Math.max(1,data.length),gw=W/n,k=series.length,bw=Math.min(o.bw||16,(gw-10)/k-2);
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;
  for(let i=1;i<=3;i++){const y=pt+ih*(1-i/3);s+=`<line class="gl" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`}
  data.forEach((d,i)=>{const tot=k*bw+(k-1)*3,x0=i*gw+(gw-tot)/2;
    d.v.forEach((v,j)=>{const h=Math.max(ih*(v/max),v>0?1.5:0);
      s+=`<rect class="b" data-act="tip" data-t="${esc(d.l+' · '+series[j].name+': '+money(v,o.cur))}" x="${(x0+j*(bw+3)).toFixed(1)}" y="${(pt+ih-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${series[j].color}" style="transition-delay:${(i*60+j*30)}ms"/>`});
    s+=`<text x="${(i*gw+gw/2).toFixed(1)}" y="${H-5}" text-anchor="middle">${esc(d.l)}</text>`});
  s+='</svg>';
  if(k>1)s+=`<div class="legend" style="justify-content:center">${series.map(x=>`<span><i class="dot" style="background:${x.color}"></i>${x.name}</span>`).join('')}</div>`;
  return s}
function donut(segs,o={}){
  segs=segs.filter(s=>s.v>0);const tot=sum(segs,s=>s.v);
  if(!tot)return `<p class="muted" style="font-size:13px;text-align:center;padding:14px">لا توجد بيانات لهذه الفترة</p>`;
  let off=0,c='';segs.forEach((s,i)=>{const p=s.v/tot*100;
    c+=`<circle class="s" data-act="tip" data-t="${esc(s.l+': '+money(s.v,o.cur)+' ('+fmtN(p,1)+'%)')}" cx="21" cy="21" r="15.9155" fill="none" stroke="${s.c||PAL[i%PAL.length]}" stroke-width="6" data-da="${p.toFixed(2)}" stroke-dasharray="0 100" stroke-dashoffset="${(25-off).toFixed(2)}"/>`;off+=p});
  const top=segs.slice(0,o.max||6);
  return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--surface2)" stroke-width="6"/>${c}
    <text x="21" y="20" text-anchor="middle" font-size="3.4" fill="var(--muted)">${esc(o.center||'المجموع')}</text><text x="21" y="25" text-anchor="middle" font-size="4.2" font-weight="700" fill="var(--text)">${esc(o.centerVal||compact(tot))}</text></svg>
    <div class="dl">${top.map((s,i)=>`<div><i class="dot" style="background:${s.c||PAL[i%PAL.length]}"></i><span class="n">${esc(s.l)}</span><b class="num">${fmtN(s.v/tot*100,0)}%</b></div>`).join('')}</div></div>`}
const compact=n=>{n=+n||0;const a=Math.abs(n);if(a>=1e9)return dg((n/1e9).toFixed(1).replace(/\.0$/,''))+' مليار';if(a>=1e6)return dg((n/1e6).toFixed(a>=1e7?1:2).replace(/\.?0+$/,''))+' مليون';if(a>=1e3)return dg(Math.round(n/1e3))+' ألف';return fmtN(n)};

/* ---------- animations ---------- */
/* Test-only mode: ?test=1 makes number rendering deterministic so automated
   checks can read settled values. It does not touch stored data or normal use. */
const TEST_MODE = new URLSearchParams(location.search).has('test');
/* احترام تقليل الحركة في JS: تُعرض القيم النهائية فوراً بدل عدّاد متحرك أو تأخير إطارين */
const rm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function countUp(el){
  const to=+el.dataset.count,pre=el.dataset.pre||'',suf=el.dataset.suf||'',dec=+el.dataset.dec||0,dur=1250,t0=performance.now();
  cancelAnimationFrame(el._raf);
  if(rm()){el.textContent=pre+fmtN(to,dec)+suf;return}
  const step=t=>{const p=Math.min((t-t0)/dur,1),e=p===1?1:1-Math.pow(2,-10*p);
    el.textContent=pre+fmtN(to*e,p===1?dec:0)+suf;if(p<1)el._raf=requestAnimationFrame(step)};
  el._raf=requestAnimationFrame(step)}
const raf2=f=>rm()?f():requestAnimationFrame(()=>requestAnimationFrame(f));
function fillBars(scope,reset){
  $$('[data-w]',scope).forEach(b=>{if(reset){b.style.transition='none';b.style.width='0';void b.offsetWidth;b.style.transition=''}raf2(()=>b.style.width=b.dataset.w+'%')});
  $$('.ring .p',scope).forEach(c=>{if(reset){c.style.transition='none';c.style.strokeDashoffset=97.4;c.getBoundingClientRect();c.style.transition=''}raf2(()=>c.style.strokeDashoffset=97.4*(1-clamp(+c.dataset.p,0,100)/100))});
  $$('.chart .b',scope).forEach(b=>{if(reset){b.style.transition='none';b.style.transform='scaleY(0)';b.getBoundingClientRect();b.style.transition=''}raf2(()=>b.style.transform='scaleY(1)')});
  $$('.donut .s',scope).forEach(c=>{if(reset){c.style.transition='none';c.setAttribute('stroke-dasharray','0 100');c.getBoundingClientRect();c.style.transition=''}raf2(()=>c.setAttribute('stroke-dasharray',`${c.dataset.da} ${100-c.dataset.da}`))});
}
function animate(scope,reset){$$('[data-count]',scope).forEach(countUp);fillBars(scope,reset)}
function finalize(scope){
  $$('[data-count]',scope).forEach(el=>el.textContent=(el.dataset.pre||'')+fmtN(+el.dataset.count,+el.dataset.dec||0)+(el.dataset.suf||''));
  $$('[data-w]',scope).forEach(b=>{b.style.transition='none';b.style.width=b.dataset.w+'%'});
  $$('.ring .p',scope).forEach(c=>{c.style.transition='none';c.style.strokeDashoffset=97.4*(1-clamp(+c.dataset.p,0,100)/100)});
  $$('.chart .b',scope).forEach(b=>{b.style.transition='none';b.style.transform='scaleY(1)'});
  $$('.donut .s',scope).forEach(c=>{c.style.transition='none';c.setAttribute('stroke-dasharray',`${c.dataset.da} ${100-c.dataset.da}`)});
  raf2(()=>$$('[data-w],.ring .p,.chart .b,.donut .s',scope).forEach(e=>e.style.transition=''));
}
function bindFx(scope){
  $$('.hero,.card:not(.flat),.w,.kpi',scope).forEach(el=>{if(el._fx)return;el._fx=1;
    el.addEventListener('mouseenter',()=>animate(el,true));
    el.addEventListener('touchstart',e=>{if(e.target.closest('button,a,input,select,.u,.mc,.li,.turn'))return;el.classList.add('act');animate(el,true)},{passive:true});
    el.addEventListener('touchend',()=>setTimeout(()=>el.classList.remove('act'),350))})}

/* ---------- router ---------- */
const V={}, ACT={};
let VIEW='home', PARAM=null, VM=null, HIST=[];
const NAV_OF={wallet:'wallets',jamd:'jam'};
const SIMPLE_VIEWS=new Set(['home','tx','cats','set']);
function go(v,p,keep){if(S.settings.mode==='simple'&&!SIMPLE_VIEWS.has(v)){toast('هذا القسم متاح في النمط المتقدم.');return}if(!keep&&(VIEW!==v||PARAM!==p))HIST.push([VIEW,PARAM]);VIEW=v;PARAM=p??null;render(true);window.scrollTo(0,0)}
function render(anim){
  const fn=V[VIEW]||V.home;let html;
  try{html=fn(PARAM)}catch(err){console.error(err);html=`<div class="card flat empty"><div class="ei">⚠</div><p>حدث خطأ في عرض هذه الصفحة<br><small>${esc(err.message)}</small></p><button class="mini-btn" data-act="go" data-v="home">الرئيسية</button></div>`}
  const r=$('#view');r.innerHTML=html;layoutWide(r);
  r.style.animation='none';void r.offsetWidth;r.style.animation=anim?'':'none';
  $$('nav [data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===(NAV_OF[VIEW]||VIEW)));
  if(anim && !TEST_MODE)animate(r,true);else finalize(r);bindFx(r);
}
/* wide screens: keep header blocks full width, spread the remaining sections over two balanced columns */
const WIDE_FULL=['page-title','back','month','hero','banner','note','seg','w','kpis'];
let WIDE=null;
function layoutWide(r){WIDE=r.clientWidth>=840;if(!WIDE)return;
  const kids=[...r.children];if(kids.length<3)return;
  const isFull=el=>WIDE_FULL.some(c=>el.classList.contains(c))||!!el.querySelector(':scope > .wallets, :scope > .tiles, :scope > .btn');
  let i=0;while(i<kids.length&&isFull(kids[i]))i++;
  const rest=kids.slice(i);if(rest.filter(k=>!isFull(k)).length<2)return;
  const wrap=document.createElement('div'),c1=document.createElement('div'),c2=document.createElement('div');
  wrap.className='cols2';wrap.append(c1,c2);r.insertBefore(wrap,rest[0]);const tail=[];
  rest.forEach(el=>{if(isFull(el)){tail.push(el);return}(c1.offsetHeight<=c2.offsetHeight?c1:c2).appendChild(el)});
  tail.forEach(el=>r.appendChild(el))}
let _rz;window.addEventListener('resize',()=>{clearTimeout(_rz);_rz=setTimeout(()=>{const r=$('#view');if(r&&(r.clientWidth>=840)!==WIDE)render(false)},180)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;
  if(a.closest('#frm')&&a.dataset.act!=='formDanger')return;
  e.preventDefault();const f=ACT[a.dataset.act];if(f)f(a.dataset,a,e)});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
ACT.close=closeSheet;
ACT.go=d=>{if($('#sheet').classList.contains('on'))closeSheet();go(d.v,d.p)};
ACT.formDanger=()=>FORM&&FORM.danger&&FORM.danger.onClick();
ACT.tip=d=>toast(d.t);
ACT.mprev=()=>{VM=addM(VM[0],VM[1],-1);render(true)};
ACT.mnext=()=>{VM=addM(VM[0],VM[1],1);render(true)};

/* ---------- theme ---------- */
function applyTheme(){const r=document.documentElement,t=S.settings.theme;if(t==='auto')delete r.dataset.theme;else r.dataset.theme=t;
  const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  $('#themeIc').innerHTML=dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>':'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  const m=$('meta[name="theme-color"]');if(m)m.content=dark?'#060d0b':'#f5f1e8'}
ACT.theme=()=>{const r=document.documentElement;const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  S.settings.theme=dark?'light':'dark';save();applyTheme();if(VIEW==='set')render(false)};
/* =====================================================================
   shared calculations used by several views
   ===================================================================== */
const ICONS={
  fam:'<path d="M3 11l9-7 9 7"/><circle cx="12" cy="13" r="2.5"/><path d="M7.5 20c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4"/>',
  jam:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5"/>',
  prop:'<path d="M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>',
  debts:'<path d="M7 17L17 7M17 7H9M17 7v8"/>',inv:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  commit:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8 14l2 2 4-4"/>',
  tx:'<path d="M4 7h13M13 3l4 4-4 4M20 17H7M11 13l-4 4 4 4"/>',cats:'<circle cx="8" cy="8" r="4"/><rect x="13" y="4" width="8" height="8" rx="2"/><path d="M4 14h8v7H4zM17 14l4 7h-8z"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',sadaqa:'<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
  zakat:'<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM8 21h8"/>',wallets:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>'};
const svgI=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${ICONS[k]}</svg>`;
const tile=(v,label,sub,act)=>`<button class="tile" data-act="${act||'go'}" data-v="${v}"><div class="ti">${svgI(v)}</div>${label}<small>${sub}</small></button>`;

const commitPaidTx=(c,mk)=>S.tx.find(t=>refIs(t,'commit',{id:c.id,month:mk}));
const personSpend=(p,f,t)=>sumTx(x=>x.personId===p.id&&x.type==='expense'&&inRange(x.date,f,t));
const goalSaved=g=>(+g.initial||0)+sumTx(t=>refIs(t,'goal',{id:g.id})&&t.type==='save')-sumTx(t=>refIs(t,'goal',{id:g.id})&&t.type==='unsave');
function goalProjection(g){
  const saved=goalSaved(g),rem=Math.max(0,g.target-saved),[Y,M]=NOWK().split('-').map(Number);
  const months=lastMonths(Y,M,3).map(([y,m])=>{const [f,t]=monthRange(y,m);return sumTx(x=>refIs(x,'goal',{id:g.id})&&inRange(x.date,f,t)&&x.type==='save')-sumTx(x=>refIs(x,'goal',{id:g.id})&&inRange(x.date,f,t)&&x.type==='unsave')});
  const rate=sum(months)/3;let eta=null,etaN=null;
  if(rem<=0)eta='تحقق الهدف 🎉';else if(rate>0){etaN=Math.ceil(rem/rate);const [ey,em]=addM(Y,M,etaN);eta=mLabel(ey,em)}
  let need=null;if(g.deadline&&rem>0){const d=parseD(g.deadline);const n=Math.max(1,(d.getFullYear()*12+d.getMonth())-(Y*12+M-1));need=rem/n}
  return {saved,rem,rate,eta,etaN,need,pct:g.target?saved/g.target*100:0}}
const ringSvg=(p,color)=>`<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="3.5"/><circle class="p" data-p="${clamp(p,0,100).toFixed(1)}" cx="18" cy="18" r="15.5" fill="none" stroke="${color}" stroke-width="3.5" stroke-dasharray="97.4" stroke-dashoffset="97.4" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="21" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--text)" data-count="${Math.round(clamp(p,0,999))}" data-suf="%">0</text></svg>`;

function txRow(t){
  const w=wById(t.walletId),c=catById(t.catId),p=personById(t.personId);
  const icon=t.type==='transfer'?'🔁':t.type==='save'?'🏦':t.type==='unsave'?'💰':['lend','borrow','collect','repay'].includes(t.type)?'🤝':(c?c.icon:'•');
  const title=t.note||(c?c.name:TYPE_L[t.type]);
  const sub=[w?w.name:'',t.type==='transfer'&&wById(t.toWalletId)?'← '+wById(t.toWalletId).name:'',p?p.name:'',dLabel(t.date)].filter(Boolean).join(' · ');
  const sign=t.type==='transfer'?'':IN_TYPES.includes(t.type)?'+':'−',cls=t.type==='transfer'?'muted':IN_TYPES.includes(t.type)?'in':'out';
  return `<div class="li" data-act="editTx" data-id="${t.id}"><div class="ic">${icon}</div><div class="info"><b>${esc(title)}</b><small>${esc(sub)}</small></div><span class="v ${cls} num">${sign}${money(t.amount,curOf(t))}</span></div>`}

function walletCard(w,range){
  const b=balAt(w,range[1]),out=sum(S.tx.filter(x=>x.walletId===w.id&&x.type==='expense'&&inRange(x.date,...range)),x=>x.amount);
  const inn=sum(S.tx.filter(x=>x.walletId===w.id&&x.type==='income'&&inRange(x.date,...range)),x=>x.amount);
  const pct=inn+out>0?out/(inn+out)*100:0;
  return `<div class="w" data-act="go" data-v="wallet" data-p="${w.id}" style="background:linear-gradient(135deg,${w.color},${shade(w.color)})"><div class="t"><span class="chip"></span><span class="cur">${w.currency}</span></div>
    <div><small>${esc(w.name)}</small><br><b>${cntM(b,w.currency)}</b><div class="mini"><i data-w="${pct.toFixed(0)}"></i></div><small>${range[1]>=TODAY()?'صُرف هذا الشهر':'صُرف في '+MONTHS[+range[0].slice(5,7)-1]} ${nm(money(out,w.currency))}</small></div></div>`}

/* =====================================================================
   HOME
   ===================================================================== */
function simpleHome(T,f,t){
  const salary=Math.max(0,+S.settings.fixedSalary||0),remaining=salary-T.expense;
  const expenses=S.tx.filter(x=>x.type==='expense'&&inRange(x.date,f,t));
  const categories=S.cats.filter(c=>c.kind==='expense').map(c=>({c,v:sumTx(x=>x.type==='expense'&&x.catId===c.id&&inRange(x.date,f,t))}))
    .filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,5);
  const max=categories.length?categories[0].v:1;
  const recent=expenses.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0).slice(0,6);
  let h=pageHead('راتبي ومصروفي',repBtn('tx')+`<button class="mini-btn gold" data-act="salarySet">تعديل الراتب</button>`)+monthBar();
  h+=`<div class="hero"><div class="pattern"></div><small>راتب شهري ثابت</small><div class="big">${cnt(salary)} <em>د.ع</em></div>
    <div class="stats"><div class="stat"><small>المصروف</small><b>${cnt(T.expense)}</b></div><div class="stat"><small>المتبقي</small><b>${cnt(remaining)}</b></div><div class="stat"><small>حركات الصرف</small><b>${dg(expenses.length)}</b></div></div></div>`;
  h+=`<div class="qrow"><button class="btn gold" data-act="addT" data-t="expense">＋ سجّل مصروفاً</button><button class="btn ghost" data-act="go" data-v="tx">كل المصروفات</button></div>`;
  h+=sec('أين صُرف الراتب؟','',`<div class="card">${categories.map((entry,i)=>`<div class="li"><div class="ic">${entry.c.icon}</div><div class="info"><div class="row"><b>${esc(entry.c.name)}</b>${cnt(entry.v)}</div>${barH(entry.v/max*100,PAL[i%PAL.length])}</div></div>`).join('')||'<p class="muted" style="font-size:13px">سجّل أول مصروف لتظهر لك ملخصات الراتب هنا.</p>'}</div>`);
  h+=sec('آخر المصروفات','',`<div class="card flat" style="padding:4px 14px">${recent.map(txRow).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لا توجد مصروفات مسجلة لهذا الشهر.</p>'}</div>`);
  return h;
}
V.home=()=>{
  const [y,m]=VM,range=monthRange(y,m),T=totals(...range),tb=totalAt(range[1]),[f,t]=range;
  if(S.settings.mode==='simple')return simpleHome(T,f,t);
  let h='';
  if(!S.wallets.length)h+=`<div class="card flat" style="margin-bottom:16px;border-color:var(--line-strong)"><b class="kufi" style="font-size:18px">مرحباً بك في ${APP} ✦</b>
    <p class="muted" style="font-size:13px;line-height:1.9;margin-top:6px">ابدأ بثلاث خطوات: أضف محافظك وبطاقاتك برصيدها الحالي، ثم اكتب اسمك وسعر الصرف من الإعدادات، ثم سجّل أول حركة من زر ＋.</p>
    <div class="btns"><button class="btn gold" data-act="walletNew">＋ أول محفظة</button><button class="btn ghost" data-act="go" data-v="set">الإعدادات</button></div></div>`;
  h+=monthBar();
  h+=`<div class="hero"><div class="pattern"></div><span class="rate num">1$ = ${fmtN(S.settings.rate)} د.ع</span>
    <small>${isCurMonth()?'إجمالي الأموال الآن · كل المحافظ':'الأموال في نهاية '+mLabel(y,m)}</small><div class="big">${cnt(tb)} <em>د.ع</em></div>
    <div class="usd">≈ ${cnt(tb/S.settings.rate,{pre:'$'})}</div>
    <div class="stats"><div class="stat"><small>▲ الدخل</small><b>${cnt(T.income)}</b></div><div class="stat"><small>▼ المصروف</small><b>${cnt(T.expense)}</b></div><div class="stat" data-act="go" data-v="savings" style="cursor:pointer"><small>◆ الادخار</small><b>${cnt(T.save-T.unsave)}</b></div></div></div>`;
  h+=sec('محافظي وبطاقاتي',lnk('الكل','go','data-v="wallets"'),`<div class="wallets">${S.wallets.map(w=>walletCard(w,range)).join('')}<div class="w add" data-act="walletNew">＋<br>إضافة محفظة</div></div>`);
  h+=`<div class="qrow"><button class="btn ghost" data-act="addT" data-t="expense">▼ مصروف</button><button class="btn ghost" data-act="addT" data-t="income">▲ دخل</button><button class="btn ghost" data-act="addT" data-t="transfer">🔁 تحويل</button></div>`;
  // daily spending by category
  const exps=S.tx.filter(x=>x.type==='expense'&&inRange(x.date,f,t));
  const byCat=S.cats.filter(c=>c.kind==='expense').map(c=>({c,v:sumTx(x=>x.type==='expense'&&x.catId===c.id&&inRange(x.date,f,t))})).filter(o=>o.v>0).sort((a,b)=>b.v-a.v);
  const maxC=byCat.length?byCat[0].v:1;
  h+=sec('الصرف اليومي',lnk('كل الفئات','go','data-v="cats"'),`<div class="card"><div class="row muted"><span>صرفت هذا الشهر · ${nm(dg(exps.length))} حركة</span><b class="strong">${cnt(T.expense)}</b></div>
    ${byCat.slice(0,6).map((o,i)=>`<div class="li" data-act="go" data-v="cats"><div class="ic">${o.c.icon}</div><div class="info"><div class="row"><b>${esc(o.c.name)}</b>${cnt(o.v)}</div>${barH(o.v/maxC*100,PAL[i%PAL.length])}</div></div>`).join('')||'<p class="muted" style="font-size:13px;margin-top:10px">لا يوجد صرف في هذا الشهر بعد</p>'}</div>`);
  const ben=benefTotals(f,t);
  if(ben.length)h+=sec('لمن صرفت','',`<div class="card">${donut(ben.map(b=>({l:b.l,v:b.v})),{center:'المصروف',max:7})}</div>`);
  if(+S.settings.sadaqaPct){const tg=sadaqaBase(f,t)*S.settings.sadaqaPct/100,gv=sum(sadaqaTx(f,t),txIQD);
    h+=sec('الصدقة الشهرية',lnk('التفاصيل','go','data-v="sadaqa"'),`<div class="card" data-act="go" data-v="sadaqa"><div class="row"><span>🤲 ${nm(fmtN(S.settings.sadaqaPct,2)+'%')} من ${S.settings.sadaqaBase==='salary'?'الراتب':'الدخل'}</span><b>${cnt(gv)} <span class="muted" style="font-weight:400">من ${nm(money(tg))}</span></b></div>${barH(tg?gv/tg*100:0)}</div>`)}
  // budget block
  if(S.settings.budget==='env')h+=sec('المظاريف',lnk('تعديل الحدود','go','data-v="cats"'),envBlock(f,t));
  if(S.settings.budget==='503020')h+=sec('قاعدة 50 / 30 / 20','',ruleBlock(T,f,t));
  // family
  if(S.people.length)h+=sec('العائلة هذا الشهر',lnk('إدارة','go','data-v="fam"'),`<div class="fam-list">${S.people.map(p=>{
      const cs=S.commits.filter(c=>c.personId===p.id&&c.active),ct=sum(cs,c=>c.amount),paid=sum(cs.filter(c=>commitPaidTx(c,mkey(y,m))),c=>c.amount),sp=personSpend(p,f,t);
      return `<div class="card" data-act="go" data-v="fam"><div class="row" style="justify-content:flex-start;gap:8px"><i class="av sm">${esc(p.name[0])}</i><div style="min-width:0"><b style="font-size:13px">${esc(p.name)}</b><br><span class="tag" style="margin:0">${esc(cs[0]?cs[0].name:p.relation||'')}</span></div></div>
        ${barH(ct?paid/ct*100:(sp?100:0))}<div class="row muted"><span>${ct?'دُفع':'صُرف'}</span><b class="strong">${nm(money(ct?paid:sp))}</b></div></div>`}).join('')}</div>`);
  // income sources
  const incs=S.cats.filter(c=>c.kind==='income').map(c=>({c,v:sumTx(x=>x.type==='income'&&x.catId===c.id&&inRange(x.date,f,t))})).filter(o=>o.v>0);
  if(incs.length)h+=sec('مصادر الدخل',lnk('التفاصيل','go','data-v="cats"'),`<div class="card">${incs.map((o,i)=>`<div class="row"><span>${o.c.icon} ${esc(o.c.name)}</span><b>${cnt(o.v)}</b></div>${barH(o.v/(T.income||1)*100,PAL[(i+1)%PAL.length])}`).join('')}</div>`);
  // commitments
  const cs=S.commits.filter(c=>c.active);
  if(cs.length){const mk=mkey(y,m),tot=sum(cs,c=>c.amount),paid=sum(cs.filter(c=>commitPaidTx(c,mk)),c=>c.amount);
    const daily=sumTx(x=>x.type==='expense'&&!refIs(x,'commit')&&inRange(x.date,f,t));
    h+=sec('الالتزامات الشهرية',lnk('إدارة','go','data-v="commit"'),`<div class="card"><div class="row"><span>دُفع <b>${cnt(paid)}</b> من ${nm(money(tot))}</span><span class="badge">${dg(cs.filter(c=>commitPaidTx(c,mk)).length)} من ${dg(cs.length)}</span></div>${barH(tot?paid/tot*100:0)}
      ${cs.map(c=>{const p=commitPaidTx(c,mk),pe=personById(c.personId);return `<div class="row" style="margin-top:8px"><span>${esc(c.name)}${pe?` <span class="tag">${esc(pe.name)}</span>`:''}</span><button class="badge ${p?'em':'red'}" data-act="payCommit" data-id="${c.id}">${p?'دُفع ✓':'ادفع · '+money(c.amount)}</button></div>`}).join('')}
      <div class="row muted" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><span>المتبقي من الدخل بعد الالتزامات والصرف</span><b class="strong">${cnt(T.income-tot-daily-(T.save-T.unsave))}</b></div></div>`)}
  // goals
  if(S.goals.length)h+=sec('أهداف الادخار',lnk('الكل','go','data-v="goals"'),`<div class="card">${S.goals.slice(0,3).map((g,i)=>{const pr=goalProjection(g);
    return `<div class="goal" data-act="go" data-v="goals">${ringSvg(pr.pct,i%2?'var(--gold)':'var(--em)')}<div style="flex:1;min-width:0"><h3>${esc(g.name)}</h3><p>${nm(money(pr.saved))} من ${nm(money(g.target))}</p><p>الوصول المتوقع: <b class="strong">${pr.eta||'—'}</b></p></div></div>`}).join('')}</div>`);
  // debts
  if(S.debts.length){const lent=sum(S.debts.filter(d=>d.dir==='lent'),debtRemain),bor=sum(S.debts.filter(d=>d.dir==='borrowed'),debtRemain);
    const nx=S.debts.filter(d=>d.inst&&debtRemain(d)>0).map(d=>({d,n:instNext(d)})).filter(o=>o.n).sort((a,b)=>a.n<b.n?-1:1)[0];
    h+=sec('الديون والأقساط',lnk('الكل','go','data-v="debts"'),`<div class="grid2"><div class="card" data-act="go" data-v="debts"><small class="muted">لي عند الناس</small><b class="in" style="font-size:19px;display:block;margin-top:4px">${cnt(lent)}</b></div>
      <div class="card" data-act="go" data-v="debts"><small class="muted">عليّ للناس</small><b class="out" style="font-size:19px;display:block;margin-top:4px">${cnt(bor)}</b></div></div>
      ${nx?`<div class="card"><div class="row"><b>${esc(nx.d.title)}</b><span class="muted">${dg(instPaidCount(nx.d))} من ${dg(nx.d.inst.count)}</span></div>${barH(instPaidCount(nx.d)/nx.d.inst.count*100,'linear-gradient(90deg,var(--gold2),var(--gold1))')}<div class="row muted"><span>القسط القادم ${dLabel(nx.n)}</span><b class="strong">${nm(money(nx.d.inst.each))}</b></div></div>`:''}`)}
  // stats
  const ms=lastMonths(y,m,6).map(([yy,mm])=>{const r=monthRange(yy,mm),tt=totals(...r);return {l:mShort(yy,mm),v:[tt.income,tt.expense]}});
  h+=sec('الإحصائيات','',`<div class="card">${barChart(ms,[{name:'الدخل',color:'var(--em)'},{name:'المصروف',color:'var(--expense)'}])}</div>
    <div class="card"><div class="row" style="margin-bottom:10px"><b>توزيع المصروف</b><span class="muted">${mLabel(y,m)}</span></div>${donut(byCat.map(o=>({l:o.c.name,v:o.v})))}</div>`);
  // recent
  const rec=S.tx.filter(x=>inRange(x.date,f,t)).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0).slice(0,6);
  h+=sec('آخر الحركات',lnk('الكل','go','data-v="tx"'),`<div class="card flat" style="padding:4px 14px">${rec.map(txRow).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لا توجد حركات في هذا الشهر</p>'}</div>`);
  h+=`<div class="sec"><button class="btn gold" data-act="report" data-s="all">📄 التقرير الشامل لكل الأقسام</button></div><p class="note sign">${SIGN}<br><small>بياناتك محفوظة على جهازك فقط</small></p>`;
  return h};
function envBlock(f,t){const cs=S.cats.filter(c=>c.kind==='expense'&&c.limit>0);
  if(!cs.length)return empty('حدّد مبلغاً شهرياً لكل فئة من صفحة الفئات ليظهر هنا','go','الفئات').replace('data-act="go"','data-act="go" data-v="cats"');
  return `<div class="grid2">${cs.map(c=>{const sp=sumTx(x=>x.type==='expense'&&x.catId===c.id&&inRange(x.date,f,t)),p=sp/c.limit*100,over=sp>c.limit;
    return `<div class="card" style="padding:13px"><div style="font-size:13px;font-weight:600">${c.icon} ${esc(c.name)}</div>${barH(p,over?'var(--expense)':p>80?'var(--warn)':'')}<div style="font-size:12px" class="${over?'out':'muted'}">${over?'تجاوز':'باقي'} ${nm(money(Math.abs(c.limit-sp)))}</div></div>`}).join('')}</div>`}
function ruleBlock(T,f,t){const base=T.income||1;
  const need=sumTx(x=>x.type==='expense'&&inRange(x.date,f,t)&&(catById(x.catId)||{}).group==='need'),want=sumTx(x=>x.type==='expense'&&inRange(x.date,f,t)&&(catById(x.catId)||{}).group!=='need'),sv=Math.max(0,T.save-T.unsave);
  const P=v=>v/base*100,row=(l,v,tg,c)=>`<div class="row" style="margin-top:8px"><span><i class="dot" style="background:${c}"></i> ${l}</span><span>${nm(fmtN(P(v),0)+'%')} <span class="muted">/ الهدف ${nm(dg(tg)+'%')}</span></span></div>${barH(P(v)/tg*100,c)}`;
  return `<div class="card">${row('احتياجات',need,50,'var(--em)')}${row('رغبات',want,30,'var(--gold)')}${row('ادخار',sv,20,'var(--blue)')}<p class="muted" style="font-size:11px;margin-top:8px">تُحسب النسب من دخل الشهر · نوع كل فئة (احتياج/رغبة) من صفحة الفئات</p></div>`}

/* =====================================================================
   MORE
   ===================================================================== */
V.more=()=>S.settings.mode==='simple'
  ?`${pageHead('الأقسام الأساسية')}<div class="tiles">${tile('home','الرئيسية','راتبي ومصروفي')}${tile('tx','المصروفات','كل الحركات المسجلة')}${tile('cats','فئات الصرف','ملخص المصروف')}${tile('set','الإعدادات','النمط والراتب')}</div>`
  :`${pageHead('كل الأقسام')}<div class="tiles">${tile('wallets','المحافظ',`${dg(S.wallets.length)} محفظة`)}${tile('tx','الحركات','كل العمليات')}${tile('cats','الفئات','الصرف والدخل')}
  ${tile('fam','العائلة والأصدقاء',`${dg(S.people.length)} أشخاص`)}${tile('commit','الالتزامات','الشهرية')}${tile('goals','الأهداف','الادخار')}
  ${tile('sadaqa','الصدقات','الشهرية')}${tile('zakat','الزكاة','والنصاب')}${tile('cats','الفئات','أضف فئاتك')}
  ${tile('jam','الجمعيات',`${dg(S.jams.length)} جمعية`)}${tile('prop','العقارات',`${dg(S.props.length)} عقار`)}${tile('debts','الديون','لي وعليّ')}
  ${tile('inv','الاستثمارات','الأسهم والسيارة')}<button class="tile" data-act="report" data-s="all"><div class="ti">${svgI('rep')}</div>التقرير الشامل<small>PDF · Excel</small></button>${tile('set','الإعدادات','والنسخ الاحتياطي')}</div>`;

/* =====================================================================
   WALLETS
   ===================================================================== */
V.wallets=()=>{
  const range=monthRange(...VM),end=range[1],tb=totalAt(end),cur=isCurMonth();
  let h=pageHead('المحافظ والبطاقات',repBtn('wallets')+`<button class="mini-btn" data-act="walletNew">＋ محفظة</button>`)+monthBar();
  h+=`<div class="hero"><div class="pattern"></div><small>${cur?'إجمالي الأرصدة الآن':'الأرصدة في نهاية '+mLabel(...VM)} · ${dg(S.wallets.length)} محفظة</small><div class="big">${cnt(tb)} <em>د.ع</em></div><div class="usd">≈ ${cnt(tb/S.settings.rate,{pre:'$'})}</div>
    <div class="stats"><div class="stat"><small>بالدينار</small><b>${cnt(sum(S.wallets.filter(w=>w.currency==='IQD'),w=>balAt(w,end)))}</b></div><div class="stat"><small>بالدولار</small><b>${cnt(sum(S.wallets.filter(w=>w.currency==='USD'),w=>balAt(w,end)),{pre:'$',dec:2})}</b></div><div class="stat"><small>سعر الصرف</small><b>${nm(fmtN(S.settings.rate))}</b></div></div></div>`;
  if(!S.wallets.length)return h+'<div class="sec">'+empty('أضف بطاقاتك ومحافظك (كي كارد، ماستر، زين كاش، كاش...) لتبدأ','walletNew','إضافة محفظة')+'</div>';
  h+=`<div class="sec wlist">${S.wallets.map(w=>walletCard(w,range)).join('')}</div>`;
  const [f,t]=range;
  h+=sec(`حركة كل محفظة · ${mLabel(...VM)}`,'',`<div class="card">${barChart(S.wallets.map(w=>({l:w.name.split('·')[0].trim().slice(0,9),v:[toIQD(sum(S.tx.filter(x=>inRange(x.date,f,t)),x=>Math.max(0,walletDelta(x,w.id))),w.currency),toIQD(sum(S.tx.filter(x=>inRange(x.date,f,t)),x=>Math.max(0,-walletDelta(x,w.id))),w.currency)]})),[{name:'داخل',color:'var(--em)'},{name:'خارج',color:'var(--expense)'}])}</div>
    <div class="card"><div class="row" style="margin-bottom:10px"><b>توزيع الأموال</b><span class="muted">بالدينار</span></div>${donut(S.wallets.map(w=>({l:w.name,v:Math.max(0,toIQD(balAt(w,end),w.currency)),c:w.color})),{center:'الأرصدة'})}</div>`);
  return h};
function walletMonths(w,n){const [Y,M]=VM;return lastMonths(Y,M,n).reverse().map(([yy,mm])=>{const [a,c]=monthRange(yy,mm),xs=S.tx.filter(x=>inRange(x.date,a,c));
  const open=bal(w,ymd(new Date(yy,mm-1,0)));const inn=sum(xs,x=>Math.max(0,walletDelta(x,w.id))),out=sum(xs,x=>Math.max(0,-walletDelta(x,w.id)));
  return {y:yy,m:mm,open,inn,out,close:open+inn-out,n:xs.filter(x=>x.walletId===w.id||x.toWalletId===w.id).length}})}
V.wallet=id=>{
  const w=wById(id);if(!w)return V.wallets();
  const [f,t]=monthRange(...VM),cur=isCurMonth(),b=balAt(w,t),now=bal(w);
  const txs=S.tx.filter(x=>(x.walletId===id||x.toWalletId===id)&&inRange(x.date,f,t)).sort((a,c)=>a.date<c.date?1:-1);
  const inn=sum(txs,x=>Math.max(0,walletDelta(x,id))),out=sum(txs,x=>Math.max(0,-walletDelta(x,id)));
  const openB=bal(w,ymd(new Date(VM[0],VM[1]-1,0)));
  let h=backTo('wallets','المحافظ')+pageHead(esc(w.name),repBtn('wallets',id)+`<button class="mini-btn" data-act="walletEdit" data-id="${id}">تعديل</button>`)+monthBar();
  h+=`<div class="w" style="background:linear-gradient(135deg,${w.color},${shade(w.color)});min-height:150px;cursor:default"><div class="t"><span class="chip"></span><span class="cur">${w.currency}</span></div><div><small>${cur?'الرصيد الحالي':'الرصيد في نهاية '+mLabel(...VM)}</small><br><b style="font-size:28px">${cntM(b,w.currency)}</b>${cur?'':`<br><small>الرصيد الحالي ${nm(money(now,w.currency))}</small>`}${w.currency==='USD'?`<br><small>≈ ${nm(money(toIQD(b,'USD')))} د.ع</small>`:''}</div></div>`;
  h+=`<div class="sec"><div class="kpis">${kpi('رصيد أول الشهر',cntM(openB,w.currency))}${kpi('داخل',`<span class="in">${cntM(inn,w.currency)}</span>`)}${kpi('خارج',`<span class="out">${cntM(out,w.currency)}</span>`)}${kpi('رصيد آخر الشهر',cntM(openB+inn-out,w.currency))}</div></div>`;
  const ms=walletMonths(w,12);
  h+=sec('كل شهر على حدة','',`<div class="card flat" style="padding:6px 8px"><div class="tabwrap"><table class="mtab"><thead><tr><th>الشهر</th><th>أول الشهر</th><th>داخل</th><th>خارج</th><th>آخر الشهر</th></tr></thead><tbody>${ms.map(r=>`<tr class="${r.y===VM[0]&&r.m===VM[1]?'on':''}" data-act="wmon" data-y="${r.y}" data-m="${r.m}"><td>${mShort(r.y,r.m)} ${dg(String(r.y).slice(2))}</td><td class="num">${money(r.open,w.currency)}</td><td class="num in">${r.inn?money(r.inn,w.currency):'—'}</td><td class="num out">${r.out?money(r.out,w.currency):'—'}</td><td class="num"><b>${money(r.close,w.currency)}</b></td></tr>`).join('')}</tbody></table></div></div>
    <div class="card">${barChart(ms.slice(0,6).reverse().map(r=>({l:mShort(r.y,r.m),v:[r.inn,r.out]})),[{name:'داخل',color:'var(--em)'},{name:'خارج',color:'var(--expense)'}],{cur:w.currency})}</div>`);
  h+=sec(`الحركات · ${mLabel(...VM)}`,`<a class="link" data-act="add" data-w="${id}">＋ حركة</a>`,`<div class="card flat" style="padding:4px 14px">${txs.map(txRow).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لا توجد حركات في هذا الشهر</p>'}</div>`);
  return h};
ACT.wmon=d=>{VM=[+d.y,+d.m];render(false)};
function walletForm(w){
  const isNew=!w;w=w||{name:'',type:'card',currency:'IQD',opening:'',color:WCOLORS[S.wallets.length%WCOLORS.length]};
  form({title:isNew?'محفظة جديدة':'تعديل المحفظة',fields:[
    {k:'name',label:'الاسم',req:true,ph:'مثلاً: ماستر الرشيد',focus:isNew},
    {k:'type',label:'النوع',type:'chips',options:[['card','💳 بطاقة'],['cash','💵 كاش'],['ewallet','📱 محفظة إلكترونية'],['bank','🏦 حساب مصرفي']]},
    {k:'currency',label:'العملة',type:'chips',options:[['IQD','دينار عراقي'],['USD','دولار']]},
    {k:'opening',label:'الرصيد الافتتاحي',type:'number',hint:'المبلغ الموجود فيها قبل البدء باستخدام التطبيق'},
    {k:'color',label:'اللون',type:'colors',options:WCOLORS.map(c=>[c,c])}],values:w,
    onSave:v=>{const o={name:v.name,type:v.type||'card',currency:v.currency||'IQD',opening:+v.opening||0,color:v.color||WCOLORS[0]};
      if(isNew){S.wallets.push({id:uid(),...o});toast('أُضيفت المحفظة ✓')}else{Object.assign(w,o);toast('تم الحفظ ✓')}save();render(false)},
    danger:isNew?null:{label:'حذف المحفظة',onClick:()=>{const used=S.tx.some(t=>t.walletId===w.id||t.toWalletId===w.id);
      if(used){toast('لا يمكن حذفها لأن عليها حركات — احذف حركاتها أولاً');return}
      if(confirm('حذف المحفظة؟')){S.wallets=S.wallets.filter(x=>x.id!==w.id);save();closeSheet();go('wallets',null,true)}}}})}
ACT.walletNew=()=>walletForm();
ACT.walletEdit=d=>walletForm(wById(d.id));

/* =====================================================================
   TRANSACTIONS
   ===================================================================== */
let TXF='all';
V.tx=()=>{
  const [f,t]=monthRange(...VM);
  const flt={all:()=>true,expense:x=>x.type==='expense',income:x=>x.type==='income',transfer:x=>x.type==='transfer',other:x=>!['expense','income','transfer'].includes(x.type)}[TXF];
  const simple=S.settings.mode==='simple';
  const txs=S.tx.filter(x=>inRange(x.date,f,t)&&(simple?x.type==='expense':flt(x))).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
  let h=pageHead(simple?'المصروفات':'الحركات',repBtn('tx')+`<button class="mini-btn gold" data-act="${simple?'addT':'add'}"${simple?' data-t="expense"':''}>＋ ${simple?'مصروف':'حركة'}</button>`)+monthBar();
  if(!simple)h+=`<div class="seg">${[['all','الكل'],['expense','مصروف'],['income','دخل'],['transfer','تحويل'],['other','أخرى']].map(([k,l])=>`<button class="${TXF===k?'on':''}" data-act="txf" data-k="${k}">${l}</button>`).join('')}</div>`;
  const T=totals(f,t);
  h+=simple
    ?`<div class="kpis">${kpi('الراتب الثابت',cnt(S.settings.fixedSalary||0))}${kpi('المصروف',`<span class="out">${cnt(T.expense)}</span>`)}</div>`
    :`<div class="kpis">${kpi('الدخل',`<span class="in">${cnt(T.income)}</span>`)}${kpi('المصروف',`<span class="out">${cnt(T.expense)}</span>`)}</div>`;
  const groups={};txs.forEach(x=>(groups[x.date]=groups[x.date]||[]).push(x));
  h+=Object.keys(groups).map(d=>`<div class="sec" style="margin-top:16px"><div class="row muted" style="margin-bottom:6px;font-size:12px"><span>${dLabelY(d)}</span><span>${dg(groups[d].length)} حركة</span></div><div class="card flat" style="padding:4px 14px">${groups[d].map(txRow).join('')}</div></div>`).join('')||'<div class="sec">'+empty('لا توجد حركات بهذا الفلتر في هذا الشهر','add','حركة جديدة')+'</div>';
  return h};
ACT.txf=d=>{if(S.settings.mode==='simple')return;TXF=d.k;render(false)};
function txForm(t,preset={}){
  if(!S.wallets.length){toast('أضف محفظة أولاً');return walletForm()}
  const isNew=!t;t=t||{};
  const locked=!!t.ref||(!!t.type&&!['expense','income','transfer'].includes(t.type));
  const simple=S.settings.mode==='simple';
  const simpleWallet=simple?ensureSimpleWallet():null;
  const type=simple?'expense':t.type||preset.type||'expense';
  const wopts=simple?[[t.walletId||simpleWallet.id,wById(t.walletId||simpleWallet.id)?.name||simpleWallet.name]]:walletOpts();
  const catOptions=catOpts(type==='income'?'income':'expense');
  const fields=[
    locked?null:{k:'type',label:'النوع',type:'chips',options:[['expense','▼ مصروف'],['income','▲ دخل'],['transfer','🔁 تحويل']],hide:simple},
    {k:'amount',label:'المبلغ',type:'amount',req:true,focus:isNew},
    {k:'walletId',label:type==='transfer'?'من محفظة':'المحفظة',type:'select',options:wopts,hide:simple},
    locked?null:{k:'toWalletId',label:'إلى محفظة',type:'select',options:wopts,hide:simple||type!=='transfer'},
    locked?null:{k:'toAmount',label:'المبلغ المستلم بالعملة الأخرى',type:'number',hide:true,hint:'محسوب من سعر الصرف — عدّله إن اختلف'},
    locked?null:{k:'catId',label:'الفئة',type:'chips',options:simple?catOptions:[...catOptions,['__new','＋ فئة جديدة']],hide:type==='transfer'},
    locked?null:{k:'newCat',label:'اسم الفئة الجديدة',ph:'مثلاً: اشتراكات',hide:true},
    locked?null:{k:'forWho',label:'لمن؟',type:'chips',options:forOpts(),hide:simple||type!=='expense'},
    locked?null:{k:'forNew',label:'اسم الشخص',ph:'صديق، جار، قريب...',hide:true},
    locked?null:{k:'forGroup',label:'هو من',type:'chips',options:[['friend','الأصدقاء'],['family','العائلة']],hide:true},
    {k:'date',label:'التاريخ',type:'date'},{k:'note',label:'ماذا؟ / ملاحظة',ph:'مثلاً: غداء، دواء، هدية...'}];
  const values={type,amount:t.amount??'',walletId:simple?(t.walletId||simpleWallet.id):t.walletId||preset.w||lastWallet(),toWalletId:t.toWalletId||(S.wallets.find(w=>w.id!==(t.walletId||lastWallet()))||{}).id,
    toAmount:t.toAmount??'',catId:t.catId||(type==='income'?'i_salary':'e_home'),forWho:t.personId?'p:'+t.personId:(t.forKind&&t.forKind!=='person'?t.forKind:'me'),forGroup:'friend',date:t.date||TODAY(),note:t.note||''};
  let kind=type==='income'?'income':'expense',touched=t.toAmount!=null&&t.toAmount!=='';
  form({title:isNew?'حركة جديدة':(locked?'تعديل '+(TYPE_L[t.type]||'حركة'):'تعديل حركة'),fields,values,submit:isNew?'إضافة':'حفظ',
    top:locked&&t.ref?`<p class="muted" style="font-size:12px;margin-top:8px">هذه الحركة مرتبطة بقسم آخر (${esc(t.note||TYPE_L[t.type])}) — يمكنك تعديل المبلغ والمحفظة والتاريخ أو حذفها.</p>`:'',
    after:fr=>{const ta=fr.elements.toAmount;if(ta)ta.addEventListener('input',e=>{if(e.isTrusted)touched=true})},
    onInput:(v,fr)=>{if(locked)return;
      showF('toWalletId',!simple&&v.type==='transfer');showF('catId',v.type!=='transfer');showF('forWho',!simple&&v.type==='expense');
      showF('newCat',v.type!=='transfer'&&v.catId==='__new');showF('forNew',v.type==='expense'&&v.forWho==='new');showF('forGroup',v.type==='expense'&&v.forWho==='new');
      const lab=fr.querySelector('[data-f="walletId"] label');if(lab)lab.textContent=v.type==='transfer'?'من محفظة':'المحفظة';
      const nk=v.type==='income'?'income':'expense';
      if(nk!==kind){kind=nk;const box=fr.querySelector('.chipsel[data-k="catId"]');box.innerHTML=[...catOpts(nk),['__new','＋ فئة جديدة']].map(([id,l],i)=>`<button type="button" data-v="${id}" class="${i===0?'on':''}">${l}</button>`).join('')}
      const fw=wById(v.walletId),tw=wById(v.toWalletId),diff=v.type==='transfer'&&fw&&tw&&fw.currency!==tw.currency;showF('toAmount',diff);
      if(diff&&!touched){const ta=fr.elements.toAmount,val=v.amount?(fw.currency==='USD'?v.amount*S.settings.rate:Math.round(v.amount/S.settings.rate*100)/100):'';
        if(String(ta.value)!==String(val)){ta.value=val;const hh=ta.nextElementSibling;if(hh)hh.textContent=val?'= '+fmtN(val,2):''}}},
    onSave:v=>{
      if(!locked&&v.type==='transfer'&&v.walletId===v.toWalletId){toast('اختر محفظتين مختلفتين');return false}
      let catId=v.catId,personId=null,forKind=null;
      if(!locked&&v.type!=='transfer'&&catId==='__new'){if(!v.newCat){toast('اكتب اسم الفئة الجديدة');return false}
        const c={id:'c_'+uid(),name:v.newCat,icon:'🏷️',kind:v.type==='income'?'income':'expense',group:'want',limit:0};S.cats.push(c);catId=c.id}
      if(!locked&&v.type==='expense'){const fw=v.forWho||'me';
        if(fw==='new'){if(!v.forNew){toast('اكتب اسم الشخص');return false}const p={id:uid(),name:v.forNew,relation:v.forGroup==='family'?'':'صديق',group:v.forGroup||'friend'};S.people.push(p);personId=p.id;forKind='person'}
        else if(fw.startsWith('p:')){personId=fw.slice(2);forKind='person'}else forKind=fw}
      const o=locked?{amount:v.amount,walletId:v.walletId,date:v.date||TODAY(),note:v.note}:{type:v.type,amount:v.amount,walletId:v.walletId,date:v.date||TODAY(),note:v.note,
        catId:v.type==='transfer'?null:catId,personId,forKind,
        toWalletId:v.type==='transfer'?v.toWalletId:null,toAmount:v.type==='transfer'&&visF('toAmount')?(v.toAmount||null):null};
      if(isNew){addTx(o);S.lastWallet=v.walletId}else Object.assign(t,o);
      save();render(false);toast(isNew?'تمت الإضافة ✓':'تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الحركة',onClick:()=>{if(confirm('حذف هذه الحركة؟')){removeTx(t.id);save();closeSheet();render(false);toast('تم الحذف')}}}})}
ACT.add=d=>txForm(null,{w:d&&d.w});
ACT.addT=d=>txForm(null,{type:S.settings.mode==='simple'?'expense':d.t});
ACT.editTx=d=>txForm(S.tx.find(x=>x.id===d.id));

/* =====================================================================
   CATEGORIES (stats + management)
   ===================================================================== */
let CATK='expense';
V.cats=()=>{
  const simple=S.settings.mode==='simple';
  if(simple)CATK='expense';
  const [f,t]=monthRange(...VM);
  const list=S.cats.filter(c=>c.kind===CATK).map(c=>({c,v:sumTx(x=>x.type===CATK&&x.catId===c.id&&inRange(x.date,f,t)),n:S.tx.filter(x=>x.type===CATK&&x.catId===c.id&&inRange(x.date,f,t)).length})).sort((a,b)=>b.v-a.v);
  const tot=sum(list,o=>o.v),max=list.length?Math.max(1,list[0].v):1;
  let h=pageHead(simple?'فئات الصرف':'الفئات',repBtn('cats')+`<button class="mini-btn" data-act="catNew">＋ فئة</button>`)+monthBar();
  if(!simple)h+=`<div class="seg"><button class="${CATK==='expense'?'on':''}" data-act="catk" data-k="expense">فئات الصرف</button><button class="${CATK==='income'?'on':''}" data-act="catk" data-k="income">مصادر الدخل</button></div>`;
  h+=`<div class="card">${donut(list.map(o=>({l:o.c.name,v:o.v})),{center:CATK==='expense'?'المصروف':'الدخل'})}</div>`;
  const ms=lastMonths(VM[0],VM[1],6).map(([yy,mm])=>{const [a,b]=monthRange(yy,mm);return {l:mShort(yy,mm),v:[sumTx(x=>x.type===CATK&&inRange(x.date,a,b))]}});
  h+=sec(CATK==='expense'?'المصروف آخر 6 أشهر':'الدخل آخر 6 أشهر','',`<div class="card">${barChart(ms,[{name:CATK==='expense'?'المصروف':'الدخل',color:CATK==='expense'?'var(--expense)':'var(--em)'}])}</div>`);
  h+=sec('التفاصيل',`<span class="muted" style="font-size:12px">اضغط الفئة لتعديلها</span>`,`<div class="card flat" style="padding:4px 14px">${list.map((o,i)=>`<div class="li" data-act="catEdit" data-id="${o.c.id}"><div class="ic">${o.c.icon}</div><div class="info"><div class="row"><b>${esc(o.c.name)}</b><span class="num">${money(o.v)}</span></div>
    <small>${dg(o.n)} حركة · ${fmtN(tot?o.v/tot*100:0,1)}%${o.c.limit?` · الحد ${money(o.c.limit)}`:''}${CATK==='expense'?` · ${o.c.group==='need'?'احتياج':'رغبة'}`:''}</small>${barH(o.c.limit?o.v/o.c.limit*100:o.v/max*100,o.c.limit&&o.v>o.c.limit?'var(--expense)':PAL[i%PAL.length])}</div></div>`).join('')}</div>`);
  return h};
ACT.catk=d=>{if(S.settings.mode==='simple')return;CATK=d.k;render(false)};
function catForm(c){const isNew=!c;c=c||{name:'',icon:'📦',kind:CATK,group:'need',limit:0};
  const used=!isNew&&S.tx.some(t=>t.catId===c.id);
  form({title:isNew?'فئة جديدة':'تعديل الفئة',fields:[
    {k:'name',label:'الاسم',req:true,focus:isNew},{k:'icon',label:'الرمز (إيموجي)',ph:'📦'},
    isNew?{k:'kind',label:'النوع',type:'chips',options:[['expense','صرف'],['income','دخل']]}:null,
    {k:'group',label:'التصنيف (لقاعدة 50/30/20)',type:'chips',options:[['need','احتياج'],['want','رغبة']],hide:c.kind!=='expense'},
    {k:'limit',label:'الحد الشهري (لنظام المظاريف)',type:'number',hint:'اتركه فارغاً إذا لا تريد حداً',hide:c.kind!=='expense'}],values:c,
    onInput:v=>{if(isNew){showF('group',v.kind==='expense');showF('limit',v.kind==='expense')}},
    onSave:v=>{const o={name:v.name,icon:v.icon||'📦',group:v.group||'need',limit:+v.limit||0};
      if(isNew)S.cats.push({id:'c_'+uid(),kind:v.kind||'expense',...o});else Object.assign(c,o);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الفئة',onClick:()=>{if(used){toast('الفئة مستخدمة في حركات — لا يمكن حذفها');return}
      if(confirm('حذف الفئة؟')){S.cats=S.cats.filter(x=>x.id!==c.id);save();closeSheet();render(false)}}}})}
ACT.catNew=()=>catForm();
ACT.catEdit=d=>catForm(catById(d.id));

/* =====================================================================
   FAMILY
   ===================================================================== */
V.fam=()=>{
  const [y,m]=VM,[f,t]=monthRange(y,m),mk=mkey(y,m);
  let h=pageHead('العائلة والأصدقاء',repBtn('fam')+`<button class="mini-btn" data-act="personNew">＋ شخص</button>`)+monthBar();
  const commitsP=S.commits.filter(c=>c.personId&&c.active),fixed=sum(commitsP,c=>c.amount);
  const totalSpent=sum(S.people,p=>personSpend(p,f,t)),daily=sumTx(x=>x.personId&&x.type==='expense'&&!refIs(x,'commit')&&inRange(x.date,f,t));
  h+=`<div class="hero"><div class="pattern"></div><small>ما صُرف على العائلة والأصدقاء · ${mLabel(y,m)}</small><div class="big">${cnt(totalSpent)} <em>د.ع</em></div>
    <div class="stats"><div class="stat"><small>التزامات ثابتة</small><b>${cnt(fixed)}</b></div><div class="stat"><small>صرف يومي</small><b>${cnt(daily)}</b></div><div class="stat"><small>الأفراد</small><b>${cnt(S.people.length)}</b></div></div></div>`;
  if(!S.people.length)return h+'<div class="sec">'+empty('أضف أفراد عائلتك (الزوجة، الأبناء، الوالدين...) لتتابع ما تصرفه على كل واحد والتزاماتك تجاهه','personNew','إضافة فرد')+'</div>';
  h+=S.people.map(p=>{const cs=S.commits.filter(c=>c.personId===p.id);const sp=personSpend(p,f,t);
    const dailyP=sumTx(x=>x.personId===p.id&&x.type==='expense'&&!refIs(x,'commit')&&inRange(x.date,f,t));
    const cats=S.cats.map(c=>({c,v:sumTx(x=>x.personId===p.id&&x.type==='expense'&&!refIs(x,'commit')&&x.catId===c.id&&inRange(x.date,f,t))})).filter(o=>o.v>0).sort((a,b)=>b.v-a.v).slice(0,3);
    return `<div class="sec" style="margin-top:12px"><div class="card flat"><div class="row" style="justify-content:flex-start;gap:12px"><i class="av">${esc(p.name[0])}</i><div style="flex:1;min-width:0"><b>${p.group==='friend'?'🤝 ':''}${esc(p.name)}</b><span class="tag">${esc(p.relation||(p.group==='friend'?'صديق':''))}</span><br><small class="muted">صُرف عليه هذا الشهر ${nm(money(sp))}</small></div><button class="mini-btn" data-act="personEdit" data-id="${p.id}">تعديل</button></div>
      ${cs.map(c=>{const pd=commitPaidTx(c,mk);return `<div class="row" style="margin-top:10px"><span>📌 ${esc(c.name)} · ${nm(money(c.amount))} <small class="muted">يوم ${dg(c.day)}</small></span><button class="badge ${pd?'em':'red'}" data-act="payCommit" data-id="${c.id}">${pd?'دُفع ✓':'ادفع'}</button></div>`}).join('')}
      ${dailyP?`<div class="row muted" style="margin-top:10px"><span>صرف يومي: ${cats.map(o=>o.c.icon+' '+esc(o.c.name)).join('، ')}</span><b class="strong">${nm(money(dailyP))}</b></div>`:''}
      <div class="btns"><button class="btn ghost" data-act="commitNew" data-p="${p.id}">＋ التزام له</button><button class="btn ghost" data-act="addFor" data-p="${p.id}">＋ مصروف له</button></div></div></div>`}).join('');
  h+=sec('المقارنة','',`<div class="card">${barChart(S.people.map(p=>({l:p.name.slice(0,8),v:[personSpend(p,f,t)]})),[{name:'المصروف',color:'var(--gold)'}])}</div>`);
  h+=`<p class="note">نوع الالتزام تكتبه أنت (راتب شهري، مشروع، دراسة...) · وعند تسجيل أي مصروف تختار الفرد إن كان له</p>`;
  return h};
function personForm(p){const isNew=!p;p=p||{name:'',relation:''};
  p.group=p.group||'family';
  form({title:isNew?'إضافة شخص':'تعديل '+p.name,fields:[{k:'name',label:'الاسم',req:true,focus:isNew},{k:'group',label:'من',type:'chips',options:[['family','👨‍👩‍👦 العائلة'],['friend','🤝 الأصدقاء']]},{k:'relation',label:'الصلة',type:'list',options:['زوجة','ابن','ابنة','أب','أم','أخ','أخت','صديق','جار','أخرى'],ph:'زوجة، أب، صديق...'}],values:p,
    onSave:v=>{if(isNew)S.people.push({id:uid(),name:v.name,relation:v.relation,group:v.group||'family'});else Object.assign(p,v);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الفرد',onClick:()=>{if(!confirm('حذف '+p.name+'؟ (تبقى حركاته المسجلة بدون اسم)'))return;
      S.people=S.people.filter(x=>x.id!==p.id);S.tx.forEach(t=>{if(t.personId===p.id)t.personId=null});S.commits.forEach(c=>{if(c.personId===p.id)c.personId=null});save();closeSheet();render(false)}}})}
ACT.personNew=()=>personForm();
ACT.personEdit=d=>personForm(personById(d.id));
ACT.addFor=d=>{txForm(null,{});setTimeout(()=>{const b=$(`#frm .chipsel[data-k="forWho"] button[data-v="p:${d.p}"]`);if(b)b.click()},50)};

/* =====================================================================
   COMMITMENTS
   ===================================================================== */
V.commit=()=>{
  const [y,m]=VM,mk=mkey(y,m),cs=S.commits;
  let h=pageHead('الالتزامات الشهرية',repBtn('commit')+`<button class="mini-btn" data-act="commitNew">＋ التزام</button>`)+monthBar();
  const act=cs.filter(c=>c.active),tot=sum(act,c=>c.amount),paid=sum(act.filter(c=>commitPaidTx(c,mk)),c=>c.amount);
  h+=`<div class="hero"><div class="pattern"></div><small>التزامات ${mLabel(y,m)}</small><div class="big">${cnt(paid)} <em>من ${nm(money(tot))}</em></div>${barH(tot?paid/tot*100:0)}
    <div class="stats"><div class="stat"><small>مدفوع</small><b>${cnt(act.filter(c=>commitPaidTx(c,mk)).length)}</b></div><div class="stat"><small>متبقٍ</small><b>${cnt(act.filter(c=>!commitPaidTx(c,mk)).length)}</b></div><div class="stat"><small>المتبقي</small><b>${cnt(tot-paid)}</b></div></div></div>`;
  if(!cs.length)return h+'<div class="sec">'+empty('أضف التزاماتك الثابتة (راتب للوالد، مولدة، إنترنت، إيجار...) لتُخصم من الراتب كل شهر','commitNew','إضافة التزام')+'</div>';
  h+=sec('القائمة','',`<div class="card flat" style="padding:4px 14px">${cs.map(c=>{const pd=commitPaidTx(c,mk),p=personById(c.personId),w=wById(c.walletId),ct=catById(c.catId);
    return `<div class="li" data-act="commitEdit" data-id="${c.id}"><div class="ic">${ct?ct.icon:'📌'}</div><div class="info"><b>${esc(c.name)}${p?` <span class="tag">${esc(p.name)}</span>`:''}${c.active?'':' <span class="tag">متوقف</span>'}</b><small>يوم ${dg(c.day)} · ${esc(w?w.name:'')} · ${nm(money(c.amount))}</small></div>
      ${c.active?`<button class="badge ${pd?'em':'red'}" data-act="payCommit" data-id="${c.id}">${pd?'دُفع ✓':'ادفع'}</button>`:''}</div>`}).join('')}</div>`);
  const ms=lastMonths(y,m,6).map(([yy,mm])=>({l:mShort(yy,mm),v:[sum(act,c=>c.amount),sumTx(x=>refIs(x,'commit',{month:mkey(yy,mm)}))]}));
  h+=sec('الالتزام بالدفع آخر 6 أشهر','',`<div class="card">${barChart(ms,[{name:'المطلوب',color:'var(--surface2)'},{name:'المدفوع',color:'var(--em)'}])}</div>`);
  return h};
function commitForm(c,personId){const isNew=!c;
  if(!S.wallets.length){toast('أضف محفظة أولاً');return walletForm()}
  c=c||{name:'',amount:'',walletId:lastWallet(),catId:personId?'e_family':'e_bills',personId:personId||'',day:1,active:true};
  form({title:isNew?'التزام شهري جديد':'تعديل الالتزام',fields:[
    {k:'name',label:'الاسم / نوع الالتزام',req:true,ph:'راتب شهري، مولدة، مشروع...',focus:isNew},
    {k:'amount',label:'المبلغ الشهري',type:'amount',req:true},
    {k:'walletId',label:'يُدفع من',type:'select',options:walletOpts()},
    {k:'catId',label:'الفئة',type:'select',options:catOpts('expense')},
    S.people.length?{k:'personId',label:'لشخص من العائلة؟',type:'chips',options:[['','لا'],...S.people.map(p=>[p.id,p.name])]}:null,
    {k:'day',label:'يوم الدفع من كل شهر',type:'int',ph:'1'},
    isNew?null:{k:'active',label:'التزام فعّال',type:'check'}],values:{...c,personId:c.personId||''},
    onSave:v=>{const o={name:v.name,amount:v.amount,walletId:v.walletId,catId:v.catId,personId:v.personId||null,day:clamp(+v.day||1,1,31),active:isNew?true:v.active};
      if(isNew)S.commits.push({id:uid(),...o});else Object.assign(c,o);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الالتزام',onClick:()=>{if(confirm('حذف الالتزام؟ (تبقى دفعاته السابقة مسجلة)')){S.commits=S.commits.filter(x=>x.id!==c.id);save();closeSheet();render(false)}}}})}
ACT.commitNew=d=>commitForm(null,d&&d.p);
ACT.commitEdit=d=>commitForm(commitById(d.id));
ACT.payCommit=d=>{const c=commitById(d.id),mk=mkey(...VM),ex=commitPaidTx(c,mk);
  if(ex){if(confirm('إلغاء تسجيل دفع هذا الالتزام لهذا الشهر؟')){removeTx(ex.id);save();render(false);toast('أُلغي الدفع')}return}
  const def=mk===NOWK()?TODAY():`${mk}-${pad(Math.min(c.day,28))}`;
  form({title:'دفع: '+c.name,fields:[{k:'amount',label:'المبلغ',type:'amount',req:true},{k:'walletId',label:'من محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{amount:fromIQD(c.amount,(wById(c.walletId)||{}).currency),walletId:c.walletId||lastWallet(),date:def},submit:'تسجيل الدفع',
    onSave:v=>{addTx({type:'expense',amount:v.amount,walletId:v.walletId,catId:c.catId,personId:c.personId,date:v.date,note:c.name,ref:{kind:'commit',id:c.id,month:mk}});save();render(false);toast('سُجّل الدفع ✓')}})};

/* =====================================================================
   GOALS
   ===================================================================== */
V.goals=()=>{
  let h=pageHead('أهداف الادخار',repBtn('goals')+`<button class="mini-btn" data-act="goalNew">＋ هدف</button>`);
  const tot=sum(S.goals,g=>goalSaved(g)),tgt=sum(S.goals,g=>g.target);
  h+=`<div class="hero"><div class="pattern"></div><small>مجموع المدخرات في الأهداف</small><div class="big">${cnt(tot)} <em>من ${nm(money(tgt))}</em></div>${barH(tgt?tot/tgt*100:0)}
    <div class="stats"><div class="stat"><small>الأهداف</small><b>${cnt(S.goals.length)}</b></div><div class="stat"><small>تحققت</small><b>${cnt(S.goals.filter(g=>goalSaved(g)>=g.target).length)}</b></div><div class="stat"><small>المتبقي</small><b>${cnt(Math.max(0,tgt-tot))}</b></div></div></div>`;
  if(!S.goals.length)return h+'<div class="sec">'+empty('أضف هدفاً (سيارة، بيت، صندوق طوارئ...) وسأحسب لك متى تصل إليه حسب معدل ادخارك','goalNew','إضافة هدف')+'</div>';
  h+=S.goals.map((g,i)=>{const pr=goalProjection(g);return `<div class="sec" style="margin-top:12px"><div class="card flat"><div class="goal" data-act="goalEdit" data-id="${g.id}">${ringSvg(pr.pct,i%2?'var(--gold)':'var(--em)')}<div style="flex:1;min-width:0"><h3>${esc(g.name)}</h3><p>${nm(money(pr.saved))} من ${nm(money(g.target))} · باقي ${nm(money(pr.rem))}</p></div></div>
    <div class="kv"><div><small>معدل ادخارك الشهري</small><b class="num">${money(pr.rate)}</b></div><div><small>الوصول المتوقع</small><b>${pr.eta||'أضف مساهمات'}</b></div>
    ${g.deadline?`<div><small>الموعد الذي حددته</small><b>${dLabelY(g.deadline)}</b></div><div><small>تحتاج شهرياً</small><b class="num">${pr.need!=null?money(pr.need):'—'}</b></div>`:''}</div>
    <div class="btns"><button class="btn gold" data-act="goalAdd" data-id="${g.id}">＋ إيداع</button><button class="btn ghost" data-act="goalTake" data-id="${g.id}">سحب</button></div></div></div>`}).join('');
  const [Y,M]=NOWK().split('-').map(Number);
  const ms=lastMonths(Y,M,6).map(([yy,mm])=>{const [a,b]=monthRange(yy,mm);return {l:mShort(yy,mm),v:[sumTx(x=>x.type==='save'&&inRange(x.date,a,b))-sumTx(x=>x.type==='unsave'&&inRange(x.date,a,b))]}});
  h+=sec('ادخارك الشهري (أهداف + جمعيات)','',`<div class="card">${barChart(ms,[{name:'الادخار',color:'var(--blue)'}])}</div>`);
  return h};
function goalForm(g){const isNew=!g;g=g||{name:'',target:'',initial:'',deadline:''};
  form({title:isNew?'هدف جديد':'تعديل الهدف',fields:[{k:'name',label:'اسم الهدف',req:true,focus:isNew},{k:'target',label:'المبلغ المستهدف',type:'amount',req:true},
    {k:'initial',label:'مُدّخر مسبقاً (خارج التطبيق)',type:'number'},{k:'deadline',label:'موعد مستهدف (اختياري)',type:'date'}],values:{...g,deadline:g.deadline||''},
    onSave:v=>{const o={name:v.name,target:v.target,initial:+v.initial||0,deadline:v.deadline||''};if(isNew)S.goals.push({id:uid(),created:TODAY(),...o});else Object.assign(g,o);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الهدف',onClick:()=>{if(confirm('حذف الهدف؟ (حركات الإيداع تبقى كادخار عام)')){S.goals=S.goals.filter(x=>x.id!==g.id);S.tx.forEach(t=>{if(refIs(t,'goal',{id:g.id}))t.ref=null});save();closeSheet();render(false)}}}})}
ACT.goalNew=()=>goalForm();
ACT.goalEdit=d=>goalForm(goalById(d.id));
function goalMove(g,type){form({title:(type==='save'?'إيداع في: ':'سحب من: ')+g.name,fields:[{k:'amount',label:'المبلغ',type:'amount',req:true,focus:true},{k:'walletId',label:type==='save'?'من محفظة':'إلى محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
  values:{walletId:lastWallet()},onSave:v=>{addTx({type,amount:v.amount,walletId:v.walletId,date:v.date,note:(type==='save'?'ادخار · ':'سحب من ')+g.name,ref:{kind:'goal',id:g.id}});save();render(false);toast('تم ✓')}})}
ACT.goalAdd=d=>goalMove(goalById(d.id),'save');
ACT.goalTake=d=>goalMove(goalById(d.id),'unsave');
/* =====================================================================
   JAMAEYA (manage with shares + participate)
   ===================================================================== */
const jIdxNow=j=>{const [y,m]=NOWK().split('-').map(Number);return (y*12+m)-(j.startY*12+j.startM)};
const jMonth=(j,i)=>addM(j.startY,j.startM,i);
const jLabel=(j,i)=>mLabel(...jMonth(j,i));
const jDate=(j,i)=>{const k=mkey(...jMonth(j,i));return k===NOWK()?TODAY():`${k}-01`};
const jPayout=j=>j.share*j.months;
const jDue=(j,mem)=>mem.shares*j.share;
const jStatus=(j,i,mid)=>(j.pay[i]||{})[mid]||'unpaid';
const shareLbl=s=>({0.25:'ربع سهم',0.5:'نصف سهم',1:'سهم',1.5:'سهم ونصف',2:'سهمان',3:'3 أسهم'})[s]||fmtN(s,2)+' سهم';
const jMem=(j,mid)=>j.members.find(m=>m.id===mid)||{name:'—',shares:0};
const jEnded=j=>jIdxNow(j)>=j.months;
const jpPaid=(j,i)=>S.tx.find(t=>refIs(t,'jamp',{id:j.id,idx:i}));
const jpRecv=j=>S.tx.find(t=>refIs(t,'jampr',{id:j.id}));
function jChecks(j){
  const total=sum(j.members,m=>m.shares);
  const turnsOk=j.turns.length===j.months&&j.turns.every(t=>Math.abs(sum(t,x=>x.f)-1)<1e-6);
  const asg={};j.turns.flat().forEach(x=>asg[x.m]=(asg[x.m]||0)+x.f);
  const matchOk=j.members.every(m=>Math.abs((asg[m.id]||0)-m.shares)<1e-6)&&Object.keys(asg).every(k=>j.members.some(m=>m.id===k));
  return [[Math.abs(total-j.months)<1e-6,`مجموع الأسهم ${fmtN(total,2)} = عدد الأشهر ${dg(j.months)}`],[turnsOk,'كل دورة تساوي سهماً كاملاً بالضبط'],[matchOk,'استلام كل عضو يطابق عدد أسهمه']]}
function jAuto(j){const q=j.members.map(m=>({id:m.id,r:m.shares}));const turns=[];
  for(let i=0;i<j.months;i++){let need=1;const t=[];while(need>1e-6&&q.length){const e=q[0],take=Math.min(need,e.r);t.push({m:e.id,f:Math.round(take*1e4)/1e4});e.r-=take;need-=take;if(e.r<1e-6)q.shift()}turns.push(t)}
  j.turns=turns}
const JIDX={};let JSEG='manage',JSWAP=null;
function jamRow(j){
  if(j.mode==='manage'){const i=clamp(jIdxNow(j),0,j.months-1),due=sum(j.members,m=>jDue(j,m)),col=sum(j.members.filter(m=>jStatus(j,i,m.id)!=='unpaid'),m=>jDue(j,m));
    return `<div class="card" data-act="go" data-v="jamd" data-p="${j.id}"><div class="row"><b class="kufi">${esc(j.name)}</b><span class="badge">${jEnded(j)?'منتهية':`الدورة ${dg(i+1)} / ${dg(j.months)}`}</span></div>
      <div class="row muted" style="margin-top:4px"><span>${dg(j.members.length)} عضو · السهم ${nm(money(j.share))}</span><span>${jLabel(j,i)}</span></div>${barH(due?col/due*100:0)}
      <div class="row muted"><span>المُحصَّل</span><b class="strong">${cnt(col)} <span class="muted" style="font-weight:400">من ${nm(money(due))}</span></b></div></div>`}
  const n=sum(Array.from({length:j.months},(_,i)=>i),i=>jpPaid(j,i)?1:0);
  return `<div class="card" data-act="go" data-v="jamd" data-p="${j.id}"><div class="row"><b class="kufi">${esc(j.name)}</b><span class="badge em">أشارك</span></div>
    <div class="row muted" style="margin-top:4px"><span>قسطي ${nm(money(j.share))} · أستلم ${jLabel(j,j.recvIdx)}</span><span>${dg(n)} / ${dg(j.months)}</span></div>${barH(n/j.months*100,'var(--blue)')}
    <div class="row muted"><span>مُدّخر فيها</span><b class="strong">${cnt(n*j.share)}</b></div></div>`}
V.jam=()=>{
  let h=pageHead('الجمعيات',repBtn('jam')+`<button class="mini-btn" data-act="jamNew">＋ جمعية</button>`);
  const act=S.jams.filter(j=>!jEnded(j)),man=act.filter(j=>j.mode==='manage'),part=act.filter(j=>j.mode==='part');
  const vol=sum(man,j=>sum(j.members,m=>jDue(j,m))),mine=sum(part,j=>j.share)+sum(man,j=>sum(j.members.filter(m=>m.isMe),m=>jDue(j,m)));
  const covered=sum(S.debts.filter(d=>d.source&&d.source.kind==='jam'),debtRemain);
  const colNow=sum(man,j=>{const i=clamp(jIdxNow(j),0,j.months-1);return sum(j.members.filter(m=>jStatus(j,i,m.id)!=='unpaid'),m=>jDue(j,m))});
  h+=`<div class="hero"><div class="pattern"></div><small>الجمعيات التي أديرها · هذا الشهر</small><div class="big">${cnt(colNow)} <em>من ${nm(money(vol))}</em></div>${barH(vol?colNow/vol*100:0)}
    <div class="stats"><div class="stat"><small>نشطة</small><b>${cnt(act.length)}</b></div><div class="stat"><small>أقساطي شهرياً</small><b>${cnt(mine)}</b></div><div class="stat"><small>دفعتُ عن أعضاء</small><b>${cnt(covered)}</b></div></div></div>`;
  h+=`<div class="sec"><div class="seg">${[['manage','أديرها'],['part','أشارك فيها'],['ended','منتهية']].map(([k,l])=>`<button class="${JSEG===k?'on':''}" data-act="jseg" data-k="${k}">${l}</button>`).join('')}</div>`;
  const list=JSEG==='ended'?S.jams.filter(jEnded):S.jams.filter(j=>!jEnded(j)&&j.mode===JSEG);
  h+=(list.map(jamRow).join('')||empty(JSEG==='ended'?'لا توجد جمعيات منتهية':JSEG==='manage'?'أنشئ جمعية تديرها: الأعضاء والأسهم وجدول الاستلام والدفعات الشهرية':'سجّل جمعية تشارك فيها ليُحسب قسطك الشهري ادخاراً','jamNew','جمعية جديدة'))+'</div>';
  if(man.length)h+=sec('نسبة التحصيل هذا الشهر','',`<div class="card">${barChart(man.map(j=>{const i=clamp(jIdxNow(j),0,j.months-1),due=sum(j.members,m=>jDue(j,m));return {l:j.name.slice(0,10),v:[due,sum(j.members.filter(m=>jStatus(j,i,m.id)!=='unpaid'),m=>jDue(j,m))]}}),[{name:'المطلوب',color:'var(--surface2)'},{name:'المُحصَّل',color:'var(--gold)'}])}</div>`);
  return h};
ACT.jseg=d=>{JSEG=d.k;render(false)};
V.jamd=id=>{const j=jamById(id);if(!j)return V.jam();return j.mode==='manage'?jamManage(j):jamPart(j)};
function jamManage(j){
  const now=clamp(jIdxNow(j),0,j.months-1);if(JIDX[j.id]==null)JIDX[j.id]=now;const i=clamp(JIDX[j.id],0,j.months-1);
  const due=sum(j.members,m=>jDue(j,m)),st=m=>jStatus(j,i,m.id);
  const col=sum(j.members.filter(m=>st(m)!=='unpaid'),m=>jDue(j,m)),late=j.members.filter(m=>st(m)==='unpaid'),cov=j.members.filter(m=>st(m)==='covered');
  const recvOf=mid=>j.turns.map((t,k)=>t.filter(x=>x.m===mid).map(x=>({k,amt:x.f*jPayout(j)}))).flat();
  let h=backTo('jam','الجمعيات')+pageHead(esc(j.name),repBtn('jam',j.id)+`<button class="mini-btn" data-act="jamEdit" data-id="${j.id}">تعديل</button>`);
  h+=`<div class="month"><button data-act="jmove" data-d="-1">›</button><span>${jLabel(j,i)} · الدورة ${dg(i+1)}${i===now?' (الحالية)':''}</span><button data-act="jmove" data-d="1">‹</button></div>`;
  h+=`<div class="hero"><div class="pattern"></div><small>بدأت ${jLabel(j,0)} · السهم ${nm(money(j.share))} شهرياً · يستلم ${nm(money(jPayout(j)))}</small>
    <div class="big">${cnt(col)} <em>من ${nm(money(due))}</em></div>${barH(due?col/due*100:0)}
    <div class="stats"><div class="stat"><small>دفعوا</small><b>${cnt(j.members.length-late.length-cov.length)}</b></div><div class="stat"><small>دفعتُ عنهم</small><b>${cnt(cov.length)}</b></div><div class="stat"><small>لم يدفعوا</small><b>${cnt(late.length)}</b></div></div></div>`;
  const t=j.turns[i]||[];
  h+=sec(`مستلم ${jLabel(j,i)}`,`<button class="badge ${j.delivered[i]?'em':''}" data-act="jdel" data-i="${i}">${j.delivered[i]?'سُلِّم ✓':'تسليم المبلغ'}</button>`,
    `<div class="card"><div class="recv">${t.map(x=>`<span>${esc(jMem(j,x.m).name)}${x.f<1?' · '+shareLbl(x.f):''} · <b class="num">${money(x.f*jPayout(j))}</b></span>`).join('')||'<span>لم يُحدد</span>'}</div>
      <div class="checks" style="margin-top:12px">${jChecks(j).map(([ok,tx])=>`<div class="${ok?'ok':'bad'}">${ok?'✓':'✗'} ${tx}</div>`).join('')}</div></div>`);
  if(cov.length){const ct=sum(cov,m=>jDue(j,m));
    h+=sec('دفعتُ عنهم ← أُضيفت للديون',`<span class="badge">${nm(money(ct))}</span>`,`<div class="card">${cov.map(m=>{const did=j.cover[i+'_'+m.id],d=debtById(did);
      return `<div class="row" style="padding:5px 0"><span>${esc(m.name)}</span><span>${d&&debtRemain(d)<=0?'<span class="badge em">سدّد</span> ':''}<b class="num in">+${money(jDue(j,m))}</b></span></div>`}).join('')}
      <p class="muted" style="font-size:12px;margin-top:6px">تظهر في الديون تحت «لي عند الناس»، وعند تسديدها تختار المحفظة التي استلمت فيها</p></div>`)}
  h+=sec(`الأعضاء · ${jLabel(j,i)}`,`<a class="link" data-act="memNew">＋ عضو</a>`,`<div class="card flat" style="padding:4px 14px">${j.members.map(m=>{
      const r=recvOf(m.id).map(x=>`${mShort(...jMonth(j,x.k))} (${compact(x.amt)})`).join(' + ')||'—',s=st(m);
      const cls={paid:'em',covered:'',unpaid:'red'}[s],lbl={paid:'دفع ✓',covered:'دفعتُ عنه ↩',unpaid:'لم يدفع'}[s];
      const paidN=sum(Array.from({length:Math.min(now+1,j.months)},(_,k)=>k),k=>jStatus(j,k,m.id)!=='unpaid'?1:0);
      return `<div class="mem"><i class="av sm">${esc(m.name[0])}</i><div class="info" data-act="memEdit" data-id="${m.id}"><b>${esc(m.name)}<span class="share">${shareLbl(m.shares)}</span>${m.isMe?'<span class="tag">أنا</span>':''}<span class="share" style="background:color-mix(in srgb,var(--gold) 15%,transparent);color:var(--gold);cursor:pointer" data-act="memPlace" data-id="${m.id}">📍 ترتيب</span></b>
        <small>القسط ${nm(money(jDue(j,m)))} · التزم ${nm(dg(paidN)+'/'+dg(Math.min(now+1,j.months)))} · يستلم: ${r}</small></div><button class="badge ${cls}" data-act="jst" data-mid="${m.id}">${lbl}</button></div>`}).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">أضف الأعضاء وعدد أسهم كل واحد</p>'}</div>
      <p class="muted" style="font-size:11px;margin-top:6px">اضغط الحالة للتبديل: لم يدفع ← دفع ← دفعتُ عنه (يُسجّل ديناً) · اضغط الاسم للتعديل</p>`);
  h+=sec('جدول الاستلام'+(j.drawAt?` <span class="badge">🎲 بالقرعة</span>`:''),`<span><a class="link" data-act="jdraw">🎲 قرعة</a> · <a class="link" data-act="jauto">تلقائي</a> · <a class="link" data-act="jswap">${JSWAP!=null?'إلغاء التبديل':'تبديل الترتيب'}</a></span>`,
    `${JSWAP!=null?`<p class="badge" style="margin-bottom:8px">${JSWAP==='on'?'اختر الدورة الأولى':'اختر الدورة الثانية للتبديل مع الدورة '+dg(+JSWAP+1)}</p>`:''}<div class="card flat" style="padding:4px 14px">${j.turns.map((tt,k)=>`<div class="turn ${j.delivered[k]?'done':''} ${k===now?'now':''} ${String(JSWAP)===String(k)?'sel':''}" data-act="jturn" data-i="${k}"><div class="no num">${dg(k+1)}</div>
      <div class="info"><b>${jLabel(j,k)}</b>${j.delivered[k]?'<small>سُلِّم</small>':k===now?'<small>الحالية</small>':''}<div class="recv">${tt.map(x=>`<span>${esc(jMem(j,x.m).name)}${x.f<1?' · '+shareLbl(x.f):''} · <b class="num">${compact(x.f*jPayout(j))}</b></span>`).join('')}</div></div></div>`).join('')}</div>`);
  const upto=Math.min(now,j.months-1);
  const ms=Array.from({length:upto+1},(_,k)=>k).slice(-8).map(k=>({l:mShort(...jMonth(j,k)),v:[due,sum(j.members.filter(m=>jStatus(j,k,m.id)!=='unpaid'),m=>jDue(j,m))]}));
  const comp=j.members.map(m=>({l:m.name,v:sum(Array.from({length:upto+1},(_,k)=>k),k=>jStatus(j,k,m.id)==='paid'?1:0)}));
  h+=sec('الإحصائيات','',`<div class="card"><div class="row" style="margin-bottom:8px"><b>التحصيل شهرياً</b></div>${barChart(ms,[{name:'المطلوب',color:'var(--surface2)'},{name:'المُحصَّل',color:'var(--gold)'}])}</div>
    <div class="kpis" style="margin-top:10px">${kpi('مجموع ما جُمع',cnt(sum(Array.from({length:upto+1},(_,k)=>k),k=>sum(j.members.filter(m=>jStatus(j,k,m.id)!=='unpaid'),m=>jDue(j,m)))))}${kpi('نسبة الالتزام',cnt(j.members.length?sum(comp,c=>c.v)/(j.members.length*(upto+1))*100:0,{suf:'%'}))}${kpi('سُلِّم للأعضاء',cnt(sum(Object.keys(j.delivered).filter(k=>j.delivered[k]),k=>jPayout(j))))}${kpi('متبقي دورات',cnt(Math.max(0,j.months-Object.keys(j.delivered).filter(k=>j.delivered[k]).length)))}</div>`);
  return h}
function jamPart(j){
  const now=jIdxNow(j),paidN=sum(Array.from({length:j.months},(_,i)=>i),i=>jpPaid(j,i)?1:0),rv=jpRecv(j);
  let h=backTo('jam','الجمعيات')+pageHead(esc(j.name),repBtn('jam',j.id)+`<button class="mini-btn" data-act="jamEdit" data-id="${j.id}">تعديل</button>`);
  h+=`<div class="hero"><div class="pattern"></div><small>قسطي ${nm(money(j.share))} شهرياً · ${dg(j.months)} شهر · بدأت ${jLabel(j,0)}</small><div class="big">${cnt(paidN*j.share)} <em>من ${nm(money(j.share*j.months))}</em></div>${barH(paidN/j.months*100)}
    <div class="stats"><div class="stat"><small>دفعت</small><b>${cnt(paidN)}</b></div><div class="stat"><small>أستلم</small><b style="font-size:12px">${jLabel(j,j.recvIdx)}</b></div><div class="stat"><small>مبلغ الاستلام</small><b>${cnt(j.recvAmount)}</b></div></div></div>`;
  h+=sec('الأشهر','<span class="muted" style="font-size:12px">اضغط الشهر لتسجيل الدفع</span>',`<div class="card"><div class="mgrid">${Array.from({length:j.months},(_,i)=>`<div class="mc ${jpPaid(j,i)?'on':''} ${i===j.recvIdx?'recv':''} ${i===now?'now':''}" data-act="jpPay" data-i="${i}">${mShort(...jMonth(j,i))}<br>${jpPaid(j,i)?'✓':i===j.recvIdx?'🎁':'·'}</div>`).join('')}</div>
    <div class="legend"><span><i class="dot" style="background:var(--em)"></i>مدفوع</span><span><i class="dot" style="background:var(--gold)"></i>شهر استلامي</span></div>
    <button class="btn ${rv?'ghost':'gold'}" style="margin-top:14px" data-act="jpRecv">${rv?'استلمتُ المبلغ ✓ (اضغط للإلغاء)':'🎁 تسجيل استلام المبلغ'}</button></div>`);
  h+=`<p class="note">${j.settled?'استلمت المبلغ: أقساطك اللاحقة سداد لما استلمته ولا تُحسب ادخاراً':'الأقساط تُحسب ادخاراً في شهرها، وعند الاستلام تختار استقطاع ما دفعته من الادخار'}</p>`;
  return h}
ACT.jmove=d=>{const j=jamById(PARAM);JIDX[j.id]=clamp((JIDX[j.id]??0)+(+d.d),0,j.months-1);render(false)};
ACT.jst=d=>{const j=jamById(PARAM),i=clamp(JIDX[j.id],0,j.months-1),mid=d.mid,mem=jMem(j,mid),st=jStatus(j,i,mid);
  const next={unpaid:'paid',paid:'covered',covered:'unpaid'}[st];
  const set=v=>{j.pay[i]=j.pay[i]||{};if(v==='unpaid')delete j.pay[i][mid];else j.pay[i][mid]=v};
  if(st==='paid'&&mem.isMe)S.tx=S.tx.filter(t=>!refIs(t,'jamme',{id:j.id,idx:i,mid}));
  if(st==='covered'){const key=i+'_'+mid,did=j.cover[key],dbt=debtById(did);
    if(dbt){if(debtPaid(dbt)>0&&!confirm('هذا الدين عليه تسديدات. حذفه سيحذف تسديداته أيضاً. متابعة؟'))return;removeDebt(did)}delete j.cover[key]}
  if(next==='paid'&&mem.isMe)return pickWallet('من أي محفظة دفعت قسطك؟',jDue(j,mem),(wid,date)=>{set('paid');
    addTx({type:'save',amount:fromIQD(jDue(j,mem),wById(wid).currency),walletId:wid,date,note:`قسطي في ${j.name} · ${jLabel(j,i)}`,ref:{kind:'jamme',id:j.id,idx:i,mid}});save();render(false);toast('سُجّل قسطك كادخار ✓')});
  if(next==='covered'){if(mem.isMe){set('unpaid');save();render(false);return}
    return pickWallet(`من أي محفظة دفعت عن ${mem.name}؟`,jDue(j,mem),(wid,date)=>{set('covered');
      const dbt={id:uid(),dir:'lent',person:mem.name,title:`قسط ${j.name} · ${jLabel(j,i)}`,amount:jDue(j,mem),date,due:'',inst:null,note:'دفعتُه عنه في الجمعية',source:{kind:'jam',id:j.id,idx:i,mid}};
      S.debts.push(dbt);addTx({type:'lend',amount:fromIQD(dbt.amount,wById(wid).currency),walletId:wid,date,note:`دفعتُ عن ${mem.name} · ${j.name}`,ref:{kind:'debt',id:dbt.id,open:true}});
      j.cover[i+'_'+mid]=dbt.id;save();render(false);toast('أُضيف ديناً لك عند '+mem.name+' ✓')})}
  set(next);save();render(false)};
ACT.jdel=d=>{const j=jamById(PARAM),i=+d.i,t=j.turns[i]||[];
  if(j.delivered[i]){if(!confirm('إلغاء تسجيل التسليم؟'))return;delete j.delivered[i];S.tx=S.tx.filter(x=>!refIs(x,'jamrecv',{id:j.id,idx:i}));save();render(false);return}
  const me=t.find(x=>jMem(j,x.m).isMe);
  if(me)return pickWallet('استلمتَ نصيبك — إلى أي محفظة؟',me.f*jPayout(j),(wid,date)=>{j.delivered[i]=true;
    addTx({type:'unsave',amount:fromIQD(me.f*jPayout(j),wById(wid).currency),walletId:wid,date,note:`استلامي من ${j.name}`,ref:{kind:'jamrecv',id:j.id,idx:i}});save();render(false);toast('سُجّل الاستلام ✓')});
  j.delivered[i]=true;save();render(false);toast('سُجّل التسليم ✓')};
ACT.jauto=()=>{const j=jamById(PARAM);if(Object.keys(j.delivered).some(k=>j.delivered[k])&&!confirm('هناك دورات مُسلَّمة. إعادة التوزيع ستغيّر ترتيب المستلمين. متابعة؟'))return;jAuto(j);save();render(false);toast('وُزّع الاستلام حسب ترتيب الأعضاء وأسهمهم')};
ACT.jswap=()=>{JSWAP=JSWAP!=null?null:'on';render(false)};
ACT.jturn=d=>{const j=jamById(PARAM),k=+d.i;
  if(JSWAP!=null){if(JSWAP==='on'){JSWAP=k;render(false);return}const a=+JSWAP;if(a!==k){[j.turns[a],j.turns[k]]=[j.turns[k],j.turns[a]];save();toast(`بُدّلت الدورة ${dg(a+1)} مع ${dg(k+1)}`)}JSWAP=null;render(false);return}
  JIDX[j.id]=k;render(false);window.scrollTo({top:0,behavior:'smooth'})};
function memForm(m){const j=jamById(PARAM),isNew=!m;m=m||{name:'',shares:1,isMe:false};
  form({title:isNew?'عضو جديد':'تعديل '+m.name,fields:[{k:'name',label:'الاسم',req:true,focus:isNew},
    {k:'shares',label:'عدد الأسهم',type:'chips',options:[[0.5,'نصف سهم'],[1,'سهم'],[1.5,'سهم ونصف'],[2,'سهمان'],[2.5,'2.5'],[3,'3 أسهم']],hint:`السهم = ${money(j.share)} شهرياً — يستلم ${money(jPayout(j))}`},
    {k:'custom',label:'أو عدد أسهم آخر',type:'number',ph:'مثلاً 0.25'},{k:'isMe',label:'هذا أنا (قسطي يُحسب ادخاراً من محفظتي)',type:'check'}],values:{...m,shares:m.shares},
    onSave:v=>{const sh=+v.custom||+v.shares||1,o={name:v.name,shares:sh,isMe:v.isMe};let mm=m;
      if(isNew){mm={id:uid(),...o};j.members.push(mm)}else Object.assign(m,o);save();render(false);setTimeout(()=>placeMember(j,mm),80)},
    danger:isNew?null:{label:'حذف العضو',onClick:()=>{if(!confirm('حذف '+m.name+' من الجمعية؟'))return;j.members=j.members.filter(x=>x.id!==m.id);
      j.turns=j.turns.map(t=>t.filter(x=>x.m!==m.id));if(!Object.keys(j.delivered).some(k=>j.delivered[k]))jAuto(j);save();closeSheet();render(false)}}})}
ACT.memNew=()=>memForm();
ACT.memEdit=d=>memForm(jMem(jamById(PARAM),d.id));
ACT.jpPay=d=>{const j=jamById(PARAM),i=+d.i,ex=jpPaid(j,i);
  if(ex){if(confirm('إلغاء دفع '+jLabel(j,i)+'؟')){removeTx(ex.id);save();render(false)}return}
  pickWallet(`قسط ${jLabel(j,i)}`,j.share,(wid,date)=>{addTx({type:'save',amount:fromIQD(j.share,wById(wid).currency),walletId:wid,date,note:`قسط ${j.name} · ${jLabel(j,i)}`,ref:{kind:'jamp',id:j.id,idx:i}});save();render(false);toast('سُجّل القسط كادخار ✓')},j.walletId)};
ACT.jpRecv=()=>{const j=jamById(PARAM),ex=jpRecv(j);
  if(ex){if(confirm('إلغاء تسجيل الاستلام؟')){removeTx(ex.id);save();render(false)}return}
  pickWallet('استلام مبلغ الجمعية',j.recvAmount,(wid,date)=>{addTx({type:'unsave',amount:fromIQD(j.recvAmount,wById(wid).currency),walletId:wid,date,note:`استلامي من ${j.name}`,ref:{kind:'jampr',id:j.id}});save();render(false);toast('سُجّل الاستلام ✓')},j.walletId)};
function jamForm(j){const isNew=!j;
  j=j||{mode:JSEG==='part'?'part':'manage',name:'',share:500000,months:12,startY:+NOWK().slice(0,4),startM:+NOWK().slice(5),recvIdx:0,recvAmount:'',walletId:lastWallet()};
  form({title:isNew?'جمعية جديدة':'تعديل الجمعية',fields:[
    isNew?{k:'mode',label:'نوعها',type:'chips',options:[['manage','أديرها (أنا المسؤول)'],['part','أشارك فيها']]}:null,
    {k:'name',label:'اسم الجمعية',req:true,focus:isNew},
    {k:'share',label:'قيمة السهم الشهري',type:'amount',req:true,hint:'في «أشارك فيها» = قسطك الشهري'},
    {k:'months',label:'عدد الأشهر',type:'int',req:true},
    {k:'start',label:'شهر البداية',type:'month'},
    {k:'recvTurn',label:'رقم شهر استلامي',type:'int',hide:j.mode!=='part',ph:'مثلاً 7'},
    {k:'recvAmount',label:'مبلغ الاستلام',type:'number',hide:j.mode!=='part',hint:'اتركه فارغاً = القسط × عدد الأشهر'},
    S.wallets.length?{k:'walletId',label:'أدفع عادة من',type:'select',options:walletOpts(),hide:j.mode!=='part'}:null],
    values:{...j,start:mkey(j.startY,j.startM),recvTurn:(j.recvIdx||0)+1},
    onInput:v=>{const p=(isNew?v.mode:j.mode)==='part';showF('recvTurn',p);showF('recvAmount',p);showF('walletId',p)},
    onSave:v=>{const [sy,sm]=(v.start||NOWK()).split('-').map(Number),months=clamp(Math.round(v.months),1,120),mode=isNew?v.mode:j.mode;
      const o={name:v.name,share:v.share,months,startY:sy,startM:sm};
      if(mode==='part')Object.assign(o,{recvIdx:clamp((+v.recvTurn||1)-1,0,months-1),recvAmount:+v.recvAmount||v.share*months,walletId:v.walletId||lastWallet()});
      if(isNew){const n={id:uid(),mode,...o,note:''};if(mode==='manage'){Object.assign(n,{members:[],turns:[],pay:{},delivered:{},cover:{}});padTurns(n)}S.jams.push(n);save();go('jamd',n.id);toast('أُنشئت الجمعية — أضف الأعضاء ✓')}
      else{Object.assign(j,o);if(j.mode==='manage'){padTurns(j)}save();render(false);toast('تم الحفظ ✓')}},
    danger:isNew?null:{label:'حذف الجمعية',onClick:()=>{if(!confirm('حذف الجمعية وكل سجلاتها؟ (الديون المرتبطة تبقى)'))return;
      S.jams=S.jams.filter(x=>x.id!==j.id);S.tx=S.tx.filter(t=>!(t.ref&&['jamme','jamrecv','jamp','jampr'].includes(t.ref.kind)&&t.ref.id===j.id));save();closeSheet();go('jam',null,true)}}})}
ACT.jamNew=()=>jamForm();
ACT.jamEdit=d=>jamForm(jamById(d.id));

/* =====================================================================
   DEBTS
   ===================================================================== */
const debtPaid=d=>sumTx(t=>refIs(t,'debt',{id:d.id,pay:true}));
const debtRemain=d=>Math.max(0,d.amount-debtPaid(d));
const instPaidCount=d=>d.inst?Math.min(d.inst.count,Math.floor(debtPaid(d)/d.inst.each+1e-6)):0;
const instNext=d=>{if(!d.inst)return null;const n=instPaidCount(d);if(n>=d.inst.count)return null;const s=parseD(d.inst.start);const [y,m]=addM(s.getFullYear(),s.getMonth()+1,n);return `${mkey(y,m)}-${pad(Math.min(s.getDate(),28))}`};
function debtDue(d){return d.inst?instNext(d):d.due}
function debtState(d){if(debtRemain(d)<=0)return ['مسدد','em'];const du=debtDue(d);if(du&&du<TODAY())return ['متأخر','red'];if(du)return ['يستحق '+dLabel(du),''];return ['مفتوح','gray']}
function removeDebt(id){S.debts=S.debts.filter(d=>d.id!==id);S.tx=S.tx.filter(t=>!refIs(t,'debt',{id}))}
let DSEG='lent';
V.debts=()=>{
  const lent=S.debts.filter(d=>d.dir==='lent'),bor=S.debts.filter(d=>d.dir==='borrowed');
  const L=sum(lent,debtRemain),B=sum(bor,debtRemain),late=S.debts.filter(d=>debtRemain(d)>0&&debtDue(d)&&debtDue(d)<TODAY());
  let h=pageHead('الديون والأقساط',repBtn('debts')+`<button class="mini-btn" data-act="debtNew">＋ دين</button>`);
  const instM=sum(S.debts.filter(d=>d.inst&&debtRemain(d)>0),d=>Math.min(d.inst.each,debtRemain(d)));
  h+=`<div class="hero"><div class="pattern"></div><small>لي عند الناس</small><div class="big">${cnt(L)} <em>د.ع</em></div>
    <div class="stats"><div class="stat"><small>عليّ للناس</small><b>${cnt(B)}</b></div><div class="stat"><small>أقساط شهرية</small><b>${cnt(instM)}</b></div><div class="stat"><small>متأخرة</small><b>${cnt(late.length)}</b></div></div></div>
    <p class="muted" style="font-size:11px;margin-top:8px">ما عليك يُعرض منفصلاً ولا يُطرح من أموالك؛ تسدّده من أي محفظة تختارها عند الدفع.</p>`;
  h+=`<div class="sec"><div class="seg">${[['lent','لي'],['borrowed','عليّ'],['inst','أقساط'],['people','الأشخاص'],['done','مسددة']].map(([k,l])=>`<button class="${DSEG===k?'on':''}" data-act="dseg" data-k="${k}">${l}</button>`).join('')}</div>`;
  if(DSEG==='people'){const ppl={};S.debts.forEach(d=>{const p=ppl[d.person]=ppl[d.person]||{l:0,b:0,n:0};p.n++;if(d.dir==='lent')p.l+=debtRemain(d);else p.b+=debtRemain(d)});
    const ks=Object.keys(ppl).sort((a,b)=>Math.abs(ppl[b].l-ppl[b].b)-Math.abs(ppl[a].l-ppl[a].b));
    ks.sort((a,b)=>((trustOf(b)||{score:-1}).score)-((trustOf(a)||{score:-1}).score));
    h+=ks.length?`<p class="muted" style="font-size:12px;margin-bottom:8px">نسبة الأمان تُحسب من سجل سداد كل شخص لما أقرضته — اضغط الشخص للتفاصيل</p><div class="card flat" style="padding:4px 14px">${ks.map(k=>{const p=ppl[k],net=p.l-p.b,tr=trustOf(k);return `<div class="li" data-act="${tr?'trust':'report'}" data-s="debts" data-person="${esc(k)}"><i class="av sm">${esc(k[0])}</i><div class="info"><b>${esc(k)} ${tr?`<span class="badge ${tr.cls}">🛡 ${nm(dg(tr.score))}٪ · ${tr.label}</span>`:''}</b><small>${dg(p.n)} دين${tr?` · سدد بالوقت ${dg(tr.onTime)} من ${dg(tr.n)}`:' · اضغط لكشف الحساب'}</small></div><span class="v ${net>0?'in':net<0?'out':'muted'}"><small style="display:block;font-size:10px;font-weight:600">${net>0?'لي عنده':net<0?'له عليّ':'مسدد'}</small><span class="num">${money(Math.abs(net))}</span></span></div>`}).join('')}</div>`:empty('لا توجد ديون بعد','debtNew','دين جديد');
  }else{
    const f={lent:d=>d.dir==='lent'&&!d.inst&&debtRemain(d)>0,borrowed:d=>d.dir==='borrowed'&&!d.inst&&debtRemain(d)>0,inst:d=>d.inst&&debtRemain(d)>0,done:d=>debtRemain(d)<=0}[DSEG];
    const list=S.debts.filter(f).sort((a,b)=>(debtDue(a)||'9')<(debtDue(b)||'9')?-1:1);
    h+=list.map(d=>{const p=debtPaid(d),[sl,sc]=debtState(d);
      return `<div class="card" data-act="debtOpen" data-id="${d.id}"><div class="row"><span><b>${esc(d.person)}</b> <span class="muted" style="font-size:12px">· ${esc(d.title||'')}</span></span><span class="badge ${sc}">${sl}</span></div>
        ${barH(d.amount?p/d.amount*100:0,d.dir==='lent'?'var(--em)':'linear-gradient(90deg,var(--gold2),var(--gold1))')}
        <div class="row muted"><span>${d.inst?`قسط ${dg(instPaidCount(d))} من ${dg(d.inst.count)} · ${nm(money(d.inst.each))}`:`سُدّد ${nm(money(p))} من ${nm(money(d.amount))}`}</span><b class="${d.dir==='lent'?'in':'out'}">${cnt(debtRemain(d))}</b></div>
        ${d.source&&d.source.kind==='jam'?'<small class="muted">🔗 من الجمعية</small>':''}</div>`}).join('')||empty(DSEG==='done'?'لا توجد ديون مسددة بعد':'لا توجد ديون هنا','debtNew','دين جديد');
  }
  h+='</div>';
  if(S.debts.length){const byP={};S.debts.filter(d=>debtRemain(d)>0).forEach(d=>byP[d.person]=(byP[d.person]||0)+debtRemain(d));
    h+=sec('الإحصائيات','',`<div class="card"><div class="row" style="margin-bottom:10px"><b>المتبقي حسب الشخص</b></div>${donut(Object.keys(byP).map(k=>({l:k,v:byP[k]})),{center:'المتبقي'})}</div>
      <div class="kpis" style="margin-top:10px">${kpi('مجموع ما أقرضته',cnt(sum(lent,d=>d.amount)))}${kpi('حصّلت منه',`<span class="in">${cnt(sum(lent,debtPaid))}</span>`)}${kpi('مجموع ما استدنته',cnt(sum(bor,d=>d.amount)))}${kpi('سددت منه',`<span class="out">${cnt(sum(bor,debtPaid))}</span>`)}</div>`)}
  return h};
ACT.dseg=d=>{DSEG=d.k;render(false)};
ACT.debtOpen=d=>{const x=debtById(d.id);if(!x)return;const pays=S.tx.filter(t=>refIs(t,'debt',{id:x.id,pay:true})).sort((a,b)=>a.date<b.date?1:-1),[sl,sc]=debtState(x);
  openSheet(`${sheetHead(esc(x.person))}<p class="muted" style="font-size:13px;margin-top:4px">${esc(x.title||'')} · ${x.dir==='lent'?'لي عنده':'عليّ له'} <span class="badge ${sc}">${sl}</span></p>
    <div class="kv"><div><small>المبلغ</small><b class="num">${money(x.amount)}</b></div><div><small>المتبقي</small><b class="num ${x.dir==='lent'?'in':'out'}">${money(debtRemain(x))}</b></div>
    <div><small>التاريخ</small><b>${dLabelY(x.date)}</b></div><div><small>${x.inst?'القسط القادم':'الاستحقاق'}</small><b>${debtDue(x)?dLabelY(debtDue(x)):'—'}</b></div>
    ${x.inst?`<div><small>الأقساط</small><b class="num">${dg(instPaidCount(x))} / ${dg(x.inst.count)}</b></div><div><small>القسط</small><b class="num">${money(x.inst.each)}</b></div>`:''}</div>
    ${x.note?`<p class="muted" style="font-size:12px;margin-top:10px">📝 ${esc(x.note)}</p>`:''}
    ${x.dir==='lent'&&trustOf(x.person)?(()=>{const tr=trustOf(x.person);return `<div class="row" style="margin-top:12px;cursor:pointer" data-act="trust" data-person="${esc(x.person)}"><span>🛡 نسبة الأمان لـ ${esc(x.person)}</span><span class="badge ${tr.cls}">${nm(dg(tr.score))}٪ · ${tr.label} ‹</span></div>`})():''}
    <div class="sec" style="margin-top:16px"><div class="sec-h"><h2>التسديدات</h2></div>${pays.map(t=>`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${dLabelY(t.date)} · ${esc((wById(t.walletId)||{}).name||'')}</span><span><b class="num">${money(t.amount,curOf(t))}</b> <button class="badge red" data-act="debtPayDel" data-id="${t.id}" data-d="${x.id}">✕</button></span></div>`).join('')||'<p class="muted" style="font-size:13px">لا توجد تسديدات بعد</p>'}</div>
    <div class="btns">${debtRemain(x)>0?`<button class="btn gold" data-act="debtPay" data-id="${x.id}">${x.dir==='lent'?'تسجيل تحصيل':'تسجيل تسديد'}</button>`:'<span></span>'}<button class="btn ghost" data-act="debtEdit" data-id="${x.id}">تعديل</button></div>
    <div class="btns"><button class="btn ghost" data-act="report" data-s="debts" data-person="${esc(x.person)}">📄 كشف حساب ${esc(x.person)}</button><button class="btn danger" data-act="debtDel" data-id="${x.id}">حذف</button></div>`)};
ACT.debtPay=d=>{const x=debtById(d.id),rem=debtRemain(x);
  form({title:(x.dir==='lent'?'تحصيل من ':'تسديد إلى ')+x.person,fields:[{k:'amount',label:'المبلغ',type:'amount',req:true,focus:true},{k:'walletId',label:x.dir==='lent'?'استلمته في':'دفعته من',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{amount:x.inst?Math.min(x.inst.each,rem):rem,walletId:lastWallet()},submit:'تسجيل',
    onSave:v=>{const w=wById(v.walletId);addTx({type:x.dir==='lent'?'collect':'repay',amount:v.amount,walletId:v.walletId,date:v.date,note:(x.dir==='lent'?'تحصيل من ':'تسديد إلى ')+x.person,ref:{kind:'debt',id:x.id,pay:true}});
      save();render(false);toast(debtRemain(x)<=0?'سُدّد الدين بالكامل 🎉':'سُجّل ✓')}})};
ACT.debtPayDel=d=>{if(confirm('حذف هذا التسديد؟')){removeTx(d.id);save();render(false);ACT.debtOpen({id:d.d})}};
ACT.debtDel=d=>{const x=debtById(d.id);if(!confirm('حذف الدين وكل تسديداته؟'))return;
  if(x.source&&x.source.kind==='jam'){const j=jamById(x.source.id);if(j){if(j.pay[x.source.idx])delete j.pay[x.source.idx][x.source.mid];delete j.cover[x.source.idx+'_'+x.source.mid]}}
  removeDebt(x.id);save();closeSheet();render(false)};
function debtForm(x){const isNew=!x;x=x||{dir:'lent',person:'',title:'',amount:'',date:TODAY(),due:'',inst:null,note:''};
  const persons=[...new Set(S.debts.map(d=>d.person).concat(S.people.map(p=>p.name)))];
  const kind=x.inst?'inst':x.dir;
  form({title:isNew?'دين جديد':'تعديل الدين',fields:[
    {k:'kind',label:'النوع',type:'chips',options:[['lent','لي عند شخص'],['borrowed','عليّ لشخص'],['inst','شراء بالأقساط']]},
    {k:'person',label:'الشخص / الجهة',type:'list',options:persons,req:true},
    {k:'title',label:'الوصف',ph:'سلفة، ثلاجة، قرض...'},
    {k:'amount',label:'المبلغ الكلي',type:'amount',req:true},
    isNew&&S.wallets.length?{k:'walletId',label:'حركة المال الآن',type:'select',options:[['','بدون (لا يؤثر على المحافظ)'],...walletOpts()],hint:'لي: من أي محفظة أعطيته؟ · عليّ: إلى أي محفظة استلمت؟'}:null,
    {k:'date',label:'التاريخ',type:'date'},{k:'due',label:'تاريخ الاستحقاق (اختياري)',type:'date',hide:kind==='inst'},
    {k:'count',label:'عدد الأقساط',type:'int',hide:kind!=='inst'},{k:'each',label:'مبلغ القسط',type:'number',hide:kind!=='inst',hint:'فارغ = المبلغ ÷ عدد الأقساط'},
    {k:'start',label:'تاريخ أول قسط',type:'date',hide:kind!=='inst'},{k:'doubtful',label:'مشكوك في تحصيله (لا يدخل في الزكاة)',type:'check',hide:kind!=='lent'},{k:'note',label:'ملاحظة',type:'textarea'}],
    values:{...x,kind,walletId:'',count:x.inst?x.inst.count:12,each:x.inst?x.inst.each:'',start:x.inst?x.inst.start:TODAY(),due:x.due||''},
    onInput:v=>{const i=v.kind==='inst';showF('due',!i);showF('count',i);showF('each',i);showF('start',i);showF('walletId',!i);showF('doubtful',v.kind==='lent')},
    onSave:v=>{const i=v.kind==='inst',count=clamp(Math.round(+v.count||1),1,360);
      const o={dir:i?'borrowed':v.kind,person:v.person,title:v.title,amount:v.amount,date:v.date||TODAY(),due:i?'':(v.due||''),note:v.note,doubtful:v.kind==='lent'&&v.doubtful,
        inst:i?{count,each:+v.each||Math.round(v.amount/count),start:v.start||TODAY()}:null};
      if(isNew){const d={id:uid(),source:null,...o};S.debts.push(d);
        if(!i&&v.walletId){const w=wById(v.walletId);addTx({type:d.dir==='lent'?'lend':'borrow',amount:fromIQD(d.amount,w.currency),walletId:w.id,date:d.date,note:(d.dir==='lent'?'إقراض ':'استدانة من ')+d.person,ref:{kind:'debt',id:d.id,open:true}})}
        DSEG=i?'inst':d.dir}else Object.assign(x,o);
      save();render(false);toast('تم الحفظ ✓')}})}
ACT.debtNew=()=>debtForm();
ACT.debtEdit=d=>debtForm(debtById(d.id));

/* =====================================================================
   PROPERTIES (live building)
   ===================================================================== */
const UTYPES={shop:['🏪','محل'],apt:['🏠','شقة'],house:['🏡','بيت'],office:['🏢','مكتب'],store:['📦','مخزن'],land:['🌳','أرض']};
const ST_L={paid:'مستلم',late:'متأخر',pending:'لم يحن',vacant:'شاغر',setup:'أكمل البيانات'};
const PKINDS=[['building','🏢 عمارة'],['mall','🏬 مجمع تجاري'],['house','🏡 بيت'],['apt','🏠 شقة'],['shop','🏪 محل'],['land','🌳 أرض'],['other','📍 أخرى']];
const rentTx=(u,mk)=>S.tx.find(t=>refIs(t,'rent',{uid:u.id,month:mk}));
function unitStatus(u,y,m){if(u.vacant)return 'vacant';if(!(+u.rent>0))return 'setup';const mk=mkey(y,m);if(rentTx(u,mk))return 'paid';
  const nk=NOWK();if(mk<nk)return 'late';if(mk>nk)return 'pending';return (+TODAY().slice(8))>(+u.dueDay||1)?'late':'pending'}
const propExpected=p=>sum(p.units.filter(u=>!u.vacant),u=>toIQD(u.rent,u.currency));
const propCollected=(p,mk)=>sumTx(t=>refIs(t,'rent',{pid:p.id,month:mk}));
V.prop=()=>{
  const [y,m]=VM,mk=mkey(y,m),all=S.props.flatMap(p=>p.units);
  const exp=sum(S.props,propExpected),col=sum(S.props,p=>propCollected(p,mk)),cnts={paid:0,late:0,pending:0,vacant:0,setup:0};
  all.forEach(u=>cnts[unitStatus(u,y,m)]++);
  let h=pageHead('العقارات',repBtn('prop')+`<button class="mini-btn" data-act="propNew">＋ عقار</button>`)+monthBar();
  h+=`<div class="hero"><div class="pattern"></div><small>إيجارات ${mLabel(y,m)} · ${dg(S.props.length)} عقار · ${dg(all.length)} وحدة</small><div class="big">${cnt(col)} <em>من ${nm(money(exp))}</em></div>${barH(exp?col/exp*100:0)}
    <div class="stats"><div class="stat"><small>مُستلم</small><b>${cnt(cnts.paid)}</b></div><div class="stat"><small>متأخر</small><b>${cnt(cnts.late)}</b></div><div class="stat"><small>شاغر</small><b>${cnt(cnts.vacant)}</b></div></div></div>`;
  if(!S.props.length)return h+'<div class="sec">'+empty('أضف عقارك: اكتب عدد المحلات والشقق وسيُبنى لك تلقائياً لتتابع الإيجارات وحدة وحدة','propNew','إضافة عقار')+'</div>';
  const soon=all.filter(u=>u.contractEnd&&!u.vacant&&u.contractEnd<=ymd(new Date(Date.now()+45*864e5)));
  if(soon.length)h+=`<div class="sec"><div class="card flat" style="border-color:color-mix(in srgb,var(--warn) 50%,transparent)"><b style="font-size:13px">⏰ عقود تنتهي قريباً</b>${soon.map(u=>{const p=S.props.find(pp=>pp.units.includes(u));return `<div class="row" style="margin-top:6px"><span>${esc(u.label)} · ${esc(p.name)}${u.tenant?' · '+esc(u.tenant):''}</span><span class="badge ${u.contractEnd<TODAY()?'red':''}">${dLabelY(u.contractEnd)}</span></div>`}).join('')}</div></div>`;
  h+=S.props.map(p=>{const c={paid:0,late:0,pending:0,vacant:0,setup:0};p.units.forEach(u=>c[unitStatus(u,y,m)]++);const pe=propExpected(p),pc=propCollected(p,mk);
    const types=Object.keys(UTYPES).map(k=>[k,p.units.filter(u=>u.type===k).length]).filter(x=>x[1]).map(([k,n])=>dg(n)+' '+UTYPES[k][1]).join(' · ');
    return `<div class="sec"><div class="sec-h"><h2>${esc(p.name)}</h2><span class="ph-btns"><button class="mini-btn" data-act="report" data-s="prop" data-id="${p.id}">📄</button><button class="mini-btn" data-act="propEdit" data-id="${p.id}">تعديل</button></span></div>
      <div class="card flat">${p.details?`<p class="muted" style="font-size:12px;margin-bottom:8px">${esc(p.details)}</p>`:''}<div class="row muted"><span>${(PKINDS.find(k=>k[0]===p.kind)||['',''])[1]}${p.kind?' · ':''}${types||'بدون وحدات'}${p.addr?' · '+esc(p.addr):''}</span><b class="strong">${nm(money(pc))} / ${nm(money(pe))}</b></div>${barH(pe?pc/pe*100:0)}
      <div class="bld">${p.units.map((u,i)=>{const s=unitStatus(u,y,m);return `<button class="u ${s} pop" style="animation-delay:${i*35}ms" data-act="unit" data-pid="${p.id}" data-uid="${u.id}"><span>${(UTYPES[u.type]||UTYPES.shop)[0]}</span>${esc(u.label)}<small style="font-weight:600;font-size:9.5px">${ST_L[s]}</small></button>`}).join('')}
      <button class="u addu pop" style="animation-delay:${p.units.length*35}ms" data-act="unitNew" data-pid="${p.id}"><span>＋</span>وحدة</button></div>
      <div class="legend"><span><i class="dot" style="background:var(--em)"></i>مستلم ${dg(c.paid)}</span><span><i class="dot" style="background:var(--expense)"></i>متأخر ${dg(c.late)}</span><span><i class="dot" style="background:var(--gold)"></i>لم يحن ${dg(c.pending)}</span><span><i class="dot" style="background:var(--muted)"></i>شاغر ${dg(c.vacant)}</span>${c.setup?`<span><i class="dot" style="background:var(--blue)"></i>أكمل البيانات ${dg(c.setup)}</span>`:''}</div>${c.setup?`<p class="muted" style="font-size:11px;margin-top:8px">اضغط أي وحدة لإدخال إيجارها ومستأجرها وتفاصيلها</p>`:''}</div></div>`}).join('');
  const ms=lastMonths(y,m,6).map(([yy,mm])=>({l:mShort(yy,mm),v:[exp,sum(S.props,p=>propCollected(p,mkey(yy,mm)))]}));
  const occ=all.length?(all.length-cnts.vacant)/all.length*100:0;
  h+=sec('الإحصائيات','',`<div class="card"><div class="row" style="margin-bottom:8px"><b>المتوقع مقابل المُستلم</b></div>${barChart(ms,[{name:'المتوقع',color:'var(--surface2)'},{name:'المُستلم',color:'var(--gold)'}])}</div>
    <div class="kpis" style="margin-top:10px">${kpi('نسبة الإشغال',cnt(occ,{suf:'%'}))}${kpi('نسبة التحصيل',cnt(exp?col/exp*100:0,{suf:'%'}))}${kpi('دخل الإيجار السنوي المتوقع',cnt(exp*12))}${kpi('المُستلم هذه السنة',cnt(sumTx(t=>refIs(t,'rent')&&t.date.slice(0,4)===String(y))))}</div>
    ${S.props.length>1?`<div class="card" style="margin-top:10px"><div class="row" style="margin-bottom:10px"><b>حصة كل عقار</b></div>${donut(S.props.map(p=>({l:p.name,v:propExpected(p)})),{center:'شهرياً'})}</div>`:''}`);
  return h};
ACT.unit=d=>{const p=propById(d.pid),u=p.units.find(x=>x.id===d.uid);if(unitStatus(u,...VM)==='setup')return unitForm(p,u);const [y,m]=VM,s=unitStatus(u,y,m),mk=mkey(y,m),rt=rentTx(u,mk);
  const hist=S.tx.filter(t=>refIs(t,'rent',{uid:u.id})).sort((a,b)=>a.ref.month<b.ref.month?1:-1).slice(0,12);
  openSheet(`${sheetHead(`${(UTYPES[u.type]||UTYPES.shop)[0]} ${esc(u.label)} · ${esc(p.name)}`)}
    <div class="row" style="margin-top:8px"><span class="muted">${mLabel(y,m)}</span><span class="badge ${{paid:'em',late:'red',pending:'',vacant:'gray'}[s]}">${ST_L[s]}</span></div>
    <div class="kv"><div><small>المستأجر</small><b>${esc(u.tenant||'—')}</b></div><div><small>الإيجار الشهري</small><b class="num">${money(u.rent,u.currency)}</b></div>
    <div><small>يوم الاستحقاق</small><b>${dg(u.dueDay||1)} من كل شهر</b></div><div><small>نهاية العقد</small><b>${u.contractEnd?dLabelY(u.contractEnd):'—'}</b></div>
    ${u.phone?`<div><small>الهاتف</small><b class="num">${esc(u.phone)}</b></div>`:''}${u.deposit?`<div><small>التأمين</small><b class="num">${money(u.deposit)}</b></div>`:''}</div>
    ${u.note?`<p class="muted" style="font-size:12px;margin-top:10px">📝 ${esc(u.note)}</p>`:''}
    <div class="btns">${u.vacant?`<button class="btn gold" data-act="unitEdit" data-pid="${p.id}" data-uid="${u.id}">تأجيرها لمستأجر</button>`:rt?`<button class="btn ghost" data-act="rentUndo" data-id="${rt.id}" data-pid="${p.id}" data-uid="${u.id}">إلغاء استلام ${MONTHS[m-1]}</button>`:`<button class="btn gold" data-act="rentGet" data-pid="${p.id}" data-uid="${u.id}">💰 تسجيل استلام</button>`}
    <button class="btn ghost" data-act="unitEdit" data-pid="${p.id}" data-uid="${u.id}">تعديل</button></div>
    ${u.vacant?'':`<button class="btn ghost" style="margin-top:10px" data-act="unitVacant" data-pid="${p.id}" data-uid="${u.id}">إخلاء (أصبحت شاغرة)</button>`}
    <div class="sec" style="margin-top:16px"><div class="sec-h"><h2>سجل الاستلام</h2></div>${hist.map(t=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${kLabel(t.ref.month)} <small class="muted">· ${dLabel(t.date)} · ${esc((wById(t.walletId)||{}).name||'')}</small></span><b class="num in">${money(t.amount,curOf(t))}</b></div>`).join('')||'<p class="muted" style="font-size:13px">لا يوجد استلام مسجل</p>'}</div>`)};
ACT.rentGet=d=>{const p=propById(d.pid),u=p.units.find(x=>x.id===d.uid);
  form({title:`استلام إيجار ${u.label}`,fields:[{k:'month',label:'عن شهر',type:'month'},{k:'amount',label:'المبلغ',type:'amount',req:true},{k:'walletId',label:'استلمته في',type:'select',options:walletOpts()},{k:'date',label:'تاريخ الاستلام',type:'date'}],
    values:{month:mkey(...VM),amount:u.rent,walletId:lastWallet()},submit:'تسجيل الاستلام',
    onSave:v=>{if(rentTx(u,v.month)){toast('هذا الشهر مسجّل مسبقاً');return false}
      addTx({type:'income',amount:v.amount,walletId:v.walletId,catId:'i_rent',date:v.date,note:`إيجار ${u.label} · ${p.name}`,ref:{kind:'rent',pid:p.id,uid:u.id,month:v.month}});save();render(false);toast('سُجّل الإيجار وأُضيف للدخل ✓')}})};
ACT.rentUndo=d=>{if(confirm('إلغاء تسجيل استلام هذا الشهر؟')){removeTx(d.id);save();render(false);ACT.unit({pid:d.pid,uid:d.uid})}};
ACT.unitVacant=d=>{const p=propById(d.pid),u=p.units.find(x=>x.id===d.uid);if(!confirm('تحويل '+u.label+' إلى شاغرة؟'))return;u.vacant=true;u.tenant='';save();closeSheet();render(false);toast('أصبحت شاغرة')};
function unitForm(p,u){const isNew=!u;u=u||{label:'',type:'shop',rent:'',currency:'IQD',tenant:'',phone:'',dueDay:1,contractEnd:'',deposit:'',vacant:false,note:''};
  form({title:isNew?'وحدة جديدة في '+p.name:'تعديل '+u.label,fields:[{k:'label',label:'الاسم',req:true,ph:'محل 5، شقة 7...',focus:isNew},
    {k:'type',label:'النوع',type:'chips',options:Object.entries(UTYPES).map(([k,[i,l]])=>[k,i+' '+l])},
    {k:'rent',label:'الإيجار الشهري',type:'amount',req:true},{k:'currency',label:'العملة',type:'chips',options:[['IQD','دينار'],['USD','دولار']]},
    {k:'vacant',label:'شاغرة (بدون مستأجر)',type:'check'},{k:'tenant',label:'المستأجر'},{k:'phone',label:'الهاتف',ph:'07xx'},{k:'dueDay',label:'يوم استحقاق الإيجار',type:'int'},
    {k:'contractStart',label:'بداية العقد',type:'date'},{k:'contractEnd',label:'نهاية العقد',type:'date'},{k:'deposit',label:'مبلغ التأمين',type:'number'},
    {k:'area',label:'المساحة / الطابق',ph:'مثلاً: 40 م² · الطابق الأرضي'},{k:'note',label:'تفاصيل وملاحظات',type:'textarea'}],values:{...u,rent:+u.rent>0?u.rent:'',contractStart:u.contractStart||'',contractEnd:u.contractEnd||''},
    onInput:v=>{['tenant','phone','dueDay','contractStart','contractEnd','deposit'].forEach(k=>showF(k,!v.vacant))},
    onSave:v=>{const o={label:v.label,type:v.type||'shop',rent:v.rent,currency:v.currency||'IQD',vacant:v.vacant,tenant:v.vacant?'':v.tenant,phone:v.phone,dueDay:clamp(+v.dueDay||1,1,31),contractStart:v.contractStart||'',contractEnd:v.contractEnd||'',deposit:+v.deposit||0,area:v.area,note:v.note};
      if(isNew)p.units.push({id:uid(),...o});else Object.assign(u,o);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الوحدة',onClick:()=>{if(!confirm('حذف '+u.label+'؟ (يبقى الإيجار المستلم مسجلاً كدخل)'))return;p.units=p.units.filter(x=>x.id!==u.id);save();closeSheet();render(false)}}})}
ACT.unitNew=d=>unitForm(propById(d.pid));
ACT.unitEdit=d=>{const p=propById(d.pid);unitForm(p,p.units.find(x=>x.id===d.uid))};
function propForm(p){const isNew=!p;
  const base=[{k:'name',label:'اسم العقار',req:true,ph:'عمارة الشارع العام',focus:isNew},{k:'kind',label:'نوع العقار',type:'chips',options:PKINDS},
    {k:'addr',label:'العنوان',ph:'اختياري'},{k:'details',label:'تفاصيل العقار',type:'textarea',ph:'المساحة، عدد الطوابق، سنة البناء، ملاحظات…'}];
  const fields=isNew?[...base,{k:'html0',type:'html',html:'<p class="muted" style="font-size:12px;margin-top:14px">كم وحدة فيه؟ (الإيجار والمستأجر لكل وحدة تُدخلها لاحقاً من داخل العقار)</p>'},
    {k:'shops',label:'عدد المحلات',type:'int',ph:'0'},{k:'apts',label:'عدد الشقق',type:'int',ph:'0'},{k:'houses',label:'عدد البيوت',type:'int',ph:'0'},
    {k:'offices',label:'عدد المكاتب',type:'int',ph:'0'},{k:'stores',label:'عدد المخازن',type:'int',ph:'0'},{k:'html',type:'html',html:'<div class="bld" id="preview"></div>'}]:base;
  form({title:isNew?'عقار جديد':'تعديل العقار',fields,values:p||{kind:'building'},submit:isNew?'بناء العقار':'حفظ',
    onInput:v=>{if(!isNew)return;const pv=$('#preview');if(!pv)return;const n={shop:+v.shops||0,apt:+v.apts||0,house:+v.houses||0,office:+v.offices||0,store:+v.stores||0};let i=0;
      pv.innerHTML=Object.entries(n).map(([k,c])=>Array.from({length:Math.min(c,60)},(_,x)=>`<div class="u setup pop" style="animation-delay:${(i++)*25}ms"><span>${UTYPES[k][0]}</span>${UTYPES[k][1]} ${dg(x+1)}</div>`).join('')).join('')},
    onSave:v=>{if(!isNew){Object.assign(p,{name:v.name,kind:v.kind,addr:v.addr,details:v.details});save();render(false);toast('تم الحفظ ✓');return}
      const units=[],mk=(k,c)=>{for(let x=1;x<=Math.min(c,200);x++)units.push({id:uid(),label:`${UTYPES[k][1]} ${x}`,type:k,rent:0,currency:'IQD',tenant:'',phone:'',dueDay:1,contractStart:'',contractEnd:'',deposit:0,vacant:false,area:'',note:''})};
      mk('shop',+v.shops||0);mk('apt',+v.apts||0);mk('house',+v.houses||0);mk('office',+v.offices||0);mk('store',+v.stores||0);
      if(!units.length&&['house','apt','shop'].includes(v.kind))mk(v.kind,1);
      S.props.push({id:uid(),name:v.name,kind:v.kind||'other',addr:v.addr,details:v.details,units});save();render(true);toast(`بُني العقار · ${dg(units.length)} وحدة — اضغط كل وحدة لإدخال إيجارها وتفاصيلها`)},
    danger:isNew?null:{label:'حذف العقار',onClick:()=>{if(!confirm('حذف '+p.name+' وكل وحداته؟ (الإيجارات المستلمة تبقى كدخل)'))return;S.props=S.props.filter(x=>x.id!==p.id);save();closeSheet();render(false)}}})}
ACT.propNew=()=>propForm();
ACT.propEdit=d=>propForm(propById(d.id));

/* =====================================================================
   INVESTMENTS
   ===================================================================== */
const ITYPES={stocks:['📈','أسهم','i_stock'],car:['🚗','سيارة','i_car'],gold:['🥇','ذهب','i_other'],realestate:['🏘️','عقار','i_other'],project:['🏗️','مشروع','i_other'],other:['💼','أخرى','i_other']};
const invReturns=(v,f,t)=>sumTx(x=>refIs(x,'inv',{id:v.id})&&x.type==='income'&&(!f||inRange(x.date,f,t)));
const invROI=v=>{const cap=toIQD(v.capital,v.currency);return cap?(toIQD(v.current,v.currency)-cap+invReturns(v))/cap*100:0};
V.inv=()=>{
  const cap=sum(S.invs,v=>toIQD(v.capital,v.currency)),curV=sum(S.invs,v=>toIQD(v.current,v.currency)),ret=sum(S.invs,v=>invReturns(v));
  const [Y]=NOWK().split('-').map(Number),yr=sum(S.invs,v=>invReturns(v,Y+'-01-01',Y+'-12-31'));
  let h=pageHead('الاستثمارات',repBtn('inv')+`<button class="mini-btn" data-act="invNew">＋ استثمار</button>`);
  h+=`<div class="hero"><div class="pattern"></div><small>القيمة الحالية لاستثماراتك</small><div class="big">${cnt(curV)} <em>د.ع</em></div>
    <div class="stats"><div class="stat"><small>رأس المال</small><b>${cnt(cap)}</b></div><div class="stat"><small>العوائد الكلية</small><b>${cnt(ret)}</b></div><div class="stat"><small>العائد الكلي</small><b>${cnt(cap?(curV-cap+ret)/cap*100:0,{suf:'%'})}</b></div></div></div>`;
  if(!S.invs.length)return h+'<div class="sec">'+empty('أضف استثماراتك (أسهم، سيارة أجرة، ذهب...) لتتابع العوائد ونسبة الربح','invNew','إضافة استثمار')+'</div>';
  h+=`<div class="sec">${S.invs.map(v=>{const [ic,tl]=ITYPES[v.type]||ITYPES.other,roi=invROI(v),gain=v.current-v.capital;
    return `<div class="card"><div class="row" data-act="invEdit" data-id="${v.id}" style="cursor:pointer"><span><b>${ic} ${esc(v.name)}</b> <span class="tag">${tl}</span></span><span class="badge ${roi>=0?'em':'red'}">${roi>=0?'+':''}${fmtN(roi,1)}%</span></div>
      <div class="kv"><div><small>رأس المال</small><b class="num">${money(v.capital,v.currency)}</b></div><div><small>القيمة الحالية</small><b class="num ${gain>=0?'in':'out'}">${money(v.current,v.currency)}</b></div>
      <div><small>العوائد هذه السنة</small><b>${cnt(invReturns(v,Y+'-01-01',Y+'-12-31'))}</b></div><div><small>العوائد الكلية</small><b>${cnt(invReturns(v))}</b></div></div>
      <div class="btns"><button class="btn gold" data-act="invRet" data-id="${v.id}">＋ تسجيل عائد</button><button class="btn ghost" data-act="invVal" data-id="${v.id}">تحديث القيمة</button></div></div>`}).join('')}</div>`;
  const [y,m]=NOWK().split('-').map(Number);
  const ms=lastMonths(y,m,6).map(([yy,mm])=>{const [a,b]=monthRange(yy,mm);return {l:mShort(yy,mm),v:S.invs.map(v=>invReturns(v,a,b))}});
  h+=sec('الإحصائيات','',`<div class="card"><div class="row" style="margin-bottom:8px"><b>العوائد الشهرية</b></div>${barChart(ms,S.invs.map((v,i)=>({name:v.name,color:PAL[i%PAL.length]})),{bw:12})}</div>
    <div class="card"><div class="row" style="margin-bottom:10px"><b>توزيع القيمة الحالية</b></div>${donut(S.invs.map(v=>({l:v.name,v:toIQD(v.current,v.currency)})),{center:'القيمة'})}</div>
    <div class="kpis" style="margin-top:10px">${kpi('عوائد هذه السنة',cnt(yr))}${kpi('متوسط العائد الشهري',cnt(sum(ms,x=>sum(x.v))/6))}${kpi('ربح/خسارة القيمة',`<span class="${curV>=cap?'in':'out'}">${cnt(curV-cap)}</span>`)}${kpi('عدد الاستثمارات',cnt(S.invs.length))}</div>`);
  return h};
function invForm(v){const isNew=!v;v=v||{name:'',type:'stocks',currency:'IQD',capital:'',current:'',start:TODAY(),note:''};
  form({title:isNew?'استثمار جديد':'تعديل '+v.name,fields:[{k:'name',label:'الاسم',req:true,focus:isNew},{k:'type',label:'النوع',type:'chips',options:Object.entries(ITYPES).map(([k,[i,l]])=>[k,i+' '+l])},
    {k:'currency',label:'العملة',type:'chips',options:[['IQD','دينار'],['USD','دولار']]},{k:'capital',label:'رأس المال المدفوع',type:'amount',req:true},
    {k:'current',label:'القيمة الحالية',type:'number',hint:'فارغ = نفس رأس المال'},{k:'start',label:'تاريخ البدء',type:'date'},{k:'note',label:'ملاحظة',type:'textarea'}],values:v,
    onSave:x=>{const o={name:x.name,type:x.type||'other',currency:x.currency||'IQD',capital:x.capital,current:x.current===''?x.capital:x.current,start:x.start,note:x.note};
      if(isNew)S.invs.push({id:uid(),...o});else Object.assign(v,o);save();render(false);toast('تم الحفظ ✓')},
    danger:isNew?null:{label:'حذف الاستثمار',onClick:()=>{if(!confirm('حذف الاستثمار؟ (العوائد المسجلة تبقى كدخل)'))return;S.invs=S.invs.filter(x=>x.id!==v.id);S.tx.forEach(t=>{if(refIs(t,'inv',{id:v.id}))t.ref=null});save();closeSheet();render(false)}}})}
ACT.invNew=()=>invForm();
ACT.invEdit=d=>invForm(invById(d.id));
ACT.invRet=d=>{const v=invById(d.id);form({title:'عائد: '+v.name,fields:[{k:'amount',label:'المبلغ',type:'amount',req:true,focus:true},{k:'walletId',label:'استلمته في',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'},{k:'note',label:'ملاحظة',ph:'اختياري'}],
  values:{walletId:lastWallet()},onSave:x=>{addTx({type:'income',amount:x.amount,walletId:x.walletId,catId:(ITYPES[v.type]||ITYPES.other)[2],date:x.date,note:x.note||('عائد '+v.name),ref:{kind:'inv',id:v.id}});save();render(false);toast('سُجّل العائد وأُضيف للدخل ✓')}})};
ACT.invVal=d=>{const v=invById(d.id);form({title:'تحديث قيمة '+v.name,fields:[{k:'current',label:'القيمة الحالية',type:'amount',req:true,focus:true}],values:{current:v.current},onSave:x=>{v.current=x.current;save();render(false);toast('حُدّثت القيمة ✓')}})};
/* =====================================================================
   BENEFICIARY (لمن صرفت)
   ===================================================================== */
const BEN_L={me:'👤 لي',home:'🏠 للبيت',family:'👨‍👩‍👦 للعائلة (عام)'};
function benefKey(t){if(t.personId)return 'p:'+t.personId;return t.forKind&&t.forKind!=='person'?t.forKind:'me'}
function benefLabel(k){if(k.startsWith('p:')){const p=personById(k.slice(2));return p?(p.group==='friend'?'🤝 ':'👤 ')+p.name:'—'}return BEN_L[k]||k}
function benefTotals(f,t){const m={};S.tx.filter(x=>x.type==='expense'&&inRange(x.date,f,t)).forEach(x=>{const k=benefKey(x);m[k]=(m[k]||0)+txIQD(x)});
  return Object.keys(m).map(k=>({k,l:benefLabel(k),v:m[k]})).sort((a,b)=>b.v-a.v)}
const forOpts=()=>[['me','👤 لي'],['home','🏠 للبيت'],['family','👨‍👩‍👦 للعائلة'],...S.people.filter(p=>p.group!=='friend').map(p=>['p:'+p.id,p.name]),...S.people.filter(p=>p.group==='friend').map(p=>['p:'+p.id,'🤝 '+p.name]),['new','＋ شخص آخر']];

/* =====================================================================
   SADAQA (monthly charity with a chosen percentage)
   ===================================================================== */
const sadaqaTx=(f,t)=>S.tx.filter(x=>x.type==='expense'&&x.catId==='e_sadaqa'&&inRange(x.date,f,t));
const sadaqaBase=(f,t)=>S.settings.sadaqaBase==='salary'?sumTx(x=>x.type==='income'&&x.catId==='i_salary'&&inRange(x.date,f,t)):totals(f,t).income;
const WHAT=[['نقد','💵 نقد'],['طعام','🍞 طعام'],['ملابس','👕 ملابس'],['دواء','💊 دواء'],['مستلزمات','🧺 مستلزمات'],['أخرى','📦 أخرى']];
const whatIcon=w=>(WHAT.find(x=>x[0]===w)||['','🤲'])[1].split(' ')[0];
V.sadaqa=()=>{
  const [y,m]=VM,[f,t]=monthRange(y,m),pct=+S.settings.sadaqaPct||0,base=sadaqaBase(f,t),target=base*pct/100,xs=sadaqaTx(f,t),given=sum(xs,txIQD);
  let h=pageHead('الصدقات',repBtn('sadaqa')+`<button class="mini-btn" data-act="sadSet">النسبة</button><button class="mini-btn gold" data-act="sadAdd">＋ صدقة</button>`)+monthBar();
  h+=`<div class="hero"><div class="pattern"></div><small>${pct?`صدقتك الشهرية ${nm(fmtN(pct,2)+'%')} من ${S.settings.sadaqaBase==='salary'?'الراتب':'دخل الشهر'} (${nm(money(base))})`:'لم تحدد نسبة شهرية بعد'}</small>
    <div class="big">${cnt(given)} <em>${pct?'من '+nm(money(target)):'د.ع'}</em></div>${pct?barH(target?given/target*100:0):''}
    <div class="stats"><div class="stat"><small>عدد الصدقات</small><b>${cnt(xs.length)}</b></div><div class="stat"><small>المستفيدون</small><b>${cnt(new Set(xs.map(x=>x.to||'—')).size)}</b></div><div class="stat"><small>${given>=target&&pct?'تجاوزت الهدف':'المتبقي'}</small><b>${cnt(pct?Math.abs(target-given):0)}</b></div></div></div>`;
  if(!pct)h+=`<div class="sec"><div class="card flat empty"><div class="ei">🤲</div><p>حدّد نسبة من دخلك الشهري تتصدق بها (مثلاً 2.5% أو 5%)، وسأحسب لك المبلغ كل شهر وأتابع ما أعطيته ولمن</p><button class="mini-btn" data-act="sadSet">تحديد النسبة</button></div></div>`;
  h+=sec(`صدقات ${mLabel(y,m)}`,'',`<div class="card flat" style="padding:4px 14px">${xs.sort((a,b)=>a.date<b.date?1:-1).map(x=>`<div class="li" data-act="editTx" data-id="${x.id}"><div class="ic">${whatIcon(x.what)}</div><div class="info"><b>${esc(x.to||'بدون اسم')}</b><small>${esc([x.what,x.whatDesc].filter(Boolean).join(' · '))} · ${dLabel(x.date)} · ${esc((wById(x.walletId)||{}).name||'')}</small></div><span class="v num">${money(x.amount,curOf(x))}</span></div>`).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لم تسجل صدقة هذا الشهر بعد</p>'}</div>`);
  const ms=lastMonths(y,m,12).map(([yy,mm])=>{const [a,b]=monthRange(yy,mm);return {l:mShort(yy,mm),v:[sadaqaBase(a,b)*pct/100,sum(sadaqaTx(a,b),txIQD)]}});
  const yr=sadaqaTx(y+'-01-01',y+'-12-31'),byTo={},byW={};yr.forEach(x=>{byTo[x.to||'بدون اسم']=(byTo[x.to||'بدون اسم']||0)+txIQD(x);byW[x.what||'أخرى']=(byW[x.what||'أخرى']||0)+txIQD(x)});
  h+=sec('الإحصائيات','',`<div class="card"><div class="row" style="margin-bottom:8px"><b>آخر 12 شهراً</b></div>${barChart(ms,[{name:'الهدف',color:'var(--surface2)'},{name:'المُعطى',color:'var(--em)'}],{bw:9})}</div>
    <div class="kpis" style="margin-top:10px">${kpi('صدقات هذه السنة',cnt(sum(yr,txIQD)))}${kpi('عدد المرات',cnt(yr.length))}</div>
    <div class="card" style="margin-top:10px"><div class="row" style="margin-bottom:10px"><b>لمن أعطيت هذه السنة</b></div>${donut(Object.keys(byTo).map(k=>({l:k,v:byTo[k]})),{center:'المجموع'})}</div>
    <div class="card"><div class="row" style="margin-bottom:10px"><b>بماذا تصدقت</b></div>${donut(Object.keys(byW).map(k=>({l:k,v:byW[k]})),{center:'المجموع'})}</div>`);
  return h};
ACT.sadSet=()=>form({title:'نسبة الصدقة الشهرية',fields:[{k:'pct',label:'النسبة %',type:'number',ph:'2.5',hint:'تُحسب من دخلك كل شهر تلقائياً'},{k:'base',label:'من',type:'chips',options:[['income','كل دخل الشهر'],['salary','الراتب فقط']]}],
  values:{pct:S.settings.sadaqaPct||'',base:S.settings.sadaqaBase||'income'},onSave:v=>{S.settings.sadaqaPct=clamp(+v.pct||0,0,100);S.settings.sadaqaBase=v.base||'income';save();render(false);toast('تم الحفظ ✓')}});
ACT.sadAdd=()=>{if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  const tos=[...new Set(S.tx.filter(x=>x.catId==='e_sadaqa'&&x.to).map(x=>x.to))];
  form({title:'تسجيل صدقة',fields:[{k:'amount',label:'المبلغ أو قيمته',type:'amount',req:true,focus:true},{k:'to',label:'لمن أعطيتها',type:'list',options:tos,ph:'عائلة محتاجة، جامع، يتيم...'},
    {k:'what',label:'بماذا',type:'chips',options:WHAT},{k:'whatDesc',label:'التفاصيل',ph:'مثلاً: سلة غذائية'},{k:'walletId',label:'من محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{what:'نقد',walletId:lastWallet()},submit:'تسجيل',
    onSave:v=>{addTx({type:'expense',amount:v.amount,walletId:v.walletId,catId:'e_sadaqa',date:v.date,to:v.to,what:v.what,whatDesc:v.whatDesc,note:'صدقة'+(v.to?' · '+v.to:''),ref:{kind:'sadaqa'}});save();render(false);toast('تقبّل الله ✓')}})};

/* =====================================================================
   ZAKAT (assets-based, nisab, lunar hawl)
   ===================================================================== */
const ZM_L={full:'القيمة السوقية كاملة',pct:'نسبة من القيمة',none:'لا زكاة على الأصل (تُزكّى عوائده)'};
const defaultZM=v=>['stocks','gold'].includes(v.type)?'full':'none';
function hParts(d){try{const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(d);
  const g=k=>parseInt((p.find(x=>x.type===k)||{}).value);return {d:g('day'),m:g('month'),y:g('year')}}catch(e){return null}}
const hijri=s=>{if(!s)return '';try{return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-'+(S.settings.digits==='ar'?'arab':'latn'),{day:'numeric',month:'long',year:'numeric'}).format(parseD(s))}catch(e){return ''}};
function hawlDue(start){const s=parseD(start),hs=hParts(s);
  for(let k=350;k<=360;k++){const d=new Date(s.getFullYear(),s.getMonth(),s.getDate()+k),h=hParts(d);if(hs&&h&&h.y===hs.y+1&&(h.m>hs.m||(h.m===hs.m&&h.d>=hs.d)))return ymd(d)}
  return ymd(new Date(s.getFullYear(),s.getMonth(),s.getDate()+354))}
const daysBetween=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
function jamZakat(){let rec=0,owe=0;
  S.jams.forEach(j=>{let paid,got;if(j.mode==='part'){paid=sumTx(t=>refIs(t,'jamp',{id:j.id}));got=sumTx(t=>refIs(t,'jampr',{id:j.id}))}
    else{paid=sumTx(t=>refIs(t,'jamme',{id:j.id}));got=sumTx(t=>refIs(t,'jamrecv',{id:j.id}))}
    if(paid>got)rec+=paid-got;else owe+=got-paid});
  return {rec,owe}}
function zakatCalc(){
  const z=S.zakat,gp=+z.goldPrice||0,sp=+z.silverPrice||0,A=[],D=[];
  A.push({k:'cash',l:'النقد في المحافظ والبطاقات',v:Math.max(0,totalBalance()),on:true,hint:`${dg(S.wallets.length)} محفظة · الدولار محوّل بسعر ${fmtN(S.settings.rate)}`});
  A.push({k:'otherCash',l:'نقد خارج التطبيق',v:+z.otherCash||0,on:true,act:'zakVal',f:'otherCash',hint:'مال في البيت أو حساب غير مسجل هنا'});
  A.push({k:'goals',l:'مدخرات الأهداف',v:sum(S.goals,g=>Math.max(0,goalSaved(g))),on:z.goals,tog:'goals',hint:'مال مملوك لك وإن خصصته لهدف'});
  const J=jamZakat();
  A.push({k:'jam',l:'ما دفعته في الجمعيات ولم تستلمه',v:J.rec,on:z.jam,tog:'jam',hint:'دين لك على الجمعية'});
  A.push({k:'rec',l:'ديون لك مرجوّة السداد',v:sum(S.debts.filter(d=>d.dir==='lent'&&!d.doubtful),debtRemain),on:z.receivables,tog:'receivables',hint:'المشكوك فيها لا تُزكّى حتى تُقبض'});
  const gi=(z.gold||[]).map(g=>({...g,v:(+g.grams||0)*((+g.karat||24)/24)*gp}));
  A.push({k:'gold',l:'الذهب',v:sum(gi.filter(g=>!g.jewelry||z.jewelry),g=>g.v),on:true,act:'zakGold',hint:gi.length?`${fmtN(sum(gi,g=>+g.grams),2)} غرام${gi.some(g=>g.jewelry)&&!z.jewelry?' · الحلي المستعمل مستثنى':''}`:'اضغط لإضافة ذهبك'});
  A.push({k:'silver',l:'الفضة',v:(+z.silverGrams||0)*sp,on:true,act:'zakVal',f:'silverGrams',hint:`${fmtN(+z.silverGrams||0,2)} غرام`});
  A.push({k:'trade',l:'عروض التجارة (بضاعة للبيع)',v:+z.trade||0,on:true,act:'zakVal',f:'trade',hint:'تُقوَّم بسعر البيع يوم وجوب الزكاة'});
  const iv=S.invs.map(v=>{const m=v.zakatMode||defaultZM(v),val=toIQD(v.current,v.currency);return {v,m,z:m==='full'?val:m==='pct'?val*(+v.zakatPct||0)/100:0}});
  A.push({k:'inv',l:'الاستثمارات',v:sum(iv,x=>x.z),on:true,act:'zakInvs',hint:iv.length?iv.map(x=>x.v.name+': '+(x.m==='full'?'كاملة':x.m==='pct'?fmtN(x.v.zakatPct||0)+'%':'معفاة')).join(' · '):'لا توجد'});
  D.push({k:'debts',l:'ديون عليك حالّة (خلال سنة)',v:sum(S.debts.filter(d=>d.dir==='borrowed'),d=>d.inst?Math.min(debtRemain(d),12*d.inst.each):debtRemain(d)),on:z.deduct,tog:'deduct'});
  D.push({k:'jamowe',l:'أقساط متبقية عليك للجمعيات بعد استلامك',v:J.owe,on:z.deduct,tog:'deduct'});
  const total=sum(A.filter(a=>a.on),a=>a.v),ded=sum(D.filter(d=>d.on),d=>d.v),net=Math.max(0,total-ded);
  const nisab=z.base==='silver'?595*sp:85*gp,priced=z.base==='silver'?sp>0:gp>0,reached=priced&&net>=nisab,zakat=reached?net*0.025:0;
  const paid=sumTx(t=>refIs(t,'zakat',{hawl:z.hawlStart||''}));
  return {A,D,total,ded,net,nisab,priced,reached,zakat,paid,remain:Math.max(0,zakat-paid),iv,gi,due:z.hawlStart?hawlDue(z.hawlStart):''}}
V.zakat=()=>{
  const z=S.zakat,Z=zakatCalc();
  let h=pageHead('الزكاة',repBtn('zakat')+`<button class="mini-btn" data-act="zakSet">الإعدادات</button>`);
  if(!Z.priced)h+=`<div class="card flat" style="border-color:var(--line-strong);margin-bottom:14px"><b style="font-size:14px">⚖️ أدخل سعر ${z.base==='silver'?'غرام الفضة':'غرام الذهب عيار 24'} اليوم</b><p class="muted" style="font-size:12px;margin:6px 0 10px;line-height:1.7">النصاب يُحسب بسعر السوق يوم وجوب الزكاة، فحدّثه عند الحساب.</p><button class="mini-btn gold" data-act="zakSet">إدخال الأسعار</button></div>`;
  h+=`<div class="hero"><div class="pattern"></div><small>الزكاة الواجبة ${Z.due?'· تجب في '+dLabelY(Z.due):''}</small><div class="big">${cnt(Z.zakat)} <em>د.ع</em></div>
    <div class="usd">${Z.priced?(Z.reached?`✓ بلغت أموالك النصاب · ${nm('2.5%')} من ${nm(money(Z.net))}`:`لم تبلغ أموالك النصاب (${nm(money(Z.nisab))})`):'أدخل سعر الذهب لحساب النصاب'}</div>
    <div class="stats"><div class="stat"><small>صافي الأموال الزكوية</small><b>${cnt(Z.net)}</b></div><div class="stat"><small>النصاب (${z.base==='silver'?'فضة 595غ':'ذهب 85غ'})</small><b>${cnt(Z.nisab)}</b></div><div class="stat"><small>المدفوع / الباقي</small><b>${nm(compact(Z.paid))} / ${nm(compact(Z.remain))}</b></div></div></div>`;
  // hawl
  if(z.hawlStart){const left=daysBetween(TODAY(),Z.due);
    h+=sec('الحول القمري',lnk('تغيير','zakSet'),`<div class="card"><div class="row"><span>بدأ الحول</span><b>${dLabelY(z.hawlStart)}</b></div><div class="row muted"><span></span><small>${hijri(z.hawlStart)}</small></div>
      <div class="row" style="margin-top:8px"><span>تجب الزكاة</span><b>${dLabelY(Z.due)}</b></div><div class="row muted"><span></span><small>${hijri(Z.due)}</small></div>
      ${barH(clamp((354-left)/354*100,0,100),'linear-gradient(90deg,var(--gold2),var(--gold1))')}<div class="row muted"><span>${left>0?`باقي ${nm(dg(left))} يوماً`:left===0?'تجب اليوم':`حلّت منذ ${nm(dg(-left))} يوماً`}</span><span>${nm(dg(354))} يوماً قمرياً</span></div>
      ${left<=0?`<button class="btn ghost" style="margin-top:12px" data-act="zakClose">إغلاق هذا الحول وبدء حول جديد</button>`:''}</div>`)}
  else h+=sec('الحول القمري','',`<div class="card flat"><p class="muted" style="font-size:13px;line-height:1.8">حدّد اليوم الذي بلغت فيه أموالك النصاب أول مرة (أو تاريخ زكاتك المعتاد)، وسأحسب لك موعد الوجوب بالتقويم الهجري.</p><button class="mini-btn gold" style="margin-top:10px" data-act="zakSet">تحديد بداية الحول</button></div>`);
  // assets
  h+=sec('الأموال الزكوية','<span class="muted" style="font-size:12px">اضغط البند للتعديل أو الاستثناء</span>',`<div class="card flat" style="padding:4px 14px">${Z.A.map(a=>`<div class="li" ${a.tog?`data-act="zakTog" data-k="${a.tog}"`:a.act?`data-act="${a.act}" data-f="${a.f||''}"`:''} style="${a.on?'':'opacity:.5'}"><div class="ic">${{cash:'💳',otherCash:'💵',goals:'🎯',jam:'👥',rec:'🤝',gold:'🥇',silver:'🥈',trade:'📦',inv:'📈'}[a.k]}</div>
      <div class="info"><b>${a.l}</b><small>${a.tog?(a.on?'✓ محسوب · ':'✗ مستثنى · '):''}${esc(a.hint||'')}</small></div><span class="v num">${money(a.v)}</span></div>`).join('')}
      <div class="row" style="padding:12px 0;border-top:2px solid var(--line-strong)"><b>المجموع</b><b class="num">${money(Z.total)}</b></div></div>`);
  h+=sec('الخصومات','',`<div class="card flat" style="padding:4px 14px">${Z.D.map(d=>`<div class="li" data-act="zakTog" data-k="${d.tog}" style="${d.on?'':'opacity:.5'}"><div class="ic">➖</div><div class="info"><b>${d.l}</b><small>${d.on?'✓ تُخصم':'✗ لا تُخصم'} · اضغط للتبديل</small></div><span class="v num out">${money(d.v)}</span></div>`).join('')}
      <div class="row" style="padding:12px 0;border-top:2px solid var(--line-strong)"><b>الصافي الخاضع للزكاة</b><b class="num">${money(Z.net)}</b></div>
      <div class="row muted" style="padding-bottom:12px"><span>${Z.reached?`${nm(money(Z.net))} × 2.5%`:'دون النصاب = لا زكاة'}</span><b class="strong num">${money(Z.zakat)}</b></div></div>`);
  // payments
  const pays=S.tx.filter(t=>refIs(t,'zakat',{hawl:z.hawlStart||''})).sort((a,b)=>a.date<b.date?1:-1);
  h+=sec('إخراج الزكاة',`<a class="link" data-act="zakPay">＋ تسجيل دفع</a>`,`<div class="card">${barH(Z.zakat?Z.paid/Z.zakat*100:0)}<div class="row muted"><span>أخرجت ${nm(money(Z.paid))} من ${nm(money(Z.zakat))}</span><b class="strong">${Z.remain>0?'باقي '+money(Z.remain):Z.zakat?'✓ أُخرجت كاملة':''}</b></div>
    ${pays.map(t=>`<div class="li" data-act="editTx" data-id="${t.id}"><div class="ic">🕌</div><div class="info"><b>${esc(t.to||'مستحق')}</b><small>${dLabelY(t.date)} · ${esc((wById(t.walletId)||{}).name||'')}</small></div><span class="v num">${money(t.amount,curOf(t))}</span></div>`).join('')}</div>`);
  // history
  if((z.history||[]).length)h+=sec('سجل الأحوال السابقة','',`<div class="card flat" style="padding:4px 14px">${z.history.slice().reverse().map(r=>`<div class="li"><div class="ic">📜</div><div class="info"><b>${hijri(r.due)||dLabelY(r.due)}</b><small>الصافي ${money(r.net)} · النصاب ${money(r.nisab)} · أُخرج ${money(r.paid)}</small></div><span class="v num">${money(r.zakat)}</span></div>`).join('')}</div>`);
  // fiqh notes
  h+=sec('أحكام مختصرة','',`<div class="card flat" style="font-size:13px;line-height:1.95">
    <p><b>شروط الوجوب:</b> ملكٌ تام، وبلوغ النصاب فاضلاً عن الحاجات الأصلية والديون الحالّة، ومرور حول قمري كامل (354 يوماً تقريباً) والمال لم ينقص عن النصاب. المقدار ربع العُشر (2.5%).</p>
    <p><b>النصاب:</b> 85 غراماً من الذهب الخالص أو 595 غراماً من الفضة. والتقدير بالفضة أحوط وأنفع للفقراء، والتقدير بالذهب أقرب لقيمة النقود اليوم وعليه أكثر المجامع المعاصرة — اختر ما تتبعه من الإعدادات.</p>
    <p><b>ما يُزكّى:</b> النقود في الحسابات والبطاقات والبيت، الذهب والفضة، عروض التجارة بقيمتها السوقية، الديون المرجوّة لك، والأسهم المشتراة للمتاجرة بقيمتها السوقية.</p>
    <p><b>ما لا يُزكّى أصله:</b> بيت السكن، سيارتك الخاصة، الأثاث، والعقار المؤجَّر والسيارة المؤجَّرة نفسها — بل تُزكّى أجرتها إذا بقيت معك وحال عليها الحول مع مالك، وهي داخلة تلقائياً ضمن نقد المحافظ.</p>
    <p><b>الحُلي المستعمل:</b> يوجب زكاته الحنفية، ولا يوجبها الجمهور إذا كان للاستعمال المباح بقدر المعتاد؛ والأحوط إخراجها. فعّل خيار الحلي إن أخذت بالوجوب.</p>
    <p><b>الأسهم للاستثمار طويل الأجل:</b> يُزكّى نصيب السهم من الموجودات الزكوية للشركة إن عُرف، وإلا فالأحوط زكاة القيمة السوقية. حدّد ذلك لكل استثمار.</p>
    <p class="muted" style="font-size:11px">هذه قواعد عامة مختصرة؛ في الحالات الخاصة راجع أهل العلم في بلدك.</p></div>`);
  return h};
ACT.zakTog=d=>{S.zakat[d.k]=!S.zakat[d.k];save();render(false)};
ACT.zakVal=d=>{const L={otherCash:['نقد خارج التطبيق','المبلغ بالدينار'],silverGrams:['الفضة التي تملكها','الوزن بالغرام'],trade:['عروض التجارة','القيمة السوقية بسعر البيع']}[d.f];
  form({title:L[0],fields:[{k:'v',label:L[1],type:'number'}],values:{v:S.zakat[d.f]||''},onSave:v=>{S.zakat[d.f]=+v.v||0;save();render(false)}})};
ACT.zakSet=()=>{const z=S.zakat;form({title:'إعدادات الزكاة',fields:[
  {k:'base',label:'تقدير النصاب بـ',type:'chips',options:[['gold','الذهب (85 غرام)'],['silver','الفضة (595 غرام)']]},
  {k:'goldPrice',label:'سعر غرام الذهب عيار 24 اليوم (دينار)',type:'number'},{k:'silverPrice',label:'سعر غرام الفضة اليوم (دينار)',type:'number'},
  {k:'hawlStart',label:'بداية الحول (يوم بلوغ النصاب)',type:'date',hint:'يُحسب موعد الوجوب بالتقويم الهجري (أم القرى)'},
  {k:'jewelry',label:'إدخال الحلي المستعمل في الزكاة (قول الحنفية)',type:'check'},{k:'deduct',label:'خصم الديون الحالّة عليّ',type:'check'}],
  values:{...z,hawlStart:z.hawlStart||''},onSave:v=>{Object.assign(z,{base:v.base||'gold',goldPrice:+v.goldPrice||0,silverPrice:+v.silverPrice||0,priceDate:TODAY(),hawlStart:v.hawlStart||'',jewelry:v.jewelry,deduct:v.deduct});save();render(false);toast('تم الحفظ ✓')}})};
ACT.zakGold=()=>{const z=S.zakat,gp=+z.goldPrice||0;
  openSheet(`${sheetHead('🥇 الذهب')}<p class="muted" style="font-size:12px;margin-top:4px">يُحسب الخالص منه: الوزن × (العيار ÷ 24) × سعر غرام عيار 24</p>
    <div class="card flat" style="padding:4px 14px;margin-top:12px">${(z.gold||[]).map(g=>`<div class="li"><div class="ic">${g.jewelry?'💍':'🪙'}</div><div class="info"><b>${esc(g.label||'ذهب')}</b><small>${fmtN(g.grams,2)} غرام · عيار ${dg(g.karat)}${g.jewelry?' · حلي مستعمل':''}</small></div><span class="v num">${money(g.grams*g.karat/24*gp)}</span><button class="badge red" data-act="zakGoldDel" data-id="${g.id}">✕</button></div>`).join('')||'<p class="muted" style="padding:12px 0;font-size:13px">لم تضف ذهباً بعد</p>'}</div>
    <button class="btn gold" style="margin-top:14px" data-act="zakGoldAdd">＋ إضافة ذهب</button>`)};
ACT.zakGoldAdd=()=>form({title:'إضافة ذهب',fields:[{k:'label',label:'الوصف',ph:'ليرات، سبيكة، طقم...'},{k:'grams',label:'الوزن بالغرام',type:'number',req:true},{k:'karat',label:'العيار',type:'chips',options:[[24,'24'],[22,'22'],[21,'21'],[18,'18']]},{k:'jewelry',label:'حلي مستعمل للبس',type:'check'}],
  values:{karat:21},onSave:v=>{S.zakat.gold.push({id:uid(),label:v.label,grams:v.grams,karat:+v.karat||24,jewelry:v.jewelry});save();render(false);setTimeout(ACT.zakGold,60)}});
ACT.zakGoldDel=d=>{S.zakat.gold=S.zakat.gold.filter(g=>g.id!==d.id);save();render(false);ACT.zakGold()};
ACT.zakInvs=()=>{if(!S.invs.length){toast('لا توجد استثمارات');return}
  openSheet(`${sheetHead('زكاة الاستثمارات')}<div class="card flat" style="padding:4px 14px;margin-top:12px">${S.invs.map(v=>{const m=v.zakatMode||defaultZM(v);return `<div class="li" data-act="zakInv" data-id="${v.id}"><div class="ic">${(ITYPES[v.type]||ITYPES.other)[0]}</div><div class="info"><b>${esc(v.name)}</b><small>${ZM_L[m]}${m==='pct'?' · '+fmtN(v.zakatPct||0,1)+'%':''}</small></div><span class="muted">‹</span></div>`}).join('')}</div>
    <p class="muted" style="font-size:12px;margin-top:10px;line-height:1.8">الأسهم للمتاجرة: القيمة كاملة · للاستثمار طويل الأجل: نصيبها من موجودات الشركة الزكوية (أدخل النسبة إن عرفتها) · السيارة والعقار المؤجَّر: لا زكاة على الأصل.</p>`)};
ACT.zakInv=d=>{const v=invById(d.id);form({title:'زكاة '+v.name,fields:[{k:'m',label:'طريقة الزكاة',type:'chips',options:Object.entries(ZM_L)},{k:'p',label:'النسبة من القيمة %',type:'number',hide:(v.zakatMode||defaultZM(v))!=='pct'}],
  values:{m:v.zakatMode||defaultZM(v),p:v.zakatPct||''},onInput:x=>showF('p',x.m==='pct'),onSave:x=>{v.zakatMode=x.m;v.zakatPct=+x.p||0;save();render(false)}})};
ACT.zakPay=()=>{const Z=zakatCalc();if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  form({title:'إخراج الزكاة',fields:[{k:'amount',label:'المبلغ',type:'amount',req:true,focus:true},{k:'to',label:'لمن (من المستحقين)',type:'list',options:['فقير','مسكين','غارم (مدين)','في سبيل الله','ابن السبيل','العاملون عليها']},{k:'walletId',label:'من محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{amount:Math.round(Z.remain)||'',walletId:lastWallet()},submit:'تسجيل',
    onSave:v=>{addTx({type:'expense',amount:v.amount,walletId:v.walletId,catId:'e_zakat',date:v.date,to:v.to,note:'زكاة'+(v.to?' · '+v.to:''),ref:{kind:'zakat',hawl:S.zakat.hawlStart||''}});save();render(false);toast('تقبّل الله ✓')}})};
ACT.zakClose=()=>{const z=S.zakat,Z=zakatCalc();if(Z.remain>0&&!confirm(`لم تُخرج كامل الزكاة (باقي ${money(Z.remain)}). إغلاق الحول على أي حال؟`))return;
  z.history.push({start:z.hawlStart,due:Z.due,base:z.base,net:Z.net,nisab:Z.nisab,zakat:Z.zakat,paid:Z.paid,closed:TODAY()});z.hawlStart=Z.due;save();render(false);toast('بدأ حول جديد ✓')};

/* =====================================================================
   JAMAEYA LOTTERY (قرعة)
   ===================================================================== */
const rndInt=n=>{try{return crypto.getRandomValues(new Uint32Array(1))[0]%n}catch(e){return Math.floor(Math.random()*n)}};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const k=rndInt(i+1);[a[i],a[k]]=[a[k],a[i]]}return a};
function drawTickets(j){const whole=[],parts=[];
  j.members.forEach(m=>{const w=Math.floor(m.shares+1e-9);for(let i=0;i<w;i++)whole.push([{m:m.id,f:1}]);const r=Math.round((m.shares-w)*1e4)/1e4;if(r>1e-6)parts.push({m:m.id,f:r})});
  shuffle(parts);const tk=[...whole];let cur=[],need=1;
  parts.forEach(p=>{let left=p.f;while(left>1e-6){const take=Math.min(need,left);cur.push({m:p.m,f:Math.round(take*1e4)/1e4});left-=take;need-=take;if(need<1e-6){tk.push(cur);cur=[];need=1}}});
  if(cur.length)tk.push(cur);return shuffle(tk)}
let DRAW=null;
ACT.jdraw=()=>{const j=jamById(PARAM),total=sum(j.members,m=>m.shares);
  if(Math.abs(total-j.months)>1e-6){toast(`مجموع الأسهم ${fmtN(total,2)} لا يساوي عدد الأشهر ${dg(j.months)} — أكمل الأعضاء أولاً`);return}
  if(Object.keys(j.delivered).some(k=>j.delivered[k])){toast('القرعة تُجرى قبل تسليم أي دورة — استخدم «تبديل الترتيب»');return}
  runDraw(j)};
function runDraw(j){const tk=drawTickets(j);DRAW={j:j.id,tk};
  openSheet(`${sheetHead('🎲 قرعة '+esc(j.name))}<p class="muted" style="font-size:12px;margin-top:4px">ترتيب عشوائي آمن لاستلام ${dg(j.months)} دورة · ${dg(j.members.length)} عضو</p>
    <div id="drawList" class="card flat" style="padding:4px 14px;margin-top:12px">${tk.map((t,k)=>`<div class="turn"><div class="no num">${dg(k+1)}</div><div class="info"><b>${jLabel(j,k)}</b><div class="recv"><span style="opacity:.5">؟</span></div></div></div>`).join('')}</div>
    <div class="btns" id="drawBtns" style="opacity:.35;pointer-events:none"><button class="btn ghost" data-act="jdrawAgain">🔄 إعادة القرعة</button><button class="btn gold" data-act="jdrawOk">✓ اعتماد</button></div>`);
  const names=j.members.map(m=>m.name),rows=$$('#drawList .turn');let k=0;
  const next=()=>{if(DRAW&&DRAW.tk!==tk)return;if(k>=rows.length){const b=$('#drawBtns');if(b){b.style.opacity=1;b.style.pointerEvents=''}return}
    const row=rows[k],box=$('.recv',row),t=tk[k];let n=0;row.scrollIntoView&&row.scrollIntoView({block:'nearest',behavior:'smooth'});
    const iv=setInterval(()=>{if(DRAW&&DRAW.tk!==tk){clearInterval(iv);return}box.innerHTML=`<span style="opacity:.65">${esc(names[rndInt(names.length)])}</span>`;
      if(++n>7){clearInterval(iv);box.innerHTML=t.map(x=>`<span class="pop">${esc(jMem(j,x.m).name)}${x.f<1?' · '+shareLbl(x.f):''} · <b class="num">${compact(x.f*jPayout(j))}</b></span>`).join('');row.classList.add('done');k++;setTimeout(next,110)}},50)};
  next()}
ACT.jdrawAgain=()=>runDraw(jamById(DRAW.j));
ACT.jdrawOk=()=>{const j=jamById(DRAW.j);j.turns=DRAW.tk;j.drawAt=new Date().toISOString();DRAW=null;save();closeSheet();render(false);toast('اعتُمدت القرعة ✓')};

/* =====================================================================
   TRUST SCORE for borrowers (نسبة الأمان)
   ===================================================================== */
function trustOf(name){
  const ds=S.debts.filter(d=>d.dir==='lent'&&d.person===name);if(!ds.length)return null;
  let ws=0,ss=0,done=0,onTime=0,late=0,overdue=0,open=0,daysSum=0,maxOk=0;const today=TODAY();
  ds.forEach(d=>{const pays=S.tx.filter(t=>refIs(t,'debt',{id:d.id,pay:true})).sort((a,b)=>a.date<b.date?-1:1);let cum=0,fin=null;
    for(const p of pays){cum+=txIQD(p);if(cum>=d.amount-0.5){fin=p.date;break}}
    let sc,w=1;
    if(fin){done++;const days=Math.max(0,daysBetween(d.date,fin));daysSum+=days;
      if(d.due){const lt=daysBetween(d.due,fin);if(lt<=0){sc=100;onTime++;maxOk=Math.max(maxOk,d.amount)}else{sc=Math.max(30,100-lt*1.5);late++}}
      else{sc=days<=30?100:days<=60?88:days<=90?75:days<=180?60:45;if(days<=60){onTime++;maxOk=Math.max(maxOk,d.amount)}else late++}}
    else{open++;const pr=d.amount?cum/d.amount:0;
      if(d.due&&d.due<today){overdue++;sc=Math.max(0,40-daysBetween(d.due,today)*0.5+pr*20)}
      else{const age=daysBetween(d.date,today);sc=70+30*pr-(!d.due&&age>90?Math.min(30,(age-90)/6):0);w=0.6}}
    const wt=w*Math.log10(10+d.amount/10000);ws+=wt;ss+=sc*wt});
  const score=Math.round(ss/ws);
  const [label,cls,adv]=score>=85?['موثوق جداً','em','يمكن إقراضه باطمئنان']:score>=70?['جيد','em','يسدد غالباً — أقرضه ضمن حدود ما سدده سابقاً']:score>=50?['متوسط','','أقرضه بحذر وبمبالغ صغيرة مع موعد واضح']:score>=30?['ضعيف','red','لا يُنصح بإقراضه إلا بضمان']:['خطر','red','لا يُنصح بإقراضه'];
  return {score,label,cls,adv,n:ds.length,done,onTime,late,overdue,open,avgDays:done?Math.round(daysSum/done):null,maxOk,outstanding:sum(ds,debtRemain)}}
ACT.trust=d=>{const name=d.person,t=trustOf(name);if(!t){toast('لا يوجد سجل إقراض لهذا الشخص');return}
  const color=t.cls==='em'?'var(--em)':t.cls==='red'?'var(--expense)':'var(--gold)';
  openSheet(`${sheetHead('نسبة الأمان · '+esc(name))}<div class="goal" style="margin-top:14px;cursor:default">${ringSvg(t.score,color).replace('data-suf="%"','data-suf=""')}<div style="flex:1"><h3>${t.label} <span class="badge ${t.cls}">${nm(dg(t.score))} / ${nm(dg(100))}</span></h3><p>${t.adv}</p></div></div>
    <div class="kv"><div><small>عدد مرات الإقراض</small><b class="num">${dg(t.n)}</b></div><div><small>سدد في الوقت</small><b class="num in">${dg(t.onTime)}</b></div>
    <div><small>سدد متأخراً</small><b class="num">${dg(t.late)}</b></div><div><small>متأخر الآن</small><b class="num ${t.overdue?'out':''}">${dg(t.overdue)}</b></div>
    <div><small>متوسط مدة السداد</small><b>${t.avgDays!=null?nm(dg(t.avgDays))+' يوماً':'—'}</b></div><div><small>أعلى مبلغ سدده بانتظام</small><b class="num">${t.maxOk?money(t.maxOk):'—'}</b></div>
    <div style="grid-column:1/-1"><small>المتبقي عنده الآن</small><b class="num">${money(t.outstanding)}</b></div></div>
    <p class="muted" style="font-size:11px;margin-top:10px;line-height:1.7">التقييم من سجلك معه: السداد قبل الموعد = كامل النقاط، ويقل مع كل يوم تأخير، والديون المتأخرة حالياً تخفضه أكثر. المبالغ الأكبر وزنها أعلى قليلاً.</p>
    <button class="btn ghost" style="margin-top:12px" data-act="report" data-s="debts" data-person="${esc(name)}">📄 كشف حساب ${esc(name)}</button>`);
  finalize($('#sheetBody'))};
/* =====================================================================
   v1 additions: sections menu · savings tab · jam share placement ·
   jam payout settlement · quick amounts · encrypted device sync ·
   rating & contact · install guide
   ===================================================================== */
ICONS.savings='<path d="M19 9.5c0-3-3.1-5.5-7-5.5S5 6.5 5 9.5c0 1.8 1 3.4 2.6 4.4L7 18h3l.5-1.6c.5.1 1 .1 1.5.1s1 0 1.5-.1L14 18h3l-.6-4.1C18 12.9 19 11.3 19 9.5z"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><path d="M19 9h2"/>';
ICONS.review='<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>';

/* ---------- sections menu (bottom middle button) ---------- */
const MENU=[['wallets','المحافظ'],['savings','الادخار'],['jam','الجمعيات'],['prop','العقارات'],['debts','الديون والأقساط'],['goals','الأهداف'],
  ['commit','الالتزامات'],['fam','العائلة والأصدقاء'],['inv','الاستثمارات'],['sadaqa','الصدقات'],['zakat','الزكاة'],['tx','الحركات'],['cats','الفئات']];
function menuSub(v){const [f,t]=monthRange(...NOWK().split('-').map(Number));try{switch(v){
  case 'wallets':return dg(S.wallets.length)+' محفظة';case 'savings':return compact(savingsTotal());case 'jam':return dg(S.jams.filter(j=>!jEnded(j)).length)+' نشطة';
  case 'prop':return dg(sum(S.props,p=>p.units.length))+' وحدة';case 'debts':return dg(S.debts.filter(d=>debtRemain(d)>0).length)+' مفتوحة';
  case 'goals':return dg(S.goals.length)+' هدف';case 'commit':return dg(S.commits.filter(c=>c.active).length)+' شهرية';case 'fam':return dg(S.people.length)+' أشخاص';
  case 'inv':return dg(S.invs.length)+' استثمار';case 'sadaqa':return +S.settings.sadaqaPct?fmtN(S.settings.sadaqaPct,2)+'%':'حدّد نسبة';
  case 'zakat':return zakatCalc().reached?'بلغت النصاب':'الحساب';case 'tx':return dg(S.tx.filter(x=>inRange(x.date,f,t)).length)+' هذا الشهر';case 'cats':return dg(S.cats.length)+' فئة'}}catch(e){}return ''}
ACT.menu=()=>{
  if(S.settings.mode==='simple')return openSheet(`${sheetHead('الأساسيات')}<div class="menu-q"><button class="btn gold" data-act="addT" data-t="expense">＋ سجّل مصروفاً</button></div>
    <div class="tiles" style="margin-top:10px">${tile('home','الرئيسية','راتبي ومصروفي')}${tile('tx','المصروفات','كل الحركات')}${tile('cats','فئات الصرف','ملخص المصروف')}${tile('set','الإعدادات','الراتب والنمط')}</div>`);
  openSheet(`${sheetHead('الأقسام')}<div class="menu-q"><button class="btn gold" data-act="mAdd">＋ حركة جديدة</button><button class="btn ghost" data-act="report" data-s="all">📄 التقرير الشامل</button></div>
    <div class="tiles" style="margin-top:10px">${MENU.map(([v,l])=>tile(v,l,menuSub(v))).join('')}</div>`);
};
ACT.mAdd=()=>{closeSheet();setTimeout(()=>txForm(),60)};
ACT.fab=()=>innerWidth>=900?txForm():ACT.menu();

/* ---------- savings tab ---------- */
const SAVE_KINDS=['goal','jamme','jamp','jamrecv','jampr','gsave'];
function jamSaved(j){const ins=j.mode==='part'?'jamp':'jamme',rv=j.mode==='part'?'jampr':'jamrecv';
  return sumTx(t=>t.type==='save'&&refIs(t,ins,{id:j.id}))-sumTx(t=>t.type==='unsave'&&refIs(t,rv,{id:j.id}))}
const generalSaved=()=>sumTx(t=>t.type==='save'&&(!t.ref||t.ref.kind==='gsave'))-sumTx(t=>t.type==='unsave'&&(!t.ref||t.ref.kind==='gsave'));
const savingsTotal=()=>sum(S.goals,g=>Math.max(0,goalSaved(g)))+sum(S.jams,j=>Math.max(0,jamSaved(j)))+Math.max(0,generalSaved());
V.savings=()=>{
  const [y,m]=VM,[f,t]=monthRange(y,m),T=totals(f,t),net=T.save-T.unsave,tot=savingsTotal();
  const ms=lastMonths(y,m,12).map(([yy,mm])=>{const [a,b]=monthRange(yy,mm),tt=totals(a,b);return {l:mShort(yy,mm),v:[tt.save-tt.unsave],inc:tt.income}});
  const last6=ms.slice(-6),avg=sum(last6,x=>x.v[0])/6,rate=T.income?net/T.income*100:0;
  let h=pageHead('الادخار',repBtn('savings')+`<button class="mini-btn gold" data-act="gSave">＋ إيداع</button>`)+monthBar();
  h+=`<div class="hero"><div class="pattern"></div><small>مجموع مدخراتك · الأهداف والجمعيات والادخار العام</small><div class="big">${cnt(tot)} <em>د.ع</em></div>
    <div class="stats"><div class="stat"><small>ادخار ${MONTHS[m-1]}</small><b>${cnt(net)}</b></div><div class="stat"><small>نسبة من الدخل</small><b>${cnt(rate,{suf:'%'})}</b></div><div class="stat"><small>متوسط 6 أشهر</small><b>${cnt(avg)}</b></div></div></div>`;
  const src=[...S.goals.map(g=>({l:'🎯 '+g.name,v:Math.max(0,goalSaved(g)),go:'goals'})),...S.jams.map(j=>({l:'👥 '+j.name,v:Math.max(0,jamSaved(j)),go:'jamd',p:j.id})),{l:'🏦 ادخار عام',v:Math.max(0,generalSaved())}].filter(x=>x.v>0);
  h+=sec('أين مدخراتك','',`<div class="card">${donut(src.map(x=>({l:x.l,v:x.v})),{center:'المدخرات'})}</div>
    <div class="card flat" style="padding:4px 14px">${src.map(x=>`<div class="li" ${x.go?`data-act="go" data-v="${x.go}"${x.p?` data-p="${x.p}"`:''}`:''}><div class="info"><div class="row"><b>${esc(x.l)}</b><span class="num">${money(x.v)}</span></div>${barH(tot?x.v/tot*100:0)}</div></div>`).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لا توجد مدخرات بعد — أودع في هدف أو سجّل قسط جمعية</p>'}</div>`);
  h+=sec('الادخار الشهري','',`<div class="card">${barChart(ms.map(x=>({l:x.l,v:x.v})),[{name:'صافي الادخار',color:'var(--blue)'}],{bw:12})}</div>`);
  const xs=S.tx.filter(x=>(x.type==='save'||x.type==='unsave')&&inRange(x.date,f,t)).sort((a,b)=>a.date<b.date?1:-1);
  h+=sec(`حركات الادخار · ${mLabel(y,m)}`,`<a class="link" data-act="gTake">سحب</a>`,`<div class="card flat" style="padding:4px 14px">${xs.map(txRow).join('')||'<p class="muted" style="padding:14px 0;font-size:13px">لا توجد حركات ادخار في هذا الشهر</p>'}</div>`);
  return h};
function gMove(type){if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  form({title:type==='save'?'إيداع ادخار':'سحب من الادخار',fields:[{k:'amount',label:'المبلغ',type:'amount',req:true,focus:true},
    {k:'goal',label:'إلى أين',type:'select',options:[['','ادخار عام'],...S.goals.map(g=>[g.id,'🎯 '+g.name])]},
    {k:'walletId',label:type==='save'?'من محفظة':'إلى محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'},{k:'note',label:'ملاحظة',ph:'اختياري'}],
    values:{walletId:lastWallet()},onSave:v=>{const g=goalById(v.goal);addTx({type,amount:v.amount,walletId:v.walletId,date:v.date,note:v.note||((type==='save'?'ادخار':'سحب من الادخار')+(g?' · '+g.name:'')),ref:g?{kind:'goal',id:g.id}:{kind:'gsave'}});save();render(false);toast('تم ✓')}})}
ACT.gSave=()=>gMove('save');ACT.gTake=()=>gMove('unsave');

/* ---------- jam: place each share piece of a member in a turn ---------- */
function padTurns(j){j.turns=j.turns||[];while(j.turns.length<j.months)j.turns.push([]);if(j.turns.length>j.months){const extra=j.turns.splice(j.months);if(extra.flat().length)toast('قلّ عدد الأشهر — راجع ترتيب الأعضاء الذين أُزيلت دوراتهم')}}
const piecesOf=sh=>{const p=[];let r=Math.round(sh*1e4)/1e4;while(r>=1-1e-9){p.push(1);r=Math.round((r-1)*1e4)/1e4}if(r>1e-6)p.push(r);return p};
const turnFree=(j,k,mid)=>1-sum((j.turns[k]||[]).filter(x=>x.m!==mid),x=>x.f);
function placeMember(j,mem){padTurns(j);
  const fixed=j.turns.map((t,k)=>j.delivered[k]?t.filter(x=>x.m===mem.id).map(x=>({k,f:x.f})):[]).flat();
  const fixedSum=sum(fixed,x=>x.f),pieces=piecesOf(Math.max(0,mem.shares-fixedSum));
  if(!pieces.length){toast('أسهم '+mem.name+' كلها مستلمة');return}
  const cur=j.turns.map((t,k)=>j.delivered[k]?[]:t.filter(x=>x.m===mem.id).map(x=>({k,f:x.f}))).flat();
  const opts=f=>j.turns.map((t,k)=>[k,turnFree(j,k,mem.id)]).filter(([k,c])=>!j.delivered[k]&&c>=f-1e-6).map(([k,c])=>[k,`الدورة ${dg(k+1)} · ${jLabel(j,k)} — متاح ${shareLbl(Math.round(c*1e4)/1e4)}`]);
  const used={},take=(k,f)=>{used[k]=(used[k]||0)+f;return k};
  const curLeft=cur.map(x=>({...x}));
  const defs=pieces.map(f=>{const c=curLeft.find(x=>x.f>=f-1e-6);if(c){c.f-=f;if(c.f<1e-6)curLeft.splice(curLeft.indexOf(c),1);return take(c.k,f)}
    const o=j.turns.map((t,k)=>k).find(k=>!j.delivered[k]&&turnFree(j,k,mem.id)-(used[k]||0)>=f-1e-6);return o!=null?take(o,f):''});
  const fields=pieces.map((f,i)=>({k:'p'+i,label:`${pieces.length>1?(['السهم الأول','السهم الثاني','السهم الثالث','السهم الرابع','السهم الخامس'][i]||'السهم '+(i+1)):'السهم'} (${shareLbl(f)} · يستلم ${money(f*jPayout(j))})`,type:'select',options:[['','— بدون ترتيب الآن —'],...opts(f)]}));
  const values={};defs.forEach((k,i)=>values['p'+i]=k);
  form({title:'ترتيب استلام '+mem.name,top:`<p class="muted" style="font-size:12px;margin-top:6px;line-height:1.8">${mem.name} داخل بـ${shareLbl(mem.shares)} (${money(jDue(j,mem))} شهرياً). اختر الشهر الذي يستلم فيه كل جزء — لا حاجة لكتابة اسمه مرتين.</p>`,fields,values,submit:'حفظ الترتيب',
    onSave:v=>{const pick=pieces.map((f,i)=>({f,k:v['p'+i]===''?null:+v['p'+i]}));
      const need={};pick.filter(p=>p.k!=null).forEach(p=>need[p.k]=(need[p.k]||0)+p.f);
      for(const k in need)if(need[k]>turnFree(j,+k,mem.id)+1e-6){toast(`الدورة ${dg(+k+1)} لا تتسع لهذا المقدار`);return false}
      j.turns=j.turns.map((t,k)=>j.delivered[k]?t:t.filter(x=>x.m!==mem.id));
      pick.filter(p=>p.k!=null).forEach(p=>{const ex=j.turns[p.k].find(x=>x.m===mem.id);if(ex)ex.f=Math.round((ex.f+p.f)*1e4)/1e4;else j.turns[p.k].push({m:mem.id,f:p.f})});
      save();render(false);toast(pick.some(p=>p.k==null)?'حُفظ — بقي جزء بلا ترتيب':'رُتّب استلام '+mem.name+' ✓')}})}
ACT.memPlace=d=>{const j=jamById(PARAM);placeMember(j,jMem(j,d.id))};

/* ---------- jam: installment dates & payout settlement ---------- */
const jMonthDate=(j,i)=>{const k=mkey(...jMonth(j,i));return k===NOWK()?TODAY():`${k}-01`};
function receiveFlow(j,amount,paid,recvRef,flag,doneMsg){
  if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  const adv=Math.max(0,amount-paid);
  form({title:'استلام مبلغ '+j.name,top:`<div class="kv"><div><small>المبلغ المستلم</small><b class="num">${money(amount)}</b></div><div><small>ما دفعته حتى الآن</small><b class="num">${money(paid)}</b></div></div>`,
    fields:[{k:'mode',label:'هل أستقطع ما دفعته من الادخار؟',type:'chips',options:[['settle','نعم (موصى به)'],['full','لا']],
      hint:`نعم: يُطرح ${money(Math.min(paid,amount))} من ادخارك، ${adv?`والباقي ${money(adv)} سلفة من الجمعية تسددها بأقساطك القادمة، وهذه الأقساط لا تُحسب ادخاراً`:'ولا يتغير شيء آخر'}. لا: يُطرح المبلغ كله من الادخار.`},
      {k:'w',label:'استلمته في',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{mode:'settle',w:j.walletId||lastWallet()},submit:'تسجيل الاستلام',
    onSave:v=>{const w=wById(v.w),cv=n=>fromIQD(n,w.currency);
      if(v.mode==='settle'){const back=Math.min(paid,amount);
        if(back>0)addTx({type:'unsave',amount:cv(back),walletId:w.id,date:v.date,note:`استلامي من ${j.name} · استقطاع ما دفعته`,ref:recvRef});
        if(adv>0)addTx({type:'borrow',amount:cv(adv),walletId:w.id,date:v.date,note:`استلامي من ${j.name} · سلفة تُسدد بالأقساط`,ref:{...recvRef,kind:'jamadv'}});
        j[flag]=true}
      else addTx({type:'unsave',amount:cv(amount),walletId:w.id,date:v.date,note:`استلامي من ${j.name}`,ref:recvRef});
      save();render(false);toast(doneMsg)}})}
function undoReceive(j,recvKind,flag,match){
  S.tx=S.tx.filter(t=>!((t.ref&&t.ref.id===j.id)&&(t.ref.kind===recvKind||t.ref.kind==='jamadv')&&match(t)));
  if(j[flag]){const ins=recvKind==='jampr'?'jamp':'jamme';S.tx.forEach(t=>{if(t.type==='repay'&&refIs(t,ins,{id:j.id})){t.type='save';t.note=t.note.replace(' · سداد بعد الاستلام','')}})}
  j[flag]=false}
ACT.jpPay=d=>{const j=jamById(PARAM),i=+d.i,ex=jpPaid(j,i);
  if(ex){if(confirm('إلغاء دفع '+jLabel(j,i)+'؟')){removeTx(ex.id);save();render(false)}return}
  const after=!!j.settled;
  pickWallet(`قسط ${jLabel(j,i)}`,j.share,(wid,date)=>{addTx({type:after?'repay':'save',amount:fromIQD(j.share,wById(wid).currency),walletId:wid,date,note:`قسط ${j.name} · ${jLabel(j,i)}${after?' · سداد بعد الاستلام':''}`,ref:{kind:'jamp',id:j.id,idx:i}});
    save();render(false);toast(after?'سُجّل القسط (سداد لما استلمته — ليس ادخاراً) ✓':'سُجّل القسط كادخار ✓')},j.walletId,jMonthDate(j,i))};
ACT.jpRecv=()=>{const j=jamById(PARAM),ex=jpRecv(j)||S.tx.find(t=>refIs(t,'jamadv',{id:j.id}));
  if(ex){if(confirm('إلغاء تسجيل الاستلام؟ ستعود أقساطك اللاحقة ادخاراً.')){undoReceive(j,'jampr','settled',()=>true);save();render(false)}return}
  const paid=sumTx(t=>refIs(t,'jamp',{id:j.id}));
  receiveFlow(j,j.recvAmount,paid,{kind:'jampr',id:j.id},'settled','سُجّل الاستلام ✓')};
ACT.jst=(orig=>d=>{const j=jamById(PARAM),i=clamp(JIDX[j.id],0,j.months-1),mem=jMem(j,d.mid),st=jStatus(j,i,d.mid);
  if(mem.isMe&&st==='unpaid'){const after=!!j.meSettled;
    return pickWallet('من أي محفظة دفعت قسطك؟',jDue(j,mem),(wid,date)=>{j.pay[i]=j.pay[i]||{};j.pay[i][mem.id]='paid';
      addTx({type:after?'repay':'save',amount:fromIQD(jDue(j,mem),wById(wid).currency),walletId:wid,date,note:`قسطي في ${j.name} · ${jLabel(j,i)}${after?' · سداد بعد الاستلام':''}`,ref:{kind:'jamme',id:j.id,idx:i,mid:mem.id}});
      save();render(false);toast(after?'سُجّل قسطك (سداد لما استلمته) ✓':'سُجّل قسطك كادخار ✓')},null,jMonthDate(j,i))}
  return orig(d)})(ACT.jst);
ACT.jdel=(orig=>d=>{const j=jamById(PARAM),i=+d.i,t=j.turns[i]||[],me=t.find(x=>jMem(j,x.m).isMe);
  if(j.delivered[i]){if(!confirm('إلغاء تسجيل التسليم؟'))return;delete j.delivered[i];if(me)undoReceive(j,'jamrecv','meSettled',x=>x.ref.idx===i);save();render(false);return}
  if(!me)return orig(d);
  const meM=jMem(j,me.m),paid=sumTx(x=>refIs(x,'jamme',{id:j.id})&&x.type==='save');
  receiveFlow(j,me.f*jPayout(j),paid,{kind:'jamrecv',id:j.id,idx:i},'meSettled','سُجّل استلامك ✓');
  const _f=FORM.onSave;FORM.onSave=v=>{j.delivered[i]=true;return _f(v)}})(ACT.jdel);
jamZakat=function(){let rec=0,owe=0;
  S.jams.forEach(j=>{const ins=j.mode==='part'?'jamp':'jamme',rv=j.mode==='part'?'jampr':'jamrecv';
    const saved=sumTx(t=>t.type==='save'&&refIs(t,ins,{id:j.id}))-sumTx(t=>t.type==='unsave'&&refIs(t,rv,{id:j.id}));
    const adv=sumTx(t=>refIs(t,'jamadv',{id:j.id}))-sumTx(t=>t.type==='repay'&&refIs(t,ins,{id:j.id}));
    if(saved>0)rec+=saved;else owe+=-saved;if(adv>0)owe+=adv});
  return {rec,owe}};

/* ---------- quick amounts (charity, commitments) ---------- */
function quickAmts(list){return {k:'qa',type:'html',html:`<div class="qamt">${list.filter(x=>x[1]>0).map(([l,a])=>`<button type="button" data-a="${Math.round(a)}">${l}<b class="num">${money(a)}</b></button>`).join('')}<button type="button" data-a="">مبلغ آخر</button></div>`}}
function bindQuick(fr){$$('.qamt button',fr).forEach(b=>b.onclick=e=>{e.preventDefault();const i=fr.elements.amount;i.value=b.dataset.a;i.dispatchEvent(new Event('input',{bubbles:true}));
  $$('.qamt button',fr).forEach(x=>x.classList.toggle('on',x===b));if(!b.dataset.a)i.focus()})}
ACT.sadAdd=()=>{if(!S.wallets.length){toast('أضف محفظة أولاً');return}
  const [f,t]=monthRange(...NOWK().split('-').map(Number)),tg=sadaqaBase(f,t)*(+S.settings.sadaqaPct||0)/100,gv=sum(sadaqaTx(f,t),txIQD),rem=Math.max(0,tg-gv);
  const tos=[...new Set(S.tx.filter(x=>x.catId==='e_sadaqa'&&x.to).map(x=>x.to))];
  form({title:'تسجيل صدقة',top:tg?`<p class="muted" style="font-size:12px;margin-top:6px">هدف هذا الشهر ${money(tg)} · أعطيت ${money(gv)} · المتبقي ${money(rem)}</p>`:'',
    fields:[quickAmts([['المتبقي من الشهر',rem],['نصف المتبقي',rem/2],['هدف الشهر كاملاً',tg],['ربع الهدف',tg/4]]),
    {k:'amount',label:'المبلغ أو قيمته',type:'amount',req:true,focus:!tg},{k:'to',label:'لمن أعطيتها',type:'list',options:tos,ph:'عائلة محتاجة، جامع، يتيم...'},
    {k:'what',label:'بماذا',type:'chips',options:WHAT},{k:'whatDesc',label:'التفاصيل',ph:'مثلاً: سلة غذائية'},{k:'walletId',label:'من محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{what:'نقد',walletId:lastWallet()},submit:'تسجيل',after:bindQuick,
    onSave:v=>{addTx({type:'expense',amount:v.amount,walletId:v.walletId,catId:'e_sadaqa',date:v.date,to:v.to,what:v.what,whatDesc:v.whatDesc,note:'صدقة'+(v.to?' · '+v.to:''),ref:{kind:'sadaqa'}});save();render(false);toast('تقبّل الله ✓')}})};
ACT.payCommit=d=>{const c=commitById(d.id),mk=mkey(...VM),ex=commitPaidTx(c,mk);
  if(ex){if(confirm('إلغاء تسجيل دفع هذا الالتزام لهذا الشهر؟')){removeTx(ex.id);save();render(false);toast('أُلغي الدفع')}return}
  const def=mk===NOWK()?TODAY():`${mk}-${pad(Math.min(c.day,28))}`,cur=(wById(c.walletId)||{}).currency,full=fromIQD(c.amount,cur);
  form({title:'دفع: '+c.name,fields:[quickAmts([['المبلغ كاملاً',full],['النصف',full/2]]),{k:'amount',label:'المبلغ',type:'amount',req:true},{k:'walletId',label:'من محفظة',type:'select',options:walletOpts()},{k:'date',label:'التاريخ',type:'date'}],
    values:{amount:full,walletId:c.walletId||lastWallet(),date:def},submit:'تسجيل الدفع',after:bindQuick,
    onSave:v=>{addTx({type:'expense',amount:v.amount,walletId:v.walletId,catId:c.catId,personId:c.personId,date:v.date,note:c.name+(Math.abs(v.amount-full)>0.5?` (${v.amount<full?'جزئي':'زائد'})`:''),ref:{kind:'commit',id:c.id,month:mk}});save();render(false);toast('سُجّل الدفع ✓')}})};

/* ---------- encrypted sync between my devices (GitHub Gist) ---------- */
const SK='khizana_sync',SFILE='khizana-sync.json';
let SY={};try{SY=JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){SY={}}
const saveSY=()=>{try{localStorage.setItem(SK,JSON.stringify(SY))}catch(e){}};
if(!SY.device){const ua=navigator.userAgent;SY.device=(/iPhone/.test(ua)?'آيفون':/iPad/.test(ua)?'آيباد':/Android/.test(ua)?'أندرويد':/Mac/.test(ua)?'ماك':/Windows/.test(ua)?'ويندوز':'جهاز')+'-'+Math.random().toString(36).slice(2,6);saveSY()}
const _te={encode:x=>new TextEncoder().encode(x)},_td={decode:x=>new TextDecoder().decode(x)};
const toB64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const fromB64=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
async function skey(pass,salt){const base=await crypto.subtle.importKey('raw',_te.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(at){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await skey(SY.pass,salt),_te.encode(JSON.stringify(S))));
  return JSON.stringify({app:'khizana',v:1,updatedAt:at,device:SY.device,salt:toB64(salt),iv:toB64(iv),data:toB64(ct)})}
async function unseal(txt){const o=JSON.parse(txt);let pt;
  try{pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(o.iv)},await skey(SY.pass,fromB64(o.salt)),fromB64(o.data))}catch(e){const er=new Error('كلمة سر المزامنة غير صحيحة');er.code='pass';throw er}
  return {meta:o,data:JSON.parse(_td.decode(pt))}}
async function gh(path,opt={}){const r=await fetch('https://api.github.com'+path,{...opt,headers:{Authorization:'Bearer '+SY.token,Accept:'application/vnd.github+json',...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok){const e=new Error(r.status===401?'التوكن غير صالح أو منتهي':r.status===404?'لم يُعثر على ملف المزامنة':'خطأ من GitHub ('+r.status+')');e.status=r.status;throw e}return r.json()}
async function ghFind(){for(let p=1;p<=5;p++){const l=await gh(`/gists?per_page=100&page=${p}`);const g=l.find(x=>x.files&&x.files[SFILE]);if(g)return g.id;if(l.length<100)break}return null}
async function ghRead(){const g=await gh('/gists/'+SY.gist),f=g.files&&g.files[SFILE];if(!f)return null;return f.truncated?await (await fetch(f.raw_url)).text():f.content}
const ghWrite=txt=>gh('/gists/'+SY.gist,{method:'PATCH',body:JSON.stringify({files:{[SFILE]:{content:txt}}})});
const ghCreate=txt=>gh('/gists',{method:'POST',body:JSON.stringify({description:'خِزانة — مزامنة مشفّرة (لا تحذف)',public:false,files:{[SFILE]:{content:txt}}})});
let APPLYING=false,SYBUSY=false,SYT=null,BOOTED=false;
save=(o=>function(){o();if(!APPLYING&&BOOTED&&SY.on){SY.localAt=Date.now();SY.dirty=true;saveSY();clearTimeout(SYT);SYT=setTimeout(()=>syncNow(),2500)}})(save);
function applyRemote(r){APPLYING=true;S=r.data;normalize();save();APPLYING=false;SY.syncedAt=r.meta.updatedAt;SY.localAt=r.meta.updatedAt;SY.dirty=false;SY.last=Date.now();SY.err='';saveSY();
  try{applyTheme();greet()}catch(e){}render(false);toast('وصلت آخر التعديلات من '+(r.meta.device||'جهازك الآخر')+' ✓')}
function syncBadge(){const el=$('#syncDot');if(el){el.className='sync-dot '+(!SY.on?'':SY.err?'err':SY.dirty?'wait':'ok');el.title=!SY.on?'':SY.err||(SY.dirty?'بانتظار المزامنة':'متزامن')}
  if(VIEW==='set'){const st=$('#syncState');if(st)st.innerHTML=syncStateHTML()}}
async function syncNow(manual){if(!SY.on||SYBUSY)return;if(!navigator.onLine){SY.err='بدون إنترنت — ستتم المزامنة عند عودة الاتصال';syncBadge();return}
  SYBUSY=true;try{
    const txt=await ghRead();let remote=null;if(txt){const m=JSON.parse(txt);if(m.updatedAt>(SY.syncedAt||0)&&m.device!==SY.device)remote=await unseal(txt)}
    if(remote){if(!SY.dirty){applyRemote(remote);SYBUSY=false;return}SYBUSY=false;return syncConflict(remote)}
    if(SY.dirty||manual){const at=SY.localAt||Date.now();await ghWrite(await seal(at));SY.syncedAt=at;SY.dirty=false}
    SY.last=Date.now();SY.err='';saveSY();if(manual)toast('تمت المزامنة ✓')}
  catch(e){SY.err=e.message||'تعذّرت المزامنة';saveSY();if(manual)toast(SY.err)}
  SYBUSY=false;syncBadge()}
function syncConflict(remote){openSheet(`${sheetHead('تعديلات على جهازين')}<p class="muted" style="font-size:13px;line-height:1.9;margin-top:8px">عدّلت البيانات على هذا الجهاز وعلى «${esc(remote.meta.device||'جهاز آخر')}» قبل أن تتزامن. أي نسخة تعتمد؟ (النسخة الأخرى تُستبدل)</p>
  <div class="kv"><div><small>هذا الجهاز</small><b>${dg(S.tx.length)} حركة</b></div><div><small>الجهاز الآخر</small><b>${dg((remote.data.tx||[]).length)} حركة · ${new Date(remote.meta.updatedAt).toLocaleString('ar-IQ')}</b></div></div>
  <div class="btns"><button class="btn gold" data-act="syKeepMine">نسخة هذا الجهاز</button><button class="btn ghost" data-act="syTakeRemote">نسخة الجهاز الآخر</button></div>`);
  ACT.syTakeRemote=()=>{closeSheet();applyRemote(remote)};ACT.syKeepMine=async()=>{closeSheet();SY.syncedAt=remote.meta.updatedAt;SY.dirty=true;SY.localAt=Date.now();saveSY();await syncNow(true)}}
function syncStateHTML(){if(!SY.on)return '<span class="muted">غير مفعّلة</span>';
  return `<span class="${SY.err?'out':'in'}">${SY.err?esc(SY.err):SY.dirty?'بانتظار الرفع…':'متزامن ✓'}</span><br><small class="muted">${SY.last?'آخر مزامنة '+new Date(SY.last).toLocaleString('ar-IQ',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}):''} · هذا الجهاز: ${esc(SY.device)}</small>`}
ACT.syncSetup=()=>form({title:'ربط المزامنة بين أجهزتي',top:`<div class="card flat" style="margin-top:10px;font-size:12px;line-height:1.9">
  <b>كيف تعمل؟</b> تُشفَّر بياناتك على جهازك بكلمة سر تختارها، ثم تُحفظ في ملف خاص بحسابك على GitHub، وكل جهاز تربطه بنفس التوكن ونفس كلمة السر يتزامن تلقائياً عند كل تعديل.<br>
  <b>التوكن:</b> افتح <a href="https://github.com/settings/tokens/new?scopes=gist&description=Khizana%20sync" target="_blank" rel="noopener" style="color:var(--gold)">هذا الرابط</a>، اختر صلاحية <b class="num">gist</b> فقط ومدة بلا انتهاء، ثم انسخ التوكن هنا. استخدم نفس التوكن على كل أجهزتك.<br>
  <b>كلمة السر:</b> لا تُرسل لأي مكان، وإذا نسيتها لا يمكن فتح النسخة المحفوظة.</div>`,
  fields:[{k:'token',label:'توكن GitHub',type:'password',req:true,ph:'ghp_…'},{k:'pass',label:'كلمة سر المزامنة',type:'password',req:true,ph:'نفسها على كل أجهزتك'}],values:{token:SY.token||'',pass:SY.pass||''},submit:'ربط وتفعيل',
  onSave:v=>{(async()=>{const old={...SY};SY.token=v.token;SY.pass=v.pass;toast('جارٍ الربط…');
    try{await gh('/user');SY.gist=await ghFind();
      if(SY.gist){const txt=await ghRead();const r=txt?await unseal(txt):null;SY.on=true;
        const mine=S.tx.length+S.wallets.length;
        if(r&&mine){SY.syncedAt=0;SY.dirty=true;saveSY();syncConflict(r)}else if(r){applyRemote(r)}else{SY.dirty=true;SY.localAt=Date.now();saveSY();await syncNow(true)}}
      else{const at=Date.now();const g=await ghCreate(await seal(at));SY.gist=g.id;SY.on=true;SY.syncedAt=at;SY.localAt=at;SY.dirty=false;SY.last=Date.now();SY.err='';saveSY();toast('فُعّلت المزامنة ✓ — اربط أجهزتك الأخرى بنفس التوكن وكلمة السر')}
      saveSY();render(false);syncBadge()}
    catch(e){SY=old;saveSY();toast(e.message||'تعذّر الربط')}})()}});
ACT.syncNowBtn=()=>syncNow(true);
ACT.syncOff=()=>{if(!confirm('إيقاف المزامنة على هذا الجهاز؟ (تبقى بياناتك كما هي)'))return;SY={device:SY.device};saveSY();render(false);syncBadge()};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow()});
addEventListener('online',()=>syncNow());
setInterval(()=>{if(document.visibilityState==='visible')syncNow()},60000);

/* ---------- rating, review & contact ---------- */
const SOCIAL={instagram:'https://www.instagram.com/h.nj2',linkedin:'https://www.linkedin.com/in/hnj2',email:'haidernassef4@gmail.com'};
let RATE=0;
function reviewHTML(){return `<div class="card flat"><p style="font-size:13px;line-height:1.8">رأيك يطوّر ${APP}. قيّم التطبيق واكتب ملاحظتك، وتصلني على البريد مباشرة.</p>
  <div class="stars" id="stars">${[1,2,3,4,5].map(i=>`<button data-act="rate" data-n="${i}" class="${i<=RATE?'on':''}" aria-label="${i}">★</button>`).join('')}</div>
  <textarea id="revTxt" rows="3" class="rev" placeholder="ما الذي أعجبك؟ وما الذي تقترح إضافته أو تحسينه؟"></textarea>
  <button class="btn gold" style="margin-top:10px" data-act="sendRev">✉️ إرسال التقييم</button>
  <div class="social">${SOCIAL.instagram?`<a class="s-ig" href="${SOCIAL.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${IC_IG}<span>إنستغرام</span></a>`:''}${SOCIAL.linkedin?`<a class="s-li" href="${SOCIAL.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn">${IC_LI}<span>لينكدإن</span></a>`:''}<a class="s-em" href="mailto:${SOCIAL.email}" aria-label="Email">${IC_EM}<span>البريد</span></a></div>
  <p class="soc-mail num">${SOCIAL.email}</p></div>`}
const IC_IG=`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>`;
const IC_LI=`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11H3zM9.5 9.75h3.8v1.5h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4z"/></svg>`;
const IC_EM=`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
ACT.rate=d=>{RATE=+d.n;$$('#stars button').forEach((b,i)=>b.classList.toggle('on',i<RATE))};
ACT.sendRev=()=>{if(!RATE){toast('اختر عدد النجوم أولاً');return}const t=($('#revTxt')||{}).value||'';
  location.href=`mailto:${SOCIAL.email}?subject=${encodeURIComponent(`تقييم ${APP} — ${'★'.repeat(RATE)}${'☆'.repeat(5-RATE)}`)}&body=${encodeURIComponent(`التقييم: ${RATE} من 5\n\n${t}\n\n— ${APP} ${APP_VER} · ${SY.device}`)}`};

/* ---------- install guide (first open in the browser) ---------- */
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/Android/i.test(navigator.userAgent);
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e});
function installGuide(force){
  if(!force){if(isStandalone()||!(isIOS||isAndroid))return;try{if(localStorage.getItem('khizana_noinstall'))return}catch(e){}}
  const ios=`<div class="ist"><b>📱 الآيفون والآيباد (Safari)</b><ol>
    <li>اضغط زر <b>المشاركة</b> <span class="key">⬆</span> — تجده أسفل الشاشة أو بجانب شريط العنوان.<br><small>في iOS 26 قد يظهر زر النقاط <span class="key">⋯</span> بجانب العنوان: اضغطه ثم «مشاركة». وإن لم تجد ⋯ فاضغط زر المشاركة مباشرة.</small></li>
    <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> · <span class="en">Add to Home Screen</span><br><small>إن لم تظهر مرّر القائمة للأسفل أو اضغط «عرض المزيد · View More».</small></li>
    <li>أبقِ «فتح كتطبيق ويب» مفعّلاً واضغط <b>«إضافة»</b> · <span class="en">Add</span></li></ol></div>`;
  const and=`<div class="ist"><b>🤖 الأندرويد (Chrome)</b><ol>
    <li>اضغط <span class="key">⋮</span> أعلى المتصفح.</li>
    <li>اختر <b>«تثبيت التطبيق»</b> · <span class="en">Install app</span> — أو «إضافة إلى الشاشة الرئيسية» · <span class="en">Add to home screen</span></li>
    <li>اضغط <b>«تثبيت»</b> · <span class="en">Install</span></li></ol></div>`;
  openSheet(`${sheetHead('ثبّت خِزانة على شاشتك')}<p class="muted" style="font-size:13px;margin-top:6px;line-height:1.8">ليفتح بشاشة كاملة مثل أي تطبيق، ويعمل بدون إنترنت:</p>
    ${BIP&&!isIOS?'<button class="btn gold" style="margin-top:12px" data-act="bip">⬇ تثبيت الآن</button>':''}${force?ios+and:isIOS?ios:and}
    <div class="btns"><button class="btn gold" data-act="close">فهمت</button>${force?'':'<button class="btn ghost" data-act="noInstall">لا تُظهرها مجدداً</button>'}</div>`)}
ACT.noInstall=()=>{try{localStorage.setItem('khizana_noinstall','1')}catch(e){}closeSheet()};
ACT.bip=async()=>{if(!BIP)return;BIP.prompt();try{await BIP.userChoice}catch(e){}BIP=null;closeSheet()};
ACT.installHelp=()=>installGuide(true);

/* ================= الشرح التفاعلي داخل كل تبويب ================= */
const sq=(s)=>()=>$('#view '+s);
const sh=(txt)=>()=>[...$$('#view .sec')].find(s=>{const h=s.querySelector('.sec-h h2');return h&&h.textContent.includes(txt)});
const sc=(s)=>()=>{const e=$('#view '+s);return e&&(e.closest('.sec')||e)};
const sn=(s)=>()=>$(s);
const TOURS={
 home:[
  {t:null,h:'أهلاً بك في خِزانة 👋',x:'جولة قصيرة في الشاشة الرئيسية. اضغط «التالي» للمتابعة، وتستطيع إعادتها متى شئت من زر ❔ في الأعلى.'},
  {t:sq('.month'),h:'اختيار الشهر',x:'كل أرقام الصفحة تخص الشهر الظاهر هنا. تنقّل بالسهمين بين الأشهر لترى أي شهر سابق.'},
  {t:sq('.hero'),h:'إجمالي أموالك',x:'مجموع أرصدة كل محافظك وبطاقاتك محوّلاً إلى الدينار بسعر الصرف، وتحته دخل الشهر ومصروفه وادخاره. الديون التي عليك لا تُطرح من هذا الرقم.'},
  {t:sh('محافظي'),h:'محافظك وبطاقاتك',x:'اسحب البطاقات جانبياً. اضغط أي بطاقة لترى رصيدها وحركتها لكل شهر على حدة.'},
  {t:sq('.qrow'),h:'تسجيل سريع',x:'مصروف أو دخل أو تحويل بين محفظتين: اكتب المبلغ، واختر المحفظة والفئة ولمن صرفت، ثم احفظ.'},
  {t:sh('الصرف اليومي'),h:'الصرف اليومي',x:'مصروف الشهر حسب الفئة، والأشرطة توضح أين يذهب أغلب مالك.'},
  {t:sh('لمن صرفت'),h:'لمن صرفت',x:'توزيع المصروف بين: لي، للبيت، للعائلة، أو أشخاص محددين.'},
  {t:sh('الصدقة'),h:'الصدقة الشهرية',x:'كم أعطيت من هدف صدقتك لهذا الشهر.'},
  {t:sh('الالتزامات'),h:'الالتزامات الشهرية',x:'المصاريف الثابتة كل شهر (مولدة، إنترنت، مصروف للوالد…) وما دُفع منها.'},
  {t:sh('أهداف'),h:'أهداف الادخار',x:'تقدّم كل هدف والموعد المتوقع للوصول إليه.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'الدخل مقابل المصروف لآخر ستة أشهر. اضغط أي عمود لرؤية رقمه.'},
  {t:sq('[data-act="report"][data-s="all"]'),h:'التقرير الشامل',x:'تقرير يجمع كل الأقسام لأي فترة تختارها، وتصدّره PDF أو Excel.'},
  {t:sn('nav .fabbtn'),h:'زر الأقسام',x:'من هنا تصل لكل الأقسام: المحافظ، الادخار، الجمعيات، العقارات، الديون، الزكاة… وتضيف حركة جديدة.'},
  {t:sn('nav [data-nav="set"]'),h:'الإعدادات',x:'اسمك، سعر الصرف، المظهر، المزامنة بين أجهزتك، النسخ الاحتياطي، والتقييم.'},
  {t:sn('#helpBtn'),h:'الشرح متاح دائماً',x:'في أي صفحة اضغط ❔ ليشرح لك محتواها خطوة بخطوة.'}],
 wallets:[
  {t:sq('.page-title'),h:'المحافظ والبطاقات',x:'كل بطاقة أو محفظة إلكترونية أو كاش أو حساب مصرفي تديره هنا بشكل مستقل. «＋ محفظة» لإضافة جديدة، و«تقرير» لتقرير المحافظ.'},
  {t:sq('.month'),h:'رصيد أي شهر',x:'الأرصدة تُعرض كما كانت في نهاية الشهر المختار، فتعرف كم كان عندك في أي شهر سابق.'},
  {t:sq('.hero'),h:'المجموع',x:'مجموع الأرصدة بالدينار وما يعادله بالدولار، وتوزيعه حسب العملة.'},
  {t:sq('.wlist'),h:'بطاقاتك',x:'كل بطاقة برصيدها وما صُرف منها هذا الشهر. اضغط أي بطاقة لفتح تفاصيلها شهراً بشهر.'},
  {t:sh('حركة كل محفظة'),h:'حركة كل محفظة',x:'الداخل والخارج لكل محفظة في الشهر المختار.'}],
 wallet:[
  {t:sq('.w'),h:'رصيد البطاقة',x:'الرصيد الحالي، أو الرصيد في نهاية الشهر الذي تختاره من الأعلى.'},
  {t:sq('.kpis'),h:'ملخص الشهر',x:'رصيد أول الشهر + الداخل − الخارج = رصيد آخر الشهر.'},
  {t:sh('كل شهر على حدة'),h:'كل شهر على حدة',x:'جدول لكل شهر: أول الشهر، الداخل، الخارج، آخر الشهر. اضغط أي شهر لعرض حركاته.'},
  {t:sh('الحركات'),h:'حركات البطاقة',x:'كل حركات هذه البطاقة في الشهر المختار. اضغط أي حركة لتعديلها أو حذفها.'},
  {t:sq('.page-title .ph-btns'),h:'تعديل وتقرير',x:'«تعديل» لتغيير الاسم أو الرصيد الافتتاحي أو اللون، و«تقرير» لتقرير هذه البطاقة PDF أو Excel.'}],
 savings:[
  {t:sq('.page-title'),h:'الادخار',x:'كل مدخراتك في مكان واحد. «إيداع» يضيف للادخار العام من أي محفظة، و«سحب» يعيده لها.'},
  {t:sq('.hero'),h:'مجموع مدخراتك',x:'الأهداف + أقساط الجمعيات + الادخار العام، وادخار هذا الشهر، ونسبة ادخارك من الدخل.'},
  {t:sh('أين مدخراتك'),h:'أين مدخراتك',x:'توزيع المدخرات بين الأهداف والجمعيات والادخار العام. اضغط أي بند لفتحه.'},
  {t:sh('الادخار الشهري'),h:'الادخار الشهري',x:'كم ادّخرت في كل شهر خلال الأشهر الأخيرة.'},
  {t:sh('حركات الادخار'),h:'حركات الادخار',x:'كل إيداع وسحب وقسط جمعية في الشهر المختار.'}],
 tx:[
  {t:sq('.seg'),h:'فلترة الحركات',x:'اعرض الكل أو المصروف فقط أو الدخل أو التحويلات أو الحركات الأخرى (ادخار، ديون).'},
  {t:sq('.kpis'),h:'ملخص الشهر',x:'دخل الشهر ومصروفه.'},
  {t:sc('.li'),h:'الحركات حسب اليوم',x:'الحركات مجمّعة حسب اليوم. اضغط أي حركة لتعديلها أو حذفها.'}],
 cats:[
  {t:sq('.seg'),h:'نوع الفئات',x:'فئات الصرف أو مصادر الدخل.'},
  {t:sq('.card'),h:'التوزيع',x:'نسبة كل فئة من مجموع الشهر.'},
  {t:sh('التفاصيل'),h:'الفئات',x:'اضغط أي فئة لتعديل اسمها وأيقونتها وحدّها الشهري. وتستطيع إضافة فئة جديدة من «＋» أو من شاشة التسجيل نفسها.'}],
 fam:[
  {t:sq('.hero'),h:'العائلة والأصدقاء',x:'ما صرفته على العائلة والأصدقاء هذا الشهر.'},
  {t:sc('.av'),h:'كل شخص',x:'الصرف على كل شخص هذا الشهر. «＋ التزام له» لمبلغ ثابت شهري (راتب، دراسة، مشروع)، و«＋ مصروف له» لصرف مباشر.'},
  {t:sh('المقارنة'),h:'المقارنة',x:'مقارنة الصرف بين الأشخاص.'}],
 commit:[
  {t:sq('.hero'),h:'الالتزامات الشهرية',x:'مجموع الالتزامات الثابتة لهذا الشهر وكم دُفع منها.'},
  {t:sh('القائمة'),h:'القائمة',x:'كل التزام بيوم دفعه ومحفظته. اضغط «دفع» لتسجيل دفعة الشهر، ويمكنك دفع مبلغ مختلف إن تغيّر.'},
  {t:sh('الالتزام بالدفع'),h:'الالتزام بالدفع',x:'نسبة ما دفعته من التزاماتك في الأشهر الأخيرة.'}],
 goals:[
  {t:sq('.hero'),h:'أهداف الادخار',x:'مجموع ما ادخرته في الأهداف مقابل المستهدف.'},
  {t:sc('.goal'),h:'كل هدف',x:'الحلقة نسبة الإنجاز. «إيداع» و«سحب» من أي محفظة، والموعد المتوقع للوصول حسب معدل ادخارك، والمطلوب شهرياً إن حددت موعداً.'},
  {t:sh('ادخارك الشهري'),h:'ادخارك الشهري',x:'ما ادخرته شهرياً في الأهداف والجمعيات.'}],
 jam:[
  {t:sq('.page-title'),h:'الجمعيات',x:'«＋ جمعية» لإضافة جمعية تديرها أنت، أو جمعية تشارك فيها.'},
  {t:sq('.hero'),h:'ملخص الشهر',x:'ما جُمع هذا الشهر في الجمعيات التي تديرها.'},
  {t:sc('.seg'),h:'جمعياتك',x:'بدّل بين: أديرها، أشارك فيها، منتهية. اضغط أي جمعية لفتحها.'},
  {t:sh('نسبة التحصيل'),h:'نسبة التحصيل',x:'نسبة ما دُفع في كل جمعية هذا الشهر.'}],
 jamd:[
  {t:sq('.month'),h:'الدورات',x:'تنقّل بين أشهر الجمعية (الدورات).'},
  {t:sq('.hero'),h:'بيانات الجمعية',x:'تاريخ البداية وقيمة السهم ومبلغ الاستلام.'},
  {t:sh('مستلم'),h:'مستلم الدورة',x:'من يستلم هذا الشهر، مع تحقق تلقائي: مجموع الأسهم = عدد الأشهر، وكل دورة = سهم كامل.'},
  {t:sh('الأعضاء'),h:'الأعضاء',x:'اضغط حالة العضو لتتحول: لم يدفع ← دفع ← دفعتُ عنه (يُسجَّل ديناً لك عليه). العضو بسهم ونصف يُكتب مرة واحدة، و«📍 ترتيب» يحدد شهر استلام كل سهم أو نصف سهم.'},
  {t:sh('جدول الاستلام'),h:'جدول الاستلام',x:'ترتيب الاستلام لكل الدورات. «🎲 قرعة» لترتيب عشوائي عادل، أو «تلقائي»، أو «تبديل الترتيب».'},
  {t:sc('[data-act="jpPay"]'),h:'أقساطك',x:'اضغط أي شهر لتسجيل قسطه، فيُحسب ادخاراً من محفظتك في ذلك الشهر.'},
  {t:sq('[data-act="jpRecv"]'),h:'الاستلام',x:'عند الاستلام يسألك: «هل أستقطع ما دفعته وأضيف المبلغ المستلم؟». بعد «نعم» لا يُحسب المبلغ مرتين، والأقساط اللاحقة تُسجَّل سداداً للجمعية لا ادخاراً.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'نسب الدفع والتحصيل.'}],
 prop:[
  {t:sq('.page-title'),h:'العقارات',x:'«＋ عقار»: تكتب النوع والعنوان والتفاصيل وعدد المحلات والشقق والبيوت فقط، ثم تُدخل كل وحدة على حدة.'},
  {t:sq('.hero'),h:'إيجارات الشهر',x:'ما استلمته من إيجارات هذا الشهر مقابل المتوقع.'},
  {t:sc('[data-act="unit"]'),h:'مخطط الوحدات',x:'كل مربع وحدة، ولونه يوضح حالتها: مستلم، متأخر، لم يحن، شاغر، أو «أكمل البيانات» للوحدة الجديدة. اضغط الوحدة لإدخال إيجارها ومستأجرها وعقدها، أو لتسجيل استلام الإيجار.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'نسبة الإشغال والتحصيل والدخل السنوي المتوقع.'}],
 debts:[
  {t:sq('.page-title'),h:'الديون والأقساط',x:'«＋ دين»: لي عند شخص، أو عليّ لشخص، أو شراء بالأقساط مع جدول أقساطه.'},
  {t:sq('.hero'),h:'الملخص',x:'ما لك عند الناس، وما عليك، وأقساط الشهر، والمتأخر.'},
  {t:sq('p.muted'),h:'ملاحظة مهمة',x:'ما عليك من ديون لا يُطرح من إجمالي أموالك، لأنك تسدّده من البطاقة أو الكاش أو أي مصدر آخر.'},
  {t:sc('.seg'),h:'التبويبات',x:'لي، عليّ، أقساط، الأشخاص (كشف حساب ونسبة الأمان لكل مقترض)، مسددة. اضغط أي دين لتسجيل دفعة من المحفظة التي تختارها.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'توزيع الديون حسب الأشخاص.'}],
 inv:[
  {t:sq('.hero'),h:'الاستثمارات',x:'القيمة الحالية لكل استثماراتك ورأس المال والعائد.'},
  {t:sc('.kv'),h:'كل استثمار',x:'«تحديث القيمة» لتسجيل قيمته الحالية، و«تسجيل عائد» ليدخل في دخلك ومحفظتك.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'العوائد الشهرية.'}],
 sadaqa:[
  {t:sq('.page-title'),h:'الصدقات',x:'«＋ صدقة» للتسجيل، و«النسبة» لتحديد نسبة صدقتك من الدخل.'},
  {t:sq('.hero'),h:'هدف الشهر',x:'الهدف = النسبة × دخل الشهر، وكم أعطيت، والمتبقي.'},
  {t:sh('صدقات'),h:'صدقات الشهر',x:'عند التسجيل تختار مبلغاً سريعاً (المتبقي أو نصفه أو الهدف كاملاً) أو تكتب أي مبلغ تريده، أقل أو أكثر، ولمن وبماذا.'},
  {t:sh('الإحصائيات'),h:'الإحصائيات',x:'صدقاتك في آخر 12 شهراً.'}],
 zakat:[
  {t:sq('.hero'),h:'الزكاة الواجبة',x:'ربع العُشر (2.5%) من صافي أموالك الزكوية إذا بلغت النصاب، وموعد وجوبها.'},
  {t:sh('الحول'),h:'الحول القمري',x:'بداية الحول بالتقويم الهجري والأيام الباقية. «تغيير» لتحديد تاريخ بداية الحول.'},
  {t:sh('الأموال الزكوية'),h:'الأموال الزكوية',x:'تُحسب تلقائياً من محافظك وأهدافك وجمعياتك وديونك. اضغط أي بند لتعديله، مثل الذهب بالوزن والعيار.'},
  {t:sh('الخصومات'),h:'الخصومات',x:'الديون الحالّة عليك وأقساط الجمعيات المتبقية بعد الاستلام.'},
  {t:sh('إخراج الزكاة'),h:'إخراج الزكاة',x:'سجّل ما أخرجته من الزكاة، فيُخصم من محفظتك ويظهر المتبقي.'},
  {t:sh('أحكام'),h:'أحكام مختصرة',x:'القواعد المعتمدة في الحساب، والخيارات في المسائل الخلافية.'}],
 set:[
  {t:sq('.card.flat'),h:'التخصيص',x:'اسمك، والأرقام عربية أو إنجليزية، وسعر صرف الدولار، والمظهر، وأسلوب الميزانية.'},
  {t:sh('القوائم'),h:'القوائم',x:'الفئات، والالتزامات الشهرية، والعائلة، ونسبة الصدقة، والزكاة.'},
  {t:sh('المزامنة'),h:'المزامنة بين أجهزتك',x:'اربط جهازك بتوكن GitHub وكلمة سر، فتتزامن بياناتك مشفّرة وتلقائياً بعد كل تعديل.'},
  {t:sh('بياناتك'),h:'بياناتك',x:'«تصدير نسخة» احتياطية وحفظها في الملفات أو iCloud، و«استيراد نسخة» لنقلها لجهاز آخر.'},
  {t:sh('الشرح التفاعلي'),h:'الشرح التفاعلي',x:'اختر أي قسم ليفتحه ويشرحه لك خطوة بخطوة.'},
  {t:sh('للتقييم'),h:'للتقييم والمراجعة',x:'قيّم التطبيق واكتب ملاحظتك فتصلني على البريد، وتجد حساباتي في إنستغرام ولينكدإن.'}]
};
const TOUR_NAMES=[['home','🏠 الرئيسية'],['wallets','💳 المحافظ'],['savings','💰 الادخار'],['jam','👥 الجمعيات'],['prop','🏢 العقارات'],['debts','🤝 الديون'],['goals','🎯 الأهداف'],['commit','📌 الالتزامات'],['fam','👨‍👩‍👦 العائلة'],['inv','📈 الاستثمارات'],['sadaqa','🤲 الصدقة'],['zakat','🕌 الزكاة'],['tx','🔁 الحركات'],['cats','🏷️ الفئات'],['set','⚙️ الإعدادات']];
const TK='khizana_tours';let TSEEN={};try{TSEEN=JSON.parse(localStorage.getItem(TK)||'{}')||{}}catch(e){}
const tSeen=v=>{TSEEN[v]=1;try{localStorage.setItem(TK,JSON.stringify(TSEEN))}catch(e){}};
let TR=null;
function tourStart(v){v=v||VIEW;const all=TOURS[v]||[];
  const steps=all.filter(s=>!s.t||s.t());
  if(!steps.length){toast('لا يوجد شرح لهذه الصفحة بعد');return}
  closeSheet();tSeen(v);$('#tourTip')&&$('#tourTip').remove();
  let o=$('#tour');if(!o){o=document.createElement('div');o.id='tour';document.body.appendChild(o)}
  o.innerHTML=`<div class="t-hole"></div><div class="t-card" role="dialog" aria-live="polite"><div class="t-top"><span class="t-n num"></span><button class="t-x" aria-label="إنهاء">✕</button></div><h4></h4><p></p><div class="t-btns"><button class="t-prev">السابق</button><button class="t-next">التالي</button></div><div class="t-dots"></div></div>`;
  o.querySelector('.t-x').onclick=tourEnd;o.querySelector('.t-prev').onclick=()=>tourGo(-1);o.querySelector('.t-next').onclick=()=>tourGo(1);
  o.querySelector('.t-hole').onclick=()=>tourGo(1);
  TR={v,i:0,steps};document.body.classList.add('touring');requestAnimationFrame(()=>o.classList.add('on'));tourShow()}
function tourGo(d){if(!TR)return;const n=TR.i+d;if(n<0)return;if(n>=TR.steps.length){tourEnd();return}TR.i=n;tourShow()}
function tourEnd(){const o=$('#tour');TR=null;document.body.classList.remove('touring');if(o){o.classList.remove('on');setTimeout(()=>o.remove(),300)}}
function tourShow(){const o=$('#tour'),st=TR.steps[TR.i],hole=o.querySelector('.t-hole'),card=o.querySelector('.t-card');
  card.querySelector('h4').textContent=st.h;card.querySelector('p').textContent=st.x;
  card.querySelector('.t-n').textContent=`${dg(TR.i+1)} / ${dg(TR.steps.length)}`;
  card.querySelector('.t-prev').style.visibility=TR.i?'visible':'hidden';
  card.querySelector('.t-next').textContent=TR.i===TR.steps.length-1?'إنهاء ✓':'التالي';
  card.querySelector('.t-dots').innerHTML=TR.steps.map((_,i)=>`<i class="${i===TR.i?'on':''}"></i>`).join('');
  card.classList.remove('in');void card.offsetWidth;card.classList.add('in');
  const el=st.t&&st.t();
  if(!el){hole.style.cssText=`top:${innerHeight/2}px;left:${innerWidth/2}px;width:0;height:0`;card.style.top='';card.style.bottom='';card.classList.add('mid');return}
  card.classList.remove('mid');
  const fixed=!!el.closest('nav,header');
  if(!fixed){const r0=el.getBoundingClientRect(),tall=r0.height>innerHeight*.55;el.scrollIntoView({behavior:'smooth',block:tall?'start':'center'})}
  setTimeout(()=>{if(!TR)return;const r=el.getBoundingClientRect(),p=8,top=Math.max(6,r.top-p),bot=Math.min(innerHeight-6,r.bottom+p),
    l=Math.max(6,r.left-p),rt=Math.min(innerWidth-6,r.right+p);
    hole.style.cssText=`top:${top}px;left:${l}px;width:${rt-l}px;height:${Math.max(0,bot-top)}px`;
    const below=innerHeight-bot,above=top,ch=card.offsetHeight+16;
    if(below>=ch){card.style.top=(bot+10)+'px';card.style.bottom=''}
    else if(above>=ch){card.style.top=(top-card.offsetHeight-10)+'px';card.style.bottom=''}
    else if((top+bot)/2>innerHeight/2){card.style.bottom='';card.style.top='16px'}else{card.style.top='';card.style.bottom='16px'}
  },fixed?60:420)}
addEventListener('keydown',e=>{if(!TR)return;if(e.key==='Escape')tourEnd();else if(e.key==='ArrowLeft')tourGo(1);else if(e.key==='ArrowRight')tourGo(-1)});
addEventListener('resize',()=>{if(TR)tourShow()});
ACT.tour=d=>{if(d&&d.v&&d.v!==VIEW){go(d.v);setTimeout(()=>tourStart(d.v),650)}else tourStart()};
ACT.tourNo=()=>{tSeen(VIEW);const t=$('#tourTip');if(t){t.style.opacity=0;setTimeout(()=>t.remove(),250)}};
/* first visit of a tab → a gentle invitation */
const _render=render;
render=function(anim){_render(anim);
  if(TR&&TR.v!==VIEW)tourEnd();
  if(!TOURS[VIEW]||TSEEN[VIEW]||TR)return;
  if(VIEW==='home'&&!S.wallets.length)return;
  const v=$('#view');if(!v)return;
  v.insertAdjacentHTML('afterbegin',`<div id="tourTip" class="tour-tip"><span>👋 أول مرة هنا؟ دعني أشرح لك هذه الصفحة</span><button class="tt-go" data-act="tour">▶ شرح</button><button class="tt-x" data-act="tourNo" aria-label="لا شكراً">✕</button></div>`)};
function tourSetHTML(){return `<div class="card flat"><p class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:10px">اختر قسماً ليفتحه ويشرح لك كل جزء فيه خطوة بخطوة. وفي أي صفحة اضغط ❔ في الأعلى.</p>
  <div class="tour-chips">${TOUR_NAMES.map(([v,l])=>`<button data-act="tour" data-v="${v}">${l}</button>`).join('')}</div>
  <button class="btn ghost" style="margin-top:12px" data-act="story">📖 قصة خِزانة: كيف بدأت الفكرة</button>
  <button class="btn ghost" style="margin-top:8px" data-act="tourReset">↺ أظهر دعوات الشرح من جديد</button></div>`}
ACT.tourReset=()=>{TSEEN={};try{localStorage.removeItem(TK)}catch(e){}toast('ستظهر دعوة الشرح عند فتح كل قسم ✓')};

/* ================= قصة التطبيق: مسار تفاعلي عند أول فتح ================= */
const STK='khizana_story';
document.head.insertAdjacentHTML('beforeend',`<style>
#story{position:fixed;inset:0;z-index:9500;background:radial-gradient(700px 520px at 85% 0%,rgba(217,180,101,.22),transparent 60%),radial-gradient(700px 600px at 0% 100%,rgba(34,176,131,.2),transparent 60%),linear-gradient(170deg,#0b2a21,#050c0a 70%);color:#f6efdc;
  display:flex;flex-direction:column;opacity:0;transition:opacity .45s;overflow:hidden;touch-action:pan-y}
#story.on{opacity:1}#story.off{opacity:0;pointer-events:none}
#story::before{content:"";position:absolute;inset:0;opacity:.05;background-image:repeating-linear-gradient(45deg,#f3d68a 0 1.5px,transparent 1.5px 26px);pointer-events:none}
.st-top{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top) + 14px) 18px 6px;position:relative;z-index:2}
.st-bars{flex:1;display:flex;gap:5px}.st-bars i{flex:1;height:3.5px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden;position:relative}
.st-bars i b{position:absolute;inset:0;background:linear-gradient(90deg,#c99a3a,#f6dc94);transform-origin:right;transform:scaleX(0);transition:transform .5s}
.st-bars i.done b{transform:scaleX(1)}
.st-skip{background:none;border:0;color:#cfd8d2;font:inherit;font-size:13px;padding:6px 8px;cursor:pointer}
.st-track{flex:1;position:relative}
.st-s{position:absolute;inset:0;padding:10px 26px 30px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow-y:auto;text-align:center;opacity:0;pointer-events:none;transform:translateX(-40px);transition:opacity .5s,transform .6s cubic-bezier(.2,.8,.2,1)}
.st-s.on{opacity:1;pointer-events:auto;transform:none}.st-s.prev{transform:translateX(40px)}
.st-s h2{font-family:'Noto Kufi Arabic',sans-serif;font-size:clamp(25px,7vw,34px);line-height:1.5;font-weight:800}
.st-s p.sub{font-size:14.5px;color:#cfd8d2;line-height:1.85;margin-top:8px;max-width:420px}
.st-g{background:linear-gradient(120deg,#c99a3a,#fff1c4 45%,#d9b465);-webkit-background-clip:text;background-clip:text;color:transparent}
.st-s .an{opacity:0;transform:translateY(18px)}
.st-s.on .an{animation:stUp .7s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--d,0) * 1ms)}
@keyframes stUp{to{opacity:1;transform:none}}
@keyframes stPop{0%{opacity:0;transform:scale(.5)}70%{opacity:1;transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
.st-book{margin-top:22px;width:min(300px,78vw);background:#f4ecd8;color:#2a2418;border-radius:20px;padding:14px 18px;transform:rotate(-2deg);box-shadow:0 20px 50px rgba(0,0,0,.45);position:relative}
.st-book .r{display:flex;justify-content:space-between;font-size:14px;padding:7px 0;border-bottom:1.5px dashed #d6c9a8;opacity:0}
.st-s.on .st-book .r{animation:stUp .45s forwards;animation-delay:calc(400ms + var(--i) * 230ms)}
.st-book .r b{direction:ltr;font-weight:700}
.st-cnt{margin-top:18px;font-size:15px;color:#f3d68a;font-weight:800}
.st-apps{margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(360px,90vw)}
.st-app{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:12px 10px;position:relative;opacity:0;text-align:right}
.st-s.on .st-app{animation:stPop .55s forwards;animation-delay:calc(300ms + var(--i) * 260ms)}
.st-app .ic{font-size:24px}.st-app b{display:block;font-size:12px;margin-top:4px}.st-app span{font-size:11.5px;color:#c7cfca;line-height:1.6;display:block}
.st-app .x{position:absolute;top:8px;left:8px;width:26px;height:26px;border-radius:50%;background:#c0392b;color:#fff;display:grid;place-items:center;font-size:14px;font-weight:800;opacity:0}
.st-s.on .st-app .x{animation:stPop .4s forwards;animation-delay:calc(1900ms + var(--i) * 220ms)}
.st-s.on .st-app{transition:filter .4s}.st-s.on .st-app.dim{filter:grayscale(.75) brightness(.7)}
.st-exp{margin-top:34px;border:0;border-radius:20px;padding:18px 34px;font:inherit;font-family:'Noto Kufi Arabic';font-size:19px;font-weight:800;color:#1b1a14;background:linear-gradient(120deg,#b8892f,#f6dc94 45%,#c99a3a);box-shadow:0 0 0 0 rgba(243,214,138,.6);animation:stPulse 1.6s infinite;cursor:pointer}
@keyframes stPulse{0%{box-shadow:0 0 0 0 rgba(243,214,138,.55)}100%{box-shadow:0 0 0 22px rgba(243,214,138,0)}}
.st-exp.shake{animation:stShake .5s;filter:grayscale(.6) brightness(.8)}
@keyframes stShake{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
.st-hint{font-size:12.5px;color:#d9b465;margin-top:10px}
.st-lock{margin-top:20px;background:#f2f2f7;color:#111;border-radius:20px;padding:16px 18px;width:min(320px,86vw);opacity:0;transform:scale(.85);transition:.4s cubic-bezier(.2,.8,.2,1)}
.st-lock.on{opacity:1;transform:none}.st-lock b{font-size:16px}.st-lock p{font-size:13px;color:#555;line-height:1.7;margin-top:4px}
.st-lost{margin-top:18px;font-family:'Noto Kufi Arabic';font-size:20px;color:#ff8a80;font-weight:800;opacity:0;transition:.5s .5s}.st-lost.on{opacity:1}
.st-logo{margin-top:26px;width:118px;height:118px;border-radius:36px;background:linear-gradient(120deg,#b8892f,#f6dc94 45%,#c99a3a);display:grid;place-items:center;color:#1b1a14;font-family:'Noto Kufi Arabic';font-weight:800;font-size:60px;box-shadow:0 0 70px rgba(243,214,138,.45);opacity:0;cursor:pointer;user-select:none}
.st-s.on .st-logo{animation:stPop .9s .2s forwards}
.st-name{font-family:'Noto Kufi Arabic';font-size:52px;font-weight:800;margin-top:14px}
.st-feats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:20px;max-width:440px}
.st-feats button{opacity:0;border:1px solid rgba(243,214,138,.45);background:rgba(0,0,0,.25);color:#f3d68a;border-radius:20px;padding:8px 13px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:background .25s,transform .2s}
.st-s.on .st-feats button{animation:stPop .45s forwards;animation-delay:calc(200ms + var(--i) * 110ms)}
.st-feats button.sel{background:linear-gradient(120deg,#b8892f,#f6dc94 45%,#c99a3a);color:#1b1a14}
.st-fd{min-height:56px;margin-top:14px;font-size:13.5px;line-height:1.8;color:#e9efe9;max-width:380px;transition:opacity .25s}
.st-pr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:22px;width:min(360px,90vw)}
.st-pr div{opacity:0;background:rgba(255,255,255,.06);border:1px solid rgba(243,214,138,.3);border-radius:16px;padding:14px 8px;font-size:13px;font-weight:700}
.st-pr div i{display:block;font-style:normal;font-size:24px;margin-bottom:4px}
.st-s.on .st-pr div{animation:stPop .5s forwards;animation-delay:calc(250ms + var(--i) * 170ms)}
.st-in{margin-top:22px;width:min(320px,86vw);background:rgba(255,255,255,.08);border:1.5px solid rgba(243,214,138,.45);border-radius:16px;padding:14px;color:#fff;font:inherit;font-size:17px;text-align:center;outline:none}
.st-in:focus{border-color:#f3d68a;box-shadow:0 0 0 4px rgba(243,214,138,.15)}
.st-sig{margin-top:16px;font-size:12px;color:#d9b465}
.st-foot{padding:12px 22px calc(env(safe-area-inset-bottom) + 18px);display:flex;gap:10px;position:relative;z-index:2}
.st-foot button{border-radius:16px;padding:15px;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer}
.st-back{flex:0 0 auto;width:56px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);color:#f6efdc}
.st-next{flex:1;border:0;color:#1b1a14;background:linear-gradient(120deg,#b8892f,#f6dc94 45%,#c99a3a)}
.st-cf{position:fixed;width:9px;height:14px;top:-20px;z-index:9600;border-radius:2px;pointer-events:none}
@media (min-width:900px){.st-s{padding-top:30px}.st-foot{max-width:460px;margin:0 auto;width:100%}}
</style>`);
const ST_SLIDES=[
 ()=>`<h2 class="an">سنة كاملة…<br>وأنا أسجّل <span class="st-g">كل دينار</span></h2>
   <div class="st-book">${[['مولدة','90,000'],['تسوق البيت','74,000'],['قسط الجمعية','250,000'],['سلفة لصديق','750,000'],['إيجار المحل','400,000'],['صدقة','50,000'],['راتب','1,850,000']].map(([a,b],i)=>`<div class="r" style="--i:${i}"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
   <div class="st-cnt an" style="--d:2200">365 يوماً · أكثر من 1,200 حركة 📒</div>`,
 ()=>`<h2 class="an">جرّبت تطبيقات <span class="st-g">كثيرة</span></h2><p class="sub an" style="--d:150">مدفوعة ومجانية… وكلها كان ينقصها شيء</p>
   <div class="st-apps">${[['💎','مدفوع','اشتراك شهري… وأغلبه يعتمد على ربط البنك'],['💸','مدفوع','لا يعرف الدينار ولا بطاقات الرواتب'],['📱','مجاني','إعلانات في كل شاشة… وبلا تقارير'],['📒','مجاني','لا جمعيات ولا عقارات ولا زكاة'],['🧾','دفتر ديون','للديون فقط… والمصروف في تطبيق آخر'],['🗂️','جدول Excel','يدوي ومتعب… ويضيع مع الوقت']].map(([i,t,d],k)=>`<div class="st-app" style="--i:${k}"><div class="ic">${i}</div><b>${t}</b><span>${d}</span><div class="x">✕</div></div>`).join('')}</div>`,
 ()=>`<h2 class="an">وبعد سنة…<br>أردت <span class="st-g">تقريراً واحداً</span></h2><p class="sub an" style="--d:150">جرّب بنفسك 👇</p>
   <button class="st-exp an" style="--d:350" id="stExp">📄 تصدير التقرير</button><div class="st-hint an" style="--d:600">اضغط الزر</div>
   <div class="st-lock" id="stLock"><b>🔒 غير متاح</b><p>التصدير في النسخة المدفوعة فقط…<br>ولا يشمل الجمعيات ولا العقارات ولا الديون</p></div>
   <div class="st-lost" id="stLost">ضاعت سنة من التسجيل 💔</div>`,
 ()=>`<h2 class="an">فقرّرت أن <span class="st-g">أبنيه بنفسي</span></h2>
   <div class="st-logo" id="stLogo">خ</div><div class="st-name st-g an" style="--d:700">خِزانة</div>
   <p class="sub an" style="--d:900">تطبيق واحد لكل أموالك… صُمّم لواقعنا</p><div class="st-hint an" style="--d:1300">✨ المس الشعار</div>`,
 ()=>`<h2 class="an">كل ما كنت أحتاجه<br><span class="st-g">في مكان واحد</span></h2><p class="sub an" style="--d:120">المس أي ميزة لتعرف عنها</p>
   <div class="st-feats">${ST_FEATS.map(([l],i)=>`<button style="--i:${i}" data-f="${i}">${l}</button>`).join('')}</div><div class="st-fd" id="stFd"></div>`,
 ()=>`<h2 class="an">وأموالك <span class="st-g">لك وحدك</span></h2>
   <div class="st-pr">${[['📱','على جهازك فقط'],['📶','يعمل بدون إنترنت'],['🎁','مجاني بالكامل'],['🚫','بلا إعلانات']].map(([i,t],k)=>`<div style="--i:${k}"><i>${i}</i>${t}</div>`).join('')}</div>
   <input class="st-in an" style="--d:1000" id="stName" placeholder="ما اسمك؟ (اختياري)" maxlength="30" autocomplete="off">
   <div class="st-sig an" style="--d:1200">تصميم وتطوير ${DEV} · الإصدار ${APP_VER}</div>`
];
const ST_FEATS=[['💳 محافظ وبطاقات','كل بطاقة بإدارة مستقلة، بالدينار والدولار، مع تفاصيل كل شهر على حدة.'],['💰 الادخار','الأهداف والجمعيات والادخار العام في تبويب واحد، مع موعد الوصول لكل هدف.'],['👥 الجمعيات','بنظام الأسهم ونصف السهم، وقرعة عادلة، وتسوية ذكية عند الاستلام لا تحسب المبلغ مرتين.'],['🏢 العقارات','إيجار وعقد ومستأجر لكل محل وشقة، وتنبيه بالمتأخر.'],['🤝 الديون','لي وعليّ وأقساط، مع نسبة أمان لكل مقترض.'],['🤲 الصدقة','نسبة شهرية من دخلك، وتدفع المبلغ الذي تريده.'],['🕌 الزكاة','محسوبة من موجوداتك الفعلية، بالنصاب والحول الهجري.'],['📊 التقارير','PDF و Excel لكل قسم، وتقرير شامل بضغطة.'],['🔄 المزامنة','بين أجهزتك، مشفّرة وتلقائية.']];
let STI=0;
function storyShould(){try{return !localStorage.getItem(STK)&&!S.wallets.length&&!S.tx.length}catch(e){return false}}
function storyStart(){closeSheet();let o=$('#story');if(o)o.remove();o=document.createElement('div');o.id='story';o.setAttribute('role','dialog');
  o.innerHTML=`<div class="st-top"><div class="st-bars">${ST_SLIDES.map(()=>'<i><b></b></i>').join('')}</div><button class="st-skip" id="stSkip">تخطّي</button></div>
   <div class="st-track">${ST_SLIDES.map((f,i)=>`<section class="st-s" data-i="${i}">${f()}</section>`).join('')}</div>
   <div class="st-foot"><button class="st-back" id="stBack" aria-label="السابق">›</button><button class="st-next" id="stNext">التالي</button></div>`;
  document.body.appendChild(o);document.body.classList.add('touring');
  $('#stSkip').onclick=()=>storyEnd();$('#stNext').onclick=()=>storyGo(1);$('#stBack').onclick=()=>storyGo(-1);
  $('#stExp').onclick=e=>{const b=e.currentTarget;b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');if(navigator.vibrate)navigator.vibrate(60);
    setTimeout(()=>{$('#stLock').classList.add('on');$('#stLost').classList.add('on');$('#stNext').textContent='وماذا فعلت؟'},350)};
  $('#stLogo').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();confetti(r.left+r.width/2,r.top+r.height/2,46)};
  $$('.st-feats button',o).forEach(b=>b.onclick=()=>{$$('.st-feats button',o).forEach(x=>x.classList.toggle('sel',x===b));const fd=$('#stFd');fd.style.opacity=0;setTimeout(()=>{fd.textContent=ST_FEATS[+b.dataset.f][1];fd.style.opacity=1},160)});
  let sx=null;o.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
  o.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60&&!e.target.closest('input'))storyGo(dx>0?1:-1)});
  STI=0;requestAnimationFrame(()=>{o.classList.add('on');storyShow()})}
function storyShow(){const o=$('#story');$$('.st-s',o).forEach((s,i)=>{s.classList.toggle('on',i===STI);s.classList.toggle('prev',i<STI)});
  $$('.st-bars i',o).forEach((b,i)=>b.classList.toggle('done',i<=STI));
  $('#stBack').style.visibility=STI?'visible':'hidden';
  const last=STI===ST_SLIDES.length-1;$('#stNext').textContent=last?'ابدأ رحلتك ✨':STI===2?'اضغط الزر أولاً 👆':'التالي';
  $('#stSkip').style.visibility=last?'hidden':'visible';
  if(STI===1)setTimeout(()=>{if(STI===1)$$('.st-app',o).forEach((a,k)=>setTimeout(()=>a.classList.add('dim'),k*220))},1900);
  if(STI===3)setTimeout(()=>{if(STI===3){const l=$('#stLogo').getBoundingClientRect();confetti(l.left+l.width/2,l.top+l.height/2,60)}},700);
  if(STI===2&&$('#stLock').classList.contains('on'))$('#stNext').textContent='وماذا فعلت؟'}
function storyGo(d){const n=STI+d;if(n<0)return;if(n>=ST_SLIDES.length){storyFinish();return}STI=n;storyShow()}
function storyFinish(){const nm=($('#stName')||{}).value;if(nm&&nm.trim()){S.settings.user=nm.trim().slice(0,30);save();greet()}
  confetti(innerWidth/2,innerHeight*.6,90);setTimeout(()=>storyEnd(),900)}
function storyEnd(){try{localStorage.setItem(STK,'1')}catch(e){}const o=$('#story');if(!o)return;o.classList.add('off');document.body.classList.remove('touring');
  setTimeout(()=>{o.remove();render(true);setTimeout(()=>{if(!$('#sheet').classList.contains('on'))installGuide()},500)},450)}
function confetti(x,y,n){const C=['#f6dc94','#c99a3a','#22b083','#ffffff','#e8c66f','#5fd3a7'];
  for(let i=0;i<n;i++){const d=document.createElement('i');d.className='st-cf';d.style.background=C[i%C.length];d.style.left=x+'px';d.style.top=y+'px';document.body.appendChild(d);
    const a=Math.random()*Math.PI*2,v=120+Math.random()*260,dx=Math.cos(a)*v,dy=Math.sin(a)*v-220;
    d.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx}px,${dy+520}px) rotate(${Math.random()*900-450}deg)`,opacity:0}],{duration:1300+Math.random()*900,easing:'cubic-bezier(.2,.6,.4,1)',fill:'forwards'});
    setTimeout(()=>d.remove(),2400)}}
ACT.story=()=>storyStart();
/* =====================================================================
   REPORTS (PDF + Excel) — per tab and full
   ===================================================================== */
const LIBS={xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',pdf:'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'};
function loadLib(k){return new Promise((res,rej)=>{if((k==='xlsx'&&window.XLSX)||(k==='pdf'&&window.html2pdf))return res();
  const s=document.createElement('script');s.src=LIBS[k];s.onload=()=>res();s.onerror=()=>rej(new Error('تعذّر تحميل أداة التصدير — تحقق من الإنترنت (مرة واحدة فقط، بعدها تعمل بدون إنترنت)'));document.head.appendChild(s)})}
const SCOPE_T={savings:'تقرير الادخار',all:'التقرير الشامل',home:'تقرير الشهر',wallets:'تقرير المحافظ',tx:'تقرير الحركات',cats:'تقرير الفئات',fam:'تقرير العائلة',commit:'تقرير الالتزامات',
  goals:'تقرير أهداف الادخار',jam:'تقرير الجمعيات',prop:'تقرير العقارات',inv:'تقرير الاستثمارات',debts:'تقرير الديون',sadaqa:'تقرير الصدقات',zakat:'تقرير الزكاة'};
function periodRange(p,f,t){const d=new Date(),Y=d.getFullYear(),M=d.getMonth()+1;
  if(p==='week'){const diff=(d.getDay()+1)%7,s=new Date(Y,d.getMonth(),d.getDate()-diff),e=new Date(s);e.setDate(s.getDate()+6);return [ymd(s),ymd(e)]}
  if(p==='month')return monthRange(Y,M);if(p==='vm')return monthRange(VM[0],VM[1]);
  if(p==='last')return monthRange(...addM(Y,M,-1));if(p==='year')return [Y+'-01-01',Y+'-12-31'];
  if(p==='all')return ['2000-01-01','2100-12-31'];return [f||TODAY(),t||TODAY()]}
const periodText=(f,t)=>f==='2000-01-01'?'كل الفترات':`من ${dLabelY(f)} إلى ${dLabelY(t)}`;
ACT.report=d=>{
  const scope=d.s||'all',isJam=scope==='jam',person=d.person||'';
  const presets=[['week','هذا الأسبوع'],['month','هذا الشهر'],['last','الشهر الماضي'],['year','هذه السنة'],['all','كل الفترات'],['custom','فترة مخصصة']];
  if(['home','tx','cats','fam','commit','wallets','prop'].includes(scope)&&mkey(...VM)!==NOWK())presets.unshift(['vm',mLabel(...VM)]);
  const def=person||['goals','debts','inv','zakat','savings'].includes(scope)?'all':isJam?'all':scope==='sadaqa'?'year':presets[0][0];
  form({title:SCOPE_T[scope]+(person?' · كشف حساب '+person:''),submit:'عرض التقرير',fields:[
    {k:'p',label:'الفترة',type:'chips',options:presets},
    {k:'f',label:'من',type:'date',hide:true},{k:'t',label:'إلى',type:'date',hide:true},
    isJam&&S.jams.length>1?{k:'jams',label:'الجمعيات',type:'chips',multi:true,options:S.jams.map(j=>[j.id,j.name]),hint:'اختر جمعية أو أكثر'}:null,
    scope==='debts'&&!person?{k:'person',label:'كشف حساب شخص (اختياري)',type:'select',options:[['','كل الديون'],...[...new Set(S.debts.map(x=>x.person))].map(p=>[p,p])]}:null],
    values:{p:def,f:monthRange(...VM)[0],t:TODAY(),jams:d.id?[d.id]:S.jams.map(j=>j.id),person:''},
    onInput:v=>{showF('f',v.p==='custom');showF('t',v.p==='custom')},
    onSave:v=>{const [f,t]=periodRange(v.p,v.f,v.t);if(f>t){toast('تاريخ البداية بعد النهاية');return false}
      showReport(buildReport(scope,f,t,{id:d.id,jams:isJam?(S.jams.length>1?v.jams:S.jams.map(j=>j.id)):null,person:person||v.person||''}),f,t)}})};

/* ---- section builders: {title, kv:[[label,value,type]], cols:[[label,type]], rows:[[]], foot:[], bars:[[label,value]]} ---- */
function cellF(v,ty){if(v===''||v==null)return '';switch(ty){case 'm':return `<span class="num">${money(v)}</span>`;case 'u':return `<span class="num">${money(v,'USD')}</span>`;
  case 'n':return `<span class="num">${fmtN(v,2)}</span>`;case 'p':return `<span class="num">${fmtN(v,1)}%</span>`;case 'd':return dLabelY(v);case 'h':return v;default:return esc(v)}}
function secSummary(f,t){const T=totals(f,t),tb=totalBalance();
  return {title:'الملخص المالي',kv:[['الدخل',T.income,'m'],['المصروف',T.expense,'m'],['الصافي',T.income-T.expense,'m'],['الادخار (أهداف + جمعيات)',T.save-T.unsave,'m'],
    ['إجمالي الأرصدة الآن',tb,'m'],['بالدولار ≈',tb/S.settings.rate,'u'],['سعر الصرف',S.settings.rate,'n'],['عدد الحركات',S.tx.filter(x=>inRange(x.date,f,t)).length,'n']]}}
/* النمط البسيط لا يسجّل الراتب كحركة ولا يستخدم المحافظ: نلخص من الراتب الثابت بدل أرصدة سالبة */
function secSimple(f,t){const sal=Math.max(0,+S.settings.fixedSalary||0),ex=sumTx(x=>x.type==='expense'&&inRange(x.date,f,t));
  return {title:'ملخص الراتب',kv:[['الراتب الشهري الثابت',sal,'m'],['المصروف',ex,'m'],['المتبقي',sal-ex,'m'],['عدد حركات الصرف',S.tx.filter(x=>x.type==='expense'&&inRange(x.date,f,t)).length,'n']]}}
function secWallets(f,t,wid){const ws=wid?S.wallets.filter(w=>w.id===wid):S.wallets;
  const rows=ws.map(w=>{const before=bal(w,ymd(new Date(parseD(f).getTime()-864e5))),xs=S.tx.filter(x=>inRange(x.date,f,t));
    const inn=sum(xs,x=>Math.max(0,walletDelta(x,w.id))),out=sum(xs,x=>Math.max(0,-walletDelta(x,w.id)));
    return [w.name,w.currency==='USD'?'دولار':'دينار',f==='2000-01-01'?(+w.opening||0):before,inn,out,bal(w,t),toIQD(bal(w,t),w.currency)]});
  return {title:'المحافظ والبطاقات',cols:[['المحفظة','t'],['العملة','t'],['رصيد البداية','n'],['داخل','n'],['خارج','n'],['رصيد النهاية','n'],['بالدينار','m']],rows,foot:['المجموع','','','','','',sum(rows,r=>r[6])]}}
function secTx(f,t,pred=()=>true,title='الحركات'){const xs=S.tx.filter(x=>inRange(x.date,f,t)&&pred(x)).sort((a,b)=>a.date<b.date?-1:1);
  return {title:`${title} (${dg(xs.length)})`,cols:[['التاريخ','d'],['النوع','t'],['البيان','t'],['الفئة','t'],['المحفظة','t'],['لمن','t'],['المبلغ','n'],['بالدينار','m']],
    rows:xs.map(x=>[x.date,TYPE_L[x.type],x.note||'',(catById(x.catId)||{}).name||'',(wById(x.walletId)||{}).name||'',(personById(x.personId)||{}).name||'',(IN_TYPES.includes(x.type)?1:x.type==='transfer'?1:-1)*x.amount,(IN_TYPES.includes(x.type)?1:x.type==='transfer'?0:-1)*txIQD(x)])}}
function secCats(f,t,kind='expense'){const tot=sumTx(x=>x.type===kind&&inRange(x.date,f,t));
  const rows=S.cats.filter(c=>c.kind===kind).map(c=>{const v=sumTx(x=>x.type===kind&&x.catId===c.id&&inRange(x.date,f,t));return [c.icon+' '+c.name,S.tx.filter(x=>x.type===kind&&x.catId===c.id&&inRange(x.date,f,t)).length,v,tot?v/tot*100:0]}).filter(r=>r[2]>0).sort((a,b)=>b[2]-a[2]);
  return {title:kind==='expense'?'المصروف حسب الفئة':'الدخل حسب المصدر',cols:[[kind==='expense'?'الفئة':'المصدر','t'],['عدد الحركات','n'],['المجموع','m'],['النسبة','p']],rows,foot:['المجموع',sum(rows,r=>r[1]),tot,100],bars:rows.slice(0,8).map(r=>[r[0],r[2]])}}
function secFamily(f,t){const rows=S.people.map(p=>{const cm=sumTx(x=>x.personId===p.id&&refIs(x,'commit')&&inRange(x.date,f,t)),dl=sumTx(x=>x.personId===p.id&&x.type==='expense'&&!refIs(x,'commit')&&inRange(x.date,f,t));
    return [p.name,p.relation||'',S.commits.filter(c=>c.personId===p.id).map(c=>c.name+' '+money(c.amount)).join('، '),cm,dl,cm+dl]});
  return {title:'العائلة',cols:[['الفرد','t'],['الصلة','t'],['الالتزامات','t'],['التزامات مدفوعة','m'],['صرف يومي','m'],['المجموع','m']],rows,foot:['المجموع','','',sum(rows,r=>r[3]),sum(rows,r=>r[4]),sum(rows,r=>r[5])]}}
function secCommits(f,t){const rows=S.commits.map(c=>{const xs=S.tx.filter(x=>refIs(x,'commit',{id:c.id})&&inRange(x.date,f,t));
    return [c.name,(personById(c.personId)||{}).name||'',c.amount,c.day,xs.length,sum(xs,txIQD),c.active?'فعّال':'متوقف']});
  return {title:'الالتزامات الشهرية',cols:[['الالتزام','t'],['لمن','t'],['المبلغ الشهري','m'],['يوم الدفع','n'],['مرات الدفع','n'],['المدفوع','m'],['الحالة','t']],rows,foot:['المجموع','',sum(S.commits.filter(c=>c.active),c=>c.amount),'',sum(rows,r=>r[4]),sum(rows,r=>r[5]),'']}}
function secGoals(){return {title:'أهداف الادخار',cols:[['الهدف','t'],['المستهدف','m'],['المُدّخر','m'],['المتبقي','m'],['النسبة','p'],['معدل شهري','m'],['الوصول المتوقع','t']],
  rows:S.goals.map(g=>{const p=goalProjection(g);return [g.name,g.target,p.saved,p.rem,p.pct,p.rate,p.eta||'—']})}}
function secJam(j,f,t){const out=[],now=jIdxNow(j);
  if(j.mode==='part'){const idx=Array.from({length:j.months},(_,i)=>i).filter(i=>{const k=mkey(...jMonth(j,i));return k>=f.slice(0,7)&&k<=t.slice(0,7)});
    out.push({title:`جمعية: ${j.name} (أشارك فيها)`,kv:[['القسط الشهري',j.share,'m'],['عدد الأشهر',j.months,'n'],['البداية',jLabel(j,0),'t'],['شهر استلامي',jLabel(j,j.recvIdx),'t'],['مبلغ الاستلام',j.recvAmount,'m'],['استلمت؟',jpRecv(j)?'نعم':'لا','t']],
      cols:[['الشهر','t'],['الحالة','h'],['المبلغ','m'],['تاريخ الدفع','d']],rows:idx.map(i=>{const x=jpPaid(j,i);return [jLabel(j,i),x?'<span class="ok-c">✓ مدفوع</span>':(i<=now?'<span class="no-c">✗ غير مدفوع</span>':'قادم'),x?j.share:0,x?x.date:'']})});return out}
  const lastI=Math.min(Math.max(now,0),j.months-1),idx=Array.from({length:lastI+1},(_,i)=>i).filter(i=>{const k=mkey(...jMonth(j,i));return k>=f.slice(0,7)&&k<=t.slice(0,7)});
  const recvOf=mid=>j.turns.map((tt,k)=>tt.filter(x=>x.m===mid).map(x=>jLabel(j,k)+(x.f<1?' (نصف)':''))).flat().join(' + ');
  out.push({title:`جمعية: ${j.name}`,kv:[['البداية',jLabel(j,0),'t'],['المدة (أشهر)',j.months,'n'],['قيمة السهم الشهري',j.share,'m'],['استلام السهم الكامل',jPayout(j),'m'],['عدد الأعضاء',j.members.length,'n'],['مجموع الأسهم',sum(j.members,m=>m.shares),'n'],
    ['المجموع الشهري',sum(j.members,m=>jDue(j,m)),'m'],['الدورة الحالية',now<0?'لم تبدأ':now>=j.months?'منتهية':`${dg(now+1)} — ${jLabel(j,now)}`,'t'],['ترتيب الاستلام',j.drawAt?'بالقرعة في '+dLabelY(j.drawAt.slice(0,10)):'يدوي','t'],['صحة التوزيع',jChecks(j).every(c=>c[0])?'✓ سليم':'✗ يحتاج مراجعة','t']]});
  out.push({title:`أعضاء ${j.name} — الالتزام خلال الفترة`,cols:[['العضو','t'],['الأسهم','n'],['القسط الشهري','m'],['دفع','n'],['دفعتُ عنه','n'],['لم يدفع','n'],['نسبة الالتزام','p'],['المدفوع','m'],['أشهر الاستلام','t']],
    rows:j.members.map(m=>{const s=idx.map(i=>jStatus(j,i,m.id)),p=s.filter(x=>x==='paid').length,c=s.filter(x=>x==='covered').length;
      return [m.name+(m.isMe?' (أنا)':''),m.shares,jDue(j,m),p,c,s.length-p-c,s.length?p/s.length*100:0,(p+c)*jDue(j,m),recvOf(m.id)]}),
    foot:['المجموع',sum(j.members,m=>m.shares),sum(j.members,m=>jDue(j,m)),'','','','',sum(j.members,m=>idx.filter(i=>jStatus(j,i,m.id)!=='unpaid').length*jDue(j,m)),'']});
  if(idx.length)out.push({title:`جدول الدفعات الشهرية — ${j.name}`,cols:[['العضو','t'],...idx.map(i=>[mShort(...jMonth(j,i))+' '+dg(jMonth(j,i)[0]).slice(-2),'h'])],
    rows:j.members.map(m=>[m.name,...idx.map(i=>({paid:'<span class="ok-c">✓</span>',covered:'<span class="cov-c">↩</span>',unpaid:'<span class="no-c">✗</span>'})[jStatus(j,i,m.id)])]),
    foot:['المُحصَّل',...idx.map(i=>money(sum(j.members.filter(m=>jStatus(j,i,m.id)!=='unpaid'),m=>jDue(j,m))))],note:'✓ دفع · ↩ دفعتُه عنه (مُسجّل ديناً) · ✗ لم يدفع'});
  out.push({title:`جدول الاستلام — ${j.name}`,cols:[['الدورة','n'],['الشهر','t'],['المستلمون','t'],['المبلغ','m'],['الحالة','t']],
    rows:j.turns.map((tt,k)=>[k+1,jLabel(j,k),tt.map(x=>jMem(j,x.m).name+(x.f<1?` (${shareLbl(x.f)})`:'')).join(' + '),jPayout(j),j.delivered[k]?'سُلِّم':k===now?'الحالية':k<now?'لم يُسلَّم':'قادمة'])});
  return out}
function secProps(f,t,pid){const ps=pid?S.props.filter(p=>p.id===pid):S.props,out=[];
  ps.forEach(p=>{const xs=S.tx.filter(x=>refIs(x,'rent',{pid:p.id})&&inRange(x.date,f,t));const [y,m]=NOWK().split('-').map(Number);
    out.push({title:`عقار: ${p.name}`,kv:[['عدد الوحدات',p.units.length,'n'],['المؤجرة',p.units.filter(u=>!u.vacant).length,'n'],['الشاغرة',p.units.filter(u=>u.vacant).length,'n'],
      ['الإيجار الشهري المتوقع',propExpected(p),'m'],['المُستلم خلال الفترة',sum(xs,txIQD),'m'],['نسبة الإشغال',p.units.length?p.units.filter(u=>!u.vacant).length/p.units.length*100:0,'p']],
      cols:[['الوحدة','t'],['النوع','t'],['المستأجر','t'],['الهاتف','t'],['الإيجار','m'],['حالة الشهر الحالي','t'],['المُستلم في الفترة','m'],['نهاية العقد','d']],
      rows:p.units.map(u=>[u.label,(UTYPES[u.type]||UTYPES.shop)[1],u.tenant||'—',u.phone||'',toIQD(u.rent,u.currency),ST_L[unitStatus(u,y,m)],sumTx(x=>refIs(x,'rent',{uid:u.id})&&inRange(x.date,f,t)),u.contractEnd||'']),
      foot:['المجموع','','','',propExpected(p),'',sum(xs,txIQD),'']});
    if(xs.length)out.push({title:`سجل استلام الإيجارات — ${p.name}`,cols:[['تاريخ الاستلام','d'],['عن شهر','t'],['الوحدة','t'],['المحفظة','t'],['المبلغ','m']],
      rows:xs.sort((a,b)=>a.date<b.date?-1:1).map(x=>[x.date,kLabel(x.ref.month),(p.units.find(u=>u.id===x.ref.uid)||{label:'—'}).label,(wById(x.walletId)||{}).name||'',txIQD(x)]),foot:['المجموع','','','',sum(xs,txIQD)]})});
  return out}
function secInv(f,t){const rows=S.invs.map(v=>[v.name,(ITYPES[v.type]||ITYPES.other)[1],v.currency==='USD'?'دولار':'دينار',toIQD(v.capital,v.currency),toIQD(v.current,v.currency),toIQD(v.current-v.capital,v.currency),invReturns(v,f,t),invReturns(v),invROI(v)]);
  return {title:'الاستثمارات',cols:[['الاستثمار','t'],['النوع','t'],['العملة','t'],['رأس المال','m'],['القيمة الحالية','m'],['ربح/خسارة القيمة','m'],['العوائد في الفترة','m'],['العوائد الكلية','m'],['العائد %','p']],rows,
    foot:['المجموع','','',sum(rows,r=>r[3]),sum(rows,r=>r[4]),sum(rows,r=>r[5]),sum(rows,r=>r[6]),sum(rows,r=>r[7]),'']}}
function secDebts(f,t,person){const ds=S.debts.filter(d=>!person||d.person===person);
  const rows=ds.map(d=>{const [sl]=debtState(d);return [d.person,d.inst?'أقساط (عليّ)':d.dir==='lent'?'لي عنده':'عليّ له',d.title||'',d.date,d.amount,debtPaid(d),debtRemain(d),debtDue(d)||'',sl]});
  const out=[{title:person?`ديون ${person}`:'الديون والأقساط',cols:[['الشخص','t'],['النوع','t'],['الوصف','t'],['التاريخ','d'],['المبلغ','m'],['المسدد','m'],['المتبقي','m'],['الاستحقاق','d'],['الحالة','t']],rows,
    kv:[['لي عند الناس',sum(ds.filter(d=>d.dir==='lent'),debtRemain),'m'],['عليّ للناس',sum(ds.filter(d=>d.dir==='borrowed'),debtRemain),'m'],['الصافي',sum(ds.filter(d=>d.dir==='lent'),debtRemain)-sum(ds.filter(d=>d.dir==='borrowed'),debtRemain),'m']]}];
  if(person){const ev=[];ds.forEach(d=>{ev.push({date:d.date,txt:(d.dir==='lent'?'أقرضته: ':'استدنت منه: ')+(d.title||''),v:d.dir==='lent'?d.amount:-d.amount});
      S.tx.filter(x=>refIs(x,'debt',{id:d.id,pay:true})).forEach(x=>ev.push({date:x.date,txt:x.type==='collect'?'سدّد لي':'سدّدت له',v:x.type==='collect'?-txIQD(x):txIQD(x)}))});
    ev.sort((a,b)=>a.date<b.date?-1:1);let run=0;
    out.push({title:`كشف حساب: ${person}`,cols:[['التاريخ','d'],['البيان','t'],['له عليّ / لي عليه','t'],['المبلغ','m'],['الرصيد','m']],
      rows:ev.map(e=>{run+=e.v;return [e.date,e.txt,e.v>=0?'لي عليه':'تخفيض',Math.abs(e.v),run]}),note:'الرصيد الموجب = المتبقي لي عنده · السالب = المتبقي له عليّ'})}
  return out}
function secBenef(f,t){const b=benefTotals(f,t),tot=sum(b,x=>x.v);return {title:'الصرف حسب المستفيد (لمن)',cols:[['المستفيد','t'],['المبلغ','m'],['النسبة','p']],rows:b.map(x=>[x.l,x.v,tot?x.v/tot*100:0]),foot:['المجموع',tot,100],bars:b.slice(0,8).map(x=>[x.l,x.v])}}
function secSadaqa(f,t){const xs=sadaqaTx(f,t).sort((a,b)=>a.date<b.date?-1:1),pct=+S.settings.sadaqaPct||0,base=sadaqaBase(f,t);const byTo={};xs.forEach(x=>byTo[x.to||'بدون اسم']=(byTo[x.to||'بدون اسم']||0)+txIQD(x));
  return [{title:'الصدقات',kv:[['النسبة الشهرية',pct,'p'],['الأساس',S.settings.sadaqaBase==='salary'?'الراتب':'كل الدخل','t'],['دخل الفترة',base,'m'],['المستهدف',base*pct/100,'m'],['المُعطى',sum(xs,txIQD),'m'],['عدد الصدقات',xs.length,'n']],
    cols:[['التاريخ','d'],['لمن','t'],['بماذا','t'],['التفاصيل','t'],['المحفظة','t'],['المبلغ','m']],rows:xs.map(x=>[x.date,x.to||'',x.what||'',x.whatDesc||'',(wById(x.walletId)||{}).name||'',txIQD(x)]),foot:['المجموع','','','','',sum(xs,txIQD)],bars:Object.keys(byTo).map(k=>[k,byTo[k]])}]}
function secZakat(){const z=S.zakat,Z=zakatCalc(),pays=S.tx.filter(t=>refIs(t,'zakat',{hawl:z.hawlStart||''}));
  const out=[{title:'حساب الزكاة',kv:[['تقدير النصاب',z.base==='silver'?'الفضة 595 غرام':'الذهب 85 غرام','t'],['سعر غرام الذهب 24',+z.goldPrice||0,'m'],['سعر غرام الفضة',+z.silverPrice||0,'m'],['قيمة النصاب',Z.nisab,'m'],
    ['بداية الحول',z.hawlStart?dLabelY(z.hawlStart)+' — '+hijri(z.hawlStart):'غير محدد','t'],['موعد الوجوب',Z.due?dLabelY(Z.due)+' — '+hijri(Z.due):'—','t'],['صافي الأموال الزكوية',Z.net,'m'],['بلغ النصاب؟',Z.reached?'نعم':'لا','t'],['الزكاة الواجبة (2.5%)',Z.zakat,'m'],['المُخرج',Z.paid,'m'],['الباقي',Z.remain,'m']]},
    {title:'الأموال الزكوية والخصومات',cols:[['البند','t'],['التفاصيل','t'],['محسوب؟','t'],['القيمة','m']],rows:[...Z.A.map(a=>[a.l,a.hint||'',a.on?'نعم':'مستثنى',a.v]),...Z.D.map(d=>['➖ '+d.l,'',d.on?'يُخصم':'لا',-d.v])],foot:['الصافي','','',Z.net]}];
  if(Z.gi.length)out.push({title:'تفاصيل الذهب',cols:[['الوصف','t'],['الوزن (غرام)','n'],['العيار','n'],['حلي مستعمل','t'],['القيمة','m']],rows:Z.gi.map(g=>[g.label||'ذهب',+g.grams,+g.karat,g.jewelry?(z.jewelry?'نعم (محسوب)':'نعم (مستثنى)'):'لا',g.v])});
  if(pays.length)out.push({title:'إخراج الزكاة',cols:[['التاريخ','d'],['لمن','t'],['المحفظة','t'],['المبلغ','m']],rows:pays.map(t=>[t.date,t.to||'',(wById(t.walletId)||{}).name||'',txIQD(t)]),foot:['المجموع','','',sum(pays,txIQD)]});
  if(z.history.length)out.push({title:'الأحوال السابقة',cols:[['موعد الوجوب','t'],['الصافي','m'],['النصاب','m'],['الزكاة','m'],['المُخرج','m']],rows:z.history.map(r=>[hijri(r.due)||r.due,r.net,r.nisab,r.zakat,r.paid])});
  return out}
function secTrust(){const names=[...new Set(S.debts.filter(d=>d.dir==='lent').map(d=>d.person))];const rows=names.map(n=>({n,t:trustOf(n)})).filter(x=>x.t).sort((a,b)=>b.t.score-a.t.score);
  return rows.length?{title:'نسبة الأمان للمقترضين',cols:[['الشخص','t'],['النسبة','n'],['التقييم','t'],['عدد القروض','n'],['سدد بالوقت','n'],['سدد متأخراً','n'],['متأخر الآن','n'],['متوسط أيام السداد','t'],['المتبقي عنده','m']],
    rows:rows.map(({n,t})=>[n,t.score,t.label,t.n,t.onTime,t.late,t.overdue,t.avgDays!=null?String(t.avgDays):'—',t.outstanding]),note:'100 = يسدد دائماً في الموعد · تقل النسبة مع التأخير والديون المتأخرة حالياً'}:null}
function buildReport(scope,f,t,o={}){
  const R={title:SCOPE_T[scope]||'تقرير',scope,sections:[]},P=(...a)=>a.flat().forEach(s=>s&&R.sections.push(s));
  switch(scope){
    case 'all':if(S.settings.mode==='simple'){P(secSimple(f,t),secCats(f,t),secBenef(f,t),secTx(f,t));break}
      P(secSummary(f,t),secCats(f,t),secCats(f,t,'income'),secBenef(f,t),secWallets(f,t),sadaqaTx(f,t).length?secSadaqa(f,t):[],zakatCalc().priced?secZakat():[],S.people.length?secFamily(f,t):null,S.commits.length?secCommits(f,t):null,S.goals.length?secGoals():null,
      S.jams.flatMap(j=>secJam(j,f,t)),secProps(f,t),S.invs.length?secInv(f,t):null,S.debts.length?secDebts(f,t):[],secTrust(),secTx(f,t));break;
    case 'home':P(secSummary(f,t),secCats(f,t),secCats(f,t,'income'),secBenef(f,t),secTx(f,t));break;
    case 'sadaqa':P(secSadaqa(f,t));break;
    case 'zakat':P(secZakat());break;
    case 'savings':{const rows=[...S.goals.map(g=>['هدف: '+g.name,Math.max(0,goalSaved(g))]),...S.jams.map(j=>['جمعية: '+j.name,Math.max(0,jamSaved(j))]),['ادخار عام',Math.max(0,generalSaved())]];
      P({title:'المدخرات الآن',cols:[['المصدر','t'],['المبلغ','m']],rows,foot:['المجموع',savingsTotal()]},
        secTx(f,t,x=>x.type==='save'||x.type==='unsave','حركات الادخار'));break}
    case 'wallets':if(o.id)R.title+=' · '+((wById(o.id)||{}).name||'');P(secWallets(f,t,o.id),secTx(f,t,o.id?x=>x.walletId===o.id||x.toWalletId===o.id:()=>true));break;
    case 'tx':P(secTx(f,t));break;
    case 'cats':P(secCats(f,t),secCats(f,t,'income'));break;
    case 'fam':P(secFamily(f,t),secBenef(f,t),secTx(f,t,x=>!!x.personId,'مصروفات العائلة'));break;
    case 'commit':P(secCommits(f,t),secTx(f,t,x=>refIs(x,'commit'),'دفعات الالتزامات'));break;
    case 'goals':P(secGoals(),secTx(f,t,x=>refIs(x,'goal'),'حركات الادخار'));break;
    case 'jam':{const js=(o.jams&&o.jams.length?o.jams:S.jams.map(j=>j.id)).map(jamById).filter(Boolean);if(js.length===1)R.title+=' · '+js[0].name;P(js.flatMap(j=>secJam(j,f,t)));break}
    case 'prop':if(o.id)R.title+=' · '+((propById(o.id)||{}).name||'');P(secProps(f,t,o.id));break;
    case 'inv':P(secInv(f,t),secTx(f,t,x=>refIs(x,'inv'),'العوائد المستلمة'));break;
    case 'debts':if(o.person)R.title='كشف حساب '+o.person;P(secDebts(f,t,o.person),o.person?null:secTrust());break;
  }
  if(!R.sections.length)R.sections.push({title:'لا توجد بيانات',kv:[['ملاحظة','لا توجد بيانات لهذه الفترة','t']]});
  return R}
function paperHTML(R,f,t){
  const tbl=s=>s.cols?`<table><thead><tr>${s.cols.map(c=>`<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r=>`<tr>${r.map((v,i)=>`<td>${cellF(v,s.cols[i][1])}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${s.cols.length}" style="text-align:center;color:#999">لا توجد بيانات</td></tr>`}</tbody>
    ${s.foot?`<tfoot><tr>${s.foot.map((v,i)=>`<td>${typeof v==='number'?cellF(v,s.cols[i][1]==='h'?'m':s.cols[i][1]):(s.cols[i][1]==='h'?v:esc(v))}</td>`).join('')}</tr></tfoot>`:''}</table>`:'';
  const bars=s=>{if(!s.bars||!s.bars.length)return '';const mx=Math.max(...s.bars.map(b=>b[1]),1);return `<div style="margin:6px 0 12px">${s.bars.map(b=>`<div class="rp-bar"><span>${esc(b[0])}</span><i style="width:${(b[1]/mx*360).toFixed(0)}px"></i><b class="num">${money(b[1])}</b></div>`).join('')}</div>`};
  return `<div class="rp-head"><div class="rp-logo">خ</div><div><h1>${esc(R.title)}</h1><p>${periodText(f,t)} · أُنشئ في ${dLabelY(TODAY())} · ${esc(S.settings.user||'')} · ${APP}</p></div></div>
    ${R.sections.map(s=>`<div class="rp-sec"><h2>${esc(s.title)}</h2>${s.kv?`<div class="rp-kv">${s.kv.map(([k,v,ty])=>`<div><span>${esc(k)}</span><b>${cellF(v,ty)}</b></div>`).join('')}</div>`:''}${bars(s)}${tbl(s)}${s.note?`<p style="font-size:10px;color:#777;margin-top:4px">${esc(s.note)}</p>`:''}</div>`).join('')}
    <div class="rp-foot">المبالغ بالدينار العراقي ما لم يُذكر غير ذلك · سعر الصرف المعتمد ${fmtN(S.settings.rate)} د.ع للدولار<br><b style="color:#a67c26">${SIGN}</b></div>`}
let CUR_REP=null;
function showReport(R,f,t){CUR_REP={R,f,t};$('#rtitle').textContent=R.title;$('#rpaper').innerHTML=paperHTML(R,f,t);$('#rview').classList.add('on');$('#rview').scrollTop=0}
ACT.rclose=()=>$('#rview').classList.remove('on');
const fileName=ext=>`${CUR_REP.R.title} ${CUR_REP.f==='2000-01-01'?'الكل':CUR_REP.f+' — '+CUR_REP.t}.${ext}`.replace(/[\\/:*?"<>|]/g,'-');
ACT.rpdf=async()=>{toast('جارٍ تجهيز PDF…');
  try{await loadLib('pdf');await document.fonts.ready;
    await html2pdf().set({margin:[8,8,10,8],filename:fileName('pdf'),image:{type:'jpeg',quality:.96},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','.rp-kv','.rp-head']}}).from($('#rpaper')).save();
    toast('تم إنشاء PDF ✓')}
  catch(e){console.error(e);toast('تعذّر إنشاء الملف مباشرة — سأفتح الطباعة، اختر «حفظ كـ PDF»');setTimeout(()=>window.print(),700)}};
ACT.rxlsx=async()=>{toast('جارٍ تجهيز Excel…');
  try{await loadLib('xlsx');const {R,f,t}=CUR_REP,wb=XLSX.utils.book_new(),used={};
    const strip=s=>String(s??'').replace(/<[^>]+>/g,'');
    const raw=(v,ty)=>v===''||v==null?'':(['m','n','u'].includes(ty)?+v:ty==='p'?Math.round(v*10)/10:ty==='d'?v:strip(v));
    R.sections.forEach((s,si)=>{const aoa=[[s.title],[periodText(f,t)],[]];
      if(s.kv){s.kv.forEach(([k,v,ty])=>aoa.push([k,raw(v,ty)]));aoa.push([])}
      if(s.cols){aoa.push(s.cols.map(c=>c[0]+(c[1]==='p'?' %':'')));s.rows.forEach(r=>aoa.push(r.map((v,i)=>raw(v,s.cols[i][1]))));if(s.foot)aoa.push(s.foot.map((v,i)=>typeof v==='number'?v:strip(v)))}
      if(s.note)aoa.push([],[s.note]);
      const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!cols']=(s.cols||[[0],[0]]).map((c,i)=>({wch:i===0?24:16}));
      let name=strip(s.title).replace(/[\\/?*\[\]:]/g,' ').slice(0,28).trim()||('ورقة '+(si+1));while(used[name])name=name.slice(0,25)+' '+(++used[name]);used[name]=1;
      XLSX.utils.book_append_sheet(wb,ws,name)});
    wb.Workbook={Views:[{RTL:true}]};wb.Props={Title:R.title,Author:DEV,Company:APP,Comments:SIGN};XLSX.writeFile(wb,fileName('xlsx'));toast('تم إنشاء Excel ✓')}
  catch(e){console.error(e);toast(e.message||'تعذّر إنشاء ملف Excel')}};

/* =====================================================================
   SETTINGS & BACKUP
   ===================================================================== */
V.set=()=>{const st=S.settings,o=(k,opts)=>`<div class="opt">${opts.map(([v,l])=>`<button class="${String(st[k])===String(v)?'on':''}" data-act="setOpt" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const modeRow=`<div class="set"><div><b>نمط خِزانة</b><small>بسيط للراتب والمصروف · متقدم لكل الأدوات</small></div><div class="opt"><button class="${st.mode==='simple'?'on':''}" data-act="appMode" data-v="simple">بسيط</button><button class="${st.mode==='advanced'?'on':''}" data-act="appMode" data-v="advanced">متقدم</button></div></div>`;
  if(st.mode==='simple')return pageHead('إعدادات بسيطة')+`<div class="card flat" style="padding:4px 16px">
    ${modeRow}
    <div class="set"><div><b>اسمك</b><small>يظهر في الترحيب والتقارير</small></div><input class="inp" id="setUser" value="${esc(st.user)}" placeholder="اكتب اسمك" style="width:130px"></div>
    <div class="set"><div><b>الراتب الشهري الثابت</b><small>مرجع للميزانية، ولا يُسجّل كحركة تلقائية</small></div><button class="mini-btn gold" data-act="salarySet">${money(st.fixedSalary||0)}</button></div>
    <div class="set"><div><b>الأرقام</b><small>طريقة عرض الأرقام في التطبيق</small></div>${o('digits',[['en','123'],['ar','١٢٣']])}</div>
    <div class="set"><div><b>المظهر</b><small>ليلي أو نهاري أو حسب الجهاز</small></div>${o('theme',[['light','نهاري'],['dark','ليلي'],['auto','تلقائي']])}</div></div>
    ${sec('بياناتك','',`<div class="card flat"><p class="muted" style="font-size:12px;line-height:1.8">بياناتك محفوظة على هذا الجهاز. صدّر نسخة احتياطية قبل تغيير الجهاز.</p><div class="btns"><button class="btn gold" data-act="backup">⬇ تصدير نسخة</button><button class="btn ghost" data-act="restore">⬆ استيراد نسخة</button></div><button class="btn danger" data-act="wipe" style="margin-top:10px">مسح كل البيانات</button><input type="file" id="restoreFile" accept=".json,application/json" style="display:none"></div>`)}
    <p class="note sign" dir="rtl"><bdi dir="ltr">© ${dg(new Date().getFullYear())}</bdi> ${SIGN}</p>`;
  return pageHead('الإعدادات')+`<div class="card flat" style="padding:4px 16px">
    ${modeRow}
    <div class="set"><div><b>الراتب الشهري الثابت</b><small>يظهر في النمط البسيط كمرجع للميزانية</small></div><button class="mini-btn gold" data-act="salarySet">${money(st.fixedSalary||0)}</button></div>
    <div class="set"><div><b>اسمك</b><small>يظهر في الترحيب والتقارير</small></div><input class="inp" id="setUser" value="${esc(st.user)}" placeholder="اكتب اسمك" style="width:130px"></div>
    <div class="set"><div><b>الأرقام</b><small>طريقة عرض الأرقام في كل التطبيق</small></div>${o('digits',[['en','123'],['ar','١٢٣']])}</div>
    <div class="set"><div><b>سعر صرف الدولار</b><small>دينار لكل 1 دولار</small></div><input class="inp num" id="setRate" inputmode="numeric" value="${st.rate}"></div>
    <div class="set"><div><b>المظهر</b><small>ليلي أو نهاري أو حسب الجهاز</small></div>${o('theme',[['light','نهاري'],['dark','ليلي'],['auto','تلقائي']])}</div>
    <div class="set"><div><b>أسلوب الميزانية</b><small>الافتراضي صرف حر بالفئات</small></div>${o('budget',[['free','حر'],['env','مظاريف'],['503020','50/30/20']])}</div></div>
  ${sec('القوائم','',`<div class="card flat" style="padding:4px 16px">
    <div class="li" data-act="go" data-v="cats"><div class="ic">🏷️</div><div class="info"><b>الفئات ومصادر الدخل</b><small>${dg(S.cats.length)} فئة · الحدود الشهرية للمظاريف</small></div><span class="muted">‹</span></div>
    <div class="li" data-act="go" data-v="commit"><div class="ic">📌</div><div class="info"><b>الالتزامات الشهرية</b><small>${dg(S.commits.length)} التزام</small></div><span class="muted">‹</span></div>
    <div class="li" data-act="go" data-v="fam"><div class="ic">👨‍👩‍👦</div><div class="info"><b>العائلة والأصدقاء</b><small>${dg(S.people.length)} أشخاص</small></div><span class="muted">‹</span></div>
    <div class="li" data-act="sadSet"><div class="ic">🤲</div><div class="info"><b>نسبة الصدقة الشهرية</b><small>${+st.sadaqaPct?fmtN(st.sadaqaPct,2)+'% من '+(st.sadaqaBase==='salary'?'الراتب':'الدخل'):'غير محددة'}</small></div><span class="muted">‹</span></div>
    <div class="li" data-act="go" data-v="zakat"><div class="ic">🕌</div><div class="info"><b>الزكاة</b><small>${S.zakat.goldPrice?'سعر الذهب '+money(S.zakat.goldPrice)+' للغرام':'أدخل سعر الذهب والحول'}</small></div><span class="muted">‹</span></div></div>`)}
  ${sec('التقارير','',`<button class="btn gold" data-act="report" data-s="all">📄 التقرير الشامل (PDF · Excel)</button>`)}
  ${sec('المزامنة بين أجهزتي','',`<div class="card flat"><div class="row"><div><b style="font-size:14px">🔄 مزامنة تلقائية مشفّرة</b><div id="syncState" style="font-size:12px;margin-top:4px">${syncStateHTML()}</div></div></div>
    <p class="muted" style="font-size:12px;line-height:1.8;margin-top:8px">عند تفعيلها تُرفع كل إضافة أو تعديل تلقائياً بعد ثوانٍ، وتصل لأجهزتك الأخرى عند فتح التطبيق فيها. البيانات مشفّرة بكلمة سرك قبل أن تغادر جهازك.</p>
    ${SY.on?`<div class="btns"><button class="btn gold" data-act="syncNowBtn">مزامنة الآن</button><button class="btn danger" data-act="syncOff">إيقاف</button></div>`:`<button class="btn gold" style="margin-top:10px" data-act="syncSetup">ربط أجهزتي</button>`}</div>`)}
  ${sec('بياناتك','',`<div class="card flat"><p class="muted" style="font-size:12px;line-height:1.8">كل بياناتك محفوظة على هذا الجهاز فقط. صدّر نسخة احتياطية بشكل دوري واحفظها في الملفات أو iCloud، وبها تنقل بياناتك لجهاز آخر.</p>
    <div class="btns"><button class="btn gold" data-act="backup">⬇ تصدير نسخة</button><button class="btn ghost" data-act="restore">⬆ استيراد نسخة</button></div>
    <button class="btn danger" data-act="wipe" style="margin-top:10px">مسح كل البيانات</button>
    <input type="file" id="restoreFile" accept=".json,application/json" style="display:none"></div>`)}
  ${sec('حول التطبيق','',`<div class="card about"><div class="row" style="justify-content:flex-start;gap:14px"><div class="logo" style="width:56px;height:56px;font-size:26px;border-radius:17px">خ</div>
    <div><b class="kufi" style="font-size:20px">${APP}</b><br><small class="muted">إدارة الأموال الشخصية والعائلية</small></div><span class="badge" style="margin-inline-start:auto">الإصدار ${nm(dg(APP_VER))}</span></div>
    <div class="kv"><div><small>تصميم وتطوير</small><b>${DEV}</b></div><div><small>تاريخ الإصدار</small><b>${APP_DATE}</b></div>
    <div style="grid-column:1/-1"><small>المصدر</small><b><a href="https://github.com/PROG-ALONE/khizana" target="_blank" rel="noopener" style="color:var(--gold);text-decoration:none" class="num">github.com/PROG-ALONE/khizana</a></b></div></div>
    <p class="muted" style="font-size:12px;margin-top:12px;line-height:1.8">يعمل بدون إنترنت بعد أول فتح · بياناتك محفوظة على جهازك فقط ولا تُرسل لأي خادم.</p></div>`)}
  ${sec('للتقييم والمراجعة','',reviewHTML())}
  ${sec('الشرح التفاعلي','',tourSetHTML())}
  ${sec('طريقة التثبيت','',`<button class="btn ghost" data-act="installHelp">📲 كيف أثبّت التطبيق على الآيفون والأندرويد</button>`)}
  <p class="note sign" dir="rtl"><bdi dir="ltr">© ${dg(new Date().getFullYear())}</bdi> ${SIGN}</p>`};
ACT.setOpt=d=>{S.settings[d.k]=d.v;save();if(d.k==='theme')applyTheme();render(false)};
ACT.appMode=d=>{
  if(!['simple','advanced'].includes(d.v))return;
  S.settings.mode=d.v;
  if(d.v==='simple'){ensureSimpleWallet();if(!SIMPLE_VIEWS.has(VIEW)){VIEW='home';PARAM=null}}
  save();buildSideNav();render(false);
  toast(d.v==='simple'?'تم تفعيل النمط البسيط؛ بياناتك المتقدمة محفوظة.':'تم تفعيل النمط المتقدم؛ عادت كل الأقسام.');
};
ACT.salarySet=()=>form({title:'الراتب الشهري الثابت',fields:[{k:'amount',label:'مبلغ الراتب الشهري بالدينار',type:'amount',req:true,focus:true}],values:{amount:S.settings.fixedSalary||''},submit:'حفظ الراتب',
  onSave:v=>{const amount=toNum(v.amount);if(!Number.isFinite(amount)||amount<0){toast('أدخل مبلغاً صحيحاً غير سالب');return false}S.settings.fixedSalary=amount;save();render(false);toast('تم حفظ الراتب الثابت ✓')}});
document.addEventListener('change',e=>{
  if(e.target.id==='setRate'){const r=toNum(e.target.value);if(r>0){S.settings.rate=r;save();toast('حُدّث سعر الصرف ✓')}}
  if(e.target.id==='setUser'){S.settings.user=e.target.value.trim();save();greet();toast('تم الحفظ ✓')}
  if(e.target.id==='restoreFile'){const file=e.target.files[0];if(!file)return;const rd=new FileReader();
    rd.onload=()=>{try{const d=JSON.parse(rd.result);if(!d||!d.settings||!Array.isArray(d.tx))throw 0;if(!confirm('استبدال بياناتك الحالية بهذه النسخة؟'))return;
      S=d;normalize();save();applyTheme();greet();VM=NOWK().split('-').map(Number);go('home',null,true);toast('اُستُعيدت النسخة ✓')}catch(_){toast('الملف غير صالح')}};rd.readAsText(file);e.target.value=''}});
ACT.backup=async()=>{const blob=new Blob([JSON.stringify(S)],{type:'application/json'}),name=`khizana-backup-${TODAY()}.json`;
  try{const file=new File([blob],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'نسخة '+APP});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('صُدّرت النسخة ✓')};
ACT.restore=()=>$('#restoreFile').click();
ACT.wipe=()=>{if(!confirm('مسح كل البيانات نهائياً؟ صدّر نسخة احتياطية أولاً.'))return;if(!confirm('تأكيد أخير: سيُحذف كل شيء.'))return;
  const st=S.settings;S=blank();S.settings=st;save();go('home',null,true);toast('مُسحت البيانات')};

/* =====================================================================
   init
   ===================================================================== */
function greet(){const h=new Date().getHours();$('#greet').textContent=h<12?'صباح الخير':h<17?'نهارك سعيد':'مساء الخير';$('#uname').textContent=S.settings.user||'أهلاً بك'}
function buildSideNav(){
  $$('nav .in-nav > .nav-sep.d-only, nav .in-nav > button.d-only, nav .in-nav > .nav-sign.d-only').forEach(el=>el.remove());
  const L=S.settings.mode==='simple'?[['tx','المصروفات'],['cats','فئات الصرف']]:[['wallets','المحافظ'],['savings','الادخار'],['jam','الجمعيات'],['prop','العقارات'],['debts','الديون والأقساط'],['goals','الأهداف'],['commit','الالتزامات'],['fam','العائلة والأصدقاء'],['inv','الاستثمارات'],['sadaqa','الصدقات'],['zakat','الزكاة'],['tx','الحركات'],['cats','الفئات']];
  $('nav .in-nav').insertAdjacentHTML('beforeend',`<div class="nav-sep d-only">الأقسام</div>${L.map(([v,l])=>`<button class="d-only" data-act="go" data-v="${v}" data-nav="${v}">${svgI(v)}${l}</button>`).join('')}
    <div class="nav-sep d-only">أخرى</div><button class="d-only" data-act="report" data-s="all" style="order:97">${svgI('rep')}التقرير الشامل</button>
    <div class="nav-sign d-only" data-act="go" data-v="set">الإصدار ${APP_VER}<br>تصميم وتطوير <b>${DEV}</b></div>`)}
function splash(){const s=document.createElement('div');s.id='splash';s.innerHTML=`<div class="sp-in"><div class="logo">خ</div><h1>${APP}</h1><p>إدارة الأموال بوعي</p><small>تصميم وتطوير ${DEV} · الإصدار ${APP_VER}</small></div>`;
  document.body.appendChild(s);setTimeout(()=>s.classList.add('out'),1300);setTimeout(()=>s.remove(),1900)}
load();BOOTED=true;VM=NOWK().split('-').map(Number);applyTheme();greet();buildSideNav();splash();render(true);syncBadge();setTimeout(()=>syncNow(),1500);if(storyShould())setTimeout(storyStart,1750);else setTimeout(()=>{if(!$('#sheet').classList.contains('on'))installGuide()},2300);
matchMedia('(prefers-color-scheme: dark)').addEventListener&&matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
if(TEST_MODE)window.__KHIZANA_TEST__=Object.freeze({
  stats(){return $$('.stat').map(e=>({label:e.querySelector('small')?.textContent||'',dataCount:e.querySelector('.num')?.dataset.count??null,text:e.querySelector('.num')?.textContent||''}))},
  txSum(){return sum(S.tx.filter(x=>x.type==='expense'&&inRange(x.date,...monthRange(...VM))),txIQD)},
  tx(){return JSON.parse(JSON.stringify(S.tx))},
  mode(){return S.settings.mode}
});
if(import.meta.env.PROD&&'serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});


/* ===== جسر التكامل مع طبقة المصادقة والمزامنة (Vite/TS) ===== */
export { S, save, render, toast, normalize, load, onSave, LS, APP };
export function setState(next) { S = next; }
export function rerender(full = true) { render(full); }
export function notify(message, kind = 'ok') { toast(message, kind); }

/* واجهة اختبار للدوال المالية النقية (لا تُستخدم في واجهة المستخدم). */
export const khizanaTestApi = Object.freeze({
  blank, money, fmtN, toIQD, fromIQD, bal, totalBalance, totals, walletDelta, txIQD,
  addTx, removeTx, monthRange, inRange, toNum, normNum, parseD, mkey, sum,
});
