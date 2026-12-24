'use strict';
const $ = s=>document.querySelector(s);
const main=$('#main'), modal=$('#modal'), topBar=$('#top');
function icon(name,n=20){
  return `<svg aria-hidden="true" class="icon" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]||''}</svg>`;
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=s=>esc(s).replace(/@([^@]+)@/g,'<code dir="ltr">$1</code>');
const key='p103.v1';
let prefs={read:[],saved:[],pins:[],miss:[],scores:{},theme:'light',last:null},active=null,unit=-1,query='',bankUnit=-1,bankQuery='',pinView=0,examTime=true;
function unsaved(){ $('#privacy').textContent='التخزين غير متاح، سيبقى التقدّم حتى إغلاق الصفحة فقط'; }
try {Object.assign(prefs,JSON.parse(localStorage.getItem(key)||'{}'));active=JSON.parse(sessionStorage.getItem(key)||'null')} catch{unsaved()}
function save(){try{localStorage.setItem(key,JSON.stringify(prefs));sessionStorage.setItem(key,JSON.stringify(active))}catch{unsaved()}}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function setIn(list,id,add){const i=list.indexOf(id);if(add && i<0)list.push(id);if(!add && i>=0)list.splice(i,1)}
function toast(msg){let t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)}
function dialog(title,body){modal.innerHTML=`<div class="line"><h2 id="modalTitle">${title}</h2><button data-a="close" class="ic" aria-label="إغلاق">${icon('x')}</button></div>${body}`;modal.showModal()}
function navigate(dest){if(location.hash==='#'+dest)render();else location.hash=dest}
function locationKey(){return location.hash.replace(/^#/,'')||'lessons'}
function header(tab){
 document.documentElement.dataset.theme=prefs.theme;
 const night=prefs.theme==='dark';
 topBar.innerHTML=`<a class="brand" href="#lessons" dir="ltr"><img src="brand.svg" width="39" height="39" alt=""><span>Python <b>103</b></span></a>
 <nav aria-label="التنقل الرئيسي">${[['lessons','book-open','الدروس'],['bank','messages-square','بنك الأسئلة'],['exams','clipboard-list','الاختبارات'],['saved','bookmark','المحفوظات']].map(([k,i,t])=>`<a href="#${k}" ${tab===k?'aria-current="page"':''}>${icon(i,19)}${t}</a>`).join('')}</nav>
 <div class="tools"><button data-a="theme" class="ic" aria-label="${night?'الوضع النهاري':'الوضع الليلي'}" title="${night?'الوضع النهاري':'الوضع الليلي'}">${icon(night?'sun':'moon',21)}</button><i></i><button class="btn share" data-a="share">${icon('share-2',18)}مشاركة<span>الموقع</span></button></div>`;
}
const tabs=(choice,type)=>`<div class="tabs" aria-label="تصفية الوحدات">${['الكل',...units].map((s,i)=>`<button data-a="${type}" data-n="${i-1}" aria-pressed="${i-1===choice}">${s}</button>`).join('')}</div>`;
function search(id,placeholder,value){return `<label class="search">${icon('search',19)}<input type="search" autocomplete="off" id="${id}" value="${esc(value)}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').trim();
const match=(l,s)=>normalize([l.title,l.en,l.intro,l.code,...l.steps].join(' ')).includes(normalize(s));
function pin(kind,id){const yes=prefs[kind].includes(id),label= (yes?'إزالة من المحفوظات':'حفظ')+' '+(kind==='pins'?'السؤال':'الدرس');return `<button class="ic pin" data-a="${kind}" data-n="${id}" aria-pressed="${yes}" title="${label}" aria-label="${label}">${icon('bookmark',21)}</button>`}
function lessonCard(l){
 const done=prefs.read.includes(l.id);
 return `<article class="lessonCard tone${l.id%6}">
 <div class="line"><span class="symbol">${icon(l.icon,27)}</span>${pin('saved',l.id)}</div>
 <div class="minor">الوحدة ${l.unit+2}<em></em>الدرس ${l.id-[0,6,15,20][l.unit]+(l.unit?1:2)}</div>
 <h3><a href="#lesson/${l.id+1}">${l.title}</a></h3><p dir="ltr" lang="en">${l.en}</p>
 <div class="cardfoot"><span>${icon('file-text',16)}ص <bdi>${l.start}–${l.end}</bdi></span><span>${icon('messages-square',16)}4 أسئلة</span><strong class="${done?'green':''}">${icon(done?'circle-check':'circle-play',18)}${done?'مكتمل':'ابدأ الدرس'}</strong></div></article>`;
}
function empty(title,subtitle,btn=''){return `<div class="empty">${icon('book-open',32)}<h3>${title}</h3><p>${subtitle}</p>${btn}</div>`}
function home(){
 const done=prefs.read.length,next=lessons.find(l=>!prefs.read.includes(l.id))?.id??0;
 const resume=prefs.last!==null&&!prefs.read.includes(prefs.last)?prefs.last:next;
 main.innerHTML=`<section class="hero">
 <div class="heroText"><h1>أساسيات <span>بايثون<svg aria-hidden="true" viewBox="0 0 170 15" preserveAspectRatio="none"><path d="M4 11Q63 -2 165 8" stroke="#ffca4b" stroke-width="6" stroke-linecap="round" fill="none"/></svg></span></h1>
 <p>راجع دروسك بالعربي، وتدرّب على أسئلة بالإنجليزي مع ترجمة وشرح لكل إجابة.</p>
 <div class="stats"><span>${icon('book-open')}25 درسًا</span><i></i><span>${icon('messages-square')}100 سؤال</span><i></i><span>${icon('clipboard-list')}4 اختبارات</span></div>
 <div class="actions"><a class="btn primary" href="#lesson/${resume+1}">${icon('play',19)}${done===25?'راجع الدروس':done||prefs.last!==null?'تابع المذاكرة':'ابدأ المذاكرة'}</a>
 <button class="btn" data-a="quick">${icon('zap',19)}اختبار سريع</button></div></div>
 <div class="art"><img src="laptop.png" alt="" width="1536" height="1024" fetchpriority="high"></div></section>
 <section class="catalog"><div class="line sectiontitle"><div class="titlerow"><h2>دروس المقرر</h2><span class="progressLabel" title="الدروس المكتملة">${icon('circle-check',16)}${done} من 25 مكتمل</span></div>${search('find','ابحث عن درس...',query)}</div>
 <div id="tabs">${tabs(unit,'unit')}</div><div class="grid" id="grid"></div></section>`;
 fillLessons()
}
function fillLessons(){
 const ls=lessons.filter(l=>(unit<0||unit===l.unit)&&match(l,query));
 $('#grid').innerHTML=ls.map(lessonCard).join('')||empty('ما لقينا درسًا مطابقًا','جرّب اسم الدرس بالإنجليزية أو ابحث في كل الوحدات.','<button class="btn" data-a="clear">عرض الكل</button>');
}
const colorCode=s=>s.split(/("[^"\n]*"|#[^\n]*|\b(?:else|elif|while|if|in|for|def|and|or|not|break|return|del|True|False|None)\b|\b(?:print|range|len|type|list|float|int|str|input|all)\b|\b\d+(?:\.\d+)?\b)/g).map((t,i)=>i%2===0?esc(t):`<span class="${t[0]==='"'?'str':t[0]==='#'?'comment':/^\d/.test(t)?'num':/^(print|range|len|type|list|float|int|str|input|all)$/.test(t)?'fn':'kw'}">${esc(t)}</span>`).join('');
function sample(code,copy=false){return `<div class="sample" dir="ltr"><div class="codetop"><span>${icon('terminal',17)} Python</span>${copy?`<button data-a="copy" aria-label="نسخ الكود">${icon('copy',16)} نسخ</button>`:''}</div><pre>${colorCode(code)}</pre></div>`}
const unitName=l=>`الوحدة ${l.unit+2} · ${units[l.unit]}`;
function lessonView(l){
 prefs.last=l.id;save();
 const done=prefs.read.includes(l.id);
 main.innerHTML=`<article class="narrow"><div class="subnav"><a href="#lessons">${icon('book-open')}كل الدروس</a> <span>${unitName(l)}</span>${pin('saved',l.id)}</div>
 <div class="panel reading"><div class="line"><span class="minor">صفحات المذكرة <bdi>${l.start}–${l.end}</bdi></span><button class="ghost" data-a="shareLesson">${icon('link',17)}رابط الدرس</button></div><h1>${l.title}</h1><div class="english" dir="ltr" lang="en">${l.en}</div><p class="intro">${fmt(l.intro)}</p>
 <h2>كيف تعمل الفكرة؟</h2><ol>${l.steps.map(s=>`<li>${fmt(s)}</li>`).join('')}</ol>
 <h2>توقّع الناتج</h2>${sample(l.code,true)}
 <details><summary>${icon('terminal')}عرض الناتج وتفسيره ${icon('chevron-down',18)}</summary><pre class="output" dir="ltr">${esc(l.out)}</pre><p>${fmt(l.why)}</p></details>
 <div class="note">${icon('lightbulb',23)}<div><strong>تذكّر</strong><p>${fmt(l.tip)}</p></div></div>
 <div class="actions"><button class="btn primary" data-a="practice" data-n="${l.id}">${icon('list-checks')}تدرّب على 4 أسئلة</button>
 <button class="btn ${done?'green':''}" data-a="done" data-n="${l.id}" aria-pressed="${done}">${icon('circle-check')}${done?'أكملت الدرس':'تحديد كمكتمل'}</button></div></div>
 <div class="line sibling">${l.id?`<a class="btn" href="#lesson/${l.id}">الدرس السابق</a>`:'<span></span>'}<a class="btn" href="${l.id===24?'#exams':'#lesson/'+(l.id+2)}">${l.id===24?'الاختبارات التجريبية':'الدرس التالي'}</a></div></article>`;
}
function bank(){
 main.innerHTML=`<section class="catalog bank"><div class="line sectiontitle"><div><h1>بنك الأسئلة</h1><p>اختر سؤالًا للتدرّب عليه، أو ابدأ مجموعة من نتائج البحث.</p></div>${search('bankFind','ابحث عن سؤال أو مفهوم...',bankQuery)}</div><div id="tabs">${tabs(bankUnit,'bankUnit')}</div><div id="questionList"></div></section>`;fillQuestions()
}
const filtered=()=>questions.filter(q=>(bankUnit<0||lessons[q.lesson].unit===bankUnit)&&(!bankQuery||normalize([q.ar,q.en,q.code,lessons[q.lesson].title,lessons[q.lesson].en].join(' ')).includes(normalize(bankQuery))));
function qRow(q){return `<article class="qrow"><button class="rowmain" data-a="one" data-n="${q.id}"><span>${lessons[q.lesson].title} · سؤال ${q.id+1}</span><strong dir="ltr" lang="en">${esc(q.en)}</strong>${q.code?`<code dir="ltr">${esc(q.code.split('\n')[0])}</code>`:''}</button>${pin('pins',q.id)}</article>`}
function fillQuestions(){let arr=filtered();$('#questionList').innerHTML=arr.length?`<div class="line qhead"><strong>عدد الأسئلة · ${arr.length}</strong><button data-a="random" class="btn primary">${icon('shuffle',18)}تدريب عشوائي (${Math.min(10,arr.length)})</button></div>${arr.map(qRow).join('')}`:empty('ما فيه أسئلة مطابقة','جرّب كلمة أخرى أو غيّر فلتر الوحدة.','<button data-a="clearBank" class="btn">عرض الكل</button>')}
function saved(){
 let ids=[prefs.saved,prefs.pins,prefs.miss][pinView];
 main.innerHTML=`<section class="catalog bank"><h1>المحفوظات</h1><p>ارجع لدروسك وأسئلتك المفضلة أو أعد حل الأسئلة التي أخطأت فيها.</p>
 <div class="tabs">${['الدروس','الأسئلة','أخطائي'].map((s,i)=>`<button data-a="pinView" data-n="${i}" aria-pressed="${i===pinView}">${s} (${[prefs.saved,prefs.pins,prefs.miss][i].length})</button>`).join('')}</div>
 ${!ids.length?empty(['لم تحفظ أي درس بعد','لم تحفظ أي سؤال بعد','قائمة الأخطاء فارغة'][pinView],['اضغط رمز الإشارة المرجعية على بطاقة أي درس لحفظه هنا.','احفظ الأسئلة من بنك الأسئلة أو أثناء التدريب.','عند الإجابة بشكل صحيح في المحاولة التالية، يختفي السؤال من هنا.'][pinView],`<a class="btn" href="#${pinView?'bank':'lessons'}">${pinView?'بنك الأسئلة':'تصفّح الدروس'}</a>`):pinView===0?`<div class="grid">${ids.map(i=>lessonCard(lessons[i])).join('')}</div>`:`<button data-a="pinsQuiz" class="btn primary startAll">${icon('play',17)}تدرّب على المجموعة</button>${ids.map(i=>qRow(questions[i])).join('')}`}</section>`;
}
function exams(){
 main.innerHTML=`<section class="bank examlist"><h1>الاختبارات التجريبية</h1><p>أربعة نماذج مختلفة من بنك الأسئلة. في كل نموذج سؤال واحد من كل درس، وتظهر الحلول بعد التسليم.</p>
 <div class="line options"><label><input type="checkbox" id="timed" ${examTime?'checked':''}>مؤقّت 30 دقيقة</label><button class="btn" data-a="quick">${icon('zap')}اختبار سريع · 5 أسئلة</button></div>
 <div class="grid exams">${['الأول','الثاني','الثالث','الرابع'].map((s,i)=>`<article class="panel tone${i}"><div class="line"><span class="symbol">${icon(['clipboard-list','list-checks','layers','award'][i],26)}</span>${prefs.scores[i]!=null?`<strong class="green">أفضل نتيجة ${prefs.scores[i]}%</strong>`:''}</div><h2>النموذج ${s}</h2><p>25 سؤال اختيار من متعدد · جميع الوحدات</p><button class="btn primary" data-a="exam" data-n="${i}">${icon('play',17)}ابدأ الاختبار</button></article>`).join('')}</div></section>`;
}


function start(ids,title,exam=null,back=locationKey()){
 if(!ids.length)return;
 if(active&&!active.finished&&locationKey()!=='quiz'){
  dialog('لديك تدريب جارٍ',`<p>بدء مجموعة جديدة ينهي المحاولة السابقة دون تسجيل نتيجتها.</p><div class="actions"><a class="btn primary" href="#quiz" data-a="close">استئناف المحاولة</a><button data-a="replace" class="btn">بدء مجموعة جديدة</button></div>`);
  pending=()=>{active=null;start(ids,title,exam,back)};return
 }
 active={ids:[...ids],title,exam,back,pos:0,order:ids.map(()=>shuffle([0,1,2,3])),answers:{},translated:false,explain:false,finished:false,end:exam!==null&&examTime?Date.now()+1800000:0};
 save();navigate('quiz')
}
let pending=null;
function resultOf(a){return a.ids.filter(id=>a.answers[id]===0).length}
function clock(){const s=Math.max(0,Math.ceil((active.end-Date.now())/1000));return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')}
function tick(){if(!active||active.finished||!active.end)return;if(active.end<=Date.now())finish(true);else if($('#time'))$('#time').textContent=clock()}
setInterval(tick,1000);
function quiz(){
 const a=active,q=questions[a.ids[a.pos]],l=lessons[q.lesson],ans=a.answers[q.id],exam=a.exam!==null,locked=!exam&&ans!=null;
 const count=a.ids.length,last=a.pos===count-1;
 main.innerHTML=`<div class="narrow quiz"><div class="line quizhead"><h1>${esc(a.title)}</h1><div class="actions">${a.end?`<span class="clock">${icon('clock',17)}<bdi id="time">${clock()}</bdi></span>`:''}<a class="ghost" href="#${esc(a.back)}">خروج وحفظ</a></div></div>
 <div class="panel qpanel"><div class="line"><strong>السؤال ${a.pos+1} من ${count}</strong><span class="minor">${l.title}</span>${pin('pins',q.id)}</div><div class="meter"><i style="width:${(a.pos+1)/count*100}%"></i></div>
 <h2 lang="en" dir="ltr">${esc(q.en)}</h2>${q.code?sample(q.code):''}
 ${a.translated?`<p class="trans">${esc(q.ar)}</p>`:''}
 <div class="actions help"><button data-a="translate" class="ghost" aria-pressed="${a.translated}">${icon('languages',18)}${a.translated?'إخفاء الترجمة':'ترجمة السؤال والخيارات'}</button>
 <button class="ghost" data-a="explain" aria-pressed="${a.explain}">${icon('lightbulb',18)}${a.explain?'إخفاء الشرح':'شرح السؤال'}</button></div>
 ${a.explain?`<div class="note"><div><strong>فكرة السؤال</strong><p>${fmt(q.hint)}</p>${exam?"<p>ستجد الحل المفصّل بعد تسليم الاختبار.</p>":""}</div></div>`:""}
 <div class="answers" dir="ltr">${a.order[a.pos].map((v,i)=>{
 const o=q.options[v],selected=ans===v;
 return `<button class="answer ${locked?v===0?'correct':selected?'incorrect':'':selected?'selected':''}" data-a="choose" data-n="${v}" aria-pressed="${selected}" ${locked?'disabled':''}><b>${'ABCD'[i]}</b><span lang="en">${esc(o[0])}${a.translated&&o[1]?`<small dir="rtl" lang="ar">${esc(o[1])}</small>`:''}</span>${locked&&v===0?icon('circle-check'):locked&&selected?icon('circle-x'):selected?icon('check'):''}</button>`}).join('')}</div>
 ${locked?`<div role="status" class="feedback ${ans===0?'green':'red'}">${icon(ans===0?'circle-check':'circle-x')}${ans===0?'إجابة صحيحة':'الإجابة الصحيحة هي'} ${ans===0?'':`<bdi dir="ltr">${esc(q.options[0][0])}</bdi>`}</div>`:''}
 ${locked&&a.solution?`<div class="note solution"><div><strong>شرح الإجابة</strong><p>${fmt(q.why)}</p></div></div>`:""}
 <div class="line qnav"><button class="btn" data-a="prev" ${a.pos===0?'disabled':''}>السابق</button>
 ${locked?`<button class="ghost" data-a="solution" aria-pressed="${Boolean(a.solution)}">${icon("lightbulb",17)}${a.solution?"إخفاء الحل":"شرح الإجابة"}</button>`:""}
 <button class="btn primary" data-a="next" ${!exam&&!locked?'disabled':''}>${last?exam?'تسليم الاختبار':'عرض النتيجة':'التالي'}</button></div></div>
 ${exam?`<div class="panel overview"><div class="line"><strong>أجبت عن ${Object.keys(a.answers).length} من ${count}</strong><button class="ghost" data-a="submit">تسليم الاختبار</button></div><div class="numbers" dir="ltr">${a.ids.map((id,i)=>`<button data-a="jump" data-n="${i}" class="${a.answers[id]!=null?'filled':''} ${i===a.pos?'here':''}" aria-label="السؤال ${i+1}">${i+1}</button>`).join('')}</div></div>`:''}</div>`;
 save()
}
function submit(){
 const diff=active.ids.length-Object.keys(active.answers).length;
 dialog('تسليم الاختبار',`<p>${diff?'عدد الأسئلة المتبقية دون إجابة هو '+diff+'، وستُحسب ضمن الأخطاء.':'أجبت عن جميع الأسئلة.'} بعد التسليم ستظهر نتيجتك مع شرح الحلول.</p><div class="actions"><button class="btn primary" data-a="finish">تأكيد التسليم</button><button class="btn" data-a="close">العودة للاختبار</button></div>`)
}
function finish(timedOut=false){
 const a=active;if(!a||a.finished)return;
 a.finished=true;a.timedOut=timedOut;
 a.ids.forEach(id=>setIn(prefs.miss,id,a.answers[id]!==0));
 if(a.exam!==null)prefs.scores[a.exam]=Math.max(prefs.scores[a.exam]??0,Math.round(100*resultOf(a)/a.ids.length));
 save();modal.close();if(locationKey()==='quiz')render();else{render(false);toast('انتهى الوقت وسُجّلت نتيجة اختبارك')}
}
function results(){
 const a=active,correct=resultOf(a),n=a.ids.length;
 main.innerHTML=`<section class="narrow results"><div class="panel summary">
 <div class="score" style="--score:${100*correct/n}%"><bdi>${Math.round(100*correct/n)}%</bdi></div>
 <h1>${a.timedOut?'انتهى الوقت':correct===n?'جميع إجاباتك صحيحة!':'نتيجة المحاولة'}</h1><p>${esc(a.title)} · أجبت بشكل صحيح عن ${correct} من ${n}</p>
 <div class="actions">${correct<n?`<button class="btn primary" data-a="retryWrong">${icon('rotate-ccw',18)}إعادة الأخطاء (${n-correct})</button>`:''}<button class="btn" data-a="retry">إعادة المحاولة</button><a class="btn" href="#${esc(a.back)}">رجوع</a></div></div>
 <div class="line sectiontitle"><h2>مراجعة الإجابات</h2><button class="ghost" data-a="translate">${icon('languages',18)}${a.translated?'إخفاء الترجمة':'ترجمة الأسئلة'}</button></div>
 ${a.ids.map((id,i)=>{const q=questions[id],v=a.answers[id],ok=v===0;
 const answer=num=>num==null?'لم تُجب':`<bdi dir="ltr">${esc(q.options[num][0])}</bdi>${a.translated&&q.options[num][1]?' · '+esc(q.options[num][1]):''}`;
 return `<article class="panel review"><div class="line"><strong class="${ok?'green':'red'}">${icon(ok?'circle-check':'circle-x',18)}السؤال ${i+1} · ${ok?'صحيح':v==null?'دون إجابة':'خطأ'}</strong>${pin('pins',id)}</div>
 <h3 dir="ltr" lang="en">${esc(q.en)}</h3>${a.translated?`<p>${esc(q.ar)}</p>`:''}${q.code?sample(q.code):''}
 ${!ok?`<p>إجابتك · ${answer(v)}</p>`:''}<p class="green">الإجابة الصحيحة · ${answer(0)}</p><div class="note"><div><strong>شرح الإجابة</strong><p>${fmt(q.why)}</p></div></div>
 <a class="ghost" href="#lesson/${q.lesson+1}">${icon('book-open',17)}مراجعة درس ${lessons[q.lesson].title}</a></article>`}).join('')}</section>`
}
function render(reset=true){
 if(modal.open)modal.close();
 const r=locationKey(),i=Number(r.split('/')[1])-1;
 let tab=['bank','exams','saved'].includes(r)?r:r==='quiz'&&active?(active.exam===null?'bank':'exams'):'lessons';
 header(tab);
 if(r==='quiz'&&active){if(active.finished)results();else quiz()}
 else if(r.startsWith('lesson/')&&lessons[i])lessonView(lessons[i]);
 else if(r==='bank')bank();
 else if(r==='exams')exams();
 else if(r==='saved')saved();
 else home();
 if(active&&r!=='quiz'&&(!active.finished||active.timedOut)){
 main.insertAdjacentHTML('afterbegin',`<a class="resume" href="#quiz">${icon('circle-play')}${active.finished?'عرض نتيجة الاختبار':'استئناف المحاولة'} · ${esc(active.title)}${active.end&&!active.finished?`<bdi id="time">${clock()}</bdi>`:''}</a>`)
 }
 document.title=(main.querySelector('h1')?.textContent||'دروس بايثون')+' | Python 103';
 if(reset){window.scrollTo(0,0);main.focus({preventScroll:true})}
}
async function copy(text,what){
 try{await navigator.clipboard.writeText(text);toast('تم نسخ '+what)}
 catch{dialog('نسخ '+what,`<textarea id="copyField" dir="ltr" readonly>${esc(text)}</textarea><p>حدّد النص وانسخه للمشاركة.</p>`);$('#copyField').select()}
}
function share(lessonOnly){
 const url=location.href.split('#')[0]+(lessonOnly?location.hash:'');
 if(location.protocol==='file:'){toast('المشاركة بالرابط متاحة في النسخة المنشورة');return}
 dialog(lessonOnly?'مشاركة الدرس':'مشاركة الموقع',`<p>يمكن لأي شخص معه الرابط فتح ${lessonOnly?'هذا الدرس':'الموقع'} ومذاكرة الدروس. يبقى تقدّمك خاصًا بهذا المتصفح.</p><input id="url" dir="ltr" readonly value="${esc(url)}"><div class="actions"><button data-a="copyLink" class="btn primary">${icon('copy',18)}نسخ الرابط</button>${navigator.share?`<button data-a="native" class="btn">${icon('share-2',18)}مشاركة</button>`:''}</div>`)
}
function move(pos){active.pos=pos;active.explain=false;active.solution=false;quiz();window.scrollTo(0,0)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const action=b.dataset.a,n=Number(b.dataset.n),a=active;
 if(a&&!a.finished&&a.end&&a.end<=Date.now()&&locationKey()==='quiz'){finish(true);return}
 switch(action){
 case 'theme':prefs.theme=prefs.theme==='dark'?'light':'dark';save();header($('nav a[aria-current]')?.hash.slice(1));break;
 case 'share':case 'shareLesson':share(action==='shareLesson');break;
 case 'copyLink':{const url=$('#url').value;modal.close();await copy(url,'الرابط');break}
 case 'native':try{await navigator.share({title:document.title,url:$('#url').value});modal.close()}catch(err){if(err.name!=='AbortError')toast('استخدم زر نسخ الرابط للمشاركة')}break;
 case 'copy':await copy(b.closest('.sample').querySelector('pre').textContent,'الكود');break;
 case 'close':modal.close();break;
 case 'replace':modal.close();pending?.();pending=null;break;
 case 'unit':case 'bankUnit':{
 const catalog=action==='unit';if(catalog)unit=n;else bankUnit=n;
 b.parentElement.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
 if(catalog)fillLessons();else fillQuestions();break}
 case 'clear':unit=-1;query='';home();break;
 case 'clearBank':bankUnit=-1;bankQuery='';bank();break;
 case 'saved':case 'pins':{
 const list=prefs[action],adding=!list.includes(n);setIn(list,n,adding);save();
 if(locationKey()==='saved')saved();else b.outerHTML=pin(action,n);
 toast(adding?'أُضيف إلى المحفوظات':'أُزيل من المحفوظات');break}
 case 'done':{
 const done=!prefs.read.includes(n);setIn(prefs.read,n,done);save();
 b.setAttribute('aria-pressed',String(done));b.classList.toggle('green',done);b.innerHTML=icon('circle-check')+(done?'أكملت الدرس':'تحديد كمكتمل');toast(`أكملت ${prefs.read.length} من 25 درسًا`);break}
 case 'pinView':pinView=n;saved();break;
 case 'quick':start(shuffle(questions.map(q=>q.id)).slice(0,5),'اختبار سريع');break;
 case 'practice':start(lessons[n].questions.map(q=>q.id),lessons[n].title);break;
 case 'one':start([n],'تدريب على سؤال');break;
 case 'random':start(shuffle(filtered().map(q=>q.id)).slice(0,10),'تدريب عشوائي');break;
 case 'exam':start(shuffle(lessons.map(l=>l.questions[n].id)),['النموذج الأول','النموذج الثاني','النموذج الثالث','النموذج الرابع'][n],n);break;
 case 'pinsQuiz':start(pinView===1?prefs.pins:prefs.miss,pinView===1?'أسئلتي المحفوظة':'مراجعة أخطائي');break;
 case 'choose':{
 const id=a.ids[a.pos]; if(a.finished||a.exam===null&&a.answers[id]!=null)return;
 a.answers[id]=n;if(a.exam===null){setIn(prefs.miss,id,n!==0);a.explain=false;a.solution=false}
 quiz();break}
 case 'translate':a.translated=!a.translated;save();if(a.finished)results();else quiz();break;
 case 'solution':a.solution=!a.solution;quiz();if(a.solution) $('.solution').scrollIntoView({block:'nearest'});break;
 case 'explain':a.explain=!a.explain;quiz();break;
 case 'prev':if(a.pos>0)move(a.pos-1);break;
 case 'jump':move(n);break;
 case 'next':if(a.pos<a.ids.length-1)move(a.pos+1);else if(a.exam===null)finish();else submit();break;
 case 'submit':submit();break;
 case 'finish':finish();break;
 case 'retryWrong':start(a.ids.filter(id=>a.answers[id]!==0),'مراجعة أخطائي',null,a.back);break;
 case 'retry':start(a.ids,a.title,a.exam,a.back);break
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='find'){query=e.target.value;fillLessons()}
 if(e.target.id==='bankFind'){bankQuery=e.target.value;fillQuestions()}
 if(e.target.id==='timed')examTime=e.target.checked
});
window.addEventListener('hashchange',()=>render());
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
render();tick();
