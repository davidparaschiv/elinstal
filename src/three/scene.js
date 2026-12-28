import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const host=document.querySelector('.plant')
const canvas=host.querySelector('canvas')
const mobile=matchMedia('(pointer: coarse), (max-width: 680px)')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
if(context) init()
function init(){
const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,5,-5,.1,65)
camera.position.set(0,0,20)
const env=new T.PMREMGenerator(renderer)
const room=new RoomEnvironment()
// Long studio reflectors give the enamel and fittings continuous highlights.
for(const [x,y,z,w,h,color,intensity] of [
 [-3,2,4,1,7,0xb6cfff,9],[3,4,2,7,.6,0xffffff,14],[4,-1,1,.5,6,0xffddb5,6],
 [-4,-2,-1,.6,8,0x4373ff,8],[0,-4,2,6,.45,0x689fff,7]]){
 const softbox=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color}))
 softbox.material.color.multiplyScalar(intensity)
 softbox.position.set(x,y,z);softbox.lookAt(0,0,0);room.add(softbox)
}
scene.environment=env.fromScene(room,.015).texture
room.dispose();env.dispose()
scene.environmentIntensity=.42
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.VSMShadowMap
const key=new T.DirectionalLight(0xfff2db,1.9)
key.position.set(3.2,6,11); key.castShadow=true
Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:30})
key.shadow.mapSize.set(512,512);key.shadow.normalBias=.035;key.shadow.radius=6;key.shadow.blurSamples=8
scene.add(key)
const rim=new T.DirectionalLight(0x719fff,1.7)
rim.position.set(-5,1,1);scene.add(rim)
const blueLight=new T.PointLight(0x2868ff,6,8)
blueLight.position.set(2,-2,2);scene.add(blueLight)
const pi=Math.PI
const mat=(color,metalness=.5,roughness=.23)=>new T.MeshStandardMaterial({color,roughness,metalness})
const chrome=mat(0xe4eaff,1,.115), brass=mat(0xffad21,.68), red=mat(0xff1005,.60,.155), blue=mat(0x0038e0,.65,.16), dark=mat(0x08132e,.48), enamel=mat(0xdae6ff,.48,.21), navy=mat(0x17367c,.52), glass=mat(0x020714,.48,.12)
const root=new T.Group();scene.add(root)
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function part(g,geo,m,x=0,y=0,z=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o
}
const box=(g,m,x,y,z,w,h,d,r=.04)=>part(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
function cyl(g,m,x,y,z,r,h,front=false,n=48){
 const a=part(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 if(front)a.rotation.x=pi/2
 return a
}
function arc(g,m,x,y,z,r,t,start=0,end=2*pi){
 const a=part(g,new T.TorusGeometry(r,t,14,80,end-start),m,x,y,z)
 a.rotation.z=start;return a
}
const shadow=part(scene,new T.PlaneGeometry(24,22),new T.ShadowMaterial({opacity:.65}),0,0,-1.15)
shadow.castShadow=false
const motions=[]
function install(g,delay,dx,dy,dz,turn=0,duration=.85){
 const base=g.position.clone(),rot=g.rotation.z
 motions.push(t=>{
  const p=T.MathUtils.clamp((t-delay)/duration,0,1)
  g.visible=p>0
  const rest=Math.pow(1-p,3)
  g.position.set(base.x+dx*rest,base.y+dy*rest,base.z+dz*rest)
  g.scale.setScalar(Math.min(1,p*4));g.rotation.z=rot+turn*rest
 })
}
const unit=group(root,.95,1.45)
install(unit,0,0,1.4,-1,.05)
box(unit,dark,0,0,-.35,3.04,3.97,.94,.18)
box(unit,chrome,0,0,.065,3.09,4,.32,.15)
box(unit,enamel,0,.04,.32,3.08,3.94,.52,.155)
box(unit,navy,0,-1.35,.565,3.02,1.02,.16,.08)
box(unit,glass,0,-1.35,.64,2.94,.94,.11,.055)
const flue=group(unit,0,2,0)
cyl(flue,chrome,0,.13,0,.44,.28);cyl(flue,enamel,0,.46,0,.32,.48)
cyl(flue,navy,0,.68,0,.34,.075)
install(flue,.28,0,1,0)
function print(label,size,x,y,z,col,bg){
 const c=document.createElement('canvas');c.width=512;c.height=176
 const ctx=c.getContext('2d')
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,512,176)}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col
 ctx.font='bold 124px Arial';ctx.fillText(label,256,92,481)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const o=part(unit,new T.PlaneGeometry(size,size*176/512),new T.MeshBasicMaterial({map,transparent:true}),x,y,z)
 o.castShadow=false;return o
}
print('ELINSTAL',1.06,0,1.4,.585,'#19367c')
const display=print('56°',1.23,0,-1.34,.71,'#91e5ff','#081637')
for(const x of [-1,1]){
 cyl(unit,chrome,x,-1.34,.735,.255,.11,true)
 cyl(unit,dark,x,-1.34,.81,.213,.07,true)
 arc(unit,blue,x,-1.34,.849,.195,.017,0,pi*1.25)
 box(unit,enamel,x-.04,-1.225,.85,.025,.085,.016).rotation.z=.34
}
for(let i=-9;i<=9;i++)box(unit,navy,i*.116,-.635,.58,.063,.029,.012,.008)
for(const [x,m] of [[-1.08,red],[0,brass],[1.08,blue]]){
 const joint=group(unit,x,-2,0)
 cyl(joint,chrome,0,-.24,0,.153,.52)
 cyl(joint,brass,0,-.12,0,.226,.21,false,6)
 cyl(joint,m,0,-.26,0,.192,.07)
 cyl(joint,chrome,0,-.43,0,.218,.14,false,8)
 install(joint,.48+x*.1,0,-1,0,0,.62)
}
// Continuous rounded pipe sections with circular joints at the ends.
function pipe(points,m,r,delay,dx,dy){
 const g=group(root)
 const path=new T.CurvePath()
 const pts=points.map(([x,y,z=0])=>new T.Vector3(x,y,z))
 let from=pts[0]
 for(let i=1;i<pts.length-1;i++){
  const p=pts[i],q=pts[i+1],radius=Math.min(.57,p.distanceTo(from)*.82,q.distanceTo(p)*.49)
  const a=p.clone().lerp(from,radius/p.distanceTo(from)),b=p.clone().lerp(q,radius/p.distanceTo(q))
  path.add(new T.LineCurve3(from,a));path.add(new T.QuadraticBezierCurve3(a,p,b));from=b
 }
 path.add(new T.LineCurve3(from,pts.at(-1)))
 part(g,new T.TubeGeometry(path,100,r,24,false),m)
 for(const u of [.035,.965]){
  const o=part(g,new T.CylinderGeometry(r*1.19,r*1.19,.13,40),chrome)
  o.position.copy(path.getPointAt(u));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path.getTangentAt(u))
 }
 install(g,delay,dx,dy,.55,0,.88)
}
pipe([[-.13,-1],[-.13,-1.82],[-2.46,-1.82],[-2.46,-2.24],[-2.46,-3.93]],red,.163,.73,-1.15,-1.4)
pipe([[2.03,-1],[2.03,-1.67],[3.56,-1.67],[3.56,-3.94],[2.52,-3.94]],blue,.177,1,1.7,-1)
pipe([[.95,-1],[.95,-3.09],[-.35,-3.09],[-.35,-5.7]],brass,.093,.88,0,-2)
pipe([[-2.46,-2.36],[-2.46,1.58],[-.57,1.58]],chrome,.093,.54,-1,.25)
pipe([[2.46,2.32,-.4],[3.58,2.32,-.4],[3.58,3.18,-.4],[6,3.18,-.4]],red,.084,.4,1,0)
pipe([[2.46,1.95,-.4],[3.93,1.95,-.4],[3.93,2.82,-.4],[6,2.82,-.4]],blue,.084,.53,1,0)
const dial=group(root,-2.46,1.58,.23)
install(dial,.35,-.65,0,1,-1.1)
cyl(dial,navy,0,0,0,1.18,.38,true)
cyl(dial,glass,0,0,.19,1.09,.1,true)
arc(dial,chrome,0,0,.225,1.11,.046)
arc(dial,chrome,0,0,0,1.47,.025,.29*pi,1.26*pi)
for(const [m,a,b] of [[blue,.77,1.26],[brass,.54,.76],[red,.23,.53]])arc(dial,m,0,0,.12,1.319,.072,a*pi,b*pi)
for(let i=0;i<41;i++){
 const a=pi*(1.22-i*.036)
 box(dial,i%5?chrome:enamel,.87*Math.cos(a),.87*Math.sin(a),.254,.026,i%5?.092:.19,.021).rotation.z=a-pi/2
}
const needle=group(dial,0,0,.3)
box(needle,red,.28,0,0,1.06,.055,.05)
cyl(dial,chrome,0,0,.34,.151,.093,true)
cyl(dial,navy,0,0,.395,.115,.045,true)
for(const y of [-.04,-.35,-.66]){
 const ring=group(root,-2.46,y,0)
 cyl(ring,y===-.35?brass:blue,0,0,0,.245,.125)
 install(ring,1.06-y*.3,0,-1,.3)
}
const wheel=group(root,.95,-2.49,.33)
install(wheel,1.31,0,0,1.7,pi)
cyl(wheel,chrome,0,0,-.18,.25,.44,true,8)
arc(wheel,red,0,0,.08,.54,.094)
for(let i=0;i<3;i++)box(wheel,red,0,0,.08,.112,1.32,.128,.052).rotation.z=i*pi/3
cyl(wheel,brass,0,0,.16,.15,.13,true,6)
const rad=group(root,0,-4.38)
install(rad,1.22,0,-1.9,0)
box(rad,chrome,0,.44,0,5.17,.23,.22)
for(let i=-11;i<12;i++){
 const fin=box(rad,blue,i*.206,0,0,.173,1.39,.57,.078)
 install(fin,1.18+.021*(i+11),0,-1,0,0,.55)
}
for(const x of [-2.46,2.46])cyl(rad,chrome,x,.42,0,.222,.33,false,6)
const assemblyEnd=2.6
const clock=()=>performance.now()/1000
let start=clock(),last=-1,frame,inView=true,mx=0,my=0
function draw(){
 const t=reduced.matches?4:clock()-start
 if(t-last>1/32||reduced.matches||last<0){
  if(last<assemblyEnd||t<assemblyEnd)motions.forEach(f=>f(t))
  last=t
  const running=T.MathUtils.smoothstep(t,1.65,assemblyEnd)
  needle.rotation.z=3.78-running*(2.25+.18*Math.sin(t*1.5))
  if(t>2.2)wheel.rotation.z=1.6*running+.28*Math.sin(t*1.17)
  display.visible=t>1.82
  const elapsed=Math.max(0,t-assemblyEnd)
  const blend=T.MathUtils.smoothstep(elapsed,0,.4)
  if(mobile.matches){
   // Desktop's full yaw range, one second from side to side.
   root.rotation.y=-.29+.15*Math.cos(pi*elapsed)
   root.rotation.x=.105
  }else{
   root.rotation.y=-.29+blend*(.085*Math.sin(elapsed*.65)+mx*.13)
   root.rotation.x=.105+blend*(.045*Math.cos(elapsed*.8)-my*.09)
  }
  renderer.render(scene,camera)
  host.classList.add('ready')
 }
 if(!reduced.matches&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
}
function resume(){cancelAnimationFrame(frame);last=-1;if(inView&&!document.hidden)draw()}
function resize(){
 const s=Math.min(1550,Math.ceil(host.clientWidth*Math.min(devicePixelRatio,1.7)))
 renderer.setSize(s,s,false);resume()
}
new ResizeObserver(resize).observe(host)
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume()}).observe(host)
document.addEventListener('visibilitychange',resume)
window.addEventListener('pageshow',e=>{if(e.persisted){start=clock();mx=my=0;resume()}})
reduced.addEventListener('change',()=>{mx=my=0;resume()})
host.addEventListener('pointermove',e=>{
 if(clock()-start<assemblyEnd||mobile.matches||reduced.matches||e.pointerType!=='mouse')return
 const b=host.getBoundingClientRect()
 mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5
})
host.addEventListener('pointerleave',()=>{mx=my=0})
canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);host.classList.remove('ready')})
resize()
}
