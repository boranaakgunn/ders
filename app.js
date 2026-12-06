(function(){
"use strict";
const COURSES=window.COURSES||{};
const ORDER=["film","turler"].filter(k=>COURSES[k]);
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ilerleme (yalnızca bu tarayıcıda) */
let store={};
try{store=JSON.parse(localStorage.getItem("rtsc")||"{}")}catch(e){store={}}
const persist=()=>{try{localStorage.setItem("rtsc",JSON.stringify(store))}catch(e){}};
const cs=id=>(store[id]=store[id]||{known:[],exam:{},strong:false});

let C=null;                       // açık ders
const tagHTML=t=>`<span class="tag t-${t}">${esc(C.tagLabels[t])}</span>`;
const strong=()=>cs(C.id).strong;
const keep=tag=>!strong()||tag!=="c";

function filterBar(rerender){
  return `<label class="filter"><input type="checkbox" id="fil" ${strong()?"checked":""}> ${esc(C.filterText)}</label>`;
}
function bindFilter(rerender){
  const c=$("#fil"); if(!c) return;
  c.onchange=()=>{cs(C.id).strong=c.checked;persist();rerender()};
}

/* ---------- rota ---------- */
function route(){
  const h=(location.hash||"#anasayfa").slice(1);
  if(h==="anasayfa"||!h){C=null;return home()}
  const i=h.indexOf("-");
  const id=i<0?h:h.slice(0,i), tab=i<0?"ozet":h.slice(i+1);
  if(!COURSES[id]){location.hash="anasayfa";return}
  C=COURSES[id];
  courseView(tab);
}
window.addEventListener("hashchange",route);

/* ---------- ana sayfa ---------- */
function home(){
  document.title="Radyo, Televizyon ve Sinema – Ders Çalışma Notları";
  $("#app").innerHTML=`<h1>Dersler</h1><p class="lead">Çalışmak istediğin dersi seç.</p>
  <div class="courses">${ORDER.map(id=>{const c=COURSES[id];return `
    <a class="course" href="#${id}-ozet">
      <div class="code">${esc(c.code)}</div>
      <h3>${esc(c.title)}</h3>
      <div class="meta">${esc(c.teacher)}</div>
      <p class="meta">Kapsam: ${esc(c.scope)}</p>
      <p class="meta">${esc(c.status)}</p>
      <div class="go">Çalışmaya başla →</div>
    </a>`}).join("")}</div>`;
}

/* ---------- ders görünümü ---------- */
function tabList(){
  const t=[["ozet","Özet"],["kart","Flashcard"],["quiz","Quiz"],["esle",C.who.title],["tablo","Tablolar"],["zaman","Zaman çizelgesi"]];
  if(C.glossary&&C.glossary.length)t.push(["sozluk","Sözlük"]);
  t.push(["sinav","Sınav provası"],["uyari","Uyarılar"]);
  return t;
}
function courseView(tab){
  const tabs=tabList();
  if(!tabs.some(t=>t[0]===tab))tab="ozet";
  document.title=`${C.title} (${C.code}) – Çalışma Notları`;
  $("#app").innerHTML=`<div class="crumb"><a href="#anasayfa">Dersler</a> / ${esc(C.code)}</div>
    <h1>${esc(C.title)}</h1><div class="note">${esc(C.teacher)} · ${esc(C.scope)}</div>
    <div class="tabs">${tabs.map(([k,l])=>`<button data-k="${k}" class="${k===tab?"on":""}">${esc(l)}</button>`).join("")}</div>
    <div id="view"></div>`;
  document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{location.hash=`${C.id}-${b.dataset.k}`});
  VIEWS[tab]();
}

const VIEWS={
ozet(){
  $("#view").innerHTML=`<div class="callout"><b>Sınav ipuçları</b><ul>${C.hints.map(h=>`<li>${esc(h)}</li>`).join("")}</ul></div>
  <p class="note">${esc(C.tagHelp)}</p>`+
  C.summary.map(([h,l])=>`<details><summary>${esc(h)}</summary><ul>${l.map(([t,g])=>`<li>${esc(t)}${tagHTML(g)}</li>`).join("")}</ul></details>`).join("");
},

kart(){
  const cst=cs(C.id);
  const deck=C.flash.map((c,i)=>({q:c[0],a:c[1],t:c[2],h:c[3],i})).filter(c=>keep(c.t));
  const known=new Set(cst.known);
  let queue=shuffle(deck.filter(c=>!known.has(c.i))),pos=0,show=false;
  const draw=()=>{
    const done=deck.filter(c=>known.has(c.i)).length;
    const pct=Math.round(100*done/Math.max(deck.length,1));
    if(!queue.length){
      $("#view").innerHTML=`<div class="panel">${filterBar()}<div class="progress"><i style="width:${pct}%"></i></div><h2>Deste tamamlandı</h2><p>Bildiğin kart: ${done} / ${deck.length}</p><button class="b p" id="rs">Baştan çalış</button></div>`;
      bindFilter(VIEWS.kart);
      $("#rs").onclick=()=>{cst.known=[];persist();VIEWS.kart()};return;
    }
    const c=queue[pos%queue.length];
    $("#view").innerHTML=`${filterBar()}<div class="note">Kalan ${queue.length} · Bildiğin ${done}/${deck.length}</div><div class="progress"><i style="width:${pct}%"></i></div>
      <div class="card-fc" id="fc"><div>${c.h?'<div class="hint">Sınav ipucu</div><br>':""}${show?esc(c.a)+" "+tagHTML(c.t):esc(c.q)}<small>${show?"":"Cevap için dokun"}</small></div></div>
      <div class="row"><button class="b" id="again">Tekrar sor</button><button class="b p" id="got">Biliyorum</button><button class="b" id="shuf">Karıştır</button></div>`;
    bindFilter(VIEWS.kart);
    $("#fc").onclick=()=>{show=!show;draw()};
    $("#got").onclick=()=>{known.add(c.i);cst.known=[...known];persist();queue.splice(pos%queue.length,1);show=false;draw()};
    $("#again").onclick=()=>{pos++;show=false;draw()};
    $("#shuf").onclick=()=>{queue=shuffle(queue);pos=0;show=false;draw()};
  };
  draw();
},

quiz(){
  const pool=C.quiz.filter(q=>keep(q[4]));
  const run=items=>{
    const qs=shuffle(items);let i=0,score=0;const wrong=[];
    const draw=()=>{
      if(i>=qs.length){
        $("#view").innerHTML=`<div class="panel"><h2>Sonuç: ${score} / ${qs.length}</h2><div class="progress"><i style="width:${Math.round(100*score/Math.max(qs.length,1))}%"></i></div>
          ${wrong.length?`<p>Yanlış cevapladıkların:</p><ul>${wrong.map(w=>`<li>${esc(w[0])}<br><b>${esc(w[1])}</b></li>`).join("")}</ul><div class="row"><button class="b p" id="rw">Yanlışları tekrar çöz</button><button class="b" id="ra">Yeni quiz</button></div>`:`<p>Tüm sorular doğru.</p><button class="b p" id="ra">Yeni quiz</button>`}</div>`;
        if(wrong.length)$("#rw").onclick=()=>run(wrong);
        $("#ra").onclick=()=>VIEWS.quiz();return;
      }
      const q=qs[i],opts=shuffle([q[1],...q[2]]);
      $("#view").innerHTML=`${filterBar()}<div class="panel"><div class="note">Soru ${i+1} / ${qs.length} · Doğru ${score}</div><div class="progress"><i style="width:${Math.round(100*i/qs.length)}%"></i></div>
        <h3>${esc(q[0])}</h3><div>${opts.map(o=>`<button class="opt">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
      bindFilter(VIEWS.quiz);
      document.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
        const ok=b.textContent===q[1];
        document.querySelectorAll(".opt").forEach(x=>{x.disabled=true;if(x.textContent===q[1])x.classList.add("ok")});
        if(!ok)b.classList.add("no");
        if(ok)score++;else wrong.push(q);
        $("#fb").innerHTML=`<p><b>${ok?"Doğru.":"Yanlış."}</b> Doğru cevap: ${esc(q[1])} ${tagHTML(q[4])}<br>${esc(q[3])}</p><button class="b p" id="nx">${i+1<qs.length?"Sonraki":"Sonucu gör"}</button>`;
        $("#nx").onclick=()=>{i++;draw()};
      });
    };
    draw();
  };
  run(pool);
},

esle(){
  const items=shuffle(C.who.items.filter(w=>keep(w[2])));let i=0,score=0;
  const draw=()=>{
    if(i>=items.length){$("#view").innerHTML=`<div class="panel"><h2>Sonuç: ${score} / ${items.length}</h2><button class="b p" id="a">Yeniden</button></div>`;$("#a").onclick=()=>VIEWS.esle();return}
    const w=items[i];
    $("#view").innerHTML=`${filterBar()}<div class="panel"><div class="note">${i+1} / ${items.length} · Doğru ${score}</div><div class="progress"><i style="width:${Math.round(100*i/items.length)}%"></i></div>
      <h3>${esc(C.who.prompt)}</h3><p>“${esc(w[0])}”</p><div class="chips">${C.who.opts.map(n=>`<button class="opt nm">${esc(n)}</button>`).join("")}</div><div id="fb"></div></div>`;
    bindFilter(VIEWS.esle);
    document.querySelectorAll(".nm").forEach(b=>b.onclick=()=>{
      const ok=b.textContent===w[1];if(ok)score++;
      document.querySelectorAll(".nm").forEach(x=>{x.disabled=true;if(x.textContent===w[1])x.classList.add("ok")});
      if(!ok)b.classList.add("no");
      $("#fb").innerHTML=`<p><b>${ok?"Doğru.":"Yanlış."}</b> Cevap: ${esc(w[1])} ${tagHTML(w[2])}</p><button class="b p" id="nx">Sonraki</button>`;
      $("#nx").onclick=()=>{i++;draw()};
    });
  };
  draw();
},

tablo(){
  $("#view").innerHTML=C.tables.map(t=>`<div class="panel"><h2>${esc(t.t)}</h2><div class="scroll"><table><thead><tr>${t.h.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.r.map(r=>`<tr>${r.map((c,k)=>k?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></div>`).join("");
},

zaman(){
  $("#view").innerHTML=`<div class="panel"><h2>Zaman çizelgesi</h2><div class="tl">${C.timeline.map(([y,t])=>`<div><b>${esc(y)}</b><br>${esc(t)}</div>`).join("")}</div></div>`;
},

sozluk(){
  $("#view").innerHTML=`<div class="panel"><h2>Kavramlar sözlüğü</h2><dl>${C.glossary.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>`;
},

sinav(){
  const cst=cs(C.id);let i=0;
  const lab={2:"Tam bildim",1:"Kısmen",0:"Bilemedim"};
  const draw=()=>{
    const q=C.exam[i];
    const done=Object.keys(cst.exam).length;
    $("#view").innerHTML=`<div class="panel"><div class="note">Soru ${i+1} / ${C.exam.length} · İşaretlenen ${done}</div>
      ${q[3]?'<div class="hint">Sınav ipucu</div>':""}<h3>${esc(q[0])}</h3>
      <textarea placeholder="Cevabını kendi cümlelerinle yaz..."></textarea>
      <div class="row" style="margin-top:10px"><button class="b p" id="rv">Cevap iskeletini göster</button></div><div id="sk"></div>
      <div class="row" style="margin-top:16px"><button class="b" id="pv" ${i?"":"disabled"}>Önceki</button><button class="b" id="nx" ${i<C.exam.length-1?"":"disabled"}>Sonraki</button></div></div>`;
    $("#rv").onclick=()=>{
      $("#sk").innerHTML=`<div class="skeleton"><b>İskelet</b> ${tagHTML(q[2])}<p>${esc(q[1])}</p>
        <div class="row">${[2,1,0].map(s=>`<button class="b" data-s="${s}">${lab[s]}</button>`).join("")}</div>
        <p class="note">${cst.exam[i]!==undefined?"İşaretin: "+lab[cst.exam[i]]:"Henüz işaretlenmedi"}</p></div>`;
      document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{
        const ta=$("textarea").value;cst.exam[i]=+b.dataset.s;persist();
        draw();$("textarea").value=ta;$("#rv").click();
      });
    };
    $("#pv").onclick=()=>{i--;draw()};$("#nx").onclick=()=>{i++;draw()};
  };
  draw();
},

uyari(){
  $("#view").innerHTML=C.notes.map(([h,l])=>`<div class="panel"><h2>${esc(h)}</h2><ul>${l.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")+
  `<div class="panel"><h3>Etiketler</h3><p>${["a","b","c"].map(t=>tagHTML(t)).join(" ")}</p><p class="note">${esc(C.tagHelp)}</p></div>
   <div class="panel"><h3>İlerlemeyi sıfırla</h3><p class="note">Flashcard ve sınav provası işaretlerin yalnızca bu tarayıcıda saklanır.</p><button class="b" id="rs">Bu dersin ilerlemesini sil</button></div>`;
  $("#rs").onclick=()=>{store[C.id]={known:[],exam:{},strong:false};persist();VIEWS.uyari()};
}
};

route();
})();
