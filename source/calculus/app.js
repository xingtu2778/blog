'use strict';

const kinds = ['填空题', '填空题', '选择题', '选择题', '计算与证明', '计算与证明'];
const numbers = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 3];
const canvas = get('pad');
const ctx = canvas.getContext('2d');
const prefix = 'calculus-ink-demo-v1:';
let storageAvailable = true;
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
  } catch {
    storageAvailable = false;
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    storageAvailable = true;
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

const answers = numbers.map((_, index) => ({
  strokes: load('answer-' + index, []), undo: [], redo: []
}));
let current = load('current', 0);
if (!Number.isInteger(current) || !answers[current]) current = 0;
let mode = 'pen';
let penOnly = load('pen-only', !matchMedia('(pointer: coarse)').matches);
let gesture = null;
let frame = 0;
const answer = () => answers[current];
const setPressed = (id, pressed) => get(id).setAttribute('aria-pressed', pressed);


// Keep committed pixels on the canvas. Only replay the history after invalidation.
let dirty=true, rendered=0, pixelRatio=1;
const colors=['#242b49','#6854d7','#21877c','#d54b61','#d57d24'];
const darkColors=['#eeeefa','#b2a6ff','#61dac6','#ff8ca0','#ffbc69'];
let color=load('color',0), size=load('size',1);
function ink(index){
 return (document.documentElement.classList.contains('dark')?darkColors:colors)[index||0];
}

// The last half segment follows the pointer until the next sample defines its curve.
const tip = document.createElement('canvas');
tip.setAttribute('aria-hidden','true');
tip.style.pointerEvents='none';
canvas.after(tip);
const preview=tip.getContext('2d');
function draw(stroke,start=0,live=false,ctx=canvas.getContext('2d'),ratio=pixelRatio){
 const {width:w,height:h}=ctx.canvas;
 ctx.lineCap=ctx.lineJoin='round';
 ctx.strokeStyle=ctx.fillStyle=ctx.canvas===canvas?ink(stroke[0][3]):'#182035';
 if(!start){
  const [x,y,width]=stroke[0];
  ctx.beginPath();
  ctx.arc(x*w,y*h,width*w/2,0,2*Math.PI);
  ctx.fill();
 }
 for(let i=Math.max(start,1);i<stroke.length;i++){
  const [x,y,width]=stroke[i], [px,py,pw]=stroke[i-1];
  const [ax,ay,aw]=stroke[Math.max(0,i-2)];
  const dx=(px-ax)*w,dy=(py-ay)*h,ex=(x-px)*w,ey=(y-py)*h;
  ctx.beginPath();
  ctx.lineWidth=(aw+2*pw+width)*w/4;
  ctx.moveTo((ax+px)*w/2,(ay+py)*h/2);
  // Keep deliberate sharp turns in mathematical notation.
  if(dx*ex+dy*ey<=0 && Math.min(dx*dx+dy*dy,ex*ex+ey*ey)>25*ratio*ratio){
   ctx.lineTo(px*w,py*h);
   ctx.lineTo((px+x)*w/2,(py+y)*h/2);
  }else{
   ctx.quadraticCurveTo(px*w,py*h,(px+x)*w/2,(py+y)*h/2);
  }
  ctx.stroke();
 }
 if(stroke.length<2)return;
 const tail=live?preview:ctx;
 const [x,y,width]=stroke.at(-1),[px,py,pw]=stroke.at(-2);
 tail.strokeStyle=ctx.strokeStyle;
 tail.lineCap='round';
 tail.lineWidth=(pw+3*width)*w/4;
 tail.beginPath();
 tail.moveTo((px+x)*w/2,(py+y)*h/2);
 tail.lineTo(x*w,y*h);
 tail.stroke();
}
function reviewImage(){
 const image=document.createElement('canvas');
 const ratio=Math.min(3,1600/Math.max(canvas.clientWidth,canvas.clientHeight));
 image.width=Math.round(canvas.clientWidth*ratio);
 image.height=Math.round(canvas.clientHeight*ratio);
 const target=image.getContext('2d');
 target.fillStyle='white';
 target.fillRect(0,0,image.width,image.height);
 for(const stroke of answer().strokes)draw(stroke,0,false,target,ratio);
 return image.toDataURL('image/png');
}
function paint(){
 frame=0;
 preview.clearRect(0,0,tip.width,tip.height);
 if(dirty){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(const stroke of answer().strokes)draw(stroke);
  dirty=false;
  rendered=0;
 }
 if(gesture?.stroke){
  draw(gesture.stroke,rendered,!gesture.finishing);
  rendered=gesture.stroke.length;
 }
}
function requestPaint(reset=true){
 if(reset)dirty=true;
 if(!frame)frame=requestAnimationFrame(paint);
}
new ResizeObserver(() => {
  const ratio = Math.min(Math.max(devicePixelRatio || 1, 2), 3);
  pixelRatio=ratio;
  tip.width = canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  tip.height = canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  requestPaint();
}).observe(canvas);

function updateProgress() {
  const done=answers.filter(a=>a.strokes.length).length;
  get('progress').textContent=done+' / '+answers.length;
  get('meter').style.transform='scaleX('+done/answers.length+')';
  [...get('nums').children].forEach((button, index) => {
    const hasInk = answers[Math.floor(current/6)*6+index].strokes.length > 0;
    button.classList.toggle('done', hasInk);
    button.setAttribute('aria-label', '本节第 ' + (index+1) + ' 题' + (hasInk ? '，有笔迹' : ''));
  });
}
function updateControls() {
  get('undo').disabled = !answer().undo.length;
  get('redo').disabled = !answer().redo.length;
  get('clear').disabled = !answer().strokes.length;
  get('review').disabled = !answer().strokes.length;
  get('status').textContent = storageAvailable
    ? (answer().strokes.length ? '笔迹已保存在本机' : '笔迹自动保存')
    : '浏览器存储不可用，笔迹仅保留在当前页面';
  updateProgress();
}
function persist(reset=true) {
  save('answer-' + current, answer().strokes);
  updateControls();
  requestPaint(reset);
}
function change(before, after, reset=true) {
  const entry = answer();
  entry.undo.push(before);
  if (entry.undo.length > 60) entry.undo.shift();
  entry.redo = [];
  entry.strokes = after;
  persist(reset);
}

for(let n=0;n<6;n++){
 const button=document.createElement('button');
 button.textContent=String(n+1).padStart(2,'0');
 button.onclick=()=>show(Math.floor(current/6)*6+n);
 get('nums').append(button);
}
function show(index){
 if(!answers[index])return;
 if(gesture)finish(gesture.id);
 const dir=Math.sign(index-current);
 current=index;
 save('current',index);
 const within=index%6;
 get('section').value=Math.floor(index/6);
 get('position').textContent=`第 ${within+1} 题`;
 get('kind').textContent=kinds[within];
 get('largeQuestion').src=`q${index+1}.png`;
 get('largeQuestion').alt=lessons[index+1].title;
 get('prev').disabled=index===0;
 get('next').disabled=index===answers.length-1;
 get('nums').style.setProperty('--num',within);
 [...get('nums').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===within));
 showQuestion(index,dir);
 updateControls();
 requestPaint();
}
function point(event,box=canvas.getBoundingClientRect()) {
  const pressure = event.pointerType === 'pen' ? event.pressure || .5 : .5;
  return [(event.clientX-box.left)/box.width, (event.clientY-box.top)/box.height,
    (.9+2.7*pressure)*[.62,1,1.85][size]/box.width,color];
}

// Limit smoothing to short movements so fast strokes stay under the nib.
function addSample(p,box,last=false){
 const stroke=gesture.stroke, prev=stroke.at(-1);
 const dx=(p[0]-prev[0])*box.width,dy=(p[1]-prev[1])*box.height;
 const distance=Math.hypot(dx,dy);
 if(distance<(last ? .25 : .45))return;
 const gain=last?1:Math.min(.96,.42+distance*.085);
 p[0]=prev[0]+(p[0]-prev[0])*gain;
 p[1]=prev[1]+(p[1]-prev[1])*gain;
 p[2]=last?prev[2]:prev[2]+(p[2]-prev[2])*Math.min(.8,.32+distance*.045);
 stroke.push(p);
}
function eraseAt([x, y]) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  answer().strokes = answer().strokes.filter(stroke => {
    let previous = stroke[0];
    for (const next of stroke) {
      const dx = (next[0]-previous[0])*w, dy = (next[1]-previous[1])*h;
      const px = (x-previous[0])*w, py = (y-previous[1])*h;
      const t = dx || dy ? Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy))) : 0;
      if (Math.hypot(px-t*dx,py-t*dy) <= 12) return false;
      previous = next;
    }
    return true;
  });
}
canvas.addEventListener('pointerdown', event => {
  if (gesture || (event.pointerType === 'touch' && penOnly) || event.button > 0 && event.button !== 5) return;
  event.preventDefault();
  const erase = mode === 'erase' || event.button === 5;
  gesture = {id:event.pointerId, before:answer().strokes, stroke:erase ? null : [point(event)]};
  canvas.setPointerCapture(event.pointerId);
  rendered=0;
  if (erase) eraseAt(point(event));
  requestPaint(erase);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== gesture?.id) return;
  const box=canvas.getBoundingClientRect();
  const samples = event.getCoalescedEvents?.();
  for (const sample of samples?.length ? samples : [event]) {
    const p = point(sample,box);
    if (gesture.stroke) addSample(p,box);
    else eraseAt(p);
  }
  requestPaint(!gesture.stroke);
});
function finish(pointerId) {
  if (pointerId !== gesture?.id) return;
  const {before, stroke} = gesture;
  if(stroke){
    gesture.finishing=true;
    if(frame)cancelAnimationFrame(frame);
    paint();
  }
  gesture = null;
  const after = stroke ? [...before, stroke] : answer().strokes;
  if (after.length !== before.length) change(before, after, !stroke);
  else requestPaint();
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(event, e => {
    if(e.pointerId!==gesture?.id)return;
    if(event==='pointerup' && gesture.stroke){
      const box=canvas.getBoundingClientRect();
      addSample(point(e,box),box,true);
    }
    finish(e.pointerId);
  });
}
window.addEventListener('pagehide', () => { if (gesture) finish(gesture.id); });

for (const [id, tool] of [['pen','pen'],['erase','erase']]) {
  get(id).onclick = () => {
    mode = tool;
    setPressed('pen', mode === 'pen');
    setPressed('erase', mode === 'erase');
  };
}
setPressed('penOnly', penOnly);
canvas.style.touchAction=penOnly?'pan-y':'none';
get('penOnly').onclick = () => {
  penOnly = !penOnly;
  setPressed('penOnly', penOnly);
canvas.style.touchAction=penOnly?'pan-y':'none';
  save('pen-only', penOnly);
};
function moveHistory(from,to) {
  const entry = answer();
  if (!entry[from].length) return;
  entry[to].push(entry.strokes);
  entry.strokes = entry[from].pop();
  persist();
}
get('undo').onclick = () => moveHistory('undo','redo');
get('redo').onclick = () => moveHistory('redo','undo');
get('clear').onclick = () => { if (answer().strokes.length) change(answer().strokes, []); };
get('zoom').onclick = () => get('enlarged').showModal();
get('prev').onclick = () => show(current-1);
get('next').onclick = () => show(current+1);
get('section').onchange = event => show(Number(event.target.value)*6);
document.addEventListener('keydown', event => {
  if (event.target.matches('select,input,textarea') || document.querySelector(':popover-open,dialog[open]') || gesture) return;
  if (event.key === 'ArrowLeft') show(current-1);
  if (event.key === 'ArrowRight') show(current+1);
});


function updatePalette(){
 get('ink').firstChild.style.background=ink(color);
 [...get('colors').children].forEach((button,i)=>{
  button.firstChild.style.background=ink(i);
  button.setAttribute('aria-pressed',color===i);
 });
 [...get('widths').children].forEach((button,i)=>button.setAttribute('aria-pressed',size===i));
}
function choices(id,names,select){
 names.forEach((name,i)=>{
  const button=document.createElement('button');
  button.title=name;
  button.setAttribute('aria-label',name);
  button.innerHTML='<b></b>';
  if(id==='widths')button.firstChild.style.height=[1.5,3,5][i]+'px';
  button.onclick=()=>{
   select(i);
   get('pen').click();
   updatePalette();
  };
  get(id).append(button);
 });
}
choices('colors',['墨色','紫色','青色','红色','橙色'],i=>save('color',color=i));
choices('widths',['细','中','粗'],i=>save('size',size=i));
const systemDark=matchMedia('(prefers-color-scheme: dark)');
let theme=load('theme','auto');
function applyTheme(){
 document.documentElement.classList.toggle('dark',theme==='dark'||theme==='auto'&&systemDark.matches);
 get('theme').innerHTML=icon(theme==='auto'?'system':theme);
 for(const b of get('themes').children)b.setAttribute('aria-pressed',b.dataset.theme===theme);
 updatePalette();
 requestPaint();
}
for(const b of get('themes').children)b.onclick=()=>{
 theme=b.dataset.theme;
 save('theme',theme);
 applyTheme();
 get('themes').hidePopover();
};
systemDark.onchange=applyTheme;
for(const b of document.querySelectorAll('[popovertarget]')){
 const menu=b.popoverTargetElement;
 const place=()=>{
  if(!menu.matches(':popover-open'))return;
  const r=b.getBoundingClientRect();
  menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,r.right-menu.offsetWidth))+'px';
  menu.style.top=(r.bottom+menu.offsetHeight+8<innerHeight?r.bottom+7:r.top-menu.offsetHeight-7)+'px';
 };
 menu.ontoggle=place;
 window.addEventListener('resize',place);
 window.addEventListener('scroll',place);
}
get('focus').onclick=()=>{
 const on=document.body.classList.toggle('focus');
 get('focus').innerHTML=icon(on?'exit':'focus');
 get('focus').title=on?'退出专注':'专注模式';
 get('focus').setAttribute('aria-label',get('focus').title);
};
applyTheme();
show(current);




