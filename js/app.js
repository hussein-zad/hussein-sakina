/* سكينة — التطبيق */
const BR = (typeof window.Android !== "undefined") ? window.Android : null;
const KEY = "sakina.v1";
const DEF = {
 v:1, track:"", trackSet:false, theme:"light", big:false, pin:"", lockOn:false,
 logs:{}, modules:{}, goals:[], plan:{}, bookmarks:{}, lastPage:{}, ach:{},
 relapse:[], pagesRead:0, imported:[], created:0, name:""
};
let S = loadState();

function loadState(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return JSON.parse(JSON.stringify(DEF));
    const o = JSON.parse(raw);
    return Object.assign(JSON.parse(JSON.stringify(DEF)), o);
  }catch(e){ return JSON.parse(JSON.stringify(DEF)); }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function pad(n){ return n<10?("0"+n):(""+n); }
function dkey(d){ d = d||new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function today(){ return dkey(new Date()); }
function parseKey(k){ const p=k.split("-"); return new Date(+p[0], +p[1]-1, +p[2]); }
const AR_DAYS=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const AR_MONTHS=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function niceDate(k){ const d=parseKey(k); return AR_DAYS[d.getDay()]+" "+d.getDate()+" "+AR_MONTHS[d.getMonth()]; }
function daysAgo(n){ const d=new Date(); d.setDate(d.getDate()-n); return dkey(d); }

/* ---------- theme & shell ---------- */
function applyTheme(){
  document.documentElement.setAttribute("data-theme", S.theme);
  document.body.classList.toggle("big", !!S.big);
  const m=document.querySelector('meta[name=theme-color]');
  if(m) m.setAttribute("content", S.theme==="dark"?"#0b141b":"#0f3550");
}
document.getElementById("themeBtn").onclick=function(){ S.theme = S.theme==="dark"?"light":"dark"; save(); applyTheme(); };

/* ---------- routing ---------- */
function go(h){ location.hash = "#"+h; }
function route(){
  const raw = (location.hash||"#home").slice(1);
  const seg = raw.split("/");
  const page = seg[0]||"home", arg = seg[1];
  render(page, arg);
  document.querySelectorAll("#nav button").forEach(function(b){
    const t=b.getAttribute("data-go");
    b.classList.toggle("on", t===page || (t==="more" && ["plan","goals","safety","contact","about","privacy","settings","married","breath","urge","report","ach"].indexOf(page)>=0));
  });
  const back = document.getElementById("backBtn");
  const rootPages=["home","program","tracker","library","more"];
  back.style.display = rootPages.indexOf(page)>=0 ? "none" : "grid";
  window.scrollTo(0,0);
}
document.getElementById("backBtn").onclick=function(){ if(history.length>1){history.back();} else {go("home");} };
document.querySelectorAll("#nav button").forEach(function(b){ b.onclick=function(){ go(b.getAttribute("data-go")); }; });
window.addEventListener("hashchange", route);

function setTitle(t){ document.getElementById("ttl").textContent = t; }
function V(){ return document.getElementById("view"); }

/* ---------- track helpers ---------- */
function curTrack(){ return S.track ? trackById(S.track) : null; }
function moduleList(){
  const t=curTrack();
  const ids = t ? t.program : ["u1","u2","u3","c1","c2","c3","c4","c5","c6","d1","d2","d3","d4","d5","t1","t2","t3","t4","t5","t6","r1","r2","r3","r4","r5","s1","s2","s3"];
  return ids.filter(function(id){return MODULES[id];}).map(function(id){ return Object.assign({id:id},MODULES[id]); });
}
function doneCount(){ return moduleList().filter(function(m){ return S.modules[m.id] && S.modules[m.id].done; }).length; }

/* ---------- streaks ---------- */
function logKeys(){ return Object.keys(S.logs).sort(); }
function streak(){
  let n=0; const d=new Date();
  for(let i=0;i<400;i++){
    const k=dkey(d);
    if(S.logs[k]) n++;
    else if(i>0) break;
    d.setDate(d.getDate()-1);
  }
  return n;
}
function bestStreak(){
  const ks=logKeys(); if(!ks.length) return 0;
  let best=1,cur=1;
  for(let i=1;i<ks.length;i++){
    const prev=parseKey(ks[i-1]), now=parseKey(ks[i]);
    const diff=Math.round((now-prev)/86400000);
    if(diff===1){ cur++; if(cur>best) best=cur; } else cur=1;
  }
  return Math.max(best,cur);
}

/* ---------- achievements ---------- */
function unlock(id){
  if(S.ach[id]) return false;
  const a=ACHIEVEMENTS.filter(function(x){return x.id===id;})[0]; if(!a) return false;
  S.ach[id]=Date.now(); save();
  toast("إنجاز جديد: "+a.n+" "+a.ic);
  return true;
}
function checkAch(){
  const st=streak();
  if(logKeys().length>=1) unlock("first_log");
  if(st>=3) unlock("streak3");
  if(st>=7) unlock("streak7");
  if(st>=14) unlock("streak14");
  if(st>=30) unlock("streak30");
  if(st>=60) unlock("streak60");
  const dc=doneCount();
  if(dc>=5) unlock("mod5");
  if(dc>=10) unlock("mod10");
  if(S.plan && S.plan.r4 && (S.plan.r4.why||S.plan.r4.three)) unlock("plan");
  if(S.pagesRead>=25) unlock("read");
}
function toast(msg){
  const d=document.createElement("div");
  d.textContent=msg;
  d.style.cssText="position:fixed;bottom:92px;right:16px;left:16px;background:#123f56;color:#fff;padding:12px 16px;border-radius:14px;z-index:90;font-size:14.5px;box-shadow:0 6px 20px rgba(0,0,0,.3);text-align:center;transition:opacity .3s";
  document.body.appendChild(d);
  setTimeout(function(){ d.style.opacity="0"; }, 2200);
  setTimeout(function(){ d.remove(); }, 2700);
}

/* ---------- HOME ---------- */
function vHome(){
  const t=curTrack();
  const st=streak();
  const todayLog=S.logs[today()];
  const dc=doneCount(), total=moduleList().length;
  const pct = total? Math.round(dc/total*100):0;
  const tip = DAILY_TIPS[new Date().getDate() % DAILY_TIPS.length];
  setTitle("سَكِينَة");
  return `
  <div class="card hero">
    <img src="img/logo.jpg" alt="مركز الكلمة">
    <h2>أهلًا${S.name?(" يا "+esc(S.name)):""} 🌿</h2>
    <p>مساحتك الخاصة للهدوء والفهم والتعافي. كل ما تكتبه هنا يبقى على هاتفك فقط.</p>
  </div>

  ${!S.trackSet ? `
  <div class="card" style="border-color:var(--green)">
    <h3>ابدأ باختيار مسارك</h3>
    <p>ثمانية مسارات حسب العمر والحالة الاجتماعية. المحتوى يتغيّر حسب اختيارك.</p>
    <button class="btn" data-act="go" data-arg="tracks">اختر المسار</button>
  </div>` : `
  <div class="card">
    <div style="display:flex;align-items:center;gap:10px">
      <div style="font-size:26px">${t.icon}</div>
      <div style="flex:1">
        <b style="font-size:16px">${esc(t.name)}</b>
        <div class="muted">${esc(t.age)}</div>
      </div>
      <button class="btn small alt" data-act="go" data-arg="tracks">تغيير</button>
    </div>
  </div>`}

  <div class="grid3">
    <div class="tile"><span class="ic">🔥</span><b>${st}</b><small>أيام متتابعة</small></div>
    <div class="tile"><span class="ic">◎</span><b>${S.trackSet? dc+"/"+total : "—"}</b><small>وحدات مكتملة</small></div>
    <div class="tile"><span class="ic">▤</span><b>${Object.keys(S.logs).length}</b><small>يوم مسجّل</small></div>
  </div>

  <div class="card">
    <h3>${todayLog? "تسجيل اليوم ✓" : "تسجيل اليوم"}</h3>
    <p>${todayLog? "سجّلت مزاجك اليوم. يمكنك التعديل في أي وقت." : "دقيقة واحدة: مزاج، توتر، رغبة. التسجيل المنتظم هو أقوى مؤشر للتقدم."}</p>
    <button class="btn ${todayLog?"alt":""}" data-act="go" data-arg="tracker">${todayLog? "فتح المتتبع" : "سجّل الآن"}</button>
  </div>

  <h4 class="sec">أدوات سريعة</h4>
  <div class="grid2">
    <button class="tile" data-act="go" data-arg="urge"><span class="ic">🌊</span><b>موجة رغبة الآن</b><small>تمرين ٣ دقائق</small></button>
    <button class="tile" data-act="go" data-arg="breath"><span class="ic">🌬️</span><b>تنفّس وهدوء</b><small>تمرين موجّه</small></button>
    <button class="tile" data-act="go" data-arg="safety"><span class="ic">🛟</span><b>ماذا أفعل الآن؟</b><small>خطوات الأزمة</small></button>
    <button class="tile" data-act="go" data-arg="library"><span class="ic">📚</span><b>المكتبة</b><small>${BOOKS.length} كتب</small></button>
  </div>

  <div class="card" style="margin-top:12px">
    <h3>تقدّم البرنامج</h3>
    <div class="prog"><i style="width:${pct}%"></i></div>
    <p class="muted">${pct}% مكتمل — ${dc} من ${total} وحدة</p>
    <button class="btn alt" data-act="go" data-arg="program">متابعة البرنامج</button>
  </div>

  <div class="card">
    <h3>فكرة اليوم</h3>
    <div class="quote">${esc(tip)}</div>
  </div>

  <div class="card">
    <div style="display:flex;gap:10px;align-items:center">
      <img src="img/photo.jpg" style="width:52px;height:52px;border-radius:50%;object-fit:cover">
      <div style="flex:1">
        <b>${esc(CENTER.owner)}</b>
        <div class="muted" style="font-size:12px">${esc(CENTER.title)}</div>
      </div>
      <button class="btn small alt" data-act="go" data-arg="about">عن التطبيق</button>
    </div>
  </div>`;
}

const DAILY_TIPS=[
 "التعافي ليس خطًا مستقيمًا. التعثر معلومة، وليس حكمًا على قيمتك.",
 "الرغبة موجة: تصعد وتهبط. لا تحتاج أن تطيعها، فقط أن تعبرها.",
 "أصعب لحظة هي التي قبل الفعل. أضف عشر دقائق بين الرغبة والقرار.",
 "النوم المنتظم أقوى من كثير من المحاولات. ابدأ من هناك.",
 "لا تخبر نفسك «أنا سيئ». قل: «ما فعلته يؤلمني، وأنا أستحق أن أساعد نفسي».",
 "الوحدة والملل من أقوى المحفزات. مكالمة قصيرة قد تكسر الدائرة.",
 "اكتب علاماتك المبكرة قبل أن تأتي، لا بعد أن تنتهي.",
 "التقدّم الصغير المتكرر يهزم الحماس الكبير العابر."
];

/* ---------- TRACKS ---------- */
function vTracks(){
  setTitle("اختر مسارك");
  return `<p class="muted">كل مسار بلغة ومحتوى مختلف. يمكنك التغيير في أي وقت، وبياناتك تبقى محفوظة.</p>
  ${TRACKS.map(function(t){ return `
   <div class="card" data-act="pickTrack" data-arg="${t.id}" style="${S.track===t.id?"border-color:var(--green);border-width:2px":""}">
     <div style="display:flex;gap:12px;align-items:flex-start">
       <div style="font-size:28px">${t.icon}</div>
       <div style="flex:1">
         <b style="font-size:16.5px">${esc(t.name)} ${S.track===t.id?"✓":""}</b>
         <div class="muted" style="font-size:12.5px">${esc(t.age)}</div>
         <p style="margin:6px 0 0;font-size:13.5px">${esc(t.who)}</p>
       </div>
     </div>
   </div>`; }).join("")}`;
}
function vTrackDetail(id){
  const t=trackById(id);
  setTitle(t.name);
  return `
  <div class="card hero"><h2>${t.icon} ${esc(t.name)}</h2><p>${esc(t.age)}</p></div>
  ${t.intro.map(function(p){return `<div class="card"><p style="margin:0">${esc(p)}</p></div>`;}).join("")}
  <div class="card"><h3>ماذا ستتعلّم</h3>
    <ul class="list">${t.learn.map(function(x){return `<li><span class="ic">•</span><div class="tx"><b>${esc(x)}</b></div></li>`;}).join("")}</ul>
  </div>
  <div class="card"><h3>قواعد هذا المسار</h3>
    ${t.rules.map(function(r){return `<div class="note">${esc(r)}</div>`;}).join("")}
  </div>
  ${t.parent?`<div class="card"><h3>دليل الوالدين ومقدمي الرعاية</h3><p>${esc(t.parent)}</p></div>`:""}
  <button class="btn" data-act="setTrack" data-arg="${t.id}">اختيار هذا المسار والبدء</button>`;
}

/* ---------- PROGRAM ---------- */
function vProgram(){
  const t=curTrack();
  setTitle("البرنامج");
  const ids=moduleList().map(function(m){ return m.id; });
  const parts=PARTS.filter(function(p){ return ids.some(function(id){ return MODULES[id] && MODULES[id].part===p.id; }); });
  return `
  ${!t?`<div class="card warn"><b>لم تختر مسارًا بعد.</b><p>سنعرض المحتوى العام. <a href="#tracks">اختر مسارك</a> ليصبح البرنامج مخصصًا لك.</p></div>`:
  `<div class="card"><b>${t.icon} ${esc(t.name)}</b><div class="muted">${doneCount()} من ${ids.length} وحدة مكتملة</div>
   <div class="prog"><i style="width:${Math.round(doneCount()/ids.length*100)}%"></i></div></div>`}
  ${parts.map(function(p){
    const ms=ids.filter(function(id){return MODULES[id] && MODULES[id].part===p.id;});
    const dn=ms.filter(function(id){return S.modules[id]&&S.modules[id].done;}).length;
    return `<div class="card" data-act="go" data-arg="part/${p.id}">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:26px">${p.icon}</div>
        <div style="flex:1"><b style="font-size:16px">${esc(p.name)}</b><div class="muted" style="font-size:12.5px">${esc(p.desc)}</div></div>
        <div style="text-align:center;min-width:44px"><b style="color:var(--green)">${dn}/${ms.length}</b></div>
      </div></div>`;
  }).join("")}`;
}
function vPart(pid){
  const p=PARTS.filter(function(x){return x.id===pid;})[0];
  if(!p) return `<div class="card">القسم غير موجود.</div>`;
  const ms=moduleList().filter(function(m){return m.part===pid;});
  setTitle(p.name);
  return `<p class="muted">${esc(p.desc)}</p>
  ${ms.map(function(m){
    const st=S.modules[m.id];
    return `<div class="card" data-act="go" data-arg="module/${m.id}">
      <div style="display:flex;gap:10px;align-items:flex-start">
        <div style="font-size:20px">${st&&st.done?"✅":"⚪"}</div>
        <div style="flex:1">
          <b style="font-size:15.5px">${esc(m.title)}</b>
          <div class="muted" style="font-size:12.5px">${m.mins} دقائق ${st&&st.done?" — مكتملة":""}</div>
        </div>
      </div></div>`;
  }).join("")}`;
}
function vModule(id){
  const m=MODULES[id];
  if(!m) return `<div class="card">الوحدة غير موجودة.</div>`;
  const st=S.modules[id]||{};
  const data=st.data||{};
  setTitle(m.title);
  return `
  <div class="card"><h3 style="font-size:18px">${esc(m.title)}</h3><div class="muted">${m.mins} دقائق قراءة</div></div>
  ${m.body.map(function(p){return `<div class="card"><p style="margin:0">${esc(p)}</p></div>`;}).join("")}
  ${m.bullets?`<div class="card"><h3>خلاصة سريعة</h3><ul class="list">${m.bullets.map(function(b){return `<li><span class="ic">•</span><div class="tx"><b>${esc(b)}</b></div></li>`;}).join("")}</ul></div>`:""}
  <div class="card">
    <h3>تمرين عملي</h3>
    ${renderExercise(id, m.ex, data)}
  </div>
  <button class="btn ${st.done?"alt":""}" data-act="doneModule" data-arg="${id}">${st.done?"✓ مكتملة — إلغاء الإكمال":"أكملت هذه الوحدة"}</button>
  <div class="spacer"></div>
  <div class="note">${esc(DISCLAIMER)}</div>`;
}

/* ---------- exercises ---------- */
function fieldHtml(id, f, val){
  const v = val==null? "": val;
  if(f.type==="area") return `<label>${esc(f.label)}</label><textarea id="f_${id}_${f.id}" placeholder="${esc(f.ph||"")}">${esc(v)}</textarea>`;
  if(f.type==="select") return `<label>${esc(f.label)}</label><select id="f_${id}_${f.id}">${[""].concat(f.options||[]).map(function(o){return `<option value="${esc(o)}" ${v===o?"selected":""}>${esc(o||"— اختر —")}</option>`;}).join("")}</select>`;
  return `<label>${esc(f.label)}</label><input type="text" id="f_${id}_${f.id}" value="${esc(v)}" placeholder="${esc(f.ph||"")}">`;
}
function renderExercise(id, ex, data){
  if(!ex) return `<p class="muted">لا يوجد تمرين لهذه الوحدة.</p>`;
  if(ex.type==="read") return `<p class="muted">اقرأ الوحدة ببطء، ثم اضغط «أكملت هذه الوحدة».</p>`;
  if(ex.type==="breath") return `<p>تمرين تنفس موجّه لمدة دقيقتين.</p><button class="btn alt" data-act="go" data-arg="breath">فتح تمرين التنفس</button>`;
  if(ex.type==="urge") return `<p>تمرين موجة الرغبة: قياس قبل وبعد مع مؤقت ٣ دقائق.</p><button class="btn alt" data-act="go" data-arg="urge">فتح التمرين</button>`;
  if(ex.type==="goals") return `<p>أضف أهدافًا تدريجية قابلة للقياس وتابعها.</p><button class="btn alt" data-act="go" data-arg="goals">فتح الأهداف</button>`;
  if(ex.type==="checklist"){
    const cur=data.items||{};
    return ex.items.map(function(it,i){ return `<label class="chk"><input type="checkbox" data-chk="${id}" data-i="${i}" ${cur[i]?"checked":""}><span>${esc(it)}</span></label>`; }).join("")+
      `<button class="btn alt" data-act="saveChk" data-arg="${id}">حفظ القائمة</button>`;
  }
  if(ex.type==="distortions"){
    const cur=data.pick||[];
    return `<p class="muted">اختر التشوهات التي تستخدمها أكثر، ثم اكتب بديلًا واقعيًا لواحد منها.</p>`+
      DISTORTIONS.map(function(d,i){ return `<label class="chk"><input type="checkbox" data-dis="${id}" data-i="${i}" ${cur.indexOf(i)>=0?"checked":""}>
      <span><b>${esc(d.n)}</b><br><small class="muted">${esc(d.d)}</small></span></label>`; }).join("")+
      `<label>البديل الواقعي لفكرة تتكرر عندك</label><textarea id="f_${id}_alt" placeholder="مثال: بدل «أنا فاشل» → «أنا أتعثر في هذا الجانب، وعندي جوانب أعمل عليها»">${esc(data.alt||"")}</textarea>
       <button class="btn alt" data-act="saveDis" data-arg="${id}">حفظ</button>`;
  }
  if(ex.type==="thought"){
    const f=[
      {id:"sit",label:"الموقف (ماذا حدث بالضبط؟)",type:"area"},
      {id:"th",label:"الفكرة التلقائية (بالحرف)",type:"area"},
      {id:"em",label:"الشعور وشدته من ١ إلى ١٠",type:"text",ph:"مثال: خجل ٨"},
      {id:"for",label:"أدلة تدعم الفكرة",type:"area"},
      {id:"against",label:"أدلة تناقضها",type:"area"},
      {id:"alt",label:"فكرة متوازنة أستطيع أن أصدّقها",type:"area"},
      {id:"after",label:"شدة الشعور بعد التمرين (١–١٠)",type:"text"}
    ];
    return f.map(function(x){return fieldHtml(id,x,data[x.id]);}).join("")+`<button class="btn alt" data-act="saveForm" data-arg="${id}">حفظ سجل الفكرة</button>`;
  }
  if(ex.type==="chain"){
    const f=[
      {id:"sit",label:"الموقف / الإحساس الأول",type:"area"},
      {id:"body",label:"الإحساس الجسدي",type:"text"},
      {id:"th",label:"الفكرة",type:"text"},
      {id:"em",label:"الشعور",type:"text"},
      {id:"urge",label:"الرغبة (١–١٠)",type:"text"},
      {id:"act",label:"ما فعلته",type:"area"},
      {id:"short",label:"النتيجة القصيرة",type:"text"},
      {id:"long",label:"النتيجة الطويلة",type:"text"},
      {id:"break",label:"نقطة كان يمكن أن أختار فيها غير ذلك",type:"area"},
      {id:"skill",label:"المهارة التي كانت ستنفع",type:"text"}
    ];
    return f.map(function(x){return fieldHtml(id,x,data[x.id]);}).join("")+`<button class="btn alt" data-act="saveForm" data-arg="${id}">حفظ التحليل</button>`;
  }
  if(ex.type==="plan"){
    return ex.fields.map(function(x){return fieldHtml(id,x,data[x.id]);}).join("")+`<button class="btn alt" data-act="savePlan" data-arg="${id}">حفظ الخطة</button>`;
  }
  if(ex.type==="form"){
    return ex.fields.map(function(x){return fieldHtml(id,x,data[x.id]);}).join("")+`<button class="btn alt" data-act="saveForm" data-arg="${id}">${esc(ex.save||"حفظ")}</button>`;
  }
  return "";
}

/* ---------- TRACKER ---------- */
const TRIGGER_TAGS=["وحدة","ملل","توتر","غضب","إرهاق","سهر","خلاف","سوشيال ميديا","فراغ"];
const HABITS=[
 {id:"sleep7",n:"نمت ٧ ساعات أو أكثر"},
 {id:"move",n:"حركة أو رياضة"},
 {id:"contact",n:"تواصلت مع شخص"},
 {id:"noscreen",n:"بلا شاشة قبل النوم"},
 {id:"quiet",n:"وقفة روحانية / تأمل"},
 {id:"logged",n:"سجّلت يومي"}
];
function vTracker(){
  setTitle("المتابعة");
  const k=today(), L=S.logs[k]||{};
  const hab=L.habits||{};
  const tags=L.triggers||[];
  return `
  <div class="card">
    <h3>${niceDate(k)}</h3>
    <div class="muted">تسجيل اليوم — اختياري تمامًا، ويُحفظ على جهازك فقط.</div>
  </div>

  <div class="card">
    <label>المزاج <span class="slider-val" id="v_mood">${L.mood||5}</span></label>
    <input type="range" id="i_mood" min="1" max="10" value="${L.mood||5}" oninput="document.getElementById('v_mood').textContent=this.value">
    <label>التوتر والقلق <span class="slider-val" id="v_anx">${L.anx||5}</span></label>
    <input type="range" id="i_anx" min="1" max="10" value="${L.anx||5}" oninput="document.getElementById('v_anx').textContent=this.value">
    <label>شدة الرغبة <span class="slider-val" id="v_urge">${L.urge||0}</span></label>
    <input type="range" id="i_urge" min="0" max="10" value="${L.urge||0}" oninput="document.getElementById('v_urge').textContent=this.value">
    <div class="row">
      <div><label>ساعات النوم</label><input type="number" id="i_sleep" min="0" max="16" step="0.5" value="${L.sleep!=null?L.sleep:""}" placeholder="7"></div>
      <div><label>دقائق النشاط</label><input type="number" id="i_act" min="0" max="600" step="5" value="${L.act!=null?L.act:""}" placeholder="20"></div>
    </div>
  </div>

  <div class="card">
    <h3>محفزات اليوم</h3>
    <div>${TRIGGER_TAGS.map(function(t){ return `<button class="pill ${tags.indexOf(t)>=0?"gold":""}" data-act="tag" data-arg="${t}" style="border:0;font-family:inherit">${t}</button>`; }).join("")}</div>
    <label>ملاحظة قصيرة</label>
    <textarea id="i_note" placeholder="ما الذي أثّر في يومك؟">${esc(L.note||"")}</textarea>
  </div>

  <div class="card">
    <h3>عادات اليوم</h3>
    ${HABITS.map(function(h){ return `<label class="chk"><input type="checkbox" data-habit="${h.id}" ${hab[h.id]?"checked":""}><span>${h.n}</span></label>`; }).join("")}
  </div>

  <button class="btn" data-act="saveLog">حفظ تسجيل اليوم</button>

  <h4 class="sec">آخر ١٤ يومًا</h4>
  <div class="card">
    <div style="display:flex;gap:12px;font-size:12px;color:var(--ink2);margin-bottom:6px">
      <span>● المزاج</span><span style="color:#c98a2b">● التوتر</span><span style="color:#b3423a">● الرغبة</span>
    </div>
    <canvas id="chart14"></canvas>
  </div>

  <div class="card">
    <h3>النوم (آخر ١٤ يومًا)</h3>
    <canvas id="chartSleep"></canvas>
  </div>

  <h4 class="sec">سجل الأيام</h4>
  <div class="card">
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      ${last35().map(function(x){
        const has=S.logs[x.k];
        const op=has? (0.35+0.65*((has.mood||5)/10)) : 0.06;
        return `<div title="${x.k}" style="width:22px;height:22px;border-radius:6px;background:rgba(29,122,95,${op.toFixed(2)});border:1px solid var(--line)"></div>`;
      }).join("")}
    </div>
    <p class="muted" style="margin-top:8px">كل مربع يوم. الأغمق = مزاج أعلى أو تسجيل موجود.</p>
  </div>

  <div class="grid2">
    <button class="tile" data-act="go" data-arg="report"><span class="ic">📊</span><b>التقارير</b><small>أسبوعي وشهري</small></button>
    <button class="tile" data-act="go" data-arg="ach"><span class="ic">🏅</span><b>الإنجازات</b><small>${Object.keys(S.ach).length} من ${ACHIEVEMENTS.length}</small></button>
  </div>`;
}
function last35(){
  const out=[]; const d=new Date();
  for(let i=34;i>=0;i--){ const x=new Date(d); x.setDate(d.getDate()-i); out.push({k:dkey(x)}); }
  return out;
}
function vReport(){
  setTitle("التقارير");
  const days=Object.keys(S.logs).sort();
  const last7=days.filter(function(k){ return k>=daysAgo(6); });
  const last30=days.filter(function(k){ return k>=daysAgo(29); });
  function avg(arr,key){ const v=arr.map(function(k){return S.logs[k][key];}).filter(function(x){return x!=null&&x!=="";}).map(Number); if(!v.length) return "—"; return (v.reduce(function(a,b){return a+b;},0)/v.length).toFixed(1); }
  const trigCount={};
  days.forEach(function(k){ (S.logs[k].triggers||[]).forEach(function(t){ trigCount[t]=(trigCount[t]||0)+1; }); });
  const top=Object.keys(trigCount).sort(function(a,b){return trigCount[b]-trigCount[a];}).slice(0,3);
  const dc=doneCount(), total=moduleList().length;
  return `
  <div class="card"><h3>آخر ٧ أيام</h3>
    <div class="grid3">
      <div class="stat"><b>${avg(last7,"mood")}</b><small>المزاج</small></div>
      <div class="stat"><b>${avg(last7,"anx")}</b><small>التوتر</small></div>
      <div class="stat"><b>${avg(last7,"urge")}</b><small>الرغبة</small></div>
    </div>
    <div class="grid3" style="margin-top:8px">
      <div class="stat"><b>${avg(last7,"sleep")}</b><small>ساعات النوم</small></div>
      <div class="stat"><b>${last7.length}</b><small>أيام مسجلة</small></div>
      <div class="stat"><b>${streak()}</b><small>تتابع حالي</small></div>
    </div>
  </div>

  <div class="card"><h3>آخر ٣٠ يومًا</h3>
    <div class="grid3">
      <div class="stat"><b>${avg(last30,"mood")}</b><small>المزاج</small></div>
      <div class="stat"><b>${avg(last30,"anx")}</b><small>التوتر</small></div>
      <div class="stat"><b>${avg(last30,"urge")}</b><small>الرغبة</small></div>
    </div>
    <div class="grid3" style="margin-top:8px">
      <div class="stat"><b>${last30.length}</b><small>أيام مسجلة</small></div>
      <div class="stat"><b>${bestStreak()}</b><small>أطول تتابع</small></div>
      <div class="stat"><b>${Object.keys(S.logs).length}</b><small>إجمالي الأيام</small></div>
    </div>
  </div>

  <div class="card"><h3>أكثر المحفزات تكرارًا</h3>
    ${top.length? top.map(function(t){ return `<span class="pill gold">${esc(t)} (${trigCount[t]})</span>`; }).join("") : `<p class="muted">لا توجد بيانات كافية بعد. سجّل أيامك ليظهر النمط.</p>`}
  </div>

  <div class="card"><h3>تقدّم البرنامج</h3>
    <div class="prog"><i style="width:${total?Math.round(dc/total*100):0}%"></i></div>
    <p class="muted">${dc} من ${total} وحدة مكتملة</p>
  </div>

  <div class="card"><h3>سجل التعثر</h3>
    <p class="muted">التعثر يُسجّل كمعلومة لا كحكم. ما حدث قبله أهم من عدده.</p>
    ${S.relapse.length? S.relapse.slice(-5).reverse().map(function(r){ return `<div class="note">${esc(r.note)}<div class="muted" style="font-size:12px">${esc(r.d)}</div></div>`; }).join("") : `<p class="muted">لا يوجد سجل.</p>`}
    <label>تسجيل تعثر (اختياري)</label>
    <textarea id="i_relapse" placeholder="ماذا حدث قبله؟ ما المهارة التي لم تُستخدم؟ ما التعديل؟"></textarea>
    <button class="btn alt" data-act="saveRelapse">حفظ في السجل</button>
  </div>`;
}
function vAch(){
  setTitle("الإنجازات");
  return `<p class="muted">الإنجازات تظهر تلقائيًا مع تقدّمك.</p>
  ${ACHIEVEMENTS.map(function(a){
    const on=!!S.ach[a.id];
    return `<div class="card" style="opacity:${on?1:.5}">
      <div style="display:flex;gap:12px;align-items:center">
        <div style="font-size:26px">${a.ic}</div>
        <div style="flex:1"><b>${esc(a.n)}</b><div class="muted" style="font-size:12.5px">${esc(a.d)}</div></div>
        <div>${on?"✅":"🔒"}</div>
      </div></div>`;
  }).join("")}`;
}

/* ---------- charts ---------- */
function drawLine(cv, series, days){
  if(!cv) return;
  const dpr=window.devicePixelRatio||1;
  const w=cv.clientWidth||320, h=160;
  cv.width=w*dpr; cv.height=h*dpr; cv.style.height=h+"px";
  const c=cv.getContext("2d"); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,h);
  const padL=6,padR=6,padT=10,padB=16;
  const gw=w-padL-padR, gh=h-padT-padB;
  c.strokeStyle="rgba(120,140,150,.25)"; c.lineWidth=1;
  for(let i=0;i<=4;i++){ const y=padT+gh*i/4; c.beginPath(); c.moveTo(padL,y); c.lineTo(w-padR,y); c.stroke(); }
  const keys=days;
  function X(i){ return padL + (keys.length>1? gw*i/(keys.length-1) : gw/2); }
  function Y(v){ return padT + gh*(1 - Math.max(0,Math.min(10,v))/10); }
  series.forEach(function(s){
    c.strokeStyle=s.color; c.lineWidth=2.2; c.lineJoin="round"; c.beginPath();
    let started=false;
    keys.forEach(function(k,i){
      const L=S.logs[k]; const v=L? L[s.key] : null;
      if(v==null||v==="") { started=false; return; }
      const x=X(i), y=Y(+v);
      if(!started){ c.moveTo(x,y); started=true; } else c.lineTo(x,y);
    });
    c.stroke();
    keys.forEach(function(k,i){
      const L=S.logs[k]; const v=L? L[s.key] : null; if(v==null||v==="") return;
      c.fillStyle=s.color; c.beginPath(); c.arc(X(i),Y(+v),2.4,0,6.3); c.fill();
    });
  });
}
function drawBars(cv, key, days){
  if(!cv) return;
  const dpr=window.devicePixelRatio||1;
  const w=cv.clientWidth||320, h=130;
  cv.width=w*dpr; cv.height=h*dpr; cv.style.height=h+"px";
  const c=cv.getContext("2d"); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,h);
  const padT=8,padB=14,gh=h-padT-padB, gw=w-12;
  const bw=gw/Math.max(1,days.length);
  c.strokeStyle="rgba(120,140,150,.25)"; c.beginPath(); c.moveTo(6,h-padB); c.lineTo(w-6,h-padB); c.stroke();
  days.forEach(function(k,i){
    const L=S.logs[k]; const v=L&&L[key]!=null? +L[key] : 0;
    const bh=Math.min(1, v/10)*gh;
    c.fillStyle = v? "rgba(29,122,95,.75)" : "rgba(150,165,160,.18)";
    c.fillRect(6+i*bw+bw*0.15, h-padB-bh, bw*0.7, bh);
  });
}
function postRender(page){
  if(page==="tracker"){
    const days=[]; for(let i=13;i>=0;i--) days.push(daysAgo(i));
    drawLine(document.getElementById("chart14"),[
      {key:"mood",color:"#1d7a5f"},{key:"anx",color:"#c98a2b"},{key:"urge",color:"#b3423a"}
    ], days);
    drawBars(document.getElementById("chartSleep"),"sleep",days);
  }
}

/* ---------- LIBRARY ---------- */
let libFilter={topic:"",aud:"",q:""};
function importedBooks(){ return (S.imported||[]).map(function(b){ return Object.assign({imported:true, topic:"imported", aud:["all"]}, b); }); }
function allBooks(){ return BOOKS.concat(importedBooks()); }
function bookCard(b){
  const pg=S.lastPage[b.id];
  const bms=(S.bookmarks[b.id]||[]).length;
  return `<div class="book" data-act="go" data-arg="book/${b.id}">
    <div class="cov">📖</div>
    <div class="inf">
      <b>${esc(b.title)}</b>
      <small>${b.author?esc(b.author)+" · ":""}${b.pages?b.pages+" صفحة":""}${b.size?" · "+b.size:""}</small>
      ${b.own?`<span class="pill gold">من تأليف أ. حسين أيمن</span>`:""}
      ${b.imported?`<span class="pill">أضفته أنت</span>`:""}
      <small>${pg?"آخر قراءة: صفحة "+pg:esc((b.desc||"").slice(0,64)+"…")}</small>
      ${bms?`<small>🔖 ${bms} علامة</small>`:""}
    </div>
  </div>`;
}
function vLibrary(){
  setTitle("المكتبة");
  const filtering = !!(libFilter.topic||libFilter.aud||libFilter.q);
  function match(b){
    if(libFilter.topic && b.topic!==libFilter.topic) return false;
    if(libFilter.aud && (b.aud||[]).indexOf(libFilter.aud)<0) return false;
    if(libFilter.q){ const q=libFilter.q.trim(); if(q && (b.title+" "+(b.author||"")+" "+(b.desc||"")).indexOf(q)<0) return false; }
    return true;
  }
  const own=BOOKS.filter(function(b){return b.own;});
  const other=BOOKS.filter(function(b){return !b.own;});
  let body="";
  if(filtering){
    const list=allBooks().filter(match);
    body = list.length? list.map(bookCard).join("") : `<div class="card"><p class="muted">لا توجد كتب مطابقة.</p></div>`;
  } else {
    body += `<h4 class="sec">كتب المؤلف</h4><p class="muted" style="margin:-6px 0 10px">من تأليف أ. حسين أيمن محمد — في رفّ مستقل</p>`;
    body += own.map(bookCard).join("");
    TOPICS.forEach(function(t){
      if(t.id==="family" || t.id==="growth"){
        // لا شيء — تُعرض في رفّ المؤلف إن كانت من تأليفه
      }
      const bs=other.filter(function(b){return b.topic===t.id;});
      if(bs.length) body += `<h4 class="sec">${t.ic} ${t.name}</h4>`+bs.map(bookCard).join("");
    });
    if((S.imported||[]).length) body += `<h4 class="sec">📥 كتب أضفتها</h4>`+importedBooks().map(bookCard).join("");
  }
  return `
  <input type="text" id="libSearch" placeholder="ابحث في المكتبة (بالعنوان أو الموضوع)…" value="${esc(libFilter.q)}" oninput="libSearch(this.value)">
  <div style="margin:10px 0">
    <button class="pill ${libFilter.topic?"":"gold"}" data-act="libTopic" data-arg="">الكل</button>
    ${TOPICS.map(function(t){ return `<button class="pill ${libFilter.topic===t.id?"gold":""}" data-act="libTopic" data-arg="${t.id}">${t.ic} ${t.name}</button>`; }).join("")}
    ${(S.imported||[]).length?`<button class="pill ${libFilter.topic==="imported"?"gold":""}" data-act="libTopic" data-arg="imported">📥 كتبي</button>`:""}
  </div>
  <div style="margin-bottom:10px">
    ${AUDIENCES.map(function(a){ return `<button class="pill ${libFilter.aud===a.id?"navy":""}" data-act="libAud" data-arg="${a.id}">${a.name}</button>`; }).join("")}
  </div>
  ${body}
  <div class="card">
    <h3>أضف كتابًا من جهازك</h3>
    <p class="muted">اختر ملف PDF من هاتفك ليُنسخ داخل التطبيق ويُقرأ دون إنترنت.</p>
    <button class="btn alt" data-act="importBook">اختيار ملف PDF</button>
  </div>
  <div class="note">الكتب محفوظة كما هي دون أي تعديل أو اختصار. ولكل كتاب بحث داخلي في نصه؛ والكتب المصوّرة بلا طبقة نصية تُنبّهك صراحة أن البحث غير متاح فيها.</div>`;
}
function libSearch(v){ libFilter.q=v; render("library"); const el=document.getElementById("libSearch"); if(el){ el.value=v; el.focus(); } }
function vBook(id){
  const b=allBooks().filter(function(x){return x.id===id;})[0];
  if(!b) return `<div class="card">الكتاب غير موجود.</div>`;
  setTitle("كتاب");
  const pg=S.lastPage[id]||1;
  const bms=S.bookmarks[id]||[];
  return `
  <div class="card">
    <div style="display:flex;gap:14px">
      <div class="cov" style="width:70px;height:96px;border-radius:10px;background:linear-gradient(150deg,#17513f,#0f3550);color:#fff;display:grid;place-items:center;font-size:26px">📖</div>
      <div style="flex:1">
        <b style="font-size:17px;display:block;line-height:1.6">${esc(b.title)}</b>
        <div class="muted">${b.author?esc(b.author):"مؤلف غير مذكور"}</div>
        <div class="muted">${b.pages?b.pages+" صفحة · ":""}${b.size||""}</div>
        ${b.own?`<span class="pill gold">من تأليف أ. حسين أيمن</span>`:""}
      </div>
    </div>
    <p>${esc(b.desc||"")}</p>
    ${b.text===false?`<div class="note warn">هذا الكتاب صفحات مصوّرة بدون طبقة نصية: القراءة والتنقل والعلامات تعمل، والبحث داخل الكتاب لن يُرجع نتائج.</div>`:""}
    <button class="btn" data-act="openBook" data-arg="${b.id}">${pg>1?"متابعة القراءة — صفحة "+pg:"ابدأ القراءة"}</button>
    ${pg>1?`<button class="btn alt" data-act="openBook" data-arg="${b.id}" data-page="1">من البداية</button>`:""}
  </div>
  <div class="card">
    <h3>البحث داخل هذا الكتاب</h3>
    ${b.text===false
      ? `<div class="note warn">هذا الكتاب صفحات مصوّرة بدون طبقة نصية، لذلك البحث داخله غير متاح. القراءة والتنقل والعلامات وحفظ الصفحة تعمل بشكل طبيعي.</div>`
      : `<p class="muted">ابحث في نص الكتاب كله، ثم انتقل مباشرة إلى الصفحة.</p>
         <input type="text" id="bq" placeholder="اكتب كلمة أو عبارة…">
         <button class="btn alt" data-act="bookSearch" data-arg="${b.id}">بحث في الكتاب</button>
         <div id="bres" style="margin-top:8px"></div>`}
  </div>
  <div class="card">
    <h3>العلامات المرجعية</h3>
    ${bms.length? bms.map(function(m,i){ return `<div class="note" style="display:flex;gap:8px;align-items:center">
      <div style="flex:1">${esc(m.label||"علامة")} <span class="muted">— صفحة ${m.page}</span></div>
      <button class="btn small alt" data-act="jump" data-arg="${b.id}" data-page="${m.page}">فتح</button>
      <button class="btn small danger" data-act="delBm" data-arg="${b.id}" data-i="${i}">حذف</button>
    </div>`; }).join("") : `<p class="muted">لا توجد علامات. أضف علامة من داخل القارئ.</p>`}
  </div>
  ${b.imported?`<button class="btn danger" data-act="delBook" data-arg="${b.id}">حذف هذا الكتاب من جهازي</button>`:""}
  <div class="note">الكتاب معروض كما هو دون تغيير. احترام حقوق النشر: لا تُعد توزيع الكتب أو نشرها دون إذن أصحاب الحقوق.</div>`;
}

/* ---------- MORE ---------- */
function vMore(){
  setTitle("المزيد");
  const items=[
    {ic:"🗺️",t:"خطتي",s:"يومية وأسبوعية وشهرية",g:"plan"},
    {ic:"🎯",t:"الأهداف",s:"أهداف تدريجية قابلة للقياس",g:"goals"},
    {ic:"💍",t:"مسار المتزوجين",s:"العلاقة، الثقة، التواصل، تمارين مشتركة",g:"married"},
    {ic:"🛟",t:"الأمان والدعم",s:"أزمة، استرخاء، ومتى تطلب مختصًا",g:"safety"},
    {ic:"🌬️",t:"تمارين التنفس",s:"تهدئة سريعة",g:"breath"},
    {ic:"🌊",t:"موجة الرغبة",s:"تمرين ٣ دقائق",g:"urge"},
    {ic:"☎️",t:"التواصل مع المركز",s:"هاتف وواتساب ومواعيد",g:"contact"},
    {ic:"ℹ️",t:"عن التطبيق",s:"الإعداد والإشراف والمسارات",g:"about"},
    {ic:"🔐",t:"الخصوصية والبيانات",s:"نسخة احتياطية وحذف نهائي",g:"privacy"},
    {ic:"⚙️",t:"الإعدادات",s:"المظهر، القفل، الخط",g:"settings"}
  ];
  return items.map(function(x){ return `<div class="card" data-act="go" data-arg="${x.g}">
    <div style="display:flex;gap:12px;align-items:center">
      <div style="font-size:24px">${x.ic}</div>
      <div style="flex:1"><b style="font-size:15.5px">${x.t}</b><div class="muted" style="font-size:12.5px">${x.s}</div></div>
      <div style="color:var(--ink2)">‹</div>
    </div></div>`; }).join("") +
  `<div class="note">${esc(DISCLAIMER)}</div>`;
}

/* ---------- PLAN ---------- */
function vPlan(){
  setTitle("خطتي");
  const r1=S.plan.r1||{}, r4=S.plan.r4||{};
  return `
  <div class="card"><h3>خطة اليوم والأسبوع والشهر</h3>
    <p class="muted">${r1.daily? esc(r1.daily).replace(/\n/g,"<br>") : "لم تكتب خطتك بعد."}</p>
    ${r1.weekly?`<p><b>الأسبوعي:</b><br>${esc(r1.weekly).replace(/\n/g,"<br>")}</p>`:""}
    ${r1.monthly?`<p><b>الشهري:</b><br>${esc(r1.monthly).replace(/\n/g,"<br>")}</p>`:""}
    <button class="btn alt" data-act="go" data-arg="module/r1">${r1.daily?"تعديل الخطة":"كتابة الخطة"}</button>
  </div>
  <div class="card"><h3>خطة منع الانتكاس</h3>
    ${r4.why?`
      <p><b>لماذا أريد التعافي:</b><br>${esc(r4.why).replace(/\n/g,"<br>")}</p>
      <p><b>مواقف عالية الخطورة:</b><br>${esc(r4.risk||"").replace(/\n/g,"<br>")}</p>
      <p><b>علامات مبكرة:</b><br>${esc(r4.early||"").replace(/\n/g,"<br>")}</p>
      <p><b>خطواتي الثلاث:</b><br>${esc(r4.three||"").replace(/\n/g,"<br>")}</p>
      <p><b>شخص أتصل به:</b> ${esc(r4.person||"")}</p>
      <p><b>بعد التعثر:</b><br>${esc(r4.after||"").replace(/\n/g,"<br>")}</p>`
    : `<p class="muted">لم تكتب خطة منع الانتكاس بعد. اكتبها في وقت هدوء لتقرأها في وقت العاصفة.</p>`}
    <button class="btn alt" data-act="go" data-arg="module/r4">${r4.why?"تحديث الخطة":"كتابة الخطة"}</button>
  </div>
  <div class="card"><h3>بطاقة الأزمة</h3>
    <div class="quote">١. قف وغيّر المكان الآن.<br>٢. ماء بارد وتنفس بطيء ٦ مرات.<br>٣. أجّل القرار ١٠ دقائق وافعل شيئًا محددًا.<br>٤. اتصل بشخص تثق به.</div>
    ${r4.person?`<button class="btn alt" data-act="wa" data-arg="${esc(r4.person)}">تواصل مع ${esc(r4.person)}</button>`:""}
  </div>`;
}

/* ---------- GOALS ---------- */
function vGoals(){
  setTitle("الأهداف");
  return `
  <div class="card">
    <h3>هدف جديد</h3>
    <label>الهدف (محدد وقابل للقياس)</label>
    <input type="text" id="g_txt" placeholder="مثال: أقلل من ٧ مرات أسبوعيًا إلى ٣ خلال أسبوعين">
    <label>الوحدة أو المقياس</label>
    <input type="text" id="g_unit" placeholder="مثال: مرة / يوم / صفحة">
    <label>القيمة المستهدفة</label>
    <input type="number" id="g_target" min="1" value="7">
    <button class="btn" data-act="addGoal">إضافة الهدف</button>
  </div>
  ${S.goals.length? S.goals.map(function(g,i){
    const pct=Math.min(100, Math.round((g.progress||0)/(g.target||1)*100));
    return `<div class="card">
      <b>${esc(g.text)}</b>
      <div class="prog"><i style="width:${pct}%"></i></div>
      <div class="muted">${g.progress||0} من ${g.target} ${esc(g.unit||"")} — ${pct}%</div>
      <div class="row" style="margin-top:8px">
        <button class="btn small alt" data-act="goalInc" data-arg="${i}">+ تقدّم</button>
        <button class="btn small alt" data-act="goalDec" data-arg="${i}">−</button>
        <button class="btn small danger" data-act="goalDel" data-arg="${i}">حذف</button>
      </div>
    </div>`;
  }).join("") : `<div class="card"><p class="muted">لا توجد أهداف بعد. ابدأ بهدف واحد صغير.</p></div>`}`;
}

/* ---------- MARRIED ---------- */
function vMarried(){
  setTitle("مسار المتزوجين");
  const ids=["m1","m2","m3","m4","m5","m6","m7","m8"];
  return `<div class="card hero"><h2>💍 مسار المتزوجين</h2><p>أثر الاستخدام على العلاقة، التواصل، إعادة بناء الثقة، وتمارين مشتركة.</p></div>
  ${ids.map(function(id){ const m=MODULES[id]; const st=S.modules[id];
    return `<div class="card" data-act="go" data-arg="module/${id}">
      <div style="display:flex;gap:10px;align-items:center">
        <div style="font-size:18px">${st&&st.done?"✅":"⚪"}</div>
        <div style="flex:1"><b>${esc(m.title)}</b><div class="muted" style="font-size:12.5px">${m.mins} دقائق</div></div>
      </div></div>`; }).join("")}
  <div class="note warn">في وجود عنف أسري أو تهديد أو إكراه: السلامة أولًا، والتواصل مع جهة مختصة أو إرشاد أسري متخصص، وليس التمارين المشتركة.</div>`;
}

/* ---------- SAFETY ---------- */
function vSafety(){
  setTitle("الأمان والدعم");
  return `
  <div class="card" style="border-color:var(--danger)">
    <h3>إذا كنت الآن في ضيق شديد</h3>
    <p>هذا ليس وقت تمارين التطبيق. تواصل الآن مع شخص تثق به، أو مع جهة طوارئ نفسية أو أقرب مستشفى. طلب المساعدة الفورية هو القرار الصحيح.</p>
    <button class="btn danger" data-act="call" data-arg="${CENTER.phone}">اتصال بالمركز</button>
    <button class="btn alt" data-act="wa" data-arg="${CENTER.phone}">واتساب</button>
  </div>
  <div class="card"><h3>خطوات اللحظة</h3>
    <ul class="list">
      <li><span class="ic">١</span><div class="tx"><b>قف وغيّر المكان</b><small>الحركة تكسر الحلقة</small></div></li>
      <li><span class="ic">٢</span><div class="tx"><b>ماء بارد على الوجه واليدين</b><small>يهدئ التنشيط الفسيولوجي</small></div></li>
      <li><span class="ic">٣</span><div class="tx"><b>تنفّس ٤-٤-٦ ست مرات</b><small>افتح تمرين التنفس</small></div></li>
      <li><span class="ic">٤</span><div class="tx"><b>أجّل القرار ١٠ دقائق</b><small>وافعل شيئًا محددًا</small></div></li>
      <li><span class="ic">٥</span><div class="tx"><b>اتصل بشخص تثق به</b><small>لا تبقَ وحدك</small></div></li>
    </ul>
    <button class="btn alt" data-act="go" data-arg="breath">فتح تمرين التنفس</button>
    <button class="btn alt" data-act="go" data-arg="urge">فتح تمرين موجة الرغبة</button>
  </div>
  <div class="card"><h3>تمرين تأريض (٥-٤-٣-٢-١)</h3>
    ${GROUNDING.map(function(g){ return `<div class="note">${esc(g)}</div>`; }).join("")}
  </div>
  <div class="card"><h3>متى تحتاج تقييمًا متخصصًا؟</h3>
    <p>${esc(MODULES.s3.body[0])}</p>
    <p>${esc(MODULES.s3.body[1])}</p>
    <button class="btn alt" data-act="go" data-arg="module/s3">الوحدة كاملة</button>
  </div>
  <div class="card"><h3>الحالات الطارئة</h3>
    <p>في حالة خطر على الحياة أو إيذاء وشيك: اتصل بالإسعاف أو اذهب لأقرب مستشفى فورًا. في مصر رقم الإسعاف ١٢٣.</p>
  </div>`;
}

/* ---------- BREATH ---------- */
let breathTimer=null;
function vBreath(){
  setTitle("تمارين التنفس");
  return `<p class="muted">اختر نمطًا، واتبع الدائرة. تمرين واحد كافٍ لتهدئة سريعة.</p>
  <div class="card">
    <div class="breath"><div class="c" id="bCircle">ابدأ</div></div>
    <div style="text-align:center;font-size:15px" id="bLabel">جاهز</div>
    <div style="text-align:center" class="muted" id="bCount"></div>
  </div>
  ${BREATHS.map(function(b,i){ return `<div class="card" data-act="startBreath" data-arg="${i}">
    <b>${esc(b.name)}</b><div class="muted">${esc(b.desc)}</div>
  </div>`; }).join("")}
  <div class="card"><h3>إرخاء عضلي متدرج</h3>
    ${RELAX_STEPS.map(function(s,i){ return `<div class="note">${i+1}. ${esc(s)}</div>`; }).join("")}
  </div>`;
}
function startBreath(i){
  const b=BREATHS[i]; if(!b) return;
  if(breathTimer){ clearTimeout(breathTimer); breathTimer=null; }
  const c=document.getElementById("bCircle"), lab=document.getElementById("bLabel"), cnt=document.getElementById("bCount");
  if(!c) return;
  let round=0;
  function phase(name, secs, scale, next){
    lab.textContent=name;
    c.style.transition="transform "+secs+"s ease-in-out";
    c.style.transform="scale("+scale+")";
    c.textContent=name;
    let left=secs;
    cnt.textContent=left+" ث";
    const iv=setInterval(function(){ left--; cnt.textContent=Math.max(0,left)+" ث"; if(left<=0) clearInterval(iv); },1000);
    breathTimer=setTimeout(next, secs*1000);
  }
  function cycle(){
    if(round>=b.rounds){ lab.textContent="تم التمرين ✓"; c.style.transform="scale(1)"; c.textContent="تم"; unlock("breath"); checkAch(); return; }
    round++;
    lab.textContent="الجولة "+round+" من "+b.rounds;
    phase("شهيق", b.inhale, 1.45, function(){
      if(b.hold>0) phase("حبس", b.hold, 1.45, function(){ phase("زفير", b.exhale, 0.85, function(){ if(b.hold2) phase("حبس", b.hold2, 0.85, cycle); else cycle(); }); });
      else phase("زفير", b.exhale, 0.85, function(){ if(b.hold2) phase("حبس", b.hold2, 0.85, cycle); else cycle(); });
    });
  }
  cycle();
}

/* ---------- URGE ---------- */
let urgeTimer=null, urgeStart=0, urgeBefore=5;
function vUrge(){
  setTitle("موجة الرغبة");
  return `<div class="card">
    <h3>كيف تشتد الرغبة الآن؟</h3>
    <label>قبل <span class="slider-val" id="v_before">5</span></label>
    <input type="range" id="i_before" min="0" max="10" value="5" oninput="document.getElementById('v_before').textContent=this.value; urgeBefore=+this.value">
  </div>
  <div class="card" style="text-align:center">
    <div style="font-size:40px;font-weight:700;color:var(--green)" id="uTimer">٣:٠٠</div>
    <div class="muted">خذ ثلاث دقائق. الموجة تعلو ثم تهبط.</div>
    <button class="btn" id="uStart" data-act="startUrge">ابدأ الثلاث دقائق</button>
  </div>
  <div class="card"><h3>خلال الثلاث دقائق</h3>
    <ul class="list">
      <li><span class="ic">١</span><div class="tx"><b>غيّر المكان</b><small>قف، اخرج، أو اذهب إلى مكان فيه أحد</small></div></li>
      <li><span class="ic">٢</span><div class="tx"><b>ماء بارد</b><small>اغسل وجهك ويديك</small></div></li>
      <li><span class="ic">٣</span><div class="tx"><b>تنفّس ٤-٤-٦</b><small>ست مرات</small></div></li>
      <li><span class="ic">٤</span><div class="tx"><b>لاحظ دون أن تطيع</b><small>أين تشعر بها في جسمك؟ ما شكلها؟</small></div></li>
      <li><span class="ic">٥</span><div class="tx"><b>اتصل أو أرسل رسالة</b><small>لشخص واحد فقط</small></div></li>
    </ul>
  </div>
  <div class="card">
    <h3>بعد الثلاث دقائق</h3>
    <label>الآن <span class="slider-val" id="v_after">3</span></label>
    <input type="range" id="i_after" min="0" max="10" value="3" oninput="document.getElementById('v_after').textContent=this.value">
    <button class="btn alt" data-act="saveUrge">حفظ النتيجة</button>
  </div>`;
}
function startUrge(){
  if(urgeTimer){ clearInterval(urgeTimer); }
  let left=180;
  const el=document.getElementById("uTimer");
  urgeTimer=setInterval(function(){
    left--;
    if(el) el.textContent=Math.floor(left/60)+":"+pad(left%60);
    if(left<=0){ clearInterval(urgeTimer); urgeTimer=null; if(el) el.textContent="خلصت ✓"; unlock("urge"); checkAch(); }
  },1000);
}

/* ---------- CONTACT / ABOUT / PRIVACY / SETTINGS ---------- */
function vContact(){
  setTitle("التواصل");
  return `
  <div class="card">
    <h3>${esc(CENTER.name)}</h3>
    <p><b>${esc(CENTER.owner)}</b><br>${esc(CENTER.title)}</p>
    <p>الهاتف والواتساب: <b dir="ltr">${esc(CENTER.phone)}</b><br>مواعيد: <b dir="ltr">${esc(CENTER.phone2)}</b></p>
    <div class="note warn">${esc(CENTER.note)}</div>
    <button class="btn" data-act="call" data-arg="${CENTER.phone}">اتصال</button>
    <button class="btn alt" data-act="wa" data-arg="${CENTER.phone}">واتساب</button>
    <button class="btn alt" data-act="call" data-arg="${CENTER.phone2}">اتصال بمواعيد</button>
    <p class="muted" style="margin-top:10px">${esc(CENTER.online)}</p>
  </div>
  <div class="card"><h3>ملاحظة</h3><p>لا يوجد في التطبيق حساب ولا خادم ولا إرسال بيانات. أزرار الاتصال تفتح تطبيق الهاتف أو واتساب على جهازك فقط.</p></div>`;
}
function vAbout(){
  setTitle("عن التطبيق");
  return `
  <div class="card" style="text-align:center">
    <img src="img/logo.jpg" style="width:110px;height:110px;border-radius:22px;background:#fff;padding:6px">
    <h3 style="margin-top:10px">سَكِينَة | SAKINA</h3>
    <div class="muted">منصة الدعم النفسي والتعافي</div>
  </div>
  <div class="card" style="text-align:center">
    <img src="img/photo.jpg" style="width:104px;height:104px;border-radius:50%;object-fit:cover">
    <h3 style="margin:8px 0 2px">${esc(CENTER.owner)}</h3>
    <div class="muted">${esc(CENTER.title)}</div>
    <div class="muted" style="font-size:12.5px">مدير مركز الكلمة للصحة النفسية والإرشاد النفسي والأسري</div>
  </div>
  ${ABOUT_TEXT.map(function(p){ return `<div class="card"><p style="margin:0">${esc(p)}</p></div>`; }).join("")}
  <div class="card"><h3>المسارات الثمانية</h3>
    ${TRACKS.map(function(t){ return `<span class="pill">${t.icon} ${esc(t.name)}</span>`; }).join("")}
  </div>
  <div class="card"><h3>حدود الاستخدام</h3><p>${esc(DISCLAIMER)}</p>
    <p class="muted">الإصدار 1.0 — يعمل دون إنترنت، بدون حساب، وبدون إعلانات أو تتبع.</p>
  </div>`;
}
function vPrivacy(){
  setTitle("الخصوصية والبيانات");
  const size=JSON.stringify(S).length;
  return `
  <div class="card"><h3>ما يُحفظ وأين</h3>
    <p>كل ما تكتبه (التسجيلات، التمارين، الخطط، العلامات، آخر صفحة) محفوظ داخل التطبيق على هاتفك فقط.</p>
    <p>لا يوجد حساب، ولا خادم، ولا إرسال لأي بيانات نفسية أو شخصية، ولا إعلانات ولا أدوات تتبع. التطبيق لا يطلب إذن الإنترنت من الأصل.</p>
    <p class="muted">حجم بياناتك الحالي: ${(size/1024).toFixed(1)} كيلوبايت</p>
  </div>
  <div class="card"><h3>نسخة احتياطية</h3>
    <p class="muted">تُحفظ كملف JSON على جهازك (أو مكان تختاره). لا تحتوي على كتب المكتبة، فقط بياناتك.</p>
    <button class="btn" data-act="backup">إنشاء نسخة احتياطية</button>
    <button class="btn alt" data-act="restore">استعادة من نسخة</button>
  </div>
  <div class="card"><h3>حذف نهائي</h3>
    <p>حذف كل البيانات المسجلة والعلامات والإعدادات من هذا الجهاز. لا يمكن التراجع.</p>
    <button class="btn danger" data-act="wipe">حذف كل بياناتي نهائيًا</button>
  </div>`;
}
function vSettings(){
  setTitle("الإعدادات");
  return `
  <div class="card"><h3>المظهر</h3>
    <label class="chk"><input type="checkbox" data-set="dark" ${S.theme==="dark"?"checked":""}><span>الوضع الليلي</span></label>
    <label class="chk"><input type="checkbox" data-set="big" ${S.big?"checked":""}><span>خط أكبر (لتسهيل القراءة والتركيز)</span></label>
  </div>
  <div class="card"><h3>اسمك (اختياري)</h3>
    <input type="text" id="i_name" value="${esc(S.name||"")}" placeholder="كيف تحب أن نناديك؟">
    <button class="btn alt" data-act="saveName">حفظ</button>
  </div>
  <div class="card"><h3>قفل التطبيق</h3>
    <p class="muted">${S.pin? "القفل مُفعّل برمز من ٤ أرقام." : "القفل غير مُفعّل. رمز من ٤ أرقام يمنع فتح التطبيق من غيرك."}</p>
    <button class="btn" data-act="setPin">${S.pin?"تغيير الرمز":"تفعيل القفل"}</button>
    ${S.pin?`<button class="btn alt" data-act="delPin">إلغاء القفل</button>`:""}
  </div>
  <div class="card"><h3>البيانات</h3>
    <button class="btn alt" data-act="go" data-arg="privacy">الخصوصية والنسخ الاحتياطي</button>
  </div>
  <div class="card"><h3>عن التطبيق</h3>
    <button class="btn alt" data-act="go" data-arg="about">عن سكينة والمعد</button>
  </div>`;
}

/* ---------- RENDER ---------- */
function render(page, arg){
  let html="";
  switch(page){
    case "home": html=vHome(); break;
    case "tracks": html = arg? vTrackDetail(arg) : vTracks(); break;
    case "program": html=vProgram(); break;
    case "part": html=vPart(arg); break;
    case "module": html=vModule(arg); break;
    case "tracker": html=vTracker(); break;
    case "report": html=vReport(); break;
    case "ach": html=vAch(); break;
    case "library": html=vLibrary(); break;
    case "book": html=vBook(arg); break;
    case "reader": html=vLibrary(); setTimeout(function(){ openReader(arg,0); }, 150); break;
    case "more": html=vMore(); break;
    case "plan": html=vPlan(); break;
    case "goals": html=vGoals(); break;
    case "married": html=vMarried(); break;
    case "safety": html=vSafety(); break;
    case "breath": html=vBreath(); break;
    case "urge": html=vUrge(); break;
    case "contact": html=vContact(); break;
    case "about": html=vAbout(); break;
    case "privacy": html=vPrivacy(); break;
    case "settings": html=vSettings(); break;
    default: html=vHome();
  }
  V().innerHTML=html;
  postRender(page);
  if(page!=="breath" && breathTimer){ clearTimeout(breathTimer); breathTimer=null; }
  if(page!=="urge" && urgeTimer){ clearInterval(urgeTimer); urgeTimer=null; }
}

/* ---------- EVENTS ---------- */
document.addEventListener("click", function(e){
  const el=e.target.closest("[data-act]");
  if(!el) return;
  const act=el.getAttribute("data-act"), arg=el.getAttribute("data-arg");
  const pageAttr=el.getAttribute("data-page");
  switch(act){
    case "go": go(arg); break;
    case "pickTrack": go("tracks/"+arg); break;
    case "setTrack": S.track=arg; S.trackSet=true; save(); toast("تم اختيار المسار"); go("home"); break;
    case "tag": {
      const L=S.logs[today()]||{};
      const tags=L.triggers||[];
      const i=tags.indexOf(arg);
      if(i>=0) tags.splice(i,1); else tags.push(arg);
      L.triggers=tags; S.logs[today()]=L; save(); render("tracker");
      break;
    }
    case "saveLog": saveLog(); break;
    case "saveForm": saveForm(arg, "form"); break;
    case "savePlan": saveForm(arg, "plan"); break;
    case "saveChk": saveChk(arg); break;
    case "saveDis": saveDis(arg); break;
    case "doneModule": toggleModule(arg); break;
    case "addGoal": addGoal(); break;
    case "goalInc": { const g=S.goals[+arg]; g.progress=(g.progress||0)+1; save(); render("goals"); break; }
    case "goalDec": { const g=S.goals[+arg]; g.progress=Math.max(0,(g.progress||0)-1); save(); render("goals"); break; }
    case "goalDel": S.goals.splice(+arg,1); save(); render("goals"); break;
    case "libTopic": libFilter.topic=arg; render("library"); break;
    case "libAud": libFilter.aud = libFilter.aud===arg?"":arg; render("library"); break;
    case "importBook": importBook(); break;
    case "bookSearch": bookSearch(arg); break;
    case "openBook": openReader(arg, pageAttr?+pageAttr:0); break;
    case "jump": openReader(arg, +pageAttr); break;
    case "delBm": { S.bookmarks[arg].splice(+el.getAttribute("data-i"),1); save(); render("book/"+arg); break; }
    case "delBook": delBook(arg); break;
    case "startBreath": startBreath(+arg); break;
    case "startUrge": startUrge(); break;
    case "saveUrge": saveUrge(); break;
    case "saveRelapse": saveRelapse(); break;
    case "saveName": S.name=document.getElementById("i_name").value.trim(); save(); toast("تم الحفظ"); break;
    case "backup": doBackup(); break;
    case "restore": doRestore(); break;
    case "wipe": wipe(); break;
    case "setPin": setPinFlow(); break;
    case "delPin": S.pin=""; S.lockOn=false; save(); toast("تم إلغاء القفل"); render("settings"); break;
    case "call": if(BR&&BR.call) BR.call(arg); else toast("الاتصال: "+arg); break;
    case "wa": if(BR&&BR.whatsapp) BR.whatsapp(arg); else toast("واتساب: "+arg); break;
  }
});
document.addEventListener("change", function(e){
  const el=e.target;
  if(el.getAttribute && el.getAttribute("data-set")){
    const k=el.getAttribute("data-set");
    if(k==="dark"){ S.theme=el.checked?"dark":"light"; }
    if(k==="big"){ S.big=el.checked; }
    save(); applyTheme();
  }
});

function saveLog(){
  const k=today();
  const L=S.logs[k]||{};
  L.mood=+document.getElementById("i_mood").value;
  L.anx=+document.getElementById("i_anx").value;
  L.urge=+document.getElementById("i_urge").value;
  const sl=document.getElementById("i_sleep").value; L.sleep = sl===""? null : +sl;
  const ac=document.getElementById("i_act").value; L.act = ac===""? null : +ac;
  L.note=document.getElementById("i_note").value;
  const hab={};
  document.querySelectorAll("[data-habit]").forEach(function(c){ hab[c.getAttribute("data-habit")]=c.checked; });
  L.habits=hab;
  L.ts=Date.now();
  S.logs[k]=L; save(); checkAch(); toast("تم حفظ تسجيل اليوم ✓"); render("tracker");
}
function saveForm(id, kind){
  const m=MODULES[id]; if(!m||!m.ex) return;
  const fields = m.ex.fields || [];
  const data={};
  fields.forEach(function(f){
    const el=document.getElementById("f_"+id+"_"+f.id);
    if(el) data[f.id]=el.value;
  });
  // thought/chain fields
  ["sit","th","em","for","against","alt","after","body","urge","act","short","long","break","skill"].forEach(function(k){
    const el=document.getElementById("f_"+id+"_"+k);
    if(el) data[k]=el.value;
  });
  S.modules[id]=S.modules[id]||{};
  S.modules[id].data=Object.assign(S.modules[id].data||{}, data);
  S.modules[id].ts=Date.now();
  if(kind==="plan") S.plan[id]=Object.assign(S.plan[id]||{}, data);
  save(); toast("تم الحفظ ✓"); checkAch();
}
function saveChk(id){
  const items={};
  document.querySelectorAll('[data-chk="'+id+'"]').forEach(function(c){ items[c.getAttribute("data-i")]=c.checked; });
  S.modules[id]=S.modules[id]||{};
  S.modules[id].data=Object.assign(S.modules[id].data||{}, {items:items});
  save(); toast("تم حفظ القائمة ✓");
}
function saveDis(id){
  const pick=[];
  document.querySelectorAll('[data-dis="'+id+'"]').forEach(function(c){ if(c.checked) pick.push(+c.getAttribute("data-i")); });
  const alt=document.getElementById("f_"+id+"_alt");
  S.modules[id]=S.modules[id]||{};
  S.modules[id].data={pick:pick, alt: alt?alt.value:""};
  save(); toast("تم الحفظ ✓");
}
function toggleModule(id){
  S.modules[id]=S.modules[id]||{};
  S.modules[id].done=!S.modules[id].done;
  S.modules[id].ts=Date.now();
  save(); checkAch(); render("module/"+id);
  toast(S.modules[id].done?"أحسنت — وحدة مكتملة ✓":"أُلغي الإكمال");
}
function addGoal(){
  const t=document.getElementById("g_txt").value.trim();
  if(!t){ toast("اكتب الهدف أولًا"); return; }
  const u=document.getElementById("g_unit").value.trim();
  const target=+document.getElementById("g_target").value||1;
  S.goals.push({text:t, unit:u, target:target, progress:0, ts:Date.now()});
  save(); render("goals");
}
function saveUrge(){
  const before=urgeBefore;
  const afterEl=document.getElementById("i_after");
  const after=afterEl? +afterEl.value : null;
  const k=today(); const L=S.logs[k]||{};
  L.surf=(L.surf||[]).concat([{ts:Date.now(), before:before, after:after}]);
  if(!L.urge && before!=null) L.urge=before;
  S.logs[k]=L; save(); checkAch();
  toast("تم الحفظ — قبل "+before+" / بعد "+after+" ✓");
  render("urge");
}
function saveRelapse(){
  const t=document.getElementById("i_relapse").value.trim();
  if(!t){ toast("اكتب ملاحظة قصيرة"); return; }
  S.relapse.push({note:t, d:niceDate(today()), ts:Date.now()});
  save(); render("report"); toast("تم الحفظ في السجل");
}

/* ---------- backup / restore / wipe ---------- */
function doBackup(){
  const json=JSON.stringify(S, null, 1);
  const fname="sakina-backup-"+today()+".json";
  if(BR && BR.saveBackup){ BR.saveBackup(json, fname); }
  else {
    const blob=new Blob([json],{type:"application/json"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=fname; a.click();
    toast("تم تنزيل النسخة");
  }
}
function doRestore(){
  if(BR && BR.loadBackup){ BR.loadBackup(); }
  else { toast("الاستعادة متاحة داخل التطبيق فقط"); }
}
window.onBackupDone=function(name){ toast("تم حفظ النسخة: "+name); };
window.onBackupData=function(json){
  try{
    const o=JSON.parse(json);
    S=Object.assign(JSON.parse(JSON.stringify(DEF)), o);
    save(); applyTheme(); toast("تمت الاستعادة ✓"); go("home");
  }catch(e){ toast("الملف غير صالح"); }
};
window.onBookImported=function(json){
  try{
    const b=JSON.parse(json);
    if(b && b.id){
      S.imported=S.imported||[];
      if(!S.imported.some(function(x){return x.id===b.id;})) S.imported.push(b);
      save(); render("library"); toast("تمت إضافة الكتاب ✓");
      getDocFor({id:b.id, file:""}).then(function(doc){
        const item=S.imported.filter(function(x){return x.id===b.id;})[0];
        if(item){ item.pages=doc.numPages; save(); render("library"); }
      }).catch(function(){});
    }
  }catch(e){ toast("تعذر إضافة الكتاب"); }
};
window.__back=function(){
  const p=(location.hash||"#home").slice(1).split("/")[0];
  const roots=["home","program","tracker","library","more",""];
  const rd=document.getElementById("reader");
  if(rd && rd.classList.contains("on")){ rd.classList.remove("on"); RD.doc=null; render("library"); return true; }
  if(roots.indexOf(p)>=0) return false;
  history.back(); return true;
};
function importBook(){
  if(BR && BR.importBook){ BR.importBook(); }
  else { toast("استيراد الملفات متاح داخل التطبيق على الهاتف"); }
}
function delBook(id){
  if(!confirm("حذف هذا الكتاب من جهازك؟")) return;
  if(BR && BR.deleteImported) BR.deleteImported(id);
  S.imported=(S.imported||[]).filter(function(b){return b.id!==id;});
  delete S.lastPage[id]; delete S.bookmarks[id];
  save(); go("library");
}

/* ---------- PIN ---------- */
let pinBuf="", pinMode="unlock", pinFirst="";
function hashPin(p){
  let h=5381;
  for(let i=0;i<p.length;i++){ h=((h<<5)+h) + p.charCodeAt(i); h=h&0xffffffff; }
  return "h"+(h>>>0).toString(36);
}
function setPinFlow(){
  if(S.pin && !confirm("تغيير رمز القفل؟")) return;
  const p=prompt("أدخل رمزًا من ٤ أرقام:");
  if(!p) return;
  if(!/^\d{4}$/.test(p)){ toast("الرمز يجب أن يكون ٤ أرقام"); return; }
  S.pin=hashPin(p); S.lockOn=true; save(); toast("تم تفعيل القفل ✓"); render("settings");
}
function showLock(){
  const lk=document.getElementById("lock");
  lk.classList.add("on"); pinBuf=""; paintDots();
}
function paintDots(){
  const dots=document.querySelectorAll("#lkDots i");
  dots.forEach(function(d,i){ d.className = i<pinBuf.length? "f":""; });
}
function lockMsg(m){ document.getElementById("lkMsg").textContent=m||""; }
document.getElementById("lkKeys").addEventListener("click", function(e){
  const b=e.target.closest("button"); if(!b) return;
  const k=b.getAttribute("data-k");
  if(k==="del"){ pinBuf=pinBuf.slice(0,-1); paintDots(); return; }
  if(k==="ok"){ tryUnlock(); return; }
  if(pinBuf.length<4){ pinBuf+=b.textContent.trim(); paintDots(); if(pinBuf.length===4) setTimeout(tryUnlock,150); }
});
function tryUnlock(){
  if(hashPin(pinBuf)===S.pin){ document.getElementById("lock").classList.remove("on"); lockMsg(""); }
  else { lockMsg("رمز غير صحيح، حاول مرة أخرى"); pinBuf=""; paintDots(); }
}
document.getElementById("lkForgot").onclick=function(){
  if(confirm("إعادة تعيين القفل؟ سيتم حذف كل البيانات المسجلة على هذا الجهاز، ولا يمكن التراجع.")){
    localStorage.removeItem(KEY); location.reload();
  }
};

/* ---------- INIT ---------- */
function init(){
  applyTheme();
  const noSplash = location.search.indexOf("nosplash")>=0;
  if(!S.created){ S.created=Date.now(); save(); }
  if(!location.hash) location.hash="#home";
  route();
  checkAch();
  const sp=document.getElementById("splash");
  if(noSplash && sp){ sp.style.display="none"; }
  else setTimeout(function(){
    if(sp){ sp.classList.add("hide"); setTimeout(function(){ sp.style.display="none"; }, 500); }
  }, 1400);
  setTimeout(function(){ if(S.pin && S.lockOn) showLock(); }, noSplash?100:1500);
  const qp=new URLSearchParams(location.search).get("q");
  if(qp && (location.hash||"").indexOf("#book/")===0){
    setTimeout(function(){ const el=document.getElementById("bq"); if(el){ el.value=qp; bookSearch(location.hash.split("/")[1]); } }, 700);
  }
}
init();
