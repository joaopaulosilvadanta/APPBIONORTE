import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const DISC = window.DISCIPLINAS || [];
const SUPABASE_URL='https://wjwyenpeljbdbcgafrcf.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indqd3llbnBlbGpiZGJjZ2FmcmNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0MTQ0NTUsImV4cCI6MjExMzk5MDQ1NX0.zqABQd6bszbSZw2jjz5vdcu6qLGr5LvoRMjjPu13w3s';
function getSupabaseClient(){ if(window.__sb) return window.__sb; if(window.supabase){ window.__sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); window.__supabaseClient = window.__sb; return window.__sb; } return null; }
window.getSupabaseClient = getSupabaseClient;
const supabaseClient = getSupabaseClient();
window.__supabaseClient = supabaseClient;
let scene, camera, renderer, pmrem, envMap, animId, autoRot=false, currentMeshes=[], animatables=[], clock=new THREE.Clock();
let speedMul=1, scaleMul=1, baseColor='#38bdf8';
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
  if(/bases ecológicas/.test(t)) return 'ecobases';
  if(/biodiversidade microbiana|microbiana/.test(t)) return 'microbiodiv';
  if(/biologia da conservaç/.test(t)) return 'conservbio';
  if(/controle biológico/.test(t)) return 'biocontrol';
  if(/etnobotânica/.test(t)) return 'ethnobot';
  if(/genética da conservaç/.test(t)) return 'genconserv';
  if(/inventário/.test(t)) return 'inventory';
  if(/manejo de recursos/.test(t)) return 'resources';
  if(/métodos moleculares de análise/.test(t)) return 'molmethods';
  if(/recuperação de áreas/.test(t)) return 'restoration';
  if(/sistemas agroflorestais/.test(t)) return 'agroforest';
  if(/sistemática e taxonomia/.test(t)) return 'taxonomy';
  if(/biodiversidade vegetal/.test(t)) return 'plantbiodiv';
  if(/educação ambiental/.test(t)) return 'enviroedu';
  if(/geoinformação|representação gráfica/.test(t)) return 'geoinfo';
  if(/florest|ecol|conserva|biodivers|amazô/.test(t)) return 'forest';
  if(/biodiversidade amazônica/.test(t)) return 'amazondisc';
  if(/bionegócios/.test(t)) return 'biobiz';
  if(/prospecção/.test(t)) return 'prospection';
  if(/laboratório de apoio/.test(t)) return 'labsupport';
  if(/laborat|equipamento/.test(t)) return 'lab';
  if(/bioinform/.test(t)) return 'bioinfo';
  if(/cultivo.*animal/.test(t)) return 'cellanim';
  if(/cultivo.*vegetal/.test(t)) return 'cellveg';
  if(/farmacolog/.test(t)) return 'pharmaco';
  if(/melhoramento/.test(t)) return 'improvement';
  if(/métodos avançados de diagnóstico|diagnóstico/.test(t)) return 'diagnostic';
  if(/purificaç/.test(t)) return 'purification';
  if(/quimica biorg|bioorgânica/.test(t)) return 'bioorg';
  if(/química de produtos naturais|produtos naturais/.test(t)) return 'naturalprod';
  if(/micologia/.test(t)) return 'mycology';
  if(/estatística/.test(t)) return 'stats';
  if(/caracterização de biomol/.test(t)) return 'biomol';
  if(/engenharia genética/.test(t)) return 'geneng';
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
  const group=new THREE.Group(); group.scale.setScalar(scaleMul); add(group); animatables.push({obj:group,kind:'spin',speed:0.15+R()*0.3});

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
  } else if(type==='bioinfo'){
    // DNA sequence bars + data grid
    for(let i=0;i<40;i++){
      const h=0.5+R()*2; const b=new THREE.Mesh(new THREE.BoxGeometry(0.3,h,0.3),mat(palette[i%3],{emissive:palette[i%3],emissiveIntensity:0.2}));
      b.position.set((i-20)*0.4,h/2,0); group.add(b);
    }
    for(let i=0;i<200;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,6),mat(0x22d3ee));p.position.set((R()-0.5)*16,(R()-0.5)*6,(R()-0.5)*4-2);group.add(p);}
  } else if(type==='cellanim'){
    const base=new THREE.Mesh(new THREE.SphereGeometry(2.2,48,48),new THREE.MeshPhysicalMaterial({color:0xfca5a5,transparent:true,opacity:0.3,transmission:0.5}));
    group.add(base);
    for(let i=0;i<30;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(0.25+R()*0.2,16,16),mat(palette[0]));c.position.set((R()-0.5)*3,(R()-0.5)*3,(R()-0.5)*3);group.add(c);}
  } else if(type==='cellveg'){
    // plant cell with chloroplasts
    const wall=new THREE.Mesh(new THREE.BoxGeometry(4,2.5,3),new THREE.MeshPhysicalMaterial({color:0x86efac,transparent:true,opacity:0.25,transmission:0.4}));
    group.add(wall);
    for(let i=0;i<12;i++){const ch=new THREE.Mesh(new THREE.SphereGeometry(0.25,12,12),mat(0x22c55e,{emissive:0x0a3322,emissiveIntensity:0.4}));ch.position.set((R()-0.5)*3,(R()-0.5)*2,(R()-0.5)*2.5);group.add(ch);}
    const vac=new THREE.Mesh(new THREE.SphereGeometry(1.0,24,24),new THREE.MeshPhysicalMaterial({color:0x93c5fd,transparent:true,opacity:0.3,transmission:0.6})); group.add(vac);
  } else if(type==='pharmaco'){
    // pill/capsule molecules
    for(let i=0;i<15;i++){
      const cap=new THREE.Mesh(new THREE.CapsuleGeometry(0.4,1.2,8,16),mat(palette[i%2],{roughness:0.2,clearcoat:1}));
      cap.position.set((R()-0.5)*8,(R()-0.5)*4,(R()-0.5)*8); cap.rotation.set(R()*Math.PI,R()*Math.PI,0); group.add(cap);
    }
  } else if(type==='improvement'){
    // chromosome pairs
    for(let i=0;i<12;i++){
      const c=new THREE.Mesh(new THREE.TorusGeometry(0.6,0.12,12,32),mat(palette[0],{emissive:palette[0],emissiveIntensity:0.2}));
      c.position.set((i-6)*1.2,0,0); c.rotation.x=R()*Math.PI; group.add(c);
    }
  } else if(type==='diagnostic'){
    // test tubes with results
    for(let i=0;i<8;i++){
      const t=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,1.6,16),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:0.4,transmission:0.8}));
      t.position.set(-3.5+i*1,0.8,0); group.add(t);
      const liq=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.9,16),mat(palette[i%3],{transparent:true,opacity:0.85})); liq.position.set(-3.5+i*1,0.5,0); group.add(liq);
    }
  } else if(type==='purification'){
    // column chromatography
    const col=new THREE.Mesh(new THREE.CylinderGeometry(0.8,0.8,5,32),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:0.35,transmission:0.7}));
    group.add(col);
    for(let i=0;i<60;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(0.12,10,10),mat(palette[i%3]));b.position.set((R()-0.5)*1.2,(R()-0.5)*4,(R()-0.5)*1.2);group.add(b);}
  } else if(type==='bioorg'){
    // organic molecule chains
    for(let i=0;i<5;i++){
      const pts=[]; for(let j=0;j<20;j++) pts.push(new THREE.Vector3(j*0.4,Math.sin(j*0.5+i)*0.8,Math.cos(j*0.5+i)*0.8));
      const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,0.12,12,false);
      const m=new THREE.Mesh(geo,mat(palette[i%3],{roughness:0.3})); group.add(m);
    }
  } else if(type==='naturalprod'){
    // plant leaves + molecules
    for(let i=0;i<20;i++){
      const leaf=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.6),mat(0x22c55e,{side:THREE.DoubleSide,transparent:true,opacity:0.85}));
      leaf.position.set((R()-0.5)*8, (R()-0.5)*4, (R()-0.5)*8); leaf.rotation.set(R()*Math.PI,R()*Math.PI,0); group.add(leaf);
    }
    for(let i=0;i<30;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,12),mat(palette[1]));s.position.set((R()-0.5)*8,(R()-0.5)*4,(R()-0.5)*8);group.add(s);}
  } else if(type==='mycology'){
    // mushroom-like structures
    for(let i=0;i<18;i++){
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,1.2,12),mat(0xd6d3d1,{roughness:0.9})); const x=(R()-0.5)*12,z=(R()-0.5)*12; stem.position.set(x,0.6,z); group.add(stem);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.7,16,16,0,Math.PI*2,0,Math.PI/2),mat(new THREE.Color().setHSL(0.05+R()*0.1,0.7,0.45),{roughness:0.7})); cap.position.set(x,1.2,z); group.add(cap);
    }
  } else if(type==='stats'){
    // 3D bar chart
    for(let i=0;i<12;i++){
      const h=0.5+R()*3; const b=new THREE.Mesh(new THREE.BoxGeometry(0.6,h,0.6),mat(palette[i%3],{metalness:0.3}));
      b.position.set((i-6)*1.1,h/2,0); group.add(b);
    }
  } else if(type==='biomol'){
    // protein ribbon
    const pts=[]; for(let i=0;i<40;i++) pts.push(new THREE.Vector3(Math.cos(i*0.4)*2,i*0.2,Math.sin(i*0.4)*2));
    const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,0.25,16,false);
    const m=new THREE.Mesh(geo,mat(palette[0],{roughness:0.3,transmission:0.2})); group.add(m);
  } else if(type==='geneng'){
    // CRISPR-like: DNA + scissors
    for(let s=0;s<2;s++){const pts=[];for(let i=0;i<80;i++){const a=i*0.3+s*Math.PI;pts.push(new THREE.Vector3(Math.cos(a)*2,i*0.1,Math.sin(a)*2));}const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,0.12,12,false);group.add(new THREE.Mesh(geo,mat(s?0x22c55e:0x38bdf8)));}
    const sc=new THREE.Mesh(new THREE.BoxGeometry(0.1,2,0.6),mat(0xef4444,{metalness:0.8})); sc.position.set(2.5,4,0); sc.rotation.z=0.4; group.add(sc);
  } else if(type==='ecobases'){
    for(let i=0;i<5;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1+i*0.6,0.08,12,48),mat(palette[i%3]));ring.rotation.x=Math.PI/2;ring.position.y=i*0.3;group.add(ring);}
  } else if(type==='microbiodiv'){
    for(let i=0;i<40;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(0.2+R()*0.3,12,12),mat(palette[i%3],{emissive:palette[i%3],emissiveIntensity:0.3}));s.position.set((R()-0.5)*8,(R()-0.5)*8,(R()-0.5)*8);group.add(s);}
  } else if(type==='conservbio'){
    const earth=new THREE.Mesh(new THREE.SphereGeometry(2.5,48,48),mat(0x3b82f6,{roughness:0.6}));group.add(earth);
    for(let i=0;i<15;i++){const a=new THREE.Mesh(new THREE.SphereGeometry(0.15,10,10),mat(0x22c55e));a.position.set((R()-0.5)*5,(R()-0.5)*5,(R()-0.5)*5);group.add(a);}
  } else if(type==='biocontrol'){
    for(let i=0;i<25;i++){const bug=new THREE.Mesh(new THREE.SphereGeometry(0.3,12,12),mat(0xef4444));bug.position.set((R()-0.5)*10,(R()-0.5)*4,(R()-0.5)*10);group.add(bug);}
    for(let i=0;i<15;i++){const pred=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.8,8),mat(0x22c55e));pred.position.set((R()-0.5)*10,(R()-0.5)*4,(R()-0.5)*10);group.add(pred);}
  } else if(type==='ethnobot'){
    for(let i=0;i<20;i++){const leaf=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.7),mat(0x22c55e,{side:THREE.DoubleSide,transparent:true,opacity:0.85}));leaf.position.set((R()-0.5)*9,(R()-0.5)*5,(R()-0.5)*9);leaf.rotation.set(R()*Math.PI,R()*Math.PI,0);group.add(leaf);}
  } else if(type==='genconserv'){
    for(let i=0;i<10;i++){const c=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.08,10,24),mat(palette[i%2]));c.position.set((i-5)*1.3,0,0);c.rotation.x=R()*Math.PI;group.add(c);}
  } else if(type==='inventory'){
    for(let i=0;i<60;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,8),mat(palette[i%3]));p.position.set((R()-0.5)*12,(R()-0.5)*6,(R()-0.5)*12);group.add(p);}
  } else if(type==='resources'){
    const terrain=new THREE.Mesh(new THREE.PlaneGeometry(20,20,20,20),new THREE.MeshStandardMaterial({color:0x16a34a,wireframe:true}));terrain.rotation.x=-Math.PI/2;group.add(terrain);
  } else if(type==='molmethods'){
    for(let i=0;i<5;i++){const helix=new THREE.Mesh(new THREE.TorusKnotGeometry(0.8,0.15,64,12),mat(palette[i%3]));helix.position.set((i-2)*2.5,0,0);group.add(helix);}
  } else if(type==='restoration'){
    for(let i=0;i<30;i++){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,1+R()*2,8),mat(0x8b5a2b));const x=(R()-0.5)*14,z=(R()-0.5)*14;t.position.set(x,t.scale.y/2+0.5,z);group.add(t);const crown=new THREE.Mesh(new THREE.SphereGeometry(0.5,10,10),mat(0x22c55e));crown.position.set(x,2,z);group.add(crown);}
  } else if(type==='agroforest'){
    for(let i=0;i<12;i++){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,3,8),mat(0x78350f));const x=(i-6)*1.5,z=(i%2?1:-1)*2;trunk.position.set(x,1.5,z);group.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(1,12,12),mat(0x16a34a));crown.position.set(x,3.5,z);group.add(crown);}
  } else if(type==='taxonomy'){
    for(let i=0;i<8;i++){const box=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.8,0.8),mat(palette[i%3]));box.position.set((i-4)*1.6,0.9,0);group.add(box);}
  } else if(type==='plantbiodiv'){
    for(let i=0;i<25;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(0.4,1.5,8),mat(0x16a34a));p.position.set((R()-0.5)*12,0.75,(R()-0.5)*12);group.add(p);}
  } else if(type==='enviroedu'){
    const globe=new THREE.Mesh(new THREE.SphereGeometry(2,48,48),mat(0x3b82f6));group.add(globe);for(let i=0;i<20;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(0.08,8,8),mat(0x22c55e));d.position.set((R()-0.5)*4,(R()-0.5)*4,(R()-0.5)*4);group.add(d);}
  } else if(type==='geoinfo'){
    const grid=new THREE.Mesh(new THREE.PlaneGeometry(16,16,16,16),new THREE.MeshStandardMaterial({color:0x3b82f6,wireframe:true}));grid.rotation.x=-Math.PI/2;group.add(grid);
    for(let i=0;i<10;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(0.4,1+R()*2,0.4),mat(0xf59e0b));bar.position.set((R()-0.5)*12,0.5,(R()-0.5)*12);group.add(bar);}
  } else if(type==='amazondisc'){
    for(let i=0;i<40;i++){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,2+R()*3,8),mat(0x6b4226));const x=(R()-0.5)*16,z=(R()-0.5)*16;t.position.set(x,t.scale.y, z);group.add(t);const c=new THREE.Mesh(new THREE.SphereGeometry(0.8+R()*0.8,12,12),mat(0x22c55e));c.position.set(x,3,z);group.add(c);}
    const river=new THREE.Mesh(new THREE.PlaneGeometry(20,4),new THREE.MeshStandardMaterial({color:0x3b82f6,transparent:true,opacity:0.6}));river.rotation.x=-Math.PI/2;river.position.y=0.01;group.add(river);
  } else if(type==='biobiz'){
    for(let i=0;i<6;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(0.8,1+R()*3,0.8),mat(palette[i%3],{metalness:0.4}));bar.position.set((i-3)*1.6,0.5,0);group.add(bar);}
    for(let i=0;i<20;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,8),mat(0xfbbf24));p.position.set((R()-0.5)*10,(R()-0.5)*4,(R()-0.5)*6);group.add(p);}
  } else if(type==='prospection'){
    for(let i=0;i<15;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(0.4+R()*0.6,0),mat(0x78716c));rock.position.set((R()-0.5)*10,(R()-0.5)*4,(R()-0.5)*10);group.add(rock);}
    for(let i=0;i<20;i++){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.25,0),mat(palette[i%3],{metalness:0.9,roughness:0.1,clearcoat:1}));gem.position.set((R()-0.5)*10,(R()-0.5)*4,(R()-0.5)*10);group.add(gem);}
  } else if(type==='labsupport'){
    const bench=new THREE.Mesh(new THREE.BoxGeometry(10,0.5,4),mat(0x94a3b8,{roughness:0.4,metalness:0.3}));bench.position.y=0.25;group.add(bench);
    for(let i=0;i<6;i++){const eq=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,1.2),mat(palette[i%3],{metalness:0.5}));eq.position.set(-4+i*1.6,1.1,0);group.add(eq);}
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
  const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.dampingFactor=0.08; controls.autoRotate=false; window._controls=controls;
  const composer=new EffectComposer(renderer); window._composer=composer;
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(viewer.clientWidth,viewer.clientHeight),0.9,0.4,0.2); window._bloom=bloom; composer.addPass(bloom);
  const animate=()=>{
    animId=requestAnimationFrame(animate);
    const dt=clock.getDelta()*speedMul; const t=clock.getElapsedTime();
    animatables.forEach(a=>{
      if(a.kind==='spin') a.obj.rotation.y += (a.speed||0.2)*dt*(autoRot?3:1);
      if(a.kind==='pulse') a.obj.scale.setScalar(1+Math.sin(t*2)*0.06);
      if(a.kind==='points') a.obj.rotation.y += 0.05*dt;
    });
    controls.update();
    composer.render();
  };
  animate();
  window.addEventListener('resize',()=>{if(!renderer)return;camera.aspect=viewer.clientWidth/viewer.clientHeight;camera.updateProjectionMatrix();renderer.setSize(viewer.clientWidth,viewer.clientHeight);if(window._composer)window._composer.setSize(viewer.clientWidth,viewer.clientHeight);});
}

function resetCam(){camera.position.set(8,7,8); camera.lookAt(0,0,0); if(window._controls){window._controls.reset();}}

let activeDisc=null;
function showDisc(d){
  activeDisc=d;
  document.getElementById('title').textContent=d.disciplina;
  document.getElementById('meta').textContent=`${d.codigo} — ${d.area}`;
  document.getElementById('ementa').textContent=d.ementa;
  makeScene(simType(d),d);
  document.querySelectorAll('.disc').forEach(el=>el.classList.toggle('active', el.dataset.slug===d.slug));
  if(window.supabase){ if(!window.__sb) window.__sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY); const sc=window.__sb; sc.from('biolab_progress').insert({discipline_slug:d.slug}).then(r=>{if(r.error)console.error('progress err',r.error);}); sc.from('biolab_interactions').insert({discipline_slug:d.slug,action:'view'}).then(r=>{if(r.error)console.error('interact err',r.error);}); }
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
document.getElementById('bloom').onclick=()=>{if(window._bloom){window._bloom.enabled=!window._bloom.enabled;}};
document.getElementById('speed').oninput=e=>{speedMul=parseFloat(e.target.value);};
document.getElementById('bloomstr').oninput=e=>{if(window._bloom)window._bloom.strength=parseFloat(e.target.value);};
document.getElementById('scale').oninput=e=>{scaleMul=parseFloat(e.target.value); if(currentMeshes[1]) currentMeshes[1].scale.setScalar(scaleMul);};
document.getElementById('fullscreen').onclick=()=>{if(!document.fullscreenElement) viewer.requestFullscreen(); else document.exitFullscreen();};
document.getElementById('fav').onclick=async()=>{ if(!activeDisc) return; if(window.supabase){ if(!window.__sb) window.__sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY); const sc=window.__sb; await sc.from('biolab_favorites').insert({discipline_slug:activeDisc.slug}); await sc.from('biolab_interactions').insert({discipline_slug:activeDisc.slug,action:'favorite'}); } alert('Favoritado: '+activeDisc.disciplina);};

function showLab(name){
  document.getElementById('title').textContent=name;
  document.getElementById('meta').textContent='Laboratório BIONORTE';
  document.getElementById('ementa').textContent='Laboratório de pesquisa. Equipamentos: microscópio, centrífuga, espectrômetro, incubadora. Uso: seguir protocolos de segurança, calibrar equipamentos, registrar resultados.';
  makeScene('lab', {slug:name.toLowerCase().replace(/\\s+/g,'-')});
  document.querySelectorAll('.disc').forEach(el=>el.classList.remove('active'));
}
const LABS = ["Centro Universitário do Maranhão","Embrapa Acre","EMBRAPA Agrossilvipastoril - MT","EMBRAPA Amazônia Oriental - PA","Embrapa Rondônia","Fundação Oswaldo Cruz - RO","Instituto Evandro Chagas","Instituto Federal de Educação, Ciência e Tecnologia de Mato Grosso","Instituto Federal de Educação, Ciência e Tecnologia de Rondônia","Instituto Federal de Educação, Ciência e Tecnologia do Amapá","Instituto Federal de Educação, Ciência e Tecnologia do Maranhão","Instituto Federal do Acre","Instituto Nacional de Pesquisas da Amazônia","Instituto Tecnológico Vale - Desenvolvimento Sustentável","Museu Paraense Emilio Goeldi","Universidade do Estado de Mato Grosso","Universidade do Estado do Amapá","Universidade do Estado do Amazonas","Universidade Estadual da Região Tocantina do Maranhão","Universidade Estadual do Maranhão","Universidade Federal de Mato Grosso","Universidade Federal de Rondônia","Universidade Federal de Roraima","Universidade Federal do Acre","Universidade Federal do Amapá","Universidade Federal do Amazonas","Universidade Federal do Maranhão","Universidade Federal do Oeste do Pará","Universidade Federal do Pará","Universidade Federal do Sul e Sudeste do Pará","Universidade Federal do Tocantins","Universidade Federal Rural da Amazônia"];
function buildLabsCatalog(){
  const cat=document.getElementById('catalog');
  const div=document.createElement('div'); div.className='area';
  const h=document.createElement('h3'); h.textContent='Laboratórios'; div.appendChild(h);
  LABS.forEach(name=>{
    const el=document.createElement('div'); el.className='disc';
    el.innerHTML=`🔬 ${name}`;
    el.onclick=()=>showLab(name);
    div.appendChild(el);
  });
  cat.appendChild(div);
}
init3D();
buildCatalog();
window.buildLabsCatalog = buildLabsCatalog;
function tryBuildLabs(){ if(document.getElementById('catalog')){ buildLabsCatalog(); } else { setTimeout(tryBuildLabs, 300); } }
window.addEventListener('load', tryBuildLabs);
tryBuildLabs();
if(DISC.length) showDisc(DISC[0]);