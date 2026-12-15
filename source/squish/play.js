const $ = s => document.querySelector(s)
const T = THREE, scene = new T.Scene(), camera = new T.OrthographicCamera(-2,2,2,-2,.1,30)
camera.position.z = 10
const renderer = new T.WebGLRenderer({alpha:true,antialias:true})
renderer.outputColorSpace = T.SRGBColorSpace
const canvas = renderer.domElement
$('main').append(canvas)
let scale
function resize(){
  scale = Math.min(innerWidth*.316,innerHeight*.265)
  const w = innerWidth/scale, h = innerHeight/scale
  Object.assign(camera,{left:-w/2,right:w/2,top:h*.46,bottom:-h*.54})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight)
}
onresize = resize
resize()
scene.add(new T.HemisphereLight(0xfff9ef,0xffdbaf,2.25))
function light(x,y,z,power){
  const lamp = new T.DirectionalLight(0xfff8e5,power)
  lamp.position.set(x,y,z)
  scene.add(lamp)
}
light(-4,6,4,1.45)
light(3,4,-3,1.85)
const parts = [], grips = new Map()
let mode = 2, audio, enabled = true
const face = document.createElement('canvas')
face.width = face.height = 1024
const c = face.getContext('2d'), skin = new T.CanvasTexture(face)
skin.colorSpace = T.SRGBColorSpace
let gazeX=0,gazeY=0
const color=c.createLinearGradient(0,0,0,1024)
color.addColorStop(0,'#ffdf37')
color.addColorStop(.55,'#ffc60b')
color.addColorStop(1,'#ffb10b')
c.fillStyle=color;c.fillRect(0,0,1024,1024)
c.fillStyle='#ffdf9e'
c.beginPath();c.ellipse(512,805,308,165,0,0,2*Math.PI);c.fill()
c.lineCap='round';c.lineWidth=10;c.strokeStyle='#db730f'
c.beginPath();c.moveTo(457,490);c.bezierCurveTo(478,519,546,519,567,490);c.stroke()

// Eyeballs follow areas of skin rather than individual stretched pixels.
const eyes=[]
function makeEye(side){
  const socket=new T.Group(), globe=new T.Group()
  const white=new T.Mesh(new T.SphereGeometry(1,48,32),
    new T.MeshStandardMaterial({color:0xffefd5,roughness:.42}))
  const cap=new T.SphereGeometry(1.007,56,20,0,2*Math.PI,0,1.0)
  cap.rotateX(Math.PI/2)
  const attr=cap.attributes.position
  const colors=[]
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),r=Math.hypot(x,y)
    const tint=new T.Color(0x301f1b).lerp(new T.Color(0x966141),
      smooth(.57,.68,r)*(.55-.45*y)*(1-smooth(.67,.85,r)))
    colors.push(tint.r,tint.g,tint.b)
  }
  cap.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const pupil=new T.Mesh(cap,new T.MeshStandardMaterial({vertexColors:true,roughness:.36}))
  const glint=new T.Mesh(new T.SphereGeometry(.112,16,12),new T.MeshBasicMaterial({color:0xfffcf5}))
  glint.position.set(-.31,.37,.884)
  globe.add(white,pupil,glint)
  socket.add(globe)
  scene.add(socket)
  const indices=[]
  const base=parts[0].original
  for(let i=0;i<base.length;i+=3){
    if(base[i+2]>.6 && (base[i]-side*.38)**2+(base[i+1]-.25)**2<.115**2)indices.push(i)
  }
  eyes.push({indices,socket,globe,side})
}
function updateEyes(t,dt){
  const a=parts[0].pos.array
  const blink=grips.size?1:Math.max(.08,Math.min(1,Math.abs(t%4700-4200)/92))
  const alpha=1-Math.exp(-23*dt)
  for(const {socket,globe,indices,side} of eyes){
    const v=socket.position.set(0,0,0)
    for(const i of indices){v.x+=a[i];v.y+=a[i+1];v.z+=a[i+2]}
    v.divideScalar(indices.length)
    const angle=view*Math.PI/2+side*.3
    socket.rotation.y=angle
    const separation=.019
    v.x+=Math.sin(angle)*separation
    v.z+=Math.cos(angle)*separation
    // Keep the globe seated on the near skin when a fold crosses the socket.
    if(view===0 && settling>0){
      let top=v.z
      for(let i=0;i<a.length;i+=3){
        const r2=(a[i]-v.x)**2+(a[i+1]-v.y)**2
        if(r2<.03)top=Math.max(top,a[i+2]-.04-2*r2)
      }
      v.z=Math.min(v.z+.29,top+.015)
    }
    socket.scale.set(.193,.2*blink,.142)
    const focus=view%2 ? side*.14 : -side*.32
    globe.rotation.y+=(focus+gazeX*.39-globe.rotation.y)*alpha
    globe.rotation.x+=(-gazeY*.32-globe.rotation.x)*alpha
  }
}

function add(name,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  scene.add(mesh)
  const pos=geometry.attributes.position
  const base=pos.array.slice()
  parts.push({mesh,pos,base,original:base.slice(),velocity:new Float32Array(base.length)})
}
// Model all parts in one coordinate space so the same force field acts across seams.
const body=new T.SphereGeometry(1,160,104)
const {position:p,uv}=body.attributes
for(let i=0;i<p.count;i++){
  const y=p.getY(i),r=1-.117*y,x=p.getX(i)*r,z=p.getZ(i)*r*.93
  const eye=((Math.abs(x)-.375)/.187)**2+((y-.25)/.2)**2
  p.setXYZ(i,x,y,z+(z>0?.008*Math.exp(-eye*eye):0))
  uv.setXY(i,.5+.468*x,.5+.468*y)
}
const depth=new Float32Array(p.count)
for(let i=0;i<p.count;i++)depth[i]=p.getZ(i)
body.setAttribute('restDepth',new T.BufferAttribute(depth,1))
body.computeVertexNormals()
const finish={roughness:.52,side:T.DoubleSide}
const coat=new T.MeshStandardMaterial({...finish,map:skin})
// Only project the face onto the original front hemisphere.
coat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float restDepth; varying float sideZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsideZ=restDepth;')
  shader.fragmentShader='varying float sideZ;\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map,vec2(sideZ<0.0 ? 0.02 : vMapUv.x,vMapUv.y));')
}
add('Body',body,coat)
function ball(name,r,xyz,color,tilt=0){
  const g=new T.SphereGeometry(1,32,22)
  g.scale(...r);g.rotateZ(tilt);g.translate(...xyz)
  add(name,g,new T.MeshStandardMaterial({...finish,color}))
}
for(const s of [-1,1]){
  ball('Arm',[.147,.312,.178],[s*.953,-.19,0],0xffc415,s*.37)
  ball('Foot',[.17,.144,.19],[s*.355,-.961,.058],0xffad0a)
  for(let j=-1;j<=1;j++)ball('Toe',[.062,.063,.074],[s*.355+j*.094,-1.045,.19],0xffb209)
}
for(const [a,radius] of [[.19,.123],[.72,.15],[1.15,.13],[1.47,.096]]){
  const y=Math.cos(a),z=-.93*Math.sin(a)*(1-.117*y)
  ball('Spine',[radius,radius*1.09,radius*1.1],[0,y-.013,z],0xf8970c)
}
ball('Tail',[.235,.231,.238],[0,-.61,-.786],0xffbf0c)
makeEye(-1);makeEye(1)
let view=0
function setView(n){
  view=n%4
  document.body.classList.remove('playing')
  grips.clear();ripples.length=0;settling=0
  const v=new T.Vector3(),rotation=new T.Matrix4().makeRotationY(view*Math.PI/2)
  for(const part of parts){
    const {pos,base,original,velocity}=part
    for(let i=0;i<base.length;i+=3)v.fromArray(original,i).applyMatrix4(rotation).toArray(base,i)
    pos.array.set(base);velocity.fill(0);pos.needsUpdate=true
    part.mesh.geometry.computeBoundingSphere()
    part.mesh.geometry.computeVertexNormals()
  }
  gazeX=gazeY=0
}
$('#turn').onclick=()=>setView(view+1)
$('#reset').onclick=()=>setView(0)

// Synthesized friction follows motion and falls silent on a stationary hold.
let friction,filter,master
function startSound(){
  if(!enabled || !window.AudioContext)return
  if(audio){audio.resume();return}
  audio=new AudioContext()
  master=audio.createGain()
  master.gain.value=.5
  master.connect(audio.destination)
  const buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  const noise=audio.createBufferSource()
  noise.buffer=buffer;noise.loop=true
  filter=audio.createBiquadFilter()
  filter.type='bandpass';filter.Q.value=4
  friction=audio.createGain();friction.gain.value=0
  noise.connect(filter).connect(friction).connect(master)
  noise.start()
}
function rub(g){
  if(!audio || !enabled)return
  const t=audio.currentTime,volume=friction.gain
  const speed=Math.min(1,Math.hypot(g.speedX,g.speedY)*.14)
  filter.frequency.setTargetAtTime(290+g.tension*490+speed*115,t,.035)
  volume.cancelScheduledValues(t)
  volume.setTargetAtTime(.42*speed,t,.018)
  volume.setTargetAtTime(0,t+.045,.03)
}
function pop(strength=0){
  if(!audio || !enabled)return
  const t=audio.currentTime
  for(const ratio of [1,1.54]){
    const s=audio.createOscillator(),g=audio.createGain()
    const pitch=(150+strength*98)*ratio
    s.frequency.setValueAtTime(pitch,t)
    s.frequency.exponentialRampToValueAtTime(pitch*.47,t+.076)
    s.frequency.exponentialRampToValueAtTime(pitch*.64,t+.14)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime((.075+.09*strength)/ratio,t+.007)
    g.gain.exponentialRampToValueAtTime(.0001,t+.16+strength*.07)
    s.connect(g).connect(master);s.start();s.stop(t+.27)
  }
}
$('#sound').onclick=()=>{
  enabled=!enabled
  startSound()
  if(audio)master.gain.setTargetAtTime(enabled ? .5 : 0,audio.currentTime,.01)
  $('#sound').setAttribute('aria-pressed',enabled)
  $('#wave').setAttribute('d',enabled?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m0-5-5 5')
  pop()
}
const point=e=>[(e.clientX-innerWidth*.5)/scale,(innerHeight*.46-e.clientY)/scale]
const ray=new T.Raycaster()
const ripples=[]
canvas.onpointerdown=e=>{
  if(e.button!==0)return
  const [x,y]=point(e)
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const hit=ray.intersectObjects(parts.map(p=>p.mesh))[0]
  if(!hit)return
  const part=parts.find(p=>p.mesh===hit.object)
  const {a,b,c}=hit.face
  const local=hit.object.worldToLocal(hit.point.clone())
  const coords=i=>new T.Vector3().fromBufferAttribute(part.pos,i)
  const weights=T.Triangle.getBarycoord(local,coords(a),coords(b),coords(c),new T.Vector3())
  const rest=new T.Vector3()
  for(const [i,w] of [[a,weights.x],[b,weights.y],[c,weights.z]]){
    rest.addScaledVector(new T.Vector3().fromArray(part.base,i*3),w)
  }
  canvas.setPointerCapture(e.pointerId)
  const g={x:rest.x,y:rest.y,z:rest.z,dx:x-rest.x,dy:y-rest.y}
  bindGrip(g)
  grips.set(e.pointerId,g)
  document.body.classList.add('playing')
  startSound()
  pop()
}
canvas.onpointermove=e=>{
  const [x,y]=point(e)
  gazeX=Math.tanh(x);gazeY=Math.tanh(y)
  const g=grips.get(e.pointerId)
  if(!g)return
  g.dx=x-g.x;g.dy=y-g.y
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  const g=grips.get(e.pointerId)
  if(!g)return
  grips.delete(e.pointerId)
  if(!grips.size)document.body.classList.remove('playing')
  const distance=Math.hypot(g.dx,g.dy)
  const speed=Math.hypot(g.speedX||0,g.speedY||0)
  const strength=Math.min(1.25,distance*.78+Math.min(.4,speed*.026))
  const norm=Math.max(.12,distance)
  ripples.push({...g,age:0,strength,nx:g.dx/norm,ny:g.dy/norm})
  if(ripples.length>5)ripples.shift()
  pop(strength)
}
window.onblur=()=>{
  grips.clear()
  document.body.classList.remove('playing')
}
// Cache the undeformed neighborhood so moving across a feature never
// changes which patch is being held. The back and feet resist the pull.
function bindGrip(g){
  g.fields=parts.map(({base,original,mesh})=>{
    const field=new Float32Array(base.length)
    for(let i=0;i<base.length;i+=3){
      const x=base[i],y=base[i+1],z=base[i+2]
      const r=Math.hypot(x-g.x,y-g.y,z-g.z)
      const support=smooth(-.34,.92,z)*smooth(-1.08,-.3,y)
      const eye=mesh.name==='Body' ? smooth(.34,.73,original[i+2])*
        (1-smooth(.08,.4,Math.hypot(Math.abs(original[i])-.38,original[i+1]-.25))):0
      field[i]=r
      field[i+1]=support*(1-.085*eye*(1-smooth(.35,.95,r)))
      field[i+2]=smooth(-.35,.65,z)*(1-.46*eye)
    }
    return field
  })
  g.speedX=g.speedY=0
  g.previousX=g.dx;g.previousY=g.dy
}
const presets=[
  {radius:.64,reach:2.75,rate:17,loss:4.4},
  {radius:.49,reach:3.15,rate:24,loss:8},
  {radius:.8,reach:3.9,rate:21,loss:6.6}
]
function smooth(a,b,value){
  const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
  return t*t*(3-2*t)
}
function preparePull(g,dt,reach){
  const d=Math.hypot(g.dx,g.dy)
  const speedMix=1-Math.exp(-27*dt)
  g.speedX+=((g.dx-g.previousX)/dt-g.speedX)*speedMix
  g.speedY+=((g.dy-g.previousY)/dt-g.speedY)*speedMix
  g.previousX=g.dx;g.previousY=g.dy
  // A taut grip gives a little under long pulls; cap the force outside the window.
  const stretch=(1-.15*smooth(.1,1.9,d))/(1+(d/reach)**4)**.25
  g.u=g.dx*stretch;g.v=g.dy*stretch
  g.nx=g.dx/(d||1);g.ny=g.dy/(d||1)
  g.tension=1-Math.exp(-1.45*d)
  g.lift=.31*g.tension-.14*Math.exp(-11*d)
  g.slip=Math.max(-1,Math.min(1,(g.speedY*g.nx-g.speedX*g.ny)*.055))
  rub(g)
}
let settling=0
function simulate(dt){
  if(!dt)return
  if(grips.size || ripples.length)settling=1.05
  if(settling<=0)return
  settling-=dt
  const {radius,reach,rate,loss}=presets[mode]
  const pulls=Array.from(grips.values())
  for(const g of pulls)preparePull(g,dt,reach)
  for(const r of ripples)r.age+=dt
  while(ripples.length && ripples[0].age>1.28)ripples.shift()
  let sway=0,bounce=0
  for(const r of ripples){
    const t=Math.max(0,r.age-.045)
    const envelope=r.strength*Math.exp(-3.45*t)
    sway-=.185*r.nx*envelope*Math.sin(15*t)
    bounce-=envelope*(.11*Math.sin(18*t)+.085*r.ny*Math.sin(15*t))
    r.wave=(.055+.125*r.strength)*Math.exp(-4*r.age)
  }
  const steps=Math.max(1,Math.ceil(dt*180)),h=dt/steps
  for(let partIndex=0;partIndex<parts.length;partIndex++){
    const {mesh,pos,base,velocity}=parts[partIndex]
    const a=pos.array
    for(let i=0;i<a.length;i+=3){
      const x=base[i],y=base[i+1],z=base[i+2]
      const grounded=1-smooth(-1.08,-.63,y)
      let dx=0,dy=0,dz=0,total=0,locked=0
      for(const g of pulls){
        const field=g.fields[partIndex]
        const r=field[i],face=field[i+1],front=field[i+2]
        const rx=x-g.x,ry=y-g.y
        const along=rx*g.nx+ry*g.ny,across=ry*g.nx-rx*g.ny
        // A small contact area, a sliding sheet of skin, and an anchored core.
        // Leading skin bunches up while the trailing side spreads into a fan.
        const distance=Math.max(0,r-.028)
        const contact=1-smooth(.048,.26,r)
        const radiusHere=radius*(.68+.32*front)
        const q=distance/radiusHere
        const sheet=(.41+.59*face)/(1+.82*q*q)
        const weight=contact+(1-contact)*sheet
        const mobile=1-.97*grounded*smooth(.18,.82,r)
        const pull=weight*(1-.10*smooth(.18,.85,along)*g.tension)*mobile
        const pinch=smooth(.08,.36,r)*(1-smooth(.52,1.44,r))*g.tension*mobile
        const compression=(-.21*across-.069*g.slip)*pinch
        // Uneven tension folds gather beside the grip and dissipate over the cheek.
        const arc=across/(.38+.6*r)+.1*along+.06*g.nx+.055*g.slip
        const ridge=pinch*front*(.013*Math.sin(24*arc+2.3*r)+
          .008*Math.sin(39*arc-2.5*r)+.006*Math.cos(15*arc+3*r))
        // Split overlapping pulls by proximity without weakening either grip.
        const drag=pulls.length===1 ? 1 : .001+weight**4+8*contact**2
        dx+=drag*(pull*g.u-compression*g.ny+ridge*x)
        dy+=drag*(pull*g.v+compression*g.nx+ridge*y)
        dz+=drag*(g.lift*weight*mobile+ridge*(.65+.35*z)+
          g.tension*(.07*contact-.24*Math.max(0,along)*weight*mobile))
        total+=drag
        locked=Math.max(locked,weight)
      }
      if(total>0 && pulls.length>1){dx/=total;dy/=total;dz/=total}
      for(const r of ripples){
        if(r.age>.66)continue
        const distance=r.fields[partIndex][i]
        const phase=distance-3.65*(r.age-.036)
        if(Math.abs(phase)>.84)continue
        const pulse=(1-.93*grounded)*r.wave*Math.exp(-10*phase*phase)*Math.cos(16*phase)
        dx+=pulse*x;dy+=pulse*y;dz+=pulse*z
      }
      const free=(1-locked)*(1-grounded)
      dx+=free*(sway*(.78+.39*y)-x*bounce*.64)
      dy+=free*(bounce*(y+.94)-sway*x*.28)
      dz-=free*z*bounce*.48
      // Near the pointer the surface is tightly coupled. The rest responds
      // progressively later. Brake very long throws to prevent inversion.
      const extension=(a[i]-x)**2+(a[i+1]-y)**2+(a[i+2]-z)**2
      const brake=extension/(extension+.17)*(1-locked)
      const frequency=rate+locked*59+brake*10
      const stiffness=frequency*frequency,drag=2*loss+locked*118+brake*23
      for(let j=i;j<i+3;j++){
        const target=base[j]+(j===i?dx:j===i+1?dy:dz)
        let v=velocity[j],p=a[j]
        for(let n=0;n<steps;n++){
          v+=((target-p)*stiffness-v*drag)*h
          p+=v*h
        }
        a[j]=p;velocity[j]=v
      }
    }
    if(settling<=0){a.set(base);velocity.fill(0)}
    pos.needsUpdate=true
    mesh.geometry.computeBoundingSphere()
    mesh.geometry.computeVertexNormals()
  }
}

let last=0
function frame(t){
  const dt=Math.min(.04,(t-last)/1000);last=t
  simulate(dt)
  const breath=grips.size?0:.012*Math.sin(t*.0024)
  scene.scale.set(1-breath,1+breath,1)
  scene.position.y=breath
  updateEyes(t,dt)
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
