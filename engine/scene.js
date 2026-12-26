import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rand=(seed)=>{let a=seed;return()=>((a=Math.imul(1664525,a)+1013904223|0)>>>0)/4294967296;};
const C=(x)=>new THREE.Color(x);
const themes={
 night:{sky:0x0a1726,fog:0x122334,land:0x58675b,rock:0x465564,water:0x2a667c,light:0xc0d9ff,sun:0xeff6ff,hemi:0x7187ac,ambient:0x171e30},
 dawn:{sky:0x3f454f,fog:0x8d7369,land:0x9a8060,rock:0x8b7569,water:0x3c8996,light:0xffbf79,sun:0xffcd8d,hemi:0xb9d9ec,ambient:0x4a382c},
 dusk:{sky:0x1c2635,fog:0x48515b,land:0x857362,rock:0x71675e,water:0x326c80,light:0xf4c28f,sun:0xf9d7a5,hemi:0x8aafcc,ambient:0x312d37},
 soul:{sky:0x0a1d23,fog:0x16333c,land:0x45564d,rock:0x41555b,water:0x28646f,light:0xf0c88a,sun:0xffdca0,hemi:0x93b9c8,ambient:0x0e2028}
};
export class Stage {
 constructor(canvas,frame){
  this.canvas=canvas;this.frame=frame;this.ok=false;this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){frame.classList.add('no-webgl');return;}
  this.ok=true;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.camera=new THREE.PerspectiveCamera(40,1,.1,170);this.current=new THREE.Vector3();this.look=new THREE.Vector3();this.start=performance.now();this.last=0;this.index=-1;
  this.resize=()=>{let w=frame.clientWidth,h=frame.clientHeight;if(w&&h){this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}};new ResizeObserver(this.resize).observe(frame);this.resize();
  this.loop=(now)=>{requestAnimationFrame(this.loop);if(!this.scene||document.hidden||now-this.last<30)return;this.last=now;let t=this.paused?0:(now-this.start)/1000;
    const a=t*.115+this.view.orbit, radius=this.view.radius, v=this.view.target;
    const p=new THREE.Vector3(v.x+Math.sin(a)*radius,v.y+this.view.height+Math.sin(t*.2)*.25,v.z+Math.cos(a)*radius);
    if(this.snap){this.current.copy(p);this.snap=false;}else this.current.lerp(p,.065);
    this.camera.position.copy(this.current);this.camera.lookAt(v.x,v.y,v.z);
    if(this.water){this.water.material.uniforms.uTime.value=t;}
    if(this.particles){this.particles.rotation.y=t*.017;this.particles.position.y=Math.sin(t*.35)*.17;}
    if(this.figures)for(let i=0;i<this.figures.length;i++){let f=this.figures[i];f.rotation.z=f.userData.lean+Math.sin(t*1.35+i*.9)*.016;f.position.y=f.userData.baseY+Math.sin(t*1.4+i)*.015;}
    if(this.halo){this.halo.rotation.z=t*.05;this.halo.scale.setScalar(1+Math.sin(t*.6)*.035);}
    this.renderer.render(this.scene,this.camera);
  };requestAnimationFrame(this.loop);
 }
 dispose(){if(!this.scene)return;const geometries=new Set(),materials=new Set();this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});for(const g of geometries)g.dispose();for(const m of materials){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose();}}
 setSlide(slide,index){if(!this.ok)return;this.dispose();this.index=index;this.start=performance.now();this.snap=true;this.water=null;this.halo=null;this.particles=null;this.figures=[];
  const t=themes[slide.theme]||themes.night;this.theme=t;this.scene=new THREE.Scene();this.scene.background=C(t.sky);this.scene.fog=new THREE.FogExp2(t.fog,.025);this.r=rand(931+index*177);
  this.scene.add(new THREE.HemisphereLight(t.hemi,t.ambient,2.1));
  const key=new THREE.DirectionalLight(t.light,3.0);key.position.set(-8,12,-7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-13;key.shadow.camera.right=13;key.shadow.camera.top=13;key.shadow.camera.bottom=-13;key.shadow.bias=-.00035;key.shadow.normalBias=.05;this.scene.add(key);
  const rim=new THREE.DirectionalLight(0x64b8d1,1.15);rim.position.set(8,5,8);this.scene.add(rim);
  this.sky(slide.theme);this.view={target:new THREE.Vector3(0,1.2,0),height:3.7,radius:12.5,orbit:.35};
  if(['mirror','identity','kneel','prayer','appeal'].includes(slide.scene)){this.landscape(false);this.symbolic(slide.scene);}
  else{this.landscape(true);this.narrative(slide.scene);}
  this.addDust(slide.theme);
  if(this.paused)this.start=performance.now();
 }
 mat(color,roughness=.86,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness,flatShading:true});}
 mesh(geo,mat,pos=[0,0,0],scale=[1,1,1],parent=this.scene){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 sky(theme){const t=this.theme;const glow=new THREE.Mesh(new THREE.SphereGeometry(theme==='dawn'?2.0:1.35,32,20),new THREE.MeshBasicMaterial({color:t.sun}));glow.position.set(theme==='dawn'?-10:-10,theme==='dawn'?6.4:13,-36);this.scene.add(glow);
  if(theme!=='dawn'){const a=[];for(let i=0;i<650;i++){let x=(this.r()-.5)*145,y=5+this.r()*55,z=-30-this.r()*75;a.push(x,y,z);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));this.scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xe7eaf1,size:.11,transparent:true,opacity:.72,sizeAttenuation:true})));}}
 riverCenter(z){return -3.6+Math.sin(z*.13)*1.4;}
 groundY(x,z,river){let edge=river?Math.max(0,Math.abs(x-this.riverCenter(z))-1.45):4;return river?Math.min(.35,edge*.13)+(.10*Math.sin(x*1.1)*Math.cos(z*.65))*(edge>0?1:0) : -.03+.075*Math.cos(x*.7)*Math.sin(z*.8);}
 landscape(river=true){
  const t=this.theme;const g=new THREE.PlaneGeometry(82,100,88,98);g.rotateX(-Math.PI/2);const p=g.attributes.position;const col=[];for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);let base=this.groundY(x,z,river);let d=river?Math.abs(x-this.riverCenter(z)):9;let h=base-(river&&d<1.6?.52*(1-d/1.6):0);let far=Math.max(0,Math.abs(x)-7.5)+Math.max(0,-z-10)*.44;h+=far*(.14+.07*Math.sin(x*.23+z*.18));h+=Math.max(0,Math.abs(x)-12)*(.105*Math.cos(z*.21)*Math.sin(x*.24));p.setY(i,h);let color=C(t.land);color.multiplyScalar(.76+this.r()*.29);if(river&&d<1.85)color.lerp(C(t.rock),.3);col.push(color.r,color.g,color.b);}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();this.mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})); 
  if(river){let verts=[],uvs=[],indices=[];const num=150;for(let i=0;i<num;i++){let z=-50+i*100/(num-1),x=this.riverCenter(z);verts.push(x-1.5,.035,z,x+1.5,.035,z);uvs.push(0,i/5,1,i/5);if(i<num-1){let j=2*i;indices.push(j,j+2,j+1,j+1,j+2,j+3);}}let wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));wg.setIndex(indices);wg.computeVertexNormals();let wm=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uTime:{value:0},uColor:{value:C(t.water)},uLight:{value:C(t.light)}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uTime;uniform vec3 uColor;uniform vec3 uLight;varying vec2 vUv;void main(){float w=sin(vUv.y*6.5+sin(vUv.x*10.+uTime*.4)*1.8-uTime*1.25)*.5+.5;float r=pow(w,9.);float lines=sin(vUv.y*29.+vUv.x*16.+uTime*1.3)*.5+.5;vec3 c=mix(uColor*.57,uColor*1.4+uLight*.11,r*.68+lines*.1);float edge=smoothstep(0.,.1,min(vUv.x,1.-vUv.x));gl_FragColor=vec4(mix(uColor*.42,c,edge),1.);}'});this.water=this.mesh(wg,wm);this.water.castShadow=false;}
  const rm=this.mat(t.rock);for(let i=0;i<85;i++){let x=(this.r()-.5)*35,z=(this.r()-.7)*52;if(river&&Math.abs(x-this.riverCenter(z))<1.8)continue;if(Math.abs(x)<3&&Math.abs(z)<3)continue;let s=.2+this.r()*1.1;let rock=this.mesh(new THREE.DodecahedronGeometry(s,0),rm,[x,this.groundY(x,z,river)+s*.25,z],[1,.45+this.r()*.5,.6+this.r()*.65]);rock.rotation.set(this.r(),this.r()*8,this.r());}
  for(let i=0;i<17;i++){let x=(i%2===0?-1:1)*(6+this.r()*12),z=-6-this.r()*35;this.tree(x,z,river,.65+this.r()*.9);}
  if(river){for(let k=0;k<20;k++){let z=-18+k*1.3,x=this.riverCenter(z)+1.9;for(let j=0;j<3;j++){let h=.17+this.r()*.36,m=this.mesh(new THREE.ConeGeometry(.055,h,3),this.mat(0x62775b),[x+this.r()*.36,this.groundY(x,z,true)+h/2,z+this.r()*.6]);m.rotation.z=(this.r()-.5)*.6;}}}
 }
 tree(x,z,river,s){const y=this.groundY(x,z,river);const group=new THREE.Group();group.position.set(x,y,z);group.scale.setScalar(s);this.scene.add(group);const wood=this.mat(0x594335),leaf=this.mat(0x485944);const trunk=this.mesh(new THREE.CylinderGeometry(.11,.19,1.65,6),wood,[0,.82,0],[1,1,1],group);trunk.rotation.z=.10;for(let i=0;i<6;i++){let a=i*2.4;this.mesh(new THREE.IcosahedronGeometry(.65+this.r()*.25,1),leaf,[Math.cos(a)*.56,1.6+this.r()*.55,Math.sin(a)*.5],[1.15,.66,1.05],group);}}
 limb(parent,a,b,r1,r2,mat){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);let m=this.mesh(new THREE.CylinderGeometry(r2,r1,d.length(),9),mat,A.clone().add(B).multiplyScalar(.5).toArray(),[1,1,1],parent);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
 person(x,z,opt={}){
  const river=opt.river!==false;const y=this.groundY(x,z,river);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=opt.yaw||0;g.userData={baseY:y,lean:opt.lean||0};g.rotation.z=g.userData.lean;this.scene.add(g);this.figures.push(g);
  const robe=this.mat(opt.robe||0xb6a17c),cloak=this.mat(opt.cloak||0x6a6154),skin=this.mat(0x9a6b50),hair=this.mat(0x47362c),belt=this.mat(0x66513a),s=opt.scale||1;
  const kneel=!!opt.kneel,h=kneel?.95:1.45;
  this.mesh(new THREE.CylinderGeometry(.28,.47,h,12),robe,[0,h/2+.085,0],[1,.99,.82],g);
  this.mesh(new THREE.CylinderGeometry(.30,.31,.11,12),belt,[0,h*.69,0],[1,1,.91],g);
  let wrap=this.mesh(new THREE.CylinderGeometry(.30,.43,h*.7,10,1,true,Math.PI*.25,Math.PI*1.4),cloak,[0,h*.52,.025],[1.09,1,1.08],g);wrap.rotation.y=.15;
  this.mesh(new THREE.SphereGeometry(.235,12,9),skin,[0,h+.28,0],[.87,1.12,.91],g);
  this.mesh(new THREE.SphereGeometry(.248,12,8,0,Math.PI*2,0,Math.PI*.66),hair,[0,h+.34,-.024],[.98,1,.96],g);
  this.mesh(new THREE.SphereGeometry(.16,9,7),hair,[0,h+.16,.075],[.90,.63,1.0],g);
  const arm=opt.pose||'rest';
  let a1=[-.28,h*.92,.015],a2=[.28,h*.92,.015];
  let b1,c1,b2,c2;
  if(arm==='pray'){b1=[-.28,h*.62,.29];c1=[-.05,h*.83,.53];b2=[.28,h*.62,.29];c2=[.05,h*.83,.53];}
  else if(arm==='reach'){b1=[-.40,h*.72,.32];c1=[-.38,h*.91,.73];b2=[.40,h*.76,.35];c2=[.32,h*.94,.74];}
  else if(arm==='open'){b1=[-.62,h*.83,.13];c1=[-.87,h,.37];b2=[.62,h*.83,.13];c2=[.87,h,.37];}
  else{b1=[-.40,h*.59,.06];c1=[-.35,h*.38,.14];b2=[.38,h*.58,.06];c2=[.36,h*.35,.15];}
  [[a1,b1,c1],[a2,b2,c2]].forEach(([a,b,c])=>{this.limb(g,a,b,.13,.095,cloak);this.limb(g,b,c,.095,.075,robe);this.mesh(new THREE.SphereGeometry(.085,8,6),skin,c,[.85,1,.9],g);});
  if(!kneel){for(const dx of [-.15,.15])this.mesh(new THREE.BoxGeometry(.19,.115,.40),belt,[dx,.075,.12],[1,1,1],g);}else{this.mesh(new THREE.SphereGeometry(.36,10,8),robe,[0,.1,.27],[1.25,.38,1.15],g);}
  if(opt.staff){const a=[.48-.02,.04,.33],b=[.52,h+.65,.30];this.limb(g,a,b,.035,.028,this.mat(0x6d4e31));}
  g.scale.setScalar(s);if(opt.bright){const lamp=new THREE.PointLight(0xffdb9d,8,5,2);lamp.position.set(0,h+.6,0);g.add(lamp);}return g;
 }
 tent(x,z,scale=1){const y=this.groundY(x,z,true);const mat=this.mat(0x9a8369);this.mesh(new THREE.ConeGeometry(1.2*scale,1.4*scale,4),mat,[x,y+.7*scale,z],[1,1,1.4]);this.mesh(new THREE.BoxGeometry(.18,.65,.04),this.mat(0x46372a),[x,y+.35*scale,z+1.13*scale]);}
 fire(x,z){let y=this.groundY(x,z,true);let mat=this.mat(0x503d30);for(let i=0;i<6;i++){let a=i*Math.PI/3;this.mesh(new THREE.DodecahedronGeometry(.14,0),mat,[x+.36*Math.cos(a),y+.1,z+.36*Math.sin(a)]);}let m=new THREE.MeshBasicMaterial({color:0xffbd69});this.mesh(new THREE.ConeGeometry(.16,.48,7),m,[x,y+.24,z]);let l=new THREE.PointLight(0xff9f46,11,6,2);l.position.set(x,y+.65,z);this.scene.add(l);}
 narrative(type){
  const jac={robe:0xc7b08b,cloak:0x725744},angel={robe:0xd8dccd,cloak:0xc8d9d7,bright:true};
  if(type==='valley'){this.person(-.7,0,{...jac,staff:true,yaw:.38,scale:1.35});this.view={target:new THREE.Vector3(-1.1,1.15,-.5),radius:11.9,height:3.8,orbit:.4};}
  if(type==='journey'){this.person(0,0,{...jac,staff:true,yaw:.25,scale:1.30});for(let i=0;i<9;i++)this.mesh(new THREE.DodecahedronGeometry(.25,0),this.mat(0xb0a18e),[-.2+Math.sin(i*.7)*.3,.11,-i*.65],[1.4,.38,1]);this.view={target:new THREE.Vector3(0,1.15,-1),radius:10.8,height:3.1,orbit:.35};}
  if(type==='camp'){for(let i=0;i<3;i++)this.tent(2.2+i*2.3,-4-i*.7,.8);this.fire(2.6,-2.1);this.person(0,0,{...jac,pose:'pray',kneel:true,scale:1.4,yaw:.25});this.view={target:new THREE.Vector3(.7,1.0,-1.5),radius:12.4,height:4.3,orbit:.7};}
  if(type==='alone'){this.person(-.3,0,{...jac,kneel:true,pose:'pray',scale:1.65,yaw:.4});this.view={target:new THREE.Vector3(-.8,.8,0),radius:9.3,height:2.1,orbit:.5};}
  if(type==='wrestle'){this.person(-.65,0,{...jac,pose:'reach',lean:-.16,yaw:Math.PI/2,scale:1.27});this.person(.75,0,{...angel,pose:'reach',lean:.09,yaw:-Math.PI/2,scale:1.27});this.view={target:new THREE.Vector3(.1,1.3,.0),radius:8.3,height:2.5,orbit:.08};}
  if(type==='walk'){this.person(.1,0,{...jac,staff:true,lean:-.10,yaw:.32,scale:1.5});this.view={target:new THREE.Vector3(0,1.2,-.8),radius:10.0,height:2.5,orbit:.4};}
  if(type==='reunion'){this.person(-.72,0,{...jac,pose:'reach',yaw:Math.PI/2,scale:1.30});this.person(.72,0,{robe:0xaa7858,cloak:0x8b4936,pose:'reach',yaw:-Math.PI/2,scale:1.37});this.view={target:new THREE.Vector3(0,1.28,0),radius:8.7,height:2.2,orbit:.04};}
  if(type==='dawn'){this.person(-.1,0,{...jac,staff:true,pose:'rest',yaw:Math.PI,scale:1.35});this.view={target:new THREE.Vector3(-.6,1.0,-1),radius:12.5,height:4.5,orbit:.14};}
 }
 ring(x,y,z,r){let h=new THREE.Group();h.position.set(x,y,z);let mat=new THREE.MeshBasicMaterial({color:0xffd694,transparent:true,opacity:.7});for(let i=0;i<3;i++){let m=this.mesh(new THREE.TorusGeometry(r+i*.13,.013,6,96),mat,[0,0,0]);this.scene.remove(m);h.add(m);m.rotation.x=Math.PI/2;}this.scene.add(h);this.halo=h;}
 tablet(x,z,word,sub,color){const rock=this.mat(color,.75,.08);const p=new THREE.Group();p.position.set(x,.4,z);this.scene.add(p);this.mesh(new THREE.BoxGeometry(1.8,.35,1.25),this.mat(0x354344),[0,.0,0],[1,1,1],p);this.mesh(new THREE.BoxGeometry(1.58,2.30,.30),rock,[0,1.47,0],[1,1,1],p);let canvas=document.createElement('canvas');canvas.width=512;canvas.height=700;let ctx=canvas.getContext('2d');ctx.clearRect(0,0,512,700);ctx.strokeStyle='#f7d9a0';ctx.lineWidth=4;ctx.strokeRect(25,25,462,650);ctx.fillStyle='#f7d9a0';ctx.textAlign='center';ctx.font='bold 84px Georgia';ctx.fillText(word,256,335);ctx.font='35px Arial';ctx.fillText(sub,256,405);let tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;let m=this.mesh(new THREE.PlaneGeometry(1.56,2.2),new THREE.MeshBasicMaterial({map:tex,transparent:true}),[0,1.47,.156],[1,1,1],p);m.castShadow=false;return p;}
 symbolic(type){
  if(type==='identity'){this.tablet(-1.15,0,'ESAÚ','GÊNESIS 27',0x655345);this.tablet(1.15,0,'JACÓ','GÊNESIS 32',0x335d61);this.view={target:new THREE.Vector3(0,1.45,0),radius:8.6,height:2.0,orbit:.07};return;}
  if(type==='mirror'){let p=new THREE.Group();p.position.set(0,1.66,-.35);this.scene.add(p);let gold=this.mat(0xba8d4f,.36,.65);this.mesh(new THREE.BoxGeometry(2.8,3.3,.24),gold,[0,0,0],[1,1,1],p);let m=new THREE.MeshStandardMaterial({color:0x5b8b9b,roughness:.17,metalness:.9});this.mesh(new THREE.BoxGeometry(2.55,3.05,.07),m,[0,0,.16],[1,1,1],p);this.mesh(new THREE.BoxGeometry(2.99,.24,1.4),this.mat(0x4c4c42),[0,-1.62,0],[1,1,1],p);this.person(-1.5,1.4,{river:false,yaw:.75,scale:1.2,robe:0xbca381,cloak:0x76614f});this.ring(0,.12,0,1.8);this.view={target:new THREE.Vector3(-.1,1.35,0),radius:9.5,height:2.5,orbit:.4};return;}
  if(type==='kneel'||type==='prayer'||type==='appeal'){this.person(0,0,{river:false,kneel:true,pose:type==='appeal'?'open':'pray',scale:1.65,robe:0xcbb38a,cloak:0x81674c,yaw:.2});this.ring(0,.11,0,1.3);let p=new THREE.PointLight(0xffd6a1,8,8,2);p.position.set(0,2.8,-1.5);this.scene.add(p);let beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,1.25,6,48,1,true),new THREE.MeshBasicMaterial({color:0xffdcb0,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));beam.position.set(0,3.1,0);this.scene.add(beam);this.view={target:new THREE.Vector3(0,1.0,0),radius:8.8,height:2.5,orbit:.30};}
 }
 addDust(theme){const a=[];for(let i=0;i<300;i++)a.push((this.r()-.5)*15,.15+this.r()*6,(this.r()-.5)*17);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const mat=new THREE.PointsMaterial({color:theme==='dawn'?0xffc582:0xf1dab3,size:.042,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending});this.particles=new THREE.Points(geo,mat);this.scene.add(this.particles);}
}
