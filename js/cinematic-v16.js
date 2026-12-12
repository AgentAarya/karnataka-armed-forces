/* SENTINEL XVI: timed GLB reveals, scroll-safe touch orbit, and accessible controls. */
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const reduced=matchMedia("(prefers-reduced-motion: reduce)"),intro=document.getElementById("intro");
let imports;const loadThree=()=>imports??=Promise.all([import("three"),import("three/addons/loaders/GLTFLoader.js"),import("three/addons/controls/OrbitControls.js"),import("three/addons/environments/RoomEnvironment.js")]).catch(e=>{imports=null;throw e});
const exhibits=[];let frame=0,last=0;function viewportMetrics(){const root=document.documentElement,header=document.querySelector(".topbar");root.style.setProperty("--flag-header",Math.ceil(header.getBoundingClientRect().height)+"px");root.style.setProperty("--flag-width",root.clientWidth+"px")}viewportMetrics();window.addEventListener("resize",viewportMetrics,{passive:true});if("ResizeObserver"in window)new ResizeObserver(viewportMetrics).observe(document.querySelector(".topbar"));
function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
function tick(now){frame=0;const dt=Math.min(.05,last?(now-last)/1000:.016);last=now;let again=false;for(const x of exhibits){if((x.visible||document.fullscreenElement===x.view||x.view.classList.contains("is-expanded"))&&intro.hidden){x.updateScroll();if(x.render(dt,now))again=true}}if(again)wake();else last=0}
const camPaths={jet:[[.35,1.0,6.8],[3.7,1.25,4.9],[2.0,5.1,-2.6],[-3.8,1.4,-5.1]],ship:[[4.2,1.75,5.6],[1.7,5.4,4.3],[-4.3,2.0,3.9],[-4.9,2.2,-4.0]]};
class Exhibit{
constructor(el){this.el=el;this.kind=el.dataset.exhibit;this.view=el.querySelector(".cin-viewport");this.layout=el.querySelector(".cin-layout");this.pin=el.querySelector(".cin-pin");this.sceneButtons=[...el.querySelectorAll("[data-flagship-stage]")];this.mount=el.querySelector(".cin-webgl");this.steps=[...el.querySelectorAll(".cin-step")];this.state=el.querySelector(".cin-state");this.fallback=el.querySelector(".cin-fallback");this.orbitBtn=el.querySelector(".cin-orbit");this.resetBtn=el.querySelector(".cin-reset");this.fullBtn=el.querySelector(".cin-full");this.fullBtn.setAttribute("aria-pressed","false");this.visible=false;this.loading=false;this.ready=false;this.failed=false;this.progress=0;this.shown=0;this.stage=-1;this.manual=false;this.orbit=false;this.autoRotate=!reduced.matches;this.dragging=false;this.resumeAt=0;this.zoom=1;this.fitDistance=0;this.clock=0;this.zoomIn=el.querySelector('.cin-zoom-in');this.zoomOut=el.querySelector('.cin-zoom-out');
this.steps.forEach((s,i)=>s.querySelector("button").addEventListener("click",()=>{this.manual=true;this.progress=i;this.setStage(i);wake()}));
this.orbitBtn.addEventListener("click",()=>{this.autoRotate=!this.autoRotate;this.resumeAt=0;this.syncOrbit();wake()});this.resetBtn.addEventListener("click",()=>{if(!this.ready)return;this.zoom=1;if(this.revealing)this.finishReveal();this.fitDistance=0;this.resumeAt=0;this.autoRotate=!reduced.matches;this.frameModel(0,1);this.controls.update();this.syncOrbit();wake()});this.zoomIn.addEventListener("click",()=>this.changeZoom(.82));this.zoomOut.addEventListener("click",()=>this.changeZoom(1.22));
this.fullBtn.disabled = true;
this.fullBtn.addEventListener("click", async () => {
 if (this.view.classList.contains("is-expanded")) {
  this.expand(false);
  return;
 }
 if (document.fullscreenElement === this.view) {
  await document.exitFullscreen().catch(() => this.syncFullscreen());
  return;
 }
 if (!this.ready) return;
 try {
  await this.view.requestFullscreen();
 } catch {
  if (this.ready) this.expand(true);
 }
});
document.addEventListener("fullscreenchange", () => this.syncFullscreen());
document.addEventListener("keydown", event => {
 if (event.key === "Escape" && this.view.classList.contains("is-expanded")) {
  this.expand(false);
 }
});
el.querySelector(".cin-retry").addEventListener("click",()=>this.load());el.querySelector(".cin-file").addEventListener("change",e=>{const file=e.target.files?.[0];if(file){this.load(file);e.target.value=""}});
this.sceneButtons.forEach(b=>b.addEventListener("click",()=>{this.manual=true;this.progress=Number(b.dataset.flagshipStage);this.setStage(this.progress);wake()}));this.setStage(0);this.setupReveal()}


syncFullscreen() {
 const expanded = document.fullscreenElement === this.view || this.view.classList.contains("is-expanded");
 this.fullBtn.textContent = expanded ? "EXIT FULLSCREEN" : "FULLSCREEN";
 this.fullBtn.setAttribute("aria-pressed", String(expanded));
 this.fullBtn.disabled = !expanded && !this.ready;
 this.resize?.();
 wake();
}
expand(on) {
 this.view.classList.toggle("is-expanded", on);
 this.syncFullscreen();
 if (!on) this.fullBtn.focus({preventScroll:true});
}
resetReveal() {
 this.elapsed = 0;
 this.played = false;
 this.revealing = true;
 this.revealPaused = false;
 this.pauseReveal.textContent = "PAUSE REVEAL";
 this.pauseReveal.setAttribute("aria-pressed", "false");
 this.pauseReveal.disabled = !this.ready;
 this.dragging = false;
 this.resumeAt = 0;
 this.fitDistance = 0;
 this.stage = -1;
 this.setStage(0);
 this.zoom = 1;
 this.autoRotate = !reduced.matches;
 this.view.classList.add("is-revealing");
 this.skipBtn.disabled = !this.ready;
 this.syncOrbit();
}
bindTouch(canvas){
const points=new Map();let intent=null,baseline=0;
const dist=()=>{const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const startOrbit = () => {
 if (this.revealing) {
  this.frameModel(0, 1);
  this.finishReveal();
 }
 this.dragging = true;
 wake();
};
const start = e => {
 if (e.pointerType !== "touch") return;
 e.stopImmediatePropagation();
 if (!this.ready) return;
 points.set(e.pointerId, {x:e.clientX, y:e.clientY, startX:e.clientX, startY:e.clientY});
 try { canvas.setPointerCapture(e.pointerId); } catch {}
 if (points.size === 1) intent = null;
 if (points.size === 2) {
  intent = "pinch";
  baseline = Math.max(1, dist());
  startOrbit();
 }
};
const move=e=>{if(e.pointerType!=="touch")return;e.stopImmediatePropagation();const p=points.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(points.size===2){const d=Math.max(1,dist());this.changeZoom(baseline/d);baseline=d;return}if(points.size!==1||intent==="vertical")return;
if(intent===null){const x=Math.abs(p.x-p.startX),y=Math.abs(p.y-p.startY);if(Math.max(x,y)<8)return;intent=x>y?"horizontal":"vertical";if(intent==="horizontal")startOrbit()}
if(intent==="horizontal"){const T=this.T,c=this.camera,target=this.controls.target,s=new T.Spherical().setFromVector3(c.position.clone().sub(target));s.theta-=dx*.009;s.phi=clamp(s.phi-dy*.006,.24,Math.PI*.48);c.position.copy(target).add(new T.Vector3().setFromSpherical(s));c.lookAt(target);this.fitDistance=0;wake()}};
const end=e=>{if(e.pointerType!=="touch")return;e.stopImmediatePropagation();if(!points.delete(e.pointerId))return;if(points.size===1){const p=[...points.values()][0];p.startX=p.x;p.startY=p.y;intent=null}if(points.size===0){intent=null;this.dragging=false;this.resumeAt=performance.now()+1800;wake()}};
for(const [name,fn] of [["pointerdown",start],["pointermove",move],["pointerup",end],["pointercancel",end],["lostpointercapture",end]])canvas.addEventListener(name,fn,{capture:true,passive:true});
canvas.addEventListener("click",()=>{if(this.ready&&this.revealing){this.frameModel(0,1);this.finishReveal()}});
}

setupReveal(){
this.revealing=true;this.played=false;this.elapsed=0;this.revealPaused=false;
this.replayBtn=this.el.querySelector(".cin-replay");this.skipBtn=this.el.querySelector(".cin-skip");
this.help=document.createElement("p");this.help.className="cin-help";this.help.id=this.kind+"-gesture-help";
this.help.textContent="Drag sideways to rotate · Pinch to zoom · Swipe vertically to continue. Keyboard: arrows rotate, + / − zoom, Space pauses rotation.";
this.view.append(this.help);this.view.classList.add("is-revealing");
this.replayBtn.addEventListener("click", () => {
 if (!this.ready) return;
 this.resetReveal();
 wake();
});
this.skipBtn.addEventListener("click",()=>{if(this.ready&&this.revealing){this.frameModel(0,1);this.finishReveal()}});
this.pauseReveal=document.createElement("button");this.pauseReveal.type="button";this.pauseReveal.className="cin-pause-reveal";this.pauseReveal.textContent="PAUSE REVEAL";this.pauseReveal.setAttribute("aria-pressed","false");
this.replayBtn.after(this.pauseReveal);this.pauseReveal.disabled=true;
this.pauseReveal.addEventListener("click",()=>{this.revealPaused=!this.revealPaused;this.pauseReveal.textContent=this.revealPaused?"RESUME REVEAL":"PAUSE REVEAL";this.pauseReveal.setAttribute("aria-pressed",String(this.revealPaused));wake()});
this.sceneButtons.forEach(b=>b.addEventListener("click",()=>{if(!this.ready)this.load();else this.finishReveal()}));
}
finishReveal(){
if(!this.ready)return;this.elapsed=3.5;this.revealing=false;this.played=true;this.revealPaused=false;this.view.classList.remove("is-revealing");this.skipBtn.disabled=true;this.pauseReveal.disabled=true;this.pauseReveal.textContent="PAUSE REVEAL";this.pauseReveal.setAttribute("aria-pressed","false");this.setStage(3);this.view.querySelector(".cin-caption h4").textContent=this.kind==="jet"?"HAL TEJAS":"AIRCRAFT CARRIER";this.view.querySelector(".cin-caption p").textContent=this.kind==="jet"?"Explore the indigenous fighter in 360°.":"Explore the illustrative carrier concept in 360° (not an INS Vikrant replica).";this.view.querySelector(".cin-progress i").style.width="100%";this.fitDistance=0;
this.view.style.removeProperty("--hangar-veil");this.hangar.visible=false;this.outdoors.visible=true;this.sky.uniforms.mist.value=0;if(this.water)this.water.uniforms.mist.value=0;this.scene.fog.density=.012;this.scene.fog.color.set(0x53616e);
this.syncOrbit();this.state.textContent=this.kind==="ship"?"LIVE 3D · ILLUSTRATIVE CONCEPT · NOT INS VIKRANT":"LIVE 3D · HAL TEJAS";
wake();
}
revealFrame(dt){
if(reduced.matches){this.frameModel(0,1);this.finishReveal();return}
if(!this.revealPaused)this.elapsed=Math.min(3.5,this.elapsed+dt);
this.pauseReveal.disabled=false;const t=this.elapsed,p=t/3.5;
this.setStage(Math.min(3,Math.floor(p*4)));this.frameModel(0,this.kind==="jet"?smooth(clamp((t-1.95)/1.55)):smooth(p));
this.view.querySelector(".cin-progress i").style.width=(p*100)+"%";
const label=this.kind==="jet"?"HANGAR REVEAL · HAL TEJAS":"BEYOND THE HORIZON · CARRIER CONCEPT";if(this.state.textContent!==label)this.state.textContent=label;
if(this.kind==="jet"){
this.hangar.visible=t<2.85;this.outdoors.visible=t>=2.85;this.scene.background.set(0x131b24);const opening=smooth(clamp((t-.5)/1.45));this.view.style.setProperty("--hangar-veil",String(t<2.85?smooth(clamp((t-2.5)/.35)):1-smooth(clamp((t-2.85)/.45))));
this.doors[0].position.x=-1.7-opening*5;this.doors[1].position.x=1.7+opening*5;
this.scene.fog.density=mix(.065,.012,p);this.key.intensity=mix(.12,3.6,smooth(clamp((t-1.2)/1.3)));this.rim.intensity=mix(.35,2,p);this.strips.emissiveIntensity=mix(.12,2.7,smooth(clamp((t-1.35)/1.1)));
}else{this.hangar.visible=false;this.outdoors.visible=true;this.scene.fog.color.set(0x8d9298);this.scene.fog.density=mix(.65,.012,smooth(clamp((t-.5)/2.8)));this.water.uniforms.mist.value=1-smooth(clamp((t-.5)/2.8));this.sky.uniforms.mist.value=this.water.uniforms.mist.value;this.key.intensity=mix(.15,3.6,smooth(clamp((t-1)/1.8)))}
if(t>=3.5)this.finishReveal();
}

setStage(n){n=clamp(Math.round(n),0,3);if(n===this.stage)return;this.stage=n;const s=this.steps[n];this.view.querySelector(".cin-count").textContent="0"+(n+1)+" / 04";this.view.querySelector(".cin-kicker").textContent="CHAPTER 0"+(n+1);this.view.querySelector(".cin-caption h4").textContent=s.querySelector("h4").textContent;this.view.querySelector(".cin-caption p").textContent=s.querySelector("p").textContent;this.view.querySelector(".cin-progress i").style.width=((n+1)*25)+"%";this.steps.forEach((e,i)=>{e.classList.toggle("active",i===n);e.querySelector("button").setAttribute("aria-pressed",String(i===n))});this.sceneButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)))}
updateScroll(){}
syncOrbit(){if(!this.ready)return;this.orbit=!this.revealing;this.controls.enabled=!this.revealing;this.controls.autoRotate=this.autoRotate&&!this.dragging&&performance.now()>=this.resumeAt;this.view.classList.toggle("is-orbit",!this.revealing);this.mount.removeAttribute("data-lenis-prevent");this.orbitBtn.setAttribute("aria-pressed",String(this.autoRotate));this.orbitBtn.textContent=this.autoRotate?"360° ON · PAUSE":"360° OFF · PLAY";this.orbitBtn.disabled=this.revealing;this.zoomIn.disabled=this.zoom<=.57;this.zoomOut.disabled=this.zoom>=1.5}
changeZoom(factor){if(!this.ready)return;if(this.revealing)this.finishReveal();this.zoom=clamp(this.zoom*factor,.55,1.55);this.syncOrbit();wake()}
fail(message){this.attempt=null;this.ready=false;this.failed=true;this.loading=false;
if (this.view.classList.contains("is-expanded")) this.expand(false);
if (document.fullscreenElement === this.view) document.exitFullscreen().catch(() => this.syncFullscreen());
this.fullBtn.disabled = document.fullscreenElement !== this.view;
this.pauseReveal.disabled=true;this.view.classList.remove("is-ready","is-orbit","is-revealing");this.view.style.removeProperty("--hangar-veil");this.mount.removeAttribute("data-lenis-prevent");this.orbit=false;this.orbitBtn.setAttribute("aria-pressed","false");this.orbitBtn.textContent="EXPLORE 360°";this.replayBtn.disabled=true;this.skipBtn.disabled=true;this.orbitBtn.disabled=true;this.resetBtn.disabled=true;this.zoomIn.disabled=true;this.zoomOut.disabled=true;this.state.textContent=message;this.fallback.hidden=false;this.dispose()}
dispose(){if(this.observer)this.observer.disconnect();if(this.controls)this.controls.dispose();if(this.scene)this.scene.traverse(o=>{o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}});this.environment?.dispose();if(this.renderer){this.disposing=true;this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}this.renderer=null;this.scene=null;
this.controls = this.model = this.environment = this.camera = null;
this.outdoors = this.hangar = this.sky = this.water = null;
this.doors = this.strips = this.key = this.rim = null;
this.resize = this.observer = null;
}
park(){if(!this.ready||this.visible||this.view.classList.contains("is-expanded")||document.fullscreenElement===this.view)return;this.ready=false;this.loading=false;this.failed=false;this.attempt=null;this.fullBtn.disabled=true;this.view.classList.remove("is-ready","is-orbit","is-revealing");this.view.style.removeProperty("--hangar-veil");this.replayBtn.disabled=true;this.skipBtn.disabled=true;this.pauseReveal.disabled=true;this.orbitBtn.disabled=true;this.resetBtn.disabled=true;this.zoomIn.disabled=true;this.zoomOut.disabled=true;this.state.textContent="3D paused · returns when you revisit";this.dispose()}
async load(file){if(this.loading||this.ready)return;
this.loading=true;this.failed=false;this.disposing=false;this.resetReveal();this.fallback.hidden=true;this.state.textContent="Loading cinematic exhibit…";let objectUrl;const attempt=Symbol();this.attempt=attempt;const timer=setTimeout(()=>{if(this.loading&&this.attempt===attempt){this.attempt=null;this.fail("3D loading timed out · retry or view photograph")}},25000);try{const [T,{GLTFLoader},{OrbitControls},{RoomEnvironment}]=await loadThree();if(this.attempt!==attempt)return;this.T=T;const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});this.renderer=renderer;renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<780?1.35:1.8));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=innerWidth>=780;renderer.shadowMap.type=T.PCFSoftShadowMap;this.mount.append(renderer.domElement);
renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();if(!this.disposing&&this.renderer===renderer)this.fail("WebGL interrupted · photograph shown")},{once:true});
const scene=new T.Scene();this.scene=scene;scene.background=new T.Color(0x202c36);scene.fog=new T.FogExp2(0x202c36,.027);const camera=new T.PerspectiveCamera(37,1,.05,180);this.camera=camera;camera.position.set(...camPaths[this.kind][0]);camera.lookAt(0,.5,0);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();this.environment=pmrem.fromScene(room,.035);scene.environment=this.environment.texture;scene.environmentIntensity=.85;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xc9e0f7,0x5b5348,1.45));const key=new T.DirectionalLight(0xffe1bb,3.2);key.position.set(-5,8,4);key.castShadow=renderer.shadowMap.enabled;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.bias=-.0004;scene.add(key);this.key=key;const rim=new T.DirectionalLight(0xb9d9ff,2.2);rim.position.set(5,3,-6);scene.add(rim);this.rim=rim;
const gltf=await new GLTFLoader().loadAsync(file?(objectUrl=URL.createObjectURL(file)):new URL(this.el.dataset.model,document.baseURI).href,p=>{if (this.attempt !== attempt || !this.loading || !p.total) return;
const percent = Math.round(100 * clamp(p.loaded / p.total));
this.state.textContent = "Loading model " + percent + "%"});
if(this.attempt!==attempt)return;const model=gltf.scene;const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());if(!Number.isFinite(size.length())||size.length()===0)throw Error("Invalid model dimensions");const scale=4.5/Math.max(size.x,size.y,size.z);this.modelSize=size.clone().multiplyScalar(scale);model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);this.model=new T.Group();this.model.add(model);scene.add(this.model);this.model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;for(const mat of (Array.isArray(o.material)?o.material:[o.material])){mat.envMapIntensity=1.15;if(mat.map)mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(mat.isMeshStandardMaterial&&mat.roughness<.1)mat.roughness=.15}}});
this.buildEnvironment();const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.enablePan=false;controls.enableZoom=false;controls.minDistance=1.5;controls.maxDistance=35;controls.minPolarAngle=.24;controls.maxPolarAngle=Math.PI*.48;controls.autoRotateSpeed=2.1;controls.target.set(0,this.modelSize.y*.5,0);controls.enabled=false;this.controls=controls;controls.addEventListener("change",wake);renderer.domElement.style.touchAction="pan-y";this.bindTouch(renderer.domElement);controls.mouseButtons.MIDDLE=null;renderer.domElement.tabIndex=0;renderer.domElement.setAttribute("role","group");renderer.domElement.setAttribute("aria-label",this.kind==="jet"?"Interactive HAL Tejas model":"Interactive illustrative aircraft carrier concept");renderer.domElement.setAttribute("aria-describedby",this.help.id);renderer.domElement.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-"," "].includes(e.key))return;e.preventDefault();if(this.revealing)this.finishReveal();if(e.key==="+"||e.key==="=")this.changeZoom(.82);else if(e.key==="-")this.changeZoom(1.22);else if(e.key===" ")this.orbitBtn.click();else{this.autoRotate=false;this.syncOrbit();const v=new T.Vector3().subVectors(camera.position,controls.target),s=new T.Spherical().setFromVector3(v);s.theta+=e.key==="ArrowLeft"?.15:e.key==="ArrowRight"?-.15:0;s.phi=clamp(s.phi+(e.key==="ArrowUp"?-.12:e.key==="ArrowDown"?.12:0),.24,Math.PI*.48);camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));controls.update();wake()}});controls.addEventListener("start",()=>{this.dragging=true;this.controls.autoRotate=false;wake()});controls.addEventListener("end",()=>{this.dragging=false;this.resumeAt=performance.now()+1800;wake()});controls.update();this.resize=()=>{if(this.renderer!==renderer)return;const w=this.mount.clientWidth,h=this.mount.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();this.fitDistance=0;wake()};this.observer=new ResizeObserver(this.resize);this.observer.observe(this.mount);this.resize();this.outdoors.visible=true;this.hangar.visible=this.kind==="jet";await renderer.compileAsync(scene,camera);if(this.attempt!==attempt)return;if(!this.renderer)throw Error("Context lost");this.outdoors.visible=this.kind==="ship";this.hangar.visible=this.kind==="jet";this.ready=true;this.loading=false;this.fullBtn.disabled=false;
if (!this.visible && exhibits.some(other => other.visible && other.ready)) {
 this.park();
 return;
}
this.state.textContent=this.kind==="ship"?"LIVE 3D · ILLUSTRATIVE CARRIER CONCEPT":"LIVE 3D · HAL TEJAS";this.orbitBtn.disabled=false;this.resetBtn.disabled=false;this.replayBtn.disabled=false;this.skipBtn.disabled=false;this.view.classList.add("is-ready","is-revealing");this.shown=0;this.frameModel(0,0);this.fitDistance=0;this.syncOrbit();this.controls.update();wake()}catch(e){if(this.attempt===attempt)this.fail("3D unavailable · photograph shown");console.warn("Sentinel exhibit:",this.kind,e)}finally{clearTimeout(timer);if(objectUrl)URL.revokeObjectURL(objectUrl)}}
buildEnvironment(){const T=this.T,s=this.scene;const hangar=new T.Group();this.hangar=hangar;s.add(hangar);const metal=new T.MeshStandardMaterial({color:0x303b43,metalness:.55,roughness:.55}),concrete=new T.MeshStandardMaterial({color:0x333c44,roughness:.87,metalness:.12});const floor=new T.Mesh(new T.PlaneGeometry(90,90),concrete);floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;hangar.add(floor);const grid=new T.GridHelper(36,36,0x57656f,0x3b4954);grid.position.y=.004;grid.material.transparent=true;grid.material.opacity=.23;hangar.add(grid);
const bar=(w,h,d,x,y,z,mat=metal)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);hangar.add(o);return o};const strip=new T.MeshStandardMaterial({color:0xdde6ec,emissive:0xc3d8f5,emissiveIntensity:2.2,roughness:.5});this.strips=strip;for(let z=-14;z<=14;z+=4){for(const x of [-6,6])bar(.18,5,.22,x,2.5,z);bar(12,.16,.25,0,5,z);bar(4,.055,.12,0,4.87,z,strip)}for(const x of [-6.1,6.1])bar(.12,4.9,36,x,2.4,0,new T.MeshStandardMaterial({color:0x26323b,roughness:.8}));bar(12,5,.15,0,2.5,-15);
this.doors=[];for(const side of [-1,1]){const door=new T.Group();door.position.set(side*1.7,2.5,3.1);hangar.add(door);const panel=new T.Mesh(new T.BoxGeometry(3.4,5,.16),metal);door.add(panel);for(let x=-1.5;x<1.6;x+=.5){const rib=new T.Mesh(new T.BoxGeometry(.055,4.65,.075),new T.MeshStandardMaterial({color:0x171f28,roughness:.6,metalness:.65}));rib.position.set(x,0,.12);door.add(rib)}const beam=new T.Mesh(new T.BoxGeometry(3.26,.075,.07),metal);beam.position.set(0,.8,.13);door.add(beam);this.doors.push(door)}const stripeMat=new T.MeshStandardMaterial({color:0xc4b27b,roughness:.85});for(const x of [-2.9,2.9])bar(.045,.009,32,x,.006,0,stripeMat);
const texCanvas=document.createElement("canvas");texCanvas.width=texCanvas.height=128;const ctx=texCanvas.getContext("2d"),g=ctx.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,"rgba(0,0,0,.67)");g.addColorStop(.5,"rgba(0,0,0,.35)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,128,128);const shadow=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({map:new T.CanvasTexture(texCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.013;/* Ground contact is provided by the real shadow map. */shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose();
const outdoors=new T.Group();this.outdoors=outdoors;s.add(outdoors);outdoors.visible=false;const sky=new T.Mesh(new T.SphereGeometry(80,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{warm:{value:new T.Color(0xc7a080)},blue:{value:new T.Color(0x223c56)},mist:{value:0}},vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec3 vP;uniform vec3 warm,blue;uniform float mist;void main(){float h=clamp(normalize(vP).y,0.,1.);gl_FragColor=vec4(mix(mix(warm,blue,pow(h,.48)),vec3(.18,.23,.27),mist),1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}".replace("; #include",";\n#include")}));outdoors.add(sky);this.sky=sky.material;
if(this.kind==="ship"){const waterMat=new T.ShaderMaterial({uniforms:{time:{value:0},mist:{value:0},deep:{value:new T.Color(0x142d40)},light:{value:new T.Color(0x698c9d)}},vertexShader:"uniform float time;varying vec3 vW;void main(){vec3 p=position; p.z=.035*sin(p.x*2.3+time*.9)+.022*sin(p.y*3.2-time*.6);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",fragmentShader:"uniform float time,mist;uniform vec3 deep,light;varying vec3 vW;void main(){float wave=sin(vW.x*6.+vW.z*4.+time)+sin(vW.x*9.-vW.z*7.-time*.8)*.5;float glint=pow(clamp(wave*.32+.52,0.,1.),5.);float rip=sin(vW.z*20.+vW.x*7.+time*1.1)*.025;vec3 c=mix(deep,light,clamp(.27+glint+ rip,0.,1.));float foam=exp(-abs(abs(vW.x)-.60)*9.)*(1.-smoothstep(.2,2.8,abs(vW.z)))*pow(max(0.,sin(vW.z*13.+time*2.)),3.);c=mix(c,vec3(.72,.82,.85),foam*.35);gl_FragColor=vec4(mix(c,vec3(.18,.23,.27),mist),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});const water=new T.Mesh(new T.PlaneGeometry(120,120,120,120),waterMat);water.rotation.x=-Math.PI/2;water.position.y=.16;outdoors.add(water);this.water=waterMat}else{const runway=new T.Mesh(new T.PlaneGeometry(130,130),new T.MeshStandardMaterial({color:0x202b36,roughness:.95}));runway.rotation.x=-Math.PI/2;runway.position.y=-.025;runway.receiveShadow=true;outdoors.add(runway);for(let z=-35;z<36;z+=4){const line=new T.Mesh(new T.BoxGeometry(.10,.008,2),new T.MeshStandardMaterial({color:0xd6d7ce,roughness:.9}));line.position.set(0,.003,z);outdoors.add(line)}}
}
fitRadius(dir,target){const T=this.T,c=this.camera,s=this.modelSize,right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize(),tan=Math.tan(c.fov*Math.PI/360),aspect=Math.max(.25,c.aspect);let distance=0;for(const x of [-s.x/2,s.x/2])for(const y of [0,s.y])for(const z of [-s.z/2,s.z/2]){const v=new T.Vector3(x,y,z).sub(target),depth=v.dot(dir);distance=Math.max(distance,depth+Math.abs(v.dot(right))/(tan*aspect*.98),depth+Math.abs(v.dot(up))/(tan*.96))}return Math.max(distance,2.6)}
frameModel(i,t){
const T=this.T,target=new T.Vector3(0,this.modelSize.y*.5,0);
const phi=this.kind==="ship"?mix(1.32,.85,t):mix(1.38,1.04,t),theta=this.kind==="ship"?mix(.15,.74,t):mix(.03,.68,t);
const dir=new T.Vector3().setFromSpherical(new T.Spherical(1,phi,theta));
this.controls?.target.copy(target);this.camera.position.copy(target).addScaledVector(dir,this.fitRadius(dir,target)*mix(1.38,1,t)*this.zoom);this.camera.lookAt(target);
}
updateOrbit(dt,now){const T=this.T,c=this.camera,controls=this.controls;controls.autoRotate=this.autoRotate&&!this.dragging&&now>=this.resumeAt;this.adjusting=true;controls.update(dt);this.adjusting=false;const dir=new T.Vector3().subVectors(c.position,controls.target).normalize(),goal=this.fitRadius(dir,controls.target)*this.zoom;this.fitDistance=!this.fitDistance||reduced.matches?goal:Math.max(goal,this.fitDistance+(goal-this.fitDistance)*(1-Math.exp(-dt*10)));c.position.copy(controls.target).addScaledVector(dir,this.fitDistance);c.lookAt(controls.target)}
render(dt,now){
if(!this.ready||!this.renderer)return false;
if(this.revealing)this.revealFrame(dt);else{
this.updateOrbit(dt,now);this.outdoors.visible=true;this.hangar.visible=false;
this.key.intensity=3.6;this.rim.intensity=2;this.scene.fog.density=.012;this.scene.fog.color.set(0x8d9298);
}
this.model.position.y=this.kind==="ship"?-.10:0;
if(this.water)this.water.uniforms.time.value=reduced.matches?0:this.revealing?this.elapsed:now*.001;
this.renderer.render(this.scene,this.camera);
if(this.revealing&&this.revealPaused)return false;return (this.revealing&&!this.revealPaused)||this.dragging||this.autoRotate||(!reduced.matches&&(this.kind==="ship"||now<this.resumeAt))||Math.abs(this.camera.position.distanceTo(this.controls.target)-this.fitRadius(new this.T.Vector3().subVectors(this.camera.position,this.controls.target).normalize(),this.controls.target)*this.zoom)>.005;
}
}
for(const el of document.querySelectorAll("[data-exhibit]"))exhibits.push(new Exhibit(el));
if ("IntersectionObserver" in window) {
 const preload = new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   const exhibit = exhibits.find(item => item.el === entry.target);
   if (!exhibit.failed) exhibit.load();
   preload.unobserve(entry.target);
  }
 }, {rootMargin: "1000px 0px"});
 const visibility = new IntersectionObserver(entries => {
  // Apply all visibility changes before deciding which renderer to release.
  for (const entry of entries) {
   const exhibit = exhibits.find(item => item.mount === entry.target);
   exhibit.visible = entry.isIntersecting && entry.intersectionRatio >= .15;
  }
  for (const exhibit of exhibits) {
   if (exhibit.visible && !exhibit.failed) exhibit.load();
   if (!exhibit.visible && exhibits.some(item => item.visible)) exhibit.park();
  }
  wake();
 }, {threshold: .15});
 for (const exhibit of exhibits) {
  preload.observe(exhibit.el);
  visibility.observe(exhibit.mount);
 }
} else {
 for (const exhibit of exhibits) exhibit.visible = true;
 for (const exhibit of exhibits) exhibit.load();
}
window.addEventListener("scroll",()=>{for(const x of exhibits)if(x.visible&&!reduced.matches)x.manual=false;wake()},{passive:true});window.addEventListener("resize",wake,{passive:true});document.addEventListener("sentinel:introclosed",wake);document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else wake()});reduced.addEventListener?.("change",()=>{for(const x of exhibits){x.autoRotate=!reduced.matches;if(reduced.matches&&x.ready&&x.revealing){x.frameModel(0,1);x.finishReveal()}x.syncOrbit();}wake()});wake();
