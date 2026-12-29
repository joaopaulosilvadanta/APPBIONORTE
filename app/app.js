import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DISC = window.DISCIPLINAS || [];
let scene, camera, renderer, pmrem, envMap, animId, autoRot=false, currentMeshes=[], animatables=[], clock=new THREE.Clock();
const viewer = document.getElementById('viewer');

function hash(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;}
function rng(seed){let x=seed||1;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;}}

function simType(d){
  const t=(d.disciplina+' '+d.ementa).toLowerCase();
  if(/dna|genét|genet|molécul|molecular|engenharia genética/.test(t)) return 'dna';
  if(/célula|tecido|cultivo/.test(t)) return 'cell';
  if(/nanobio|nanopart/.test(t)) return 'nano';
  if(/bioprocess|bioproc/.test(t)) return 'bioproc';
  if(/enzim/.test(t)) return 'enzyme';
  if(/microb|microbi/.test(t)) return 'microbe';
  if(/florest|ecol|conserva|biodivers|amazô/.test(t)) return 'forest';
  if(/laborat|equipamento/.test(t)) return 'lab';
  if(/quím|quimic/.test(t)) return 'molecule';
  return 'default';
}

function clearScene(){ animatables=[]; currentMeshes.forEach(m=>{scene.remove(m); if(m.traverse){m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(x=>x.dispose());else o.material.dispose();}});} }); currentMeshes=[]; }
function add(m){scene.add(m);currentMeshes.push(m);return m;}

function mat(color,opts={}){return new THREE.MeshPhysicalMaterial({color,roughness:0.3,metalness:0.1,clearcoat:0.6,clearcoatRoughness:0.2,envMapIntensity:1.2,...opts});}

function makeScene(type,d){
  clearScene();
  const seed=hash(d.slug); const R=rng(seed);
  const palette=[new THREE.Color().setHSL(R(),0.7,0.5),new THREE.Color().setHSL(R(),0.6,0.45),new THREE.Color().setHSL(R(),0.8,0.6)];
  const g=new THREE.GridHelper(30,30,0x1f3a5f,0x0a1628); g.material.opacity=0.4; g.material.transparent=true; add(g);
  const group=new THREE.Group(); add(group); animatables.push({obj:group,kind:'spin',speed:0.15+R()*0.3});

  if(type==='dna'){
    for(let s=0;s<2;s++){
      const pts=[]; for(let i=0;i<120;i++){const a=i*0.25+s*Math.PI; pts.push(new THREE.Vector3(Math.cos(a)*2.2,i*0.08,Math.sin(a)*2.2));}
      const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),200,0.18,16,false);
      const m=new THREE.Mesh(geo,mat(s?palette[1]:palette[0],{emissive:s?0x0a3322:0x0a2244,emissiveIntensity:0.4,transmission:0.2,thickness:0.5}));
      group.add(m);
    }
    for(let i=0;i<120;i+=4){
      const a=i*0.25; const p1=new THREE.Vector3(Math.cos(a)*2.2,i*0.08,Math.sin(a)*2.2);
      const a2=a+Math.PI; const p2=new THREE.Vector3(Math.cos(a2)*2.2,i*0.08,Math.sin(a2)*2.2);
      const mid=p1.clone().add(p2).multiplyScalar(0.5); const dir=p2.clone().sub(p1); const len=dir.length();
      const cyl=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,len,12),mat(0xf59e0b,{emissive:0x332200,emissiveIntensity:0.3}));
      cyl.position.copy(mid); cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()); group.add(cyl);
    }
  } else if(type==='cell'){
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(2.8,64,64),new THREE.MeshPhysicalMaterial({color:0x1e3a5f,transparent:true,opacity:0.25,transmission:0.6,thickness:1.2,roughness:0.1,clearcoat:1}));
    group.add(sphere);
    const nuc=new THREE.Mesh(new THREE.SphereGeometry(0.9,32,32),mat(palette[0],{emissive:0x1a3a5f,emissiveIntensity:0.6,transmission:0.3}));
    group.add(nuc); animatables.push({obj:nuc,kind:'pulse',base:0.9});
    for(let i=0;i<12;i++){
      const ang=i*Math.PI/6; const m=new THREE.Mesh(new THREE.CapsuleGeometry(0.28,0.7,8,16),mat(palette[2],{emissive:0x331111,emissiveIntensity:0.3}));
      m.position.set(Math.cos(ang)*1.9,(i%3-1)*0.5,Math.sin(ang)*1.9); m.rotation.set(R()*Math.PI,R()*Math.PI,0); group.add(m);
    }
    for(let i=0;i<60;i++){const r=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,8),mat(palette[1])); r.position.set((R()-0.5)*4,(R()-0.5)*4,(R()-0.5)*4); group.add(r);}
  } else if(type==='forest'){
    for(let i=0;i<70;i++){
      const h=1.5+R()*4;
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.08+R()*0.1,0.15+R()*0.1,h,12),mat(0x6b4226,{roughness:0.9}));
      const x=(R()-0.5)*24, z=(R()-0.5)*24; trunk.position.set(x,h/2,z); group.add(trunk);
      const crown=new THREE.Mesh(new THREE.SphereGeometry(0.9+R()*1.2,16,16),mat(new THREE.Color().setHSL(0.25+R()*0.1,0.6,0.3+R()*0.15),{roughness:0.8}));
      crown.position.set(x,h+0.6,z); group.add(crown);
    }
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshStandardMaterial({color:0x1a3a1a,roughness:0.95})); plane.rotation.x=-Math.PI/2; plane.position.y=-0.01; group.add(plane);
  } else if(type==='lab'){
    const bench=new THREE.Mesh(new THREE.BoxGeometry(12,0.4,4.5),mat(0x94a3b8,{roughness:0.4,metalness:0.3})); bench.position.y=0.2; group.add(bench);
    for(let i=0;i<10;i++){
      const f=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.38,1.4,24),new THREE.MeshPhysicalMaterial({color:palette[0],transparent:true,opacity:0.5,transmission:0.8,thickness:0.5,roughness:0.05}));
      f.position.set(-5+i*1.1,1.1,0.5); group.add(f);
      const liquid=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.32,0.7,24),mat(palette[2],{transparent:true,opacity:0.8,transmission:0.4})); liquid.position.set(-5+i*1.1,0.9,0.5); group.add(liquid);
    }
  } else if(type==='nano'){
    for(let i=0;i<180;i++){
      const r=0.06+R()*0.22;
      const s=new THREE.Mesh(new THREE.SphereGeometry(r,24,24),new THREE.MeshPhysicalMaterial({color:new THREE.Color().setHSL(R(),0.8,0.55),metalness:0.7,roughness:0.2,clearcoat:1,transmission:0.3}));
      s.position.set((R()-0.5)*10,(R()-0.5)*10,(R()-0.5)*10); group.add(s);
    }
  } else if(type==='enzyme'){
    for(let i=0;i<50;i++){
      const s=new THREE.Mesh(new THREE.SphereGeometry(0.3+R()*0.4,24,24),mat(new THREE.Color().setHSL(0.72,0.6,0.55),{roughness:0.3,transmission:0.2}));
      s.position.set((R()-0.5)*5,(R()-0.5)*5,(R()-0.5)*5); group.add(s);
    }
  } else if(type==='microbe'){
    for(let i=0;i<25;i++){
      const s=new THREE.Mesh(new THREE.SphereGeometry(0.5,24,24),mat(palette[1],{emissive:0x0a3322,emissiveIntensity:0.3,transmission:0.2}));
      const pos=new THREE.Vector3((R()-0.5)*14,R()*2-1,(R()-0.5)*14); s.position.copy(pos); group.add(s);
      const f=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,2,8),mat(palette[2],{roughness:0.2})); f.position.copy(pos); f.rotation.set(R()*Math.PI,R()*Math.PI,0); group.add(f);
    }
  } else if(type==='molecule'){
    const atoms=[{c:palette[0],r:0.55},{c:palette[1],r:0.45},{c:palette[2],r:0.4}];
    for(let i=0;i<40;i++){const a=atoms[i%3];const s=new THREE.Mesh(new THREE.SphereGeometry(a.r,24,24),mat(a.c,{metalness:0.2,roughness:0.2,clearcoat:1}));s.position.set((R()-0.5)*8,(R()-0.5)*8,(R()-0.5)*8);group.add(s);}
  } else if(type==='bioproc'){
    const cyl=new THREE.Mesh(new THREE.CylinderGeometry(1.8,1.8,5,40),new THREE.MeshPhysicalMaterial({color:palette[0],transparent:true,opacity:0.35,transmission:0.7,thickness:1.5,roughness:0.1,clearcoat:1}));
    group.add(cyl);
    for(let i=0;i<100;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(0.12,12,12),mat(palette[2],{emissive:0x0a3322,emissiveIntensity:0.4}));b.position.set((R()-0.5)*3,(R()-0.5)*4,(R()-0.5)*3);group.add(b);}
  } else {
    const geo=new THREE.BufferGeometry(); const pos=new Float32Array(3000*3);
    for(let i=0;i<3000;i++){pos[i*3]=(R()-0.5)*14;pos[i*3+1]=(R()-0.5)*14;pos[i*3+2]=(R()-0.5)*14;}
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:palette[0],size:0.06,transparent:true,opacity:0.85}));
    group.add(pts); animatables.push({obj:pts,kind:'points',speed:0.2});
  }
}

function init3D(){
  scene=new THREE.Scene(); scene.background=new THREE.Color(0x020617); scene.fog=new THREE.Fog(0x020617,18,50);
  camera=new THREE.PerspectiveCamera(55,viewer.clientWidth/viewer.clientHeight,0.1,200); camera.position.set(8,7,8);
  renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(viewer.clientWidth,viewer.clientHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
  viewer.appendChild(renderer.domElement);
  pmrem=new THREE.PMREMGenerator(renderer); envMap=pmrem.fromScene(new RoomEnvironment(),0.04).texture; scene.environment=envMap;
  const sun=new THREE.DirectionalLight(0xffffff,2.4); sun.position.set(8,14,6); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);
  scene.add(new THREE.AmbientLight(0x334466,0.7)); const rim=new THREE.DirectionalLight(0x38bdf8,0.9); rim.position.set(-8,4,-6); scene.add(rim);
  const animate=()=>{
    animId=requestAnimationFrame(animate);
    const dt=clock.getDelta(); const t=clock.getElapsedTime();
    animatables.forEach(a=>{
      if(a.kind==='spin') a.obj.rotation.y += (a.speed||0.2)*dt*(autoRot?3:1);
      if(a.kind==='pulse') a.obj.scale.setScalar(1+Math.sin(t*2)*0.06);
      if(a.kind==='points') a.obj.rotation.y += 0.05*dt;
    });
    renderer.render(scene,camera);
  };
  animate();
  window.addEventListener('resize',()=>{if(!renderer)return;camera.aspect=viewer.clientWidth/viewer.clientHeight;camera.updateProjectionMatrix();renderer.setSize(viewer.clientWidth,viewer.clientHeight);});
}

function resetCam(){camera.position.set(8,7,8); camera.lookAt(0,0,0);}

let activeDisc=null;
function showDisc(d){
  activeDisc=d;
  document.getElementById('title').textContent=d.disciplina;
  document.getElementById('meta').textContent=`${d.codigo} — ${d.area}`;
  document.getElementById('ementa').textContent=d.ementa;
  makeScene(simType(d),d);
  document.querySelectorAll('.disc').forEach(el=>el.classList.toggle('active', el.dataset.slug===d.slug));
}

function buildCatalog(filter=''){
  const cat=document.getElementById('catalog'); cat.innerHTML='';
  const groups={};
  DISC.forEach(d=>{ if(filter && !d.disciplina.toLowerCase().includes(filter)) return; (groups[d.area]=groups[d.area]||[]).push(d); });
  Object.keys(groups).forEach(area=>{
    const div=document.createElement('div'); div.className='area';
    const h=document.createElement('h3'); h.textContent=area; div.appendChild(h);
    groups[area].forEach(d=>{
      const el=document.createElement('div'); el.className='disc'; el.dataset.slug=d.slug;
      el.innerHTML=`<span class="code">${d.codigo}</span>${d.disciplina}`;
      el.onclick=()=>showDisc(d);
      div.appendChild(el);
    });
    cat.appendChild(div);
  });
}

document.getElementById('search').addEventListener('input',e=>buildCatalog(e.target.value.toLowerCase()));
document.getElementById('reset').onclick=resetCam;
document.getElementById('auto').onclick=()=>{autoRot=!autoRot;};

init3D();
buildCatalog();
if(DISC.length) showDisc(DISC[0]);