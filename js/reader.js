/* قارئ PDF الداخلي — سكينة */
let RD = { doc:null, book:null, page:1, zoom:1, txt:{}, total:0, rendering:false };
const CHUNK = 400*1024;

function b64ToBytes(b64){
  const bin = atob(b64);
  const len = bin.length;
  const out = new Uint8Array(len);
  for(let i=0;i<len;i++) out[i]=bin.charCodeAt(i);
  return out;
}
const DOCS={};
async function getDocFor(book){
  if(DOCS[book.id]) return DOCS[book.id];
  if(!window.pdfjsLib) throw new Error("قارئ PDF غير متاح");
  const bytes=await getBookBytes(book);
  const doc=await pdfjsLib.getDocument({data:bytes,isEvalSupported:false}).promise;
  DOCS[book.id]=doc;
  return doc;
}

async function getBookBytes(book){
  if(BR && BR.bookSize){
    const size = +BR.bookSize(book.id, book.file || "");
    if(!size) throw new Error("الملف غير موجود");
    const parts=[]; let off=0;
    while(off<size){
      const len=Math.min(CHUNK, size-off);
      const b64=BR.readChunk(book.id, book.file || "", off, len);
      if(!b64) throw new Error("تعذر قراءة الملف");
      parts.push(b64ToBytes(b64));
      off+=len;
    }
    const out=new Uint8Array(size); let p=0;
    parts.forEach(function(u){ out.set(u,p); p+=u.length; });
    return out;
  }
  const url = book.file;
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

async function openReader(id, page){
  const book = allBooks().filter(function(b){return b.id===id;})[0];
  if(!book) return;
  RD.book = book; RD.txt={};
  const rd=document.getElementById("reader");
  rd.classList.add("on");
  document.getElementById("rdTitle").textContent = book.title;
  document.getElementById("rdStage").innerHTML = '<div class="spin">جارٍ تحميل الكتاب…</div>';
  document.getElementById("rdPanel").classList.remove("on");
  try{
    RD.doc = await getDocFor(book);
    RD.total = RD.doc.numPages;
    const start = page || S.lastPage[id] || 1;
    await renderPage(Math.min(Math.max(1,start), RD.total));
    document.getElementById("rdSlider").max = RD.total;
  }catch(e){
    document.getElementById("rdStage").innerHTML = '<div class="spin">تعذر فتح الكتاب: '+esc(e.message||"")+'</div>';
  }
}

async function renderPage(n){
  if(!RD.doc) return;
  n=Math.min(Math.max(1,n), RD.total);
  RD.page=n;
  const stage=document.getElementById("rdStage");
  stage.innerHTML='<div class="spin">…</div>';
  const page = await RD.doc.getPage(n);
  const base = page.getViewport({scale:1});
  const avail = Math.max(240, stage.clientWidth-16);
  const scale = (avail/base.width) * (0.98) * RD.zoom;
  const vp = page.getViewport({scale:scale});
  const dpr = Math.min(2, window.devicePixelRatio||1);
  const canvas=document.createElement("canvas");
  canvas.width=Math.floor(vp.width*dpr);
  canvas.height=Math.floor(vp.height*dpr);
  canvas.style.width=Math.floor(vp.width)+"px";
  canvas.style.height=Math.floor(vp.height)+"px";
  const ctx=canvas.getContext("2d");
  if(S.theme==="dark"){ ctx.fillStyle="#1b1b1b"; ctx.fillRect(0,0,canvas.width,canvas.height); }
  const renderTask = page.render({ canvasContext:ctx, viewport:vp, transform: dpr!==1?[dpr,0,0,dpr,0,0]:null });
  try{ await renderTask.promise; }catch(e){}
  stage.innerHTML="";
  stage.appendChild(canvas);
  document.getElementById("rdPage").textContent = n+" / "+RD.total;
  document.getElementById("rdSlider").value = n;
  S.lastPage[RD.book.id]=n; save();
  // count pages read
  RD.read=(RD.read||{});
  if(!RD.read[n]){ RD.read[n]=1; S.pagesRead=(S.pagesRead||0)+1; save(); if(S.pagesRead>=25) unlock("read"); }
  // prefetch text for search
  textOf(n).catch(function(){});
}

async function textOf(n){
  if(RD.txt[n]!=null) return RD.txt[n];
  const page=await RD.doc.getPage(n);
  const tc=await page.getTextContent();
  const s=tc.items.map(function(i){return i.str;}).join(" ");
  RD.txt[n]=s; return s;
}
function normAr(s){
  return (s||"").normalize("NFKC")
    .replace(/[\u064B-\u0652\u0670\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه")
    .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g," ")
    .replace(/\s+/g," ").trim().toLowerCase();
}

/* toolbar */
document.getElementById("rdClose").onclick=function(){
  document.getElementById("reader").classList.remove("on");
  RD.doc=null; render("library");
};
document.getElementById("rdPrev").onclick=function(){ renderPage(RD.page+1); }; /* RTL: next page is to the left */
document.getElementById("rdNext").onclick=function(){ renderPage(RD.page-1); };
document.getElementById("rdSlider").onchange=function(){ renderPage(+this.value); };
document.getElementById("rdZoom").onclick=function(){
  RD.zoom = RD.zoom>=2 ? 1 : RD.zoom+0.25;
  document.getElementById("rdZoom").textContent = RD.zoom>=2?"1×":"+";
  renderPage(RD.page);
};
document.getElementById("rdBm").onclick=function(){
  if(!RD.book) return;
  const label=prompt("اسم العلامة (اختياري):", "صفحة "+RD.page);
  if(label===null) return;
  S.bookmarks[RD.book.id]=S.bookmarks[RD.book.id]||[];
  S.bookmarks[RD.book.id].push({page:RD.page, label:label||("صفحة "+RD.page), ts:Date.now()});
  save(); toast("تمت إضافة العلامة 🔖");
};
document.getElementById("rdToc").onclick=async function(){
  const p=document.getElementById("rdPanel");
  p.classList.add("on");
  p.innerHTML='<button class="x" onclick="document.getElementById(\'rdPanel\').classList.remove(\'on\')">إغلاق</button><h4>الفهرس</h4><div class="spin">جارٍ التحميل…</div>';
  let html="";
  const bms=S.bookmarks[RD.book.id]||[];
  if(bms.length){
    html+='<h4>علاماتي</h4>'+bms.map(function(m){
      return '<div class="it" data-pg="'+m.page+'">🔖 '+esc(m.label||"")+' — صفحة '+m.page+'</div>';
    }).join("");
  }
  try{
    const outline = await RD.doc.getOutline();
    if(outline && outline.length){
      const items=[];
      async function walk(arr, depth){
        for(const it of arr){
          let pg=null;
          try{
            let dest=it.dest;
            if(typeof dest==="string") dest = await RD.doc.getDestination(dest);
            if(dest && dest[0]){
              const idx = await RD.doc.getPageIndex(dest[0]);
              pg = idx+1;
            }
          }catch(e){}
          items.push({t:it.title, pg:pg, d:depth});
          if(it.items && it.items.length) await walk(it.items, depth+1);
        }
      }
      await walk(outline, 0);
      html+='<h4>فهرس الكتاب</h4>'+items.slice(0,300).map(function(it){
        return '<div class="it" '+(it.pg?'data-pg="'+it.pg+'"':'')+' style="padding-right:'+(8+it.d*14)+'px">'+esc(it.t)+(it.pg?' <span style="opacity:.6">— '+it.pg+'</span>':'')+'</div>';
      }).join("");
    } else {
      html+='<h4>فهرس الكتاب</h4><div class="it" style="opacity:.75">هذا الملف لا يحتوي على فهرس مدمج. يمكنك التنقل بالصفحات أو إضافة علاماتك.</div>';
    }
  }catch(e){
    html+='<div class="it" style="opacity:.75">تعذر قراءة الفهرس المدمج.</div>';
  }
  p.innerHTML='<button class="x" onclick="document.getElementById(\'rdPanel\').classList.remove(\'on\')">إغلاق</button>'+html;
  p.querySelectorAll("[data-pg]").forEach(function(el){
    el.onclick=function(){ p.classList.remove("on"); renderPage(+el.getAttribute("data-pg")); };
  });
};
document.getElementById("rdSearch").onclick=function(){
  const p=document.getElementById("rdPanel");
  p.classList.add("on");
  p.innerHTML='<button class="x" onclick="document.getElementById(\'rdPanel\').classList.remove(\'on\')">إغلاق</button>'+
    '<h4>البحث داخل الكتاب</h4>'+
    '<input type="text" id="rdQ" placeholder="اكتب كلمة أو جملة…" style="background:#1b262e;color:#e8f0ee;border-color:#2c3d47">'+
    '<button class="it" id="rdGo" style="width:100%;text-align:center;background:#243039;color:#dbe7e3;border:0;border-radius:10px;margin-top:10px;font-family:inherit">ابحث في كل الصفحات</button>'+
    '<div id="rdRes" style="margin-top:10px"></div>';
  document.getElementById("rdGo").onclick=function(){ runSearch(); };
  document.getElementById("rdQ").addEventListener("keydown", function(e){ if(e.key==="Enter") runSearch(); });
};

async function runSearch(){
  const q=normAr(document.getElementById("rdQ").value);
  const box=document.getElementById("rdRes");
  if(!q || q.length<2){ box.innerHTML='<div class="it">اكتب كلمتين على الأقل.</div>'; return; }
  box.innerHTML='<div class="spin">جارٍ البحث…</div>';
  const hits=[]; let empty=0;
  for(let n=1;n<=RD.total;n++){
    let t="";
    try{ t=await textOf(n); }catch(e){}
    if(!t || !t.trim()){ empty++; continue; }
    const nt=normAr(t);
    let idx=nt.indexOf(q);
    if(idx>=0){
      const snippet = t.slice(Math.max(0,idx-40), idx+80);
      hits.push({pg:n, sn:snippet});
      if(hits.length>=40) break;
    }
    if(n%8===0) box.innerHTML='<div class="spin">جارٍ البحث… صفحة '+n+' من '+RD.total+'</div>';
  }
  if(!hits.length){
    const allEmpty = empty>=(RD.total*0.8);
    box.innerHTML = allEmpty
      ? '<div class="it">هذا الكتاب لا يحتوي على طبقة نصية (صفحاته صور مصوّرة)، لذلك لا يمكن البحث داخله. القراءة والتنقل والعلامات تعمل بشكل طبيعي.</div>'
      : '<div class="it">لا توجد نتائج مطابقة. جرّب كلمة أقصر. بعض ملفات PDF العربية تخزّن النص بترتيب غير سليم، فقد لا يجد البحث كل الكلمات.</div>';
    return;
  }
  box.innerHTML = '<div class="it" style="opacity:.8">'+hits.length+' نتيجة</div>'+hits.map(function(h,i){
    return '<div class="it" data-r="'+i+'"><b>صفحة '+h.pg+'</b><br><span style="opacity:.8;font-size:13px">'+esc(h.sn)+'…</span></div>';
  }).join("");
  box.querySelectorAll("[data-r]").forEach(function(el){
    el.onclick=function(){ document.getElementById("rdPanel").classList.remove("on"); renderPage(hits[+el.getAttribute("data-r")].pg); };
  });
}
window.addEventListener("resize", function(){
  if(RD.doc && document.getElementById("reader").classList.contains("on")) renderPage(RD.page);
});


/* البحث داخل كتاب واحد من صفحة الكتاب */
const TIDX={};
async function bookSearch(bookId){
  const qEl=document.getElementById("bq");
  const box=document.getElementById("bres");
  if(!qEl||!box) return;
  const q=normAr(qEl.value);
  if(q.length<2){ box.innerHTML='<div class="muted">اكتب كلمتين على الأقل.</div>'; return; }
  const book=allBooks().filter(function(b){return b.id===bookId;})[0];
  if(!book) return;
  box.innerHTML='<div class="muted">جارٍ البحث…</div>';
  try{
    const doc=await getDocFor(book);
    const total=doc.numPages;
    const hits=[]; let empty=0;
    for(let n=1;n<=total;n++){
      let t="";
      try{
        const pg=await doc.getPage(n);
        const tc=await pg.getTextContent();
        t=tc.items.map(function(i){return i.str;}).join(" ");
      }catch(e){}
      if(!t || !t.trim()){ empty++; }
      else {
        const nt=normAr(t);
        const idx=nt.indexOf(q);
        if(idx>=0){ hits.push({pg:n, sn:t.slice(Math.max(0,idx-45), idx+90)}); }
      }
      if(n%10===0) box.innerHTML='<div class="muted">جارٍ البحث… صفحة '+n+' من '+total+'</div>';
      if(hits.length>=30) break;
    }
    if(!hits.length){
      box.innerHTML = (empty>=total*0.8)
        ? '<div class="note warn">هذا الكتاب لا يحتوي على طبقة نصية (صفحاته صور مصوّرة)، لذلك لا يمكن البحث داخله. القراءة والتنقل والعلامات تعمل بشكل طبيعي.</div>'
        : '<div class="muted">لا توجد نتائج مطابقة. جرّب كلمة أقصر. بعض ملفات PDF العربية تخزّن النص بترتيب غير سليم، فقد لا يجد البحث كل الكلمات.</div>';
      return;
    }
    box.innerHTML='<div class="muted">'+hits.length+' نتيجة</div>'+hits.map(function(h,i){
      return '<div class="note" data-br="'+i+'" style="cursor:pointer"><b>صفحة '+h.pg+'</b><br><span style="font-size:13px">'+esc(h.sn)+'…</span></div>';
    }).join("");
    box.querySelectorAll("[data-br]").forEach(function(el){
      el.onclick=function(){ openReader(bookId, hits[+el.getAttribute("data-br")].pg); };
    });
  }catch(e){
    box.innerHTML='<div class="muted">تعذر البحث: '+esc(e.message||"")+'</div>';
  }
}
