
'use strict';
const get = id => document.getElementById(id);
const paths = {
 system:'M3 4h18v13H3zM8 21h8m-4-4v4', light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
 dark:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
 focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5', exit:'M8 3v6H2m20 0h-6V3M2 15h6v6m8 0v-6h6',
 down:'M6 9l6 6 6-6',zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 4h4',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 steps:'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2M8 8h8m-8 4h8m-8 4h4',
 close:'M6 6l12 12M6 18 18 6',pen:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20zM14 6l4 4',
 erase:'M9 20l-6-6L14 3l7 7-10 10H9m-2-10 7 7m-4 3h11',
 undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 more:'M5 12h.2m6.8 0h.2m6.8 0h.2',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
 cloud:'M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8M9 15l3 3 5-6'
};
const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}" ${key==='more'?'stroke-width="3.3"':''}/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>{
 el.innerHTML=icon(el.dataset.icon);
 if(el.title) el.setAttribute('aria-label',el.title);
});
get('waves').innerHTML=Array.from({length:34},(_,i)=>`<path opacity="${.13+i*.005}" d="M-10 ${45+i*2.8} C150 ${-71+i*6},260 ${238-i*4.7},510 ${31+i*3.2}"/>`).join('');
const mobile=matchMedia('(max-width:760px)');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
function animateIn(el,dx=0,duration=260){
 el.getAnimations().forEach(a=>a.cancel());
 if(!reduced.matches) el.animate([{opacity:0,transform:`translate(${dx}px,${dx?0:10}px)`},{opacity:1,transform:'none'}],{duration,easing:'cubic-bezier(.2,.7,.25,1)'});
}
function math(s=''){
 return s.replace(/(\${1,2})(.+?)\1/g,(_,delimiter,tex)=>{
  const block=delimiter.length===2;
  const html=katex.renderToString((block?'\\displaystyle ':'')+tex);
  return block?`<span class="math">${html}</span>`:html;
 });
}
function showQuestion(i,dir){
 const q=lessons[i+1];
 closeLesson();
 get('reader').scrollTop=0;
 get('question').innerHTML=`<h1>${math(q.title)}</h1>${math(q.body)}`+
 (q.choices||[]).map((c,n)=>`<div class="choice"><b>${'ABCD'[n]}</b><div>${math(c)}</div></div>`).join('');
 animateIn(get('question'),dir*18);
 if(mobile.matches) window.scrollTo(0,0);
}
function graph(el,type){
 const limit=type==='limit', sine=type==='sin';
 el.innerHTML=`<svg viewBox="0 0 300 148" aria-hidden="true"></svg><input type="range" min="${limit?5:sine?-400:-100}" max="${limit?60:sine?400:100}" value="${limit?25:sine?100:70}" aria-label="${limit?'误差半径':'横坐标'}"><output></output>`;
 const input=el.querySelector('input');
 input.oninput=()=>{
  const x=input.value/100;
  const dot=(a,b,col='currentColor')=>`<circle cx="${a}" cy="${b}" r="3.4" fill="${col}" stroke="none"/>`;
  let svg='',label='';
  if(limit){
   const dy=84*x;
   svg=`<rect x="4" y="${92-dy}" width="292" height="${dy*2}" fill="currentColor" fill-opacity=".09" stroke-dasharray="4 4"/><path d="M4 92H296" opacity=".4"/>`;
   for(let n=1;n<=24;n++)svg+=dot(n*12,92-84/n,1/n>=x?'#dc7757':'currentColor');
   label=`数列 1/n，ε = ${x.toFixed(2)}，从第 ${Math.floor(100/Number(input.value))+1} 项起进入带内`;
  }else{
   svg='<path d="M0 74H300M150 0V148" opacity=".35"/>';
   if(sine){
    for(let j=-140;j<140;j++){
     const v=Math.sin(j/35);
     svg+=`<path d="M${150+j} ${74-v*54}L${151+j} ${74-Math.sin((j+1)/35)*54}" stroke="${v>=0?'currentColor':'#c2baca'}"/>`;
    }
    svg+=dot(150+35*x,74-Math.sin(x)*54);
    label=`x = ${x.toFixed(2)}，sin x = ${Math.sin(x).toFixed(3)}，${Math.sin(x)>=0?'满足':'不满足'}非负条件`;
   }else{
    svg+='<path d="M76 148L224 0" stroke-dasharray="3 5" opacity=".4"/><path d="M113 148L187 0"/><path stroke="#dc7757" d="M2 148L298 0"/>';
    svg+=dot(150+35*x,74-70*x)+dot(150+70*x,74-35*x,'#dc7757');
    label=`紫线 (x, 2x) = (${x}, ${(2*x).toFixed(2)})，橙线交换两坐标`;
   }
  }
  el.querySelector('svg').innerHTML=svg;
  el.querySelector('output').textContent=label;
 };
 input.oninput();
}
let panel='',count=1;
function closeLesson(){
 panel='';
 get('drawer').hidden=true;
 get('paper').classList.remove('reading');
 for(const id of ['hint','learn','solve'])get(id).setAttribute('aria-expanded',false);
}
function scrollLesson(el,alignTop=false){
 const scroller=mobile.matches?get('drawer'):get('reader');
 const target=el.getBoundingClientRect(), bounds=scroller.getBoundingClientRect();
 const gap=alignTop?64:8;
 const dy=target.top-bounds.top-gap;
 const bottom=target.bottom-bounds.bottom+12;
 if(alignTop||dy<0||bottom>0)scroller.scrollBy({top:alignTop?dy:Math.min(dy,bottom),behavior:reduced.matches?'instant':'smooth'});
}
function reveal(el){
 if(mobile.matches) get('drawer').scrollTop=0;
 else scrollLesson(el);
}
function openLesson(id){
 if(panel===id){closeLesson();return}
 const actions=document.querySelector('.actions');
 const oldTop=actions.getBoundingClientRect().top;
 panel=id;
 count=1;
 const q=lessons[current+1], drawer=get('drawer'), area=get('lesson');
 get('paper').classList.add('reading');
 for(const key of ['hint','learn','solve'])get(key).setAttribute('aria-expanded',key===id);
 drawer.hidden=false;
 get('heading').textContent={hint:'思路提示',learn:'知识点讲解',solve:'分步解析'}[id];
 area.innerHTML='';
 if(id==='hint'){
  area.innerHTML=`<div class="note">${math(q.hint)}</div><button class="link">继续看解析 ${icon('right')}</button>`;
  area.querySelector('button').onclick=()=>openLesson('solve');
 }else if(id==='learn'){
  for(const key of q.concepts){
   const [title,desc,example,trap,chart]=concepts[key];
   const fold=document.createElement('div');
   fold.className='fold';
   fold.innerHTML=`<button aria-expanded="false">${title}${icon('down')}</button><div class="reveal" inert><div>${math(desc)}<p><b>例子　</b>${math(example)}</p>${chart?'<div class="graph"></div>':''}<div class="note"><strong>易错点　</strong>${math(trap)}</div></div></div>`;
   if(chart)graph(fold.querySelector('.graph'),chart);
   fold.firstChild.onclick=()=>{
    const on=fold.classList.toggle('open');
    fold.firstChild.setAttribute('aria-expanded',on);
    fold.lastChild.inert=!on;
    if(on&&reduced.matches)scrollLesson(fold,true);
   };
   fold.lastChild.ontransitionend=e=>{
    if(e.propertyName==='grid-template-rows'&&fold.classList.contains('open'))scrollLesson(fold,true);
   };
   area.append(fold);
  }
  area.firstChild.firstChild.click();
 }else{
  const controls=document.createElement('div');
  controls.className='line';
  area.append(controls);
  function addSteps(end){
   const first=count;
   for(;count<=end;count++){
    const [title,body]=q.steps[count-1];
    const step=document.createElement('div');
    step.className='step';
    step.innerHTML=`<div class="line"><b>${count}</b><strong>${title}</strong></div><p>${math(body)}</p>`;
    controls.before(step);
    animateIn(step);
   }
   if(end===q.steps.length){
    controls.innerHTML='<button class="link">查看相关知识点</button>';
    controls.firstChild.onclick=()=>openLesson('learn');
    controls.insertAdjacentHTML('beforebegin',`<div class="result"><strong>结论</strong><div>${math(q.result)}</div></div>`);
   }else{
    controls.innerHTML=`<button class="advance">下一步 ${end} / ${q.steps.length}</button><button class="link">全部展开</button>`;
    controls.firstChild.onclick=()=>addSteps(count);
    controls.lastChild.onclick=()=>addSteps(q.steps.length);
   }
   if(first>1)scrollLesson(area.children[first-1],true);
  }
  addSteps(1);
 }
 if(!mobile.matches&&!reduced.matches){
  const delta=oldTop-actions.getBoundingClientRect().top;
  actions.getAnimations().forEach(a=>a.cancel());
  actions.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.7,.25,1)'});
 }
 animateIn(drawer,0,300);
 reveal(drawer);
}
for(const id of ['hint','learn','solve'])get(id).onclick=()=>openLesson(id);
get('close').onclick=()=>{get(panel).focus({preventScroll:true});closeLesson()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&panel&&!document.querySelector('dialog[open],:popover-open'))get('close').click();
});





