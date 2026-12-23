const T=THREE,$=id=>document.getElementById(id),S=new T.Scene(),C=new T.OrthographicCamera(-1,1,1,-1,.1,110),R=new T.WebGLRenderer({alpha:true,antialias:true}),el=R.domElement,ship=new T.Group(),parts=[],ctrl=new Map()
let t=0,last=0,orbit=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,eco=false
document.body.append(el);S.add(ship);ship.position.set(3.39,.34,-.17)
const key=new T.DirectionalLight(0xffe3b5,2.48)
key.position.set(-6,12,6);S.add(key)
const sky=new T.HemisphereLight(0xe3f5ff,0xffc1cc,1.92);S.add(sky)
const rim=new T.DirectionalLight(0xffecdc,1.45);rim.position.set(4,6,-8);S.add(rim)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;key.castShadow=true;Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:35});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.0006;key.shadow.normalBias=.026;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true
// Shared flecks for the falling water. Seeded by phase so the paused frame stays stable.
let foamBuffer=new T.BufferGeometry(),foamPos=new T.BufferAttribute(new Float32Array(3*240),3);foamBuffer.setAttribute('position',foamPos)
let foamCloud=new T.Points(foamBuffer,new T.PointsMaterial({color:0xffffff,size:2.5,transparent:true,opacity:.85,depthWrite:false}));foamCloud.frustumCulled=false;S.add(foamCloud)
const ember=new T.PointLight(0xff8a0d,6,4);ember.position.set(-1.68,1.09,-.55);S.add(ember)
function parseGLB(bin){
 let n=new DataView(bin).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,20,n)))
 const attr=i=>{let v=g.accessors[i],V=g.bufferViews[v.bufferView],N=v.type=='SCALAR'?1:3;return new T.BufferAttribute(new (N===1?Uint32Array:Float32Array)(bin,n+28+V.byteOffset,N*v.count),N)}
 const mats=g.materials.map(x=>{let p=x.pbrMetallicRoughness;return new T.MeshStandardMaterial({color:new T.Color().fromArray(p.baseColorFactor),roughness:p.roughnessFactor,side:T.DoubleSide,metalness:p.metallicFactor,emissive:x.name==='lamp'?0xffc35e:0})})
 for(let m of g.meshes){
  const [tag,color]=m.name.split('_'),p=m.primitives[0],geom=new T.BufferGeometry().setAttribute('position',attr(p.attributes.POSITION)).setAttribute('normal',attr(p.attributes.NORMAL)).setIndex(attr(p.indices)),o=new T.Mesh(geom,mats[p.material])
  let v=geom.attributes.position,orig=v.array.slice()
  o.name=m.name
  if(tag==='Island'){
   let colors=new Float32Array(orig.length)
   for(let i=0;i<v.count;i++){let x=v.getX(i),y=v.getY(i),z=v.getZ(i),u=.925+.065*Math.sin(x*9.42+z*2.38+y*5.7)+.04*Math.cos(z*4.3-y*7.91);if(['rock','roseRock','dust'].includes(color))u*=.72+.31*Math.max(0,1+y/4)
   if(['cedar','oak','cream','sand','tile','bark','rock','roseRock','dust','leaf','mint','lime'].includes(color)) u*=.93+.12*Math.sin(x*5+z*2.4+y*8)
   colors.set([u,Math.min(1,u+.022),u],i*3)}
   geom.setAttribute('color',new T.BufferAttribute(colors,3));o.material=o.material.clone();o.material.vertexColors=true;
   if(['rock','roseRock','dust','cream','sand','tile','leaf','mint','cedar','oak','lime','bark'].includes(color)){
   o.material.onBeforeCompile=q=>{q.vertexShader='varying vec3 rawPos;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rawPos=position;');q.fragmentShader='varying vec3 rawPos;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float h=sin(dot(rawPos,vec3(9.,26.,18.)));float n=fract(sin(dot(floor(rawPos*54.),vec3(36.,56.,7.)))*137.1);diffuseColor.rgb*=.915+.105*n+.033*h;')}
   }
   o.castShadow=o.receiveShadow=true;S.add(o)
  } else{
   if(['Ship','Sail','Paw','Pennant'].includes(tag)){o.position.copy(ship.position).negate();ship.add(o)}else S.add(o)
   parts.push({tag,o,v,orig})
  }
 }
}
function bDrop(b,j,a,t){let cycle=(t*.84+Math.floor(j/126)*.735)%1; b[j]=a[j]+2.65*(.5-cycle)}
function animate(){
 const s=Math.sin
 for(let i=0;i<240;i++){let q=(i*.4529+t*(.6+.09*s(i)))%1;foamPos.setXYZ(i,1.44+1.06*s(34.46*i),.22-q*q*3.76,5.55+.56*q+.14*s(i*.342))}
 foamPos.needsUpdate=true
 ship.position.y=.34+.111*s(t*1.57);ship.rotation.z=.041*s(t*1.57+.34);ship.rotation.y=.048*s(t*.785)
 ember.intensity=2.3+.36*s(7*t)+.21*s(12*t)
 for(let {tag,o,v,orig:a} of parts){
  if(tag==='Ship')continue
  if(tag==='Paw'){o.position.z=.17+.035*s(t*4.71);continue}
  if(tag==='Spray'||tag==='Tide'){o.position.y=.024*s(t*3.14+o.id);o.position.x=.037*s(t*2+o.id);continue}
  if(tag==='Drop'){
  for(let j=1;j<a.length;j+=3)bDrop(v.array,j,a,t)
  v.needsUpdate=true;continue}
  let b=v.array
  for(let i=0;i<a.length;i+=3){let x=a[i],y=a[i+1],z=a[i+2]
   if(tag==='Pennant')b[i+2]=z+.167*(x-3.14)*s(8*x-4.71*t)
   if(tag==='Sail')b[i+2]=z+.041*s(Math.PI*(y-1.96)/1.82)*s(4.71*t+2*(x-3.14))
   if(tag==='Stream')b[i+2]=z+.055*s(3*y+5.49*t+2*x)*(y<.1?1:.1)
  }
  v.needsUpdate=true
 }
}
let a=0,e=.47,w=16,x=-.54,y=0,z=0
function draw(){
 let r=innerWidth/innerHeight,m=w*Math.max(1,r*(innerHeight<520?.84:.76))/2
 Object.assign(C,{left:-m,right:m,bottom:-m/r,top:m/r});C.updateProjectionMatrix()
 C.position.set(x+30*Math.sin(a)*Math.cos(e),y+30*Math.sin(e),z+30*Math.cos(a)*Math.cos(e));C.lookAt(x,y,z);R.render(S,C)
}
function view(i){[a,e,w,x,y,z]=[[.015,.46,19.35,-.55,-.29,0],[.26,.29,7.25,3.33,2,.1],[-.15,.21,7.66,-1.68,1.5,-1],[.28,.17,10,1.1,-1.07,4.45],[.09,1.05,19.2,-.58,0,0]][i];orbit=false;$('spin').classList.remove('on');document.querySelectorAll('[data-v]').forEach(o=>o.classList.toggle('on',+o.dataset.v===i));draw()}
function tick(now){if(eco&&now-last<32)return;let dt=Math.min(.1,(now-last)/1000);last=now;if(!paused){t+=dt;animate()}if(orbit)a+=dt*.24;if(!paused||orbit)draw()}
function zoom(k){w=Math.max(4.6,Math.min(32,w*k));draw()}
function resize(){R.setPixelRatio(eco?1:Math.min(devicePixelRatio,1.65));R.setSize(innerWidth,innerHeight);key.castShadow=!eco;key.shadow.needsUpdate=true;draw()}
onresize=resize
el.onpointerdown=l=>{el.setPointerCapture(l.pointerId);ctrl.set(l.pointerId,l);orbit=false;$('spin').classList.remove('on')}
el.onpointerup=el.onpointercancel=l=>ctrl.delete(l.pointerId)
el.onpointermove=l=>{let p=ctrl.get(l.pointerId);if(!p)return;let q=[...ctrl.values()].find(n=>n!==p);if(q){let d=n=>Math.hypot(n.clientX-q.clientX,n.clientY-q.clientY);zoom((1+d(p))/(1+d(l)))}else{a-=(l.clientX-p.clientX)*.009;e=Math.max(-.17,Math.min(1.52,e+(l.clientY-p.clientY)*.009));draw()}ctrl.set(l.pointerId,l)}
el.onwheel=l=>zoom(Math.exp(l.deltaY*.001))
for(let b of document.querySelectorAll('[data-v]'))b.onclick=()=>view(+b.dataset.v)
$('minus').onclick=()=>zoom(1.19);$('plus').onclick=()=>zoom(1/1.19)
$('spin').onclick=()=>{$('spin').classList.toggle('on',orbit=!orbit)}
$('move').onclick=()=>{paused=!paused;$('move').textContent=paused?'播放':'暫停'}
if(paused)$('move').textContent='播放'
$('lite').onclick=()=>{$('lite').classList.toggle('on',eco=!eco);resize()}
async function boot(){
 try{let r=await fetch('Island.glb');if(!r.ok)throw Error(r.status);parseGLB(await r.arrayBuffer());resize();view(0);$('msg').hidden=true;R.setAnimationLoop(tick)}catch(e){$('msg').textContent='載入失敗，請點此重試';$('msg').onclick=()=>location.reload();console.error(e)}
}boot()
