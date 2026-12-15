// Shared particle model for the WebGL and Canvas renderers. The last
// component is brightness, so the three ribbons can light independently.
const count=54000
const positions=new Float32Array(count*3)
const colors=new Float32Array(count*4)
const {PI,sin,cos,random}=Math
const tau=2*PI
const jitter=()=>random()+random()+random()-1.5
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const seeds=Array.from({length:count},(_,i)=>{
  const band=i%12
  const ribbon=band<3
  const u=ribbon?random():random()<.065?.96+.04*random():random()**.66
  const tier=(u**.83*8)%1
  const tip=Math.min(1,tier*1.24)**2
  const a=ribbon?2.8+u*4.35*tau+band*.27:random()*tau
  const radius=ribbon?6+135*u+jitter()*(band?2:6):
    (6+141*u)*(.66+tip*.32+jitter()*.09+.026*sin(12*a+u*9))*(random()<.13?random():1)
  const y=ribbon?83+u*309+band*3+jitter()*(band?1.2:5):
    75+u*307+tip*12+jitter()*10+u*3*sin(12*a)
  const gold=ribbon?band===1:random()<.08+u*.12
  const hue=random()
  const phase=random()*tau
  colors[4*i]=1
  colors[4*i+1]=gold?.64+hue*.24:ribbon?.17+.3*hue:.23+.67*hue
  colors[4*i+2]=gold?.19+.32*hue:ribbon?.54+.34*hue:.5+.45*hue
  return {u,x:radius*cos(a),y,z:radius*sin(a),band,ribbon,
    s:sin(phase),c:cos(phase),rad:random()**.56,offset:random(),
    power:(.14+random()**4*.88)*(ribbon?(band?.98:1.6):(.44+.67*tip+.54*u))}
})
function update(t,rotation,spread,n,room,pitch){
  const ct=cos(rotation),st=sin(rotation),sn=sin(t*3.2),cs=cos(t*3.2)
  const cp=cos(pitch),sp=sin(pitch)
  const expansion=smooth((t-6)/1.4)
  const swirl=t<13 || spread>0
  for(let i=0;i<n;i++){
    const p=seeds[i]
    let x=p.x*ct-p.z*st,z=p.z*ct+p.x*st,y=p.y
    const twinkle=sn*p.c+cs*p.s
    let light=p.power*(.76+.39*twinkle)*(.83+.39*z/(8+145*p.u))
    if(p.ribbon)light*=smooth((t-13-(1-p.u)*2.3-p.band*.26)*5)*(z<0?.12:1)
    if(swirl){
      const free=Math.max(spread,1-smooth((t-9-(1-p.u)*2.6-p.offset*.32)/1.08))
      if(free>0){
        const a=t*.91-6*p.rad+p.offset*.36+Math.sign(p.s)*1.57
        const r=expansion*p.rad*246*room
        const dx=r*cos(a)+p.c*36*expansion*room
        const dz=r*sin(a)
        x+=(dx-x)*free
        z+=(dz-z)*free
        y+=(190+expansion*(84+p.s*29)+dz*.32-y)*free
        light=light*(1-free)+free*(.1+p.offset**6*.65)
      }
    }
    positions[i*3]=x
    positions[i*3+1]=(240-y)*cp-z*sp
    positions[i*3+2]=z*cp+(240-y)*sp
    colors[i*4+3]=light
  }
}

function webgl(THREE,canvas,context){
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:false,antialias:false})
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(2*Math.atan(240/1530)*180/PI,4/3,10,3000)
  camera.position.z=1530
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('tint',new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage))
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{density:{value:1},gain:{value:1}},
    vertexShader:`
      attribute vec4 tint;
      varying vec4 light;
      uniform float density, gain;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=density*(1.35+2.25*tint.a)*1530./-p.z;
        light=vec4(tint.rgb,tint.a*gain);
      }`,
    fragmentShader:`
      varying vec4 light;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        gl_FragColor=vec4(light.rgb,light.a*exp(-17.*dot(uv,uv)));
      }`
  })
  const points=new THREE.Points(geometry,material)
  points.frustumCulled=false
  scene.add(points)
  return (n,density)=>{
    if(canvas.width!==640*density)renderer.setSize(640*density,480*density,false)
    geometry.setDrawRange(0,n)
    geometry.attributes.position.needsUpdate=geometry.attributes.tint.needsUpdate=true
    material.uniforms.density.value=density
    material.uniforms.gain.value=.68*count/n
    renderer.render(scene,camera)
  }
}

function software(canvas){
  const ctx=canvas.getContext('2d')
  canvas.width=960
  canvas.height=720
  const image=ctx.createImageData(960,720)
  const data=image.data
  return n=>{
    data.fill(0)
    for(let i=0;i<n;i++){
      const k=2295/(1530-positions[3*i+2])
      const x=Math.floor(480+positions[3*i]*k),y=Math.floor(360-positions[3*i+1]*k)
      if(x<0||x>=960||y<0||y>=720)continue
      const j=(y*960+x)*4
      const brightness=colors[4*i+3]*470*count/n
      data[j]+=brightness
      data[j+1]+=brightness*colors[4*i+1]
      data[j+2]+=brightness*colors[4*i+2]
      data[j+3]=255
    }
    ctx.putImageData(image,0,0)
  }
}

export async function createCloud(){
  let layer=document.createElement('canvas'),render
  try{
    const gl=layer.getContext('webgl2')
    if(gl)render=webgl(await import('./three.js'),layer,gl)
  }catch(error){console.warn('WebGL unavailable',error)}
  if(!render){
    layer=document.createElement('canvas')
    render=software(layer)
  }
  let n=innerWidth<650?36000:count
  let slow=0
  return (t,rotation,spread,dt,room,pitch,magnification)=>{
    if(dt>.042 && dt<.18)slow++
    else slow=Math.max(0,slow-1)
    if(slow>=18 && n>24000){n-=6000;slow=0}
    update(t,rotation,spread,n,room,pitch)
    const density=n<=30000?1.25:2
    render(n,magnification>1.6?density*1.5:density)
    return layer
  }
}
