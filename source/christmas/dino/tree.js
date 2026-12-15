const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const sprite = new Image()
sprite.src = 'naiwa.webp'
const {cos,sin,PI,random,hypot} = Math
const tau = PI*2
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let w,h,cx,cy,scale,angle=0,time=0,mode=0,paused=reduced
let drag=null,selected=null
function resize(){
  const dpr=Math.min(2,devicePixelRatio)
  w=canvas.clientWidth
  h=canvas.clientHeight
  canvas.width=w*dpr
  canvas.height=h*dpr
  ctx.setTransform(dpr,0,0,dpr,0,0)
  const top=h<520?0:45
  const bottom=h<520?55:106
  cx=w/2
  cy=(h+top-bottom)/2
  scale=Math.min(w/580,(h-top-bottom)/625)
}
resize()
addEventListener('resize',resize)
const colors=['#ffe5a6','#9deacc','#ffb3bc','#b3dfff','#fff9e1']
const snow=Array.from({length:620},()=>[random(),random(),random(),tau*random()])
const sparks=[]
const frogs=[]
const rows=[2,4,5,6,7,8,10]
rows.forEach((count,row)=>{
  for(let j=0;j<count;j++)frogs.push({
    row,a:tau*j/count+row*1.32,x:0,y:0,z:0,dx:0,dy:0,vx:0,vy:0,
    phase:random()*tau,tilt:0
  })
})
function glow(x,y,r,color,alpha=1,ratio=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,ratio)
  const g=ctx.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'transparent')
  ctx.globalAlpha*=alpha
  ctx.fillStyle=g
  ctx.fillRect(-r,-r,2*r,2*r)
  ctx.restore()
}
function star(x,y,r,color){
  ctx.beginPath()
  for(let i=0;i<10;i++){
    const a=i*PI/5-PI/2
    const l=i%2?r*.48:r
    ctx.lineTo(x+l*cos(a),y+l*sin(a))
  }
  ctx.closePath()
  ctx.fillStyle=color
  ctx.fill()
}
// Equal distances along the outline keep the two cusps from bunching up.
function heartShape(){
  const path=[]
  let length=0
  for(let i=0;i<=720;i++){
    const a=tau*i/720
    const x=228*sin(a)**3
    const y=-12*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))
    if(i)length+=hypot(x-path[i-1].x,y-path[i-1].y)
    path.push({x,y,length})
  }
  return frogs.map((_,i)=>path.find(p=>p.length>=length*(i/frogs.length)))
}
const heart=heartShape()
function target(i){
  const d=frogs[i]
  const u=i/frogs.length
  const a=u*tau
  const turn=angle+d.a
  const r=32+32*d.row
  switch(mode){
    case 1: return [heart[i].x,heart[i].y,50*sin(2*a+angle)]
    case 2: {
      const b=a+angle
      const tilt=.45*sin(angle)
      return [245*cos(b),245*cos(b)*tilt+64*sin(b),230*sin(b)]
    }
    case 3: return [245*Math.sqrt(u)*cos(i*2.4+angle*.3),230*Math.sqrt(u)*sin(i*2.4+angle*.3),100*sin(d.phase+time)]
    default:return [r*cos(turn),-180+d.row*65+r*.19*sin(turn),r*sin(turn)]
  }
}
function burst(x,y){
  for(let i=0;i<26;i++){
    const a=random()*tau,s=50+random()*200
    sparks.push({x,y,vx:s*cos(a),vy:s*sin(a),life:1,color:colors[i%5]})
  }
}
function decorate(){
  glow(0,255,315,'#ffcf71',.25,.18)
  for(let i=0;i<3;i++){
    ctx.beginPath()
    ctx.ellipse(0,255,100+i*95,20+i*16,0,0,tau)
    ctx.strokeStyle='#ffe6a644'
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(0,-258)
  glow(0,0,85,'#ffcb58',.72)
  glow(0,0,126,'#fffde7',.85,.039)
  ctx.rotate(.13*sin(time*2))
  star(0,0,34,'#ffcd50')
  star(0,0,29,'#fffae0')
  ctx.restore()
  if(mode===1 || mode===2){
    for(let i=0;i<frogs.length;i++){
      const a=frogs[i],b=frogs[(i+1)%frogs.length]
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2
      star(x,y-21,4+sin(time*3+i),colors[i%5])
    }
  }
  if(mode!==0)return
  glow(0,10,20,'#ffe6a9',.42,12)
  for(let strand=0;strand<2;strand++){
    ctx.beginPath()
    for(let j=0;j<=680;j++){
      const u=j/680,r=242*u
      const a=u*tau*7.2+angle+strand*.22
      const x=r*cos(a),y=-230+462*u+r*.19*sin(a)+strand*5
      ctx.lineTo(x,y)
      if(j%5===0){
        const size=1.8+u*2.7+sin(j+time*3)
        ctx.fillStyle=colors[(j/5+strand)%5]
        ctx.fillRect(x-size/2,y-size/2,size,size)
      }
    }
    ctx.strokeStyle=strand?'#fff4c755':'#ffedaebb'
    ctx.lineWidth=strand?.8:1.6
    ctx.stroke()
  }
  for(let j=1;j<=98;j++){
    const u=j/98,r=244*u
    const a=u*tau*7.2+angle
    const x=r*cos(a),y=-224+462*u+r*.19*sin(a)
    const size=3+u*3
    const color=colors[j%5]
    glow(x,y,size*2.7,color,.52)
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,size,0,tau)
    ctx.fill()
    ctx.fillStyle='white'
    ctx.fillRect(x-2,y-2,2,2)
  }
}
function update(d,i,dt){
  const [x,y,z]=target(i)
  const follow=reduced?1:1-Math.exp(-dt*8)
  d.x+=(x-d.x)*follow
  d.y+=(y-d.y)*follow
  d.z+=(z-d.z)*follow
  d.size=(mode===0?56+d.row*2.6:55)*(1+d.z*.001)
  const bob=4*sin(time*2+d.phase)
  if(selected===d){
    d.dx=drag.x-d.x
    d.dy=drag.y-d.y-bob
    d.tilt=Math.max(-.45,Math.min(.45,d.dx*.004))
  }else{
    // Substeps keep the spring stable even when frames arrive late.
    for(let left=dt;left>0;left-=.008){
      const step=Math.min(left,.008)
      d.vx+=(-185*d.dx-11*d.vx)*step
      d.vy+=(-185*d.dy-11*d.vy)*step
      d.dx+=d.vx*step
      d.dy+=d.vy*step
    }
    d.tilt*=Math.exp(-dt*6)
  }
  d.px=d.x+d.dx
  d.py=d.y+d.dy+bob
}
let order=[]
let last=performance.now()
function draw(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(!paused && !drag) angle+=dt*.34
  if(!reduced)time+=dt
  ctx.clearRect(0,0,w,h)
  for(const [x,y,k,a] of snow){
    ctx.globalAlpha=(.34+.24*cos(a+time))*k+.1
    ctx.fillStyle='#fffaf1'
    const size=1+k*k*2
    ctx.fillRect(w*x+sin(time+a)*7,(h*y+time*(5+15*k))%h,size,size)
  }
  ctx.globalAlpha=1
  ctx.save()
  ctx.translate(cx,cy)
  ctx.scale(scale,scale)
  decorate()
  frogs.forEach((d,i)=>update(d,i,dt))
  order=[...frogs].sort((a,b)=>a.z-b.z)
  if(selected)order.push(...order.splice(order.indexOf(selected),1))
  for(const d of order){
    const held=d===selected
    const size=d.size*(held?1.45:1)
    ctx.save()
    ctx.translate(d.px,d.py)
    ctx.rotate(d.tilt+.078*sin(time*2+d.phase))
    ctx.globalAlpha=held?1:Math.min(1,.95+d.z*.00135)
    glow(0,0,size*.9,'#ffcb54',held?.95:.42)
    const width=size*sprite.naturalWidth/sprite.naturalHeight
    ctx.drawImage(sprite,-width/2,-size/2,width,size)
    ctx.restore()
  }
  for(let i=sparks.length-1;i>=0;i--){
    const s=sparks[i]
    s.x+=s.vx*dt
    s.y+=s.vy*dt
    s.vy+=215*dt
    s.life-=dt*1.45
    if(s.life<=0)sparks.splice(i,1)
    else star(s.x,s.y,6*s.life,s.color)
  }
  ctx.restore()
  requestAnimationFrame(draw)
}
const buttons=document.querySelectorAll('nav button')
buttons.forEach((b,i)=>b.onclick=()=>{
  mode=i
  buttons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
  if(!reduced)burst(0,-255)
})
const pause=document.querySelector('#pause')
function pauseLabel(){pause.textContent=paused?'▶　继续旋转':'Ⅱ　暂停旋转'}
pauseLabel()
pause.onclick=()=>{paused=!paused;pauseLabel()}
function position(e){return [(e.clientX-cx)/scale,(e.clientY-cy)/scale]}
function hit(x,y){
  return order.findLast(d=>Math.abs(x-d.px)<Math.max(d.size*.26,16/scale) &&
    Math.abs(y-d.py)<Math.max(d.size*.5,16/scale))
}
canvas.onpointerdown=e=>{
  if(drag)return
  canvas.setPointerCapture(e.pointerId)
  const [x,y]=position(e)
  selected=hit(x,y)
  drag={id:e.pointerId,x,y,startX:x,startY:y}
  if(selected)selected.vx=selected.vy=0
  canvas.style.cursor='grabbing'
}
canvas.onpointermove=e=>{
  const [x,y]=position(e)
  if(!drag){canvas.style.cursor=hit(x,y)?'grab':'ew-resize';return}
  if(e.pointerId!==drag.id)return
  if(!selected)angle+=(x-drag.x)*.01
  drag.x=x
  drag.y=y
}
function release(e){
  if(!drag || e.pointerId!==drag.id)return
  if(selected){
    if(hypot(drag.x-drag.startX,drag.y-drag.startY)<10)selected.vy=-950
    if(!reduced)burst(drag.x,drag.y)
  }
  drag=selected=null
  canvas.style.cursor='grab'
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
sprite.decode().then(()=>{
  frogs.forEach((d,i)=>{[d.x,d.y,d.z]=target(i)})
  requestAnimationFrame(draw)
})
