import {createCloud} from './particles.js'

// Scene coordinates use a 480-unit landscape frame, with the tree on x = 0.
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d', {alpha:false})
const {sin,cos,random,PI} = Math
const tau = 2*PI
const noise = () => random()+random()+random()-1.5
const mix = (a,b,t) => a+(b-a)*t
function ease(t,start,duration) {
  const u = Math.min(1,Math.max(0,(t-start)/duration))
  return u*u*(3-2*u)
}
function glow(x,y,w,h,color,alpha){
  if(alpha<=0)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w,h)
  ctx.globalAlpha *= Math.min(1,alpha)
  const g = ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'white')
  g.addColorStop(.15,color)
  g.addColorStop(1,'transparent')
  ctx.fillStyle=g
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
const rose = '#ff92c7'
const flakes = Array.from({length:2400},()=>[random(),random(),random(),random()*tau])
function gift(t){
  const pulse=.5+.5*sin(t*4)
  const reveal=ease(t,-.1,1)
  t=Math.max(0,t-2.4)
  const open=ease(t,.3,.55)-ease(t,2.3,.55)
  const settle=ease(t,.7,1.75)
  const flash=ease(t,.23,.38)*(1-ease(t,.64,.9))
  ctx.save()
  ctx.translate(0,mix(270,projectY(428),settle))
  const size=mix(1.35,.46,settle)
  ctx.scale(size,size)
  ctx.globalCompositeOperation='source-over'
  ctx.globalAlpha=reveal*(1-.85*settle+.85*ease(t,7,3))*floorVisibility()
  glow(0,-8,90,84,rose,.14+.1*pulse)
  glow(0,19,68,7,rose,.54)
  ctx.translate(0,(1-settle)*(pulse-1)*3)
  for(const side of [-1,1]){
    ctx.save()
    ctx.transform(side,-.2,0,1,0,0)
    const paper=ctx.createLinearGradient(0,0,30,0)
    paper.addColorStop(0,side>0?'#b36c8e':'#ffdbec')
    paper.addColorStop(1,side>0?'#ee9bbc':'#ef98bb')
    ctx.fillStyle=paper
    ctx.fillRect(0,-12,30,29)
    ctx.fillStyle='#fff1c2'
    for(let j=0;j<16;j++)ctx.fillRect(3+(j%4)*7,-8+Math.floor(j/4)*7,.85,.85)
    ctx.fillStyle='#b64771'
    ctx.fillRect(12,-12,6,29)
    ctx.fillStyle=gold
    ctx.fillRect(12,-12,.9,29)
    ctx.fillRect(18,-12,.9,29)
    ctx.restore()
  }
  ctx.translate(0,-14-15*open)
  ctx.strokeStyle='#ffdde1'
  ctx.lineWidth=4
  for(const side of [-1,1]){
    ctx.save()
    ctx.transform(side,-.2,0,1,0,0)
    ctx.beginPath()
    ctx.moveTo(0,-8)
    ctx.bezierCurveTo(24,-31,31,-8,0,-8)
    ctx.stroke()
    ctx.fillStyle=side>0?'#c1aebb':'#ffedf5'
    ctx.fillRect(0,-8,32,11)
    ctx.fillStyle='#cb487a'
    ctx.fillRect(12,-8,7,11)
    ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  flare(0,-9,7,gold)
  glow(0,5,105,100,rose,flash)
  glow(0,5,180,7,rose,flash)
  ctx.restore()
}
const cloud=await createCloud()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const sky=document.createElement('canvas')
const bloom=document.createElement('canvas')
bloom.width=400
bloom.height=300
const blur=bloom.getContext('2d')
let width,height,scale,portrait
function resize(){
  const dpr=Math.min(devicePixelRatio,2,2200/innerWidth,2200/innerHeight)
  canvas.width=innerWidth*dpr
  canvas.height=innerHeight*dpr
  portrait=innerWidth/innerHeight<1.2
  scale=Math.min(canvas.width/374,canvas.height/506)
  width=canvas.width/scale
  height=canvas.height/scale
  ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2-240*scale)
  // A cached diagonal band of nebula dust behind the moving snow.
  sky.width=canvas.width
  sky.height=canvas.height
  const g=sky.getContext('2d')
  g.fillStyle='#050510'
  g.fillRect(0,0,sky.width,sky.height)
  g.globalCompositeOperation='lighter'
  g.scale(sky.width,sky.height)
  for(let i=0;i<400;i++){
    const x=random()*1.4-.2,y=.77-.64*x+noise()*.24+.09*sin(x*9)
    const color=i%3?'#713fbe06':'#ff619506'
    const r=.025+.17*random()
    const gradient=g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color)
    gradient.addColorStop(1,'transparent')
    g.fillStyle=gradient
    g.fillRect(x-r,y-r,r*2,r*2)
  }
  // Smooth the accumulated gradient dithering before adding pinpoints.
  g.globalCompositeOperation='copy'
  g.filter='blur(4px)'
  g.drawImage(sky,0,0,1,1)
  g.filter='none'
  g.globalCompositeOperation='lighter'
  for(let i=0;i<6500;i++){
    const x=random(),y=.77-.64*x+noise()*.21+.09*sin(x*9)
    g.fillStyle=i%2?'#ffdaef39':'#cbbeff51'
    g.fillRect(x,y,random()*1.4/sky.width,random()*1.4/sky.height)
  }
}
resize()
const gold='#ffd89c'
function flare(x,y,r,color){
  glow(x,y,r,r,color,.48)
  glow(x,y,r*1.35,r*.058,color,.95)
  glow(x,y,r*.055,r,color,1)
  glow(x,y,r*.33,r*.33,color,1)
}
function background(t){
  const top=240-height/2
  ctx.globalCompositeOperation='source-over'
  ctx.drawImage(sky,-width/2,top,width,height)
  ctx.globalCompositeOperation='lighter'
  ctx.fillStyle='#fff3ff'
  for(const [x,y,s,a] of flakes){
    const px=(x-.5)*width+6*sin(a+t*.5)
    const py=(y*height+t*(1+s**6*19))%height+top
    ctx.globalAlpha=(.32+.32*sin(t*1.5+a))*s
    ctx.fillRect(px,py,.25+s**4,.25+s**4)
    if(s>.992)flare(px,py,2.3+1.9*sin(t*2+a),a<3?gold:rose)
  }
  ctx.globalAlpha=1
  const pass=t%6.3
  if(pass<1.4){
    const x=width*(.42-.57*pass),y=top+height*(.03+.27*pass)
    const g=ctx.createLinearGradient(x,y,x+width*.15,y-height*.071)
    g.addColorStop(0,'#fff5fd')
    g.addColorStop(1,'transparent')
    ctx.globalAlpha=sin(PI*pass/1.4)
    ctx.strokeStyle=g
    ctx.lineWidth=.75
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+width*.15,y-height*.071)
    ctx.stroke()
    flare(x,y,6,rose)
    ctx.globalAlpha=1
  }
}
function comet(u){
  const r=Math.min(240,width*.4)*sin(u*PI)
  return [r*sin(2.3*tau*u),248-58*u+r*.48*cos(2.3*tau*u)]
}
function flight(t){
  if(t<3||t>6.85)return
  const u=(t-3)/3
  for(let i=0;i<1100;i++){
    const age=.26*random(),p=u-age
    if(p<0||p>1)continue
    const [x,y]=comet(p)
    const w=i%4?age*70:1
    ctx.globalAlpha=1-age/.26
    ctx.fillStyle=i%3?rose:gold
    ctx.fillRect(x+w*noise(),y+w*noise(),1,1)
  }
  ctx.globalAlpha=1
  const [x,y]=comet(Math.min(1,u))
  const flash=ease(t,5.83,.25)
  const r=1-ease(t,6.1,.68)
  glow(x,y,48+flash*200,48+flash*140,rose,.85*r)
  flare(x,y,(30+flash*120)*r,gold)
}
function floorVisibility(){
  return 1-ease(Math.abs(pitch),.08,.33)
}
function ground(t,layer){
  const k=ease(t,7,5)*floorVisibility()
  if(!k)return
  ctx.save()
  ctx.translate(0,projectY(427)-427)
  ctx.globalAlpha=.28*k
  // Mirror the lower branches in narrow, phase-shifted strips.
  const ratio=layer.height/480
  for(let j=0;j<80;j+=2){
    ctx.globalAlpha=k*.52*(1-j/80)**1.6
    ctx.drawImage(layer,0,(424-4*j)*ratio,layer.width,8*ratio,
      -320+sin(j*2+t*2)*j*.16,429+j,640,2)
  }
  ctx.globalAlpha=1
  glow(0,427,260,32,rose,.26*k)
  glow(0,427,82,12,gold,.72*k)
  for(let i=0;i<4;i++){
    const r=35+((t*9+54*i)%216)
    ctx.beginPath()
    ctx.ellipse(0,427,r,r*.136,0,0,tau)
    ctx.strokeStyle=i%2?rose:gold
    ctx.lineWidth=.55
    ctx.globalAlpha=k*.48*sin(PI*(r-35)/216)
    ctx.stroke()
  }
  ctx.fillStyle=gold
  for(const [u,y,s,a] of flakes){
    const r=26+u*234
    ctx.globalAlpha=k*y*.78
    ctx.fillRect(r*cos(a+t*.06),427+.14*r*sin(a+t*.06)+6*s,.8,.65)
  }
  ctx.restore()
}
function scene(t,dt,angle,spread){
  if(t<6)return
  const layer=cloud(t,angle,spread,dt,Math.min(1,width/650),pitch,magnification)
  ground(t,layer)
  ctx.save()
  ctx.globalAlpha=ease(t,6,.38)
  ctx.drawImage(layer,-320,0,640,480)
  // Two bloom radii on a small buffer keep the sharp cores visible.
  blur.clearRect(0,0,400,300)
  blur.filter='blur(1.2px)'
  blur.drawImage(layer,0,0,400,300)
  ctx.drawImage(bloom,-320,0,640,480)
  blur.clearRect(0,0,400,300)
  blur.filter='blur(5px)'
  blur.drawImage(layer,0,0,400,300)
  ctx.globalAlpha*=.9
  ctx.drawImage(bloom,-320,0,640,480)
  ctx.restore()
  if(t<10)return
  for(let i=0;i<150;i++){
    const [u,b,s,a]=flakes[i]
    const y=85+u*310
    const r=(9+132*u)*(.7+.25*s)
    const shine=Math.max(0,sin(t*2.7+a*11))**8
    if(shine<.08||t<10+(1-u)*3)continue
    const x=r*cos(angle+a)
    const z=r*sin(angle+a)
    ctx.save()
    ctx.globalAlpha=(1-spread)*shine
    const depth=z*cos(pitch)+(240-y)*sin(pitch)
    flare(x*1530/(1530-depth),projectY(y,z),5+b*6,i%3?rose:gold)
    ctx.restore()
  }
}
function heartPoint(a){
  return [16*sin(a)**3,-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a)]
}
const gems=Array.from({length:1200},()=>[...heartPoint(random()*tau),random(),random()])
function heart(t,spread){
  if(t<=16)return
  const k=ease(t,16,1.24)*(1-spread)
  if(k<=0)return
  const beat=(t-16)%1.42
  const pulse=1+.14*Math.exp(-beat*6)+.08*Math.exp(-Math.abs(beat-.32)*13)
  ctx.save()
  ctx.translate(0,projectY(48))
  ctx.scale(pulse*k,pulse*k)
  glow(0,0,49,46,'#ff328d',.47)
  glow(0,0,94,2,rose,.57)
  for(let i=0;i<18;i++){
    const [x,y]=heartPoint(i*tau/18)
    const [x2,y2]=heartPoint((i+1)*tau/18)
    ctx.beginPath()
    ctx.moveTo(0,2)
    ctx.lineTo(1.3*x,1.3*y)
    ctx.lineTo(1.3*x2,1.3*y2)
    ctx.fillStyle=i%3?'#ff5096':'#ffb5d8'
    ctx.globalAlpha=.15+.12*sin(t*3+i*2)
    ctx.fill()
  }
  for(const [x,y,u,v] of gems){
    const r=u>.34?1.27+.16*v:1.3*Math.sqrt(v)
    ctx.globalAlpha=.55+.4*sin(u*46+t*3)
    ctx.fillStyle=v>.8?gold:rose
    ctx.fillRect(x*r,y*r,.95,.95)
  }
  ctx.globalAlpha=1
  flare(-12,-13,8,rose)
  flare(1,21,6,gold)
  ctx.restore()
  const wave=(t-17.25)%4.26
  if(wave>0&&wave<1.5){
    ctx.save()
    ctx.globalAlpha=.5*(1-wave/1.5)*k
    ctx.strokeStyle=rose
    ctx.lineWidth=.7
    ctx.beginPath()
    ctx.arc(0,48,26+wave*102,0,tau)
    ctx.stroke()
    ctx.restore()
  }
}
const bursts=[]
function fire(x,y,kind='sky'){
  const heart=kind==='heart'
  const speed=kind==='spark'?50:Math.min(width*.26,126)
  const stars=Array.from({length:heart?240:100},(_,i)=>{
    const a=random()*tau,r=speed*(.48+.55*random())
    const [dx,dy]=heart?heartPoint(a):[cos(a),sin(a)]
    const v=heart?Math.min(width*.022,9)*(.92+.12*random()):r
    return {vx:dx*v,vy:dy*v,color:i%3?rose:gold}
  })
  bursts.push({x,y,stars,age:0,heart})
  if(bursts.length>10)bursts.shift()
}
function fireworks(dt){
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i]
    b.age+=dt
    const a=b.age
    if(a>=1.9){bursts.splice(i,1);continue}
    const f=1-Math.exp(-3*a),tail=1-Math.exp(-3*Math.max(0,a-.1))
    const drop=b.heart?6:19
    glow(b.x,b.y,60,60,rose,Math.max(0,1-3*a))
    for(const p of b.stars){
      ctx.globalAlpha=(1-a/1.9)**1.4
      const x=b.x+p.vx*f,y=b.y+p.vy*f+a*a*drop
      ctx.strokeStyle=ctx.fillStyle=p.color
      ctx.lineWidth=.6
      ctx.beginPath()
      ctx.moveTo(b.x+p.vx*tail,b.y+p.vy*tail+drop*(a-.1)**2)
      ctx.lineTo(x,y)
      ctx.stroke()
      ctx.fillRect(x,y,1.5,1.5)
    }
  }
  ctx.globalAlpha=1
}
const script=[
  [0,'// Christmas Eve'],[.6,'const tree = new Pine();'],[1.7,''],
  [2.15,'const light = gift.open();'],[3.3,'await light.spiral();'],
  [5.75,'const dust = light.scatter();'],[7.4,'await dust.orbit();'],[8.4,''],
  [9,'tree.formFrom(dust);'],[11,''],[12.8,'await dust.trace(ribbons);'],
  [15.9,'tree.tip = heart(dust);'],[17.5,'sky.sparkle();']
]
const aside=document.querySelector('aside')
const list=document.querySelector('ol')
const note=document.querySelector('#note')
const skip=document.querySelector('#skip')
let lastCode
function type(t){
  note.style.opacity=ease(t,13.6,.9)*(1-ease(t,18.6,1.35))
  const opacity=1-ease(t,portrait?7.7:18.4,1.4)
  aside.style.opacity=opacity
  skip.hidden=t>=20
  if(!opacity)return
  const lines=script.filter(([start])=>start<=t).map(([start,line])=>line.slice(0,Math.ceil((t-start)*22)))
  const code=lines.join('\n')
  if(lastCode!==code){
    list.innerHTML=lines.map(line=>'<li>'+line.replace(/const|await|new/g,'<i>$&</i>').replace(/Pine|open|orbit|formFrom|heart/g,'<b>$&</b>')+'</li>').join('')
    lastCode=code
  }
}
let t=0,prev=0,zoom=1,rotation=0,spread=0,holding=false,frame
let pitch=0,magnification=1,panX=0,panY=0
const reset=document.querySelector('#reset')
function projectY(y,z=0){
  const depth=z*cos(pitch)+(240-y)*sin(pitch)
  return 240+((y-240)*cos(pitch)+z*sin(pitch))*1530/(1530-depth)
}
function resetView(){
  pitch=rotation=panX=panY=0
  magnification=1
  reset.hidden=true
  wake()
}
reset.onclick=resetView
function baseZoom(){return portrait?1.105:1.07}
function draw(now){
  frame=null
  const dt=Math.max(0,(now-prev)/1000)
  prev=now
  const old=t
  if(!reduced.matches||t<20)t+=dt
  zoom=1+.09*ease(t,7,6)*(1-ease(t,18,2))
  if(portrait)zoom-=.17*ease(t,12,1.7)*(1-ease(t,18.6,1.35))
  zoom=mix(zoom,baseZoom()*magnification,ease(t,18,2))
  spread+=((holding?1:0)-spread)*(1-Math.exp(-dt*5))
  if(spread<.0001&&!holding)spread=0
  background(t)
  ctx.save()
  ctx.translate(panX,240+panY)
  ctx.scale(zoom,zoom)
  ctx.translate(0,-240)
  flight(t)
  scene(t,dt,rotation+.23*t,spread)
  gift(t)
  heart(t,spread)
  for(const [when,side,y] of [[18,-1,136],[18.6,1,337],[19.3,1,70],[19.7,-1,204]]){
    if(old<when&&t>=when)fire(side*Math.min(260,width*.34),y)
  }
  fireworks(dt)
  ctx.restore()
  type(t)
  if(!reduced.matches||t<20||bursts.length||Math.abs(spread-Number(holding))>.001)wake()
}
function wake(){
  if(frame==null)frame=requestAnimationFrame(draw)
}
function play(offset){
  t=offset
  prev=performance.now()
  spread=0
  resetView()
  bursts.length=0
  wake()
}
skip.onclick=()=>play(21)
document.querySelector('#replay').onclick=()=>play(0)
addEventListener('resize',()=>{resize();resetView()})
document.addEventListener('visibilitychange',()=>{prev=performance.now()})
reduced.onchange=()=>play(21)
let immersive=false,hintTimer
const hint=document.querySelector('#hint')
function toggleUI(){
  immersive=document.body.classList.toggle('immersive')
  hint.textContent=immersive?'轻触画面或按 Esc 恢复':''
  clearTimeout(hintTimer)
  hintTimer=setTimeout(()=>hint.textContent='',1800)
}
document.querySelector('#hide').onclick=toggleUI
addEventListener('keydown',e=>{if(e.key==='Escape'&&immersive)toggleUI()})
const pointers=new Map()
let drag=null,holdTimer,lastTap=null,tapTimer,pinch=null
const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v))
function screenPoint(e){
  return {x:(e.clientX/innerWidth-.5)*width,y:(e.clientY/innerHeight-.5)*height}
}
function pinchState(){
  const [a,b]=pointers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
// Preserve the scene point under the cursor or the midpoint between fingers.
function zoomAt(factor,from,to=from){
  const before=magnification
  magnification=Math.max(.65,Math.min(3.5,before*factor))
  const ratio=magnification/before
  const limit=Math.max(0,magnification-1)*baseZoom()
  panX=clamp(to.x-(from.x-panX)*ratio,158*limit)
  panY=clamp(to.y-(from.y-panY)*ratio,214*limit)
  zoom=baseZoom()*magnification
  reset.hidden=false
  wake()
}
canvas.addEventListener('wheel',e=>{
  if(t<20)return
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
  zoomAt(Math.exp(-clamp(delta,180)*.0016),screenPoint(e))
},{passive:false})
canvas.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  const point=screenPoint(e)
  pointers.set(e.pointerId,point)
  if(pointers.size===2){
    clearTimeout(holdTimer)
    clearTimeout(tapTimer)
    holding=false
    drag=null
    pinch=pinchState()
    wake()
    return
  }
  const x=(point.x-panX)/zoom
  const y=240+(point.y-panY)/zoom
  const tree=y>projectY(66)&&y<projectY(426)&&Math.abs(x)<22+.36*(y-66)
  drag={id:e.pointerId,x,y,tree,sx:e.clientX,sy:e.clientY,angle:rotation,pitch}
  if(tree&&t>=9)holdTimer=setTimeout(()=>{holding=true;prev=performance.now();wake()},420)
}
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,screenPoint(e))
  if(pinch){
    const next=pinchState()
    if(t>=20)zoomAt(next.distance/pinch.distance,pinch,next)
    pinch=next
    return
  }
  if(!drag||drag.id!==e.pointerId||holding)return
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy
  if(Math.hypot(dx,dy)>6)drag.moved=true
  if(drag.moved){
    clearTimeout(holdTimer)
    rotation=drag.angle+dx*.012
    if(t>=20){
      pitch=clamp(drag.pitch+dy*.005,.62)
      reset.hidden=false
    }
    wake()
  }
}
function release(e){
  if(!pointers.delete(e.pointerId))return
  pinch=null
  if(!drag||drag.id!==e.pointerId)return
  clearTimeout(holdTimer)
  const {x,y,tree,moved}=drag
  if(e.type==='pointerup'&&!holding&&!moved){
    if(immersive&&tree&&magnification>1.5)toggleUI()
    else if(t>=16&&Math.hypot(x,y-projectY(48))<33)fire(0,projectY(145),'heart')
    else if(tree&&t>=9)fire(x,y,'spark')
    else if(lastTap&&performance.now()-lastTap.time<320&&Math.hypot(lastTap.x-x,lastTap.y-y)<35){
      clearTimeout(tapTimer)
      lastTap=null
      fire(x,y)
    }else{
      lastTap={x,y,time:performance.now()}
      if(immersive)tapTimer=setTimeout(()=>{if(immersive)toggleUI()},340)
    }
  }
  holding=false
  drag=null
  if(reduced.matches)prev=performance.now()
  wake()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
play(reduced.matches?21:0)
