// Scene coordinates use a 480-unit landscape frame, with the tree on x = 0.
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d', {alpha:false})
const layer = document.createElement('canvas')
const ink = layer.getContext('2d')
const {sin,cos,pow,random,PI} = Math
const tau = 2*PI
const noise = () => random()+random()+random()-1.5
const mix = (a,b,t) => a+(b-a)*t
function ease(t,start,duration) {
  const u = Math.min(1,Math.max(0,(t-start)/duration))
  return u*u*(3-2*u)
}
let scale,width,height,pixels,portrait
function resize(){
  portrait = matchMedia('(max-aspect-ratio:6/5)').matches
  const dpr = Math.min(devicePixelRatio,2,2160/innerWidth)
  canvas.width = innerWidth*dpr
  canvas.height = innerHeight*dpr
  scale = Math.min(canvas.height/(portrait?740:480),canvas.width/(portrait?355:760))
  width = canvas.width/scale
  height = canvas.height/scale
  layer.width = Math.round(720*Math.min(1.85,Math.max(1.25,scale)))
  layer.height = Math.round(layer.width*2/3)
  pixels = ink.createImageData(layer.width,layer.height)
  ctx.setTransform(scale,0,0,scale,canvas.width/2,portrait?0:(height-480)*scale/2)
}
resize()
addEventListener('resize',resize)

// Accumulate thousands of lights in a single pixel buffer before adding bloom.
function point(x,y,power,green,blue){
  const u = Math.floor((x+360)*layer.width/720)
  const v = Math.floor(y*layer.height/480)
  if(u<0 || u>=layer.width || v<0 || v>=layer.height)return
  const i = (v*layer.width+u)*4
  const data = pixels.data
  data[i]+=power
  data[i+1]+=power*green
  data[i+2]+=power*blue
  data[i+3]=255
}
function glow(x,y,w,h,color,alpha){
  if(alpha<=0)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w,h)
  ctx.globalAlpha = Math.min(1,alpha)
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
const dust = Array.from({length:82000},()=>{
  const u = random()<.085 ? .952+.048*random() : pow(random(),.66)
  const a = random()*tau
  // Branches flare out and droop at the tips of each successive tier.
  const tier = pow(u,.86)*8
  const f = tier%1
  const tip = Math.min(1,f*1.4)**2
  const r = (9+137*u)*(.72+.28*tip+noise()*.09)*(random()<.17?random():1)
  const y = 77+u*309+tip*10+noise()*9
  const s = random()
  const angle=a+.42*sin(9*u)
  const phase=random()*tau
  const reach=r+cos(11*angle+u*12)*3*u
  return {a,r,y,u,s,x:reach*cos(angle),z:reach*sin(angle),c:cos(phase),d:sin(phase),
    brightness:pow(random(),4),tint:random(),weight:.62+tip*.9+u*.72}
})
const ribbon = Array.from({length:16500},()=>[random(),noise(),noise(),random()])
const heart = Array.from({length:2400},()=>{
  const a=random()*tau
  const r=random()<.7?1+noise()*.1:Math.sqrt(random())
  return [21*r*pow(sin(a),3),52-r*1.18*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),random()]
})
function comet(u){
  const angle= u*tau*2.65
  const radius=(portrait?177:320)*sin(PI*pow(u,.65))*(1-u*.8)
  return [radius*cos(angle),295-201*u+radius*.41*sin(angle)]
}
function particles(t){
  if(t<.7)return
  pixels.data.fill(0)
  const scatter=ease(t,2.65,.8), gather=ease(t,3.75,1.9), lit=ease(t,5.45,1.5)
  const density=layer.width/1440
  const spin=.32*t
  const front=ease(t,7.7,3.35)
  const pulse=ease(t,10.8,.68)*(1+.055*sin(t*4))
  const stars=[]
  const ct=cos(spin),st=sin(spin),cs=cos(t*3),sn=sin(t*3)
  if(t<3.6 && t>.7){
    const head=(t-.7)/2.5
    for(let i=0;i<3200;i++){
      const age=random()*.24
      const u=head-age
      if(u<0 || u>1)continue
      const [x,y]=comet(u)
      const spread=i%3?age*102:age*4
      point(x+noise()*spread,y+noise()*spread,220*(1-age*4),.52,.78)
    }
    const [x,y]=comet(Math.min(head,1))
    glow(x,y,46,46,rose,1-ease(t,3,.5))
    glow(x,y,24,24,rose,1-ease(t,3,.5))
  }
  if(scatter>0)for(const p of dust){
    const {a,r,y,s,brightness,tint}=p
    const depth=p.x*st+p.z*ct
    const z=depth/r
    let x=p.x*ct-p.z*st
    let py=y+depth*.15
    if(gather<1){
      const radius=((portrait?165:340)*Math.sqrt(s)+noise()*4)*scatter
      const theta=a+2.2*t-5*s
      const lift=ease(t,3.6+.52*s,1.5)
      x=mix(radius*cos(theta),x,lift)
      py=mix(327+radius*.22*sin(theta)+18*sin(theta*3+s*10)+noise()*18,py,lift)
    }
    const twinkle=sn*p.c+cs*p.d
    const intensity=(37+brightness*150)*(1+.45*twinkle)*(.75+.31*z)
    const light=scatter*density*(2.7-gather*2.53+lit*p.weight*.88)
    point(x,py,intensity*light,.46+.57*tint*lit,.67+.38*tint)
    if(lit && brightness>.964 && twinkle>.45 && z>-.6)stars.push([x,py,(twinkle-.45)*lit*1.8])
  }
  if(front)for(const [u,j,k,s] of ribbon){
    if(u>front)continue
    const angle=2.95-tau*4.45*u+.21*(t-12)
    const radius=124*pow(1-u,.87)+3+j*6
    const z=sin(angle)
    point(radius*cos(angle),388-309*u+radius*z*.15+k*6,
      (95+140*s)*density*(z>0?1.35:.05),.34,.62)
  }
  if(pulse)for(const [x,y,s] of heart){
    point(x*pulse,52+(y-52)*pulse,(65+95*sin(t*3+s*tau)**2)*density,.42,.7)
  }
  ink.putImageData(pixels,0,0)
  ctx.drawImage(layer,-360,0,720,480)
  ctx.filter='blur('+Math.max(1,scale*1.6)+'px)'
  ctx.drawImage(layer,-360,0,720,480)
  ctx.filter='blur('+Math.max(2,scale*5)+'px)'
  ctx.drawImage(layer,-360,0,720,480)
  ctx.filter='none'
  for(const [x,y,v] of stars){
    glow(x,y,4,4,'#ffdbed',v)
    if(v>.88){
      glow(x,y,7,.65,'#ffdcea',v)
      glow(x,y,.65,7,'#ffdcea',v)
    }
  }
}
function gift(t){
  const open=ease(t,.3,.55)-ease(t,2.3,.55)
  const settle=ease(t,.7,1.75)
  const flash=ease(t,.23,.38)*(1-ease(t,.64,.9))
  ctx.save()
  ctx.translate(0,mix(310,442,settle))
  const size=mix(1,.4,settle)
  ctx.scale(size,size)
  ctx.globalCompositeOperation='source-over'
  ctx.globalAlpha=1-.8*settle+.8*ease(t,5.8,1.4)
  for(const side of [-1,1]){
    ctx.save()
    ctx.transform(side,-.2,0,1,0,0)
    ctx.fillStyle=side>0?'#a996a5':'#e0ccd3'
    ctx.fillRect(0,-12,30,29)
    ctx.fillStyle='#ce7899'
    ctx.fillRect(12,-12,6,29)
    ctx.restore()
  }
  ctx.translate(0,-14-15*open)
  ctx.strokeStyle='#ffbfd8'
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
    ctx.fillStyle='#e69cb4'
    ctx.fillRect(12,-8,7,11)
    ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  glow(0,5,105,100,rose,flash)
  glow(0,5,180,7,rose,flash)
  ctx.restore()
}
function background(t){
  const snow=ease(t,5.6,4)
  ctx.fillStyle='#fff3ff'
  for(const [x,y,s,a] of flakes){
    ctx.globalAlpha=(.08+snow*.8)*s*(.72+.28*sin(t*2+a))
    const px=(x-.5)*width+6*sin(a+t)
    const py=(y*height+t*(4+s*14))%height-(portrait?0:(height-480)/2)
    ctx.fillRect(px,py,.32+s*s,.32+s*s)
  }
  ctx.globalAlpha=1
  if(snow){
    glow(0,435,230,24,rose,snow*.47)
    glow(0,435,80,15,'#ffe7dc',snow)
    ctx.fillStyle='#ffb7d8'
    for(const [x,y,s,a] of flakes){
      const r=x*430
      ctx.globalAlpha=snow*y*.6
      ctx.fillRect(r*cos(a+t*.05),435+.13*r*sin(a+t*.05)+7*s,1,1)
    }
    ctx.globalAlpha=1
  }
}
const script=[
  [0,'// Christmas Eve'],[.1,'const tree = new Pine();'],[.32,''],
  [.36,'const light = gift.open();'],[1.1,'await light.spiral();'],
  [2.6,'const dust = light.scatter();'],[3.65,'await dust.gather();'],[4.5,''],
  [4.75,'tree.formFrom(dust);'],[7,''],[7.7,'await dust.trace(ribbon);'],
  [10.6,'tree.tip = heart(dust);'],[11.55,'write("Merry Christmas");']
]
const list=document.querySelector('ol')
const message=document.querySelectorAll('main > *')
const skip=document.querySelector('#skip')
let lastCode
function type(t){
  const lines=script.filter(([start])=>start<=t).map(([start,line])=>line.slice(0,Math.ceil((t-start)*36)))
  const code=lines.join('\n')
  if(lastCode!==code){
    list.innerHTML=lines.map(line=>'<li>'+line.replace(/const|await|new/g,'<i>$&</i>').replace(/Pine|open|gather|formFrom|heart/g,'<b>$&</b>')+'</li>').join('')
    lastCode=code
  }
  document.body.classList.toggle('formed',t>5)
  skip.hidden=t>=15
  message.forEach((el,i)=>{
    const amount=ease(t,[11.6,12.7,13.1][i],i===2?1.9:.9)
    el.style.opacity=Math.min(1,amount*4)
    el.style.clipPath=i===2?'inset(0 -10% '+(100-amount*100)+'% -10%)':'inset(-20% '+(100-amount*112)+'% -20% -10%)'
  })
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let start,frame
function draw(now){
  const t=Math.max(0,(now-start)/1000)
  ctx.globalCompositeOperation='source-over'
  ctx.fillStyle='#06050b'
  ctx.fillRect(-width,-height,width*2,height*3)
  ctx.globalCompositeOperation='lighter'
  background(t)
  particles(t)
  gift(t)
  type(t)
  if(!reduced.matches || t<15) frame=requestAnimationFrame(draw)
}
function play(offset){
  cancelAnimationFrame(frame)
  start=performance.now()-offset*1000
  draw(performance.now())
}
skip.onclick=()=>play(16)
document.querySelector('#replay').onclick=()=>play(0)
addEventListener('resize',()=>{if(reduced.matches)play(16)})
play(reduced.matches?16:0)
