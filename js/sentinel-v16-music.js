(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const chapters=$$("[data-chapter]"),ids=chapters.map(x=>x.id),key="sentinel-v17-progress",required=Math.ceil(ids.length*.7);let stored=get(key,[]),seen=new Set(Array.isArray(stored)?stored.filter(x=>ids.includes(x)):[]);
const update=()=>{const n=seen.size,p=Math.round(n/ids.length*100);$("#progress-fill").style.width=p+"%";$("#progress-text").textContent=n+" / "+ids.length+" explored ("+p+"%)";$("#download").disabled=n<required||!$("#visitor-name").value.trim();$("#menu-lock").textContent=n>=required?"AVAILABLE":"LOCKED";$("#eligibility").textContent=n>=required?"Certificate unlocked · your journey is ready to commemorate.":"Locked · explore "+(required-n)+" more chapter"+(required-n===1?"":"s");$$("[data-nav]").forEach(a=>{const done=seen.has(a.dataset.nav);a.classList.toggle("done",done);$("b",a).textContent=done?"✓":"↗"});put(key,[...seen])};update();
let ready=true;const dwell=new Map();const visit=()=>{if(!ready||!$("#intro").hidden||document.hidden||document.querySelector("dialog[open]")||document.fullscreenElement||document.documentElement.classList.contains("exhibit-fullscreen")||document.documentElement.classList.contains("memorial-lock")){dwell.clear();return}const h=innerHeight,before=seen.size,now=performance.now();for(const el of chapters){const r=el.getBoundingClientRect();if(r.top<h*.68&&r.bottom>h*.34){$(".reveal",el)?.classList.add("in");if(!seen.has(el.id)){if(!dwell.has(el.id))dwell.set(el.id,now);if(now-dwell.get(el.id)>=1200)seen.add(el.id)}}else dwell.delete(el.id)}if(seen.size!==before)update()};setInterval(visit,250);document.addEventListener("visibilitychange",()=>dwell.clear());
let scrollFrame=0;window.addEventListener("scroll",()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;visit()})},{passive:true});window.addEventListener("resize",visit);
$("#reset-progress").addEventListener("click",()=>{if(confirm("Reset your entire journey, including progress, quiz, certificate name and flame?")){ready=false;dwell.clear();seen.clear();$("#visitor-name").value="";$("#preview-name").textContent="Your name";qi=0;answers=[];showQuiz();$("#flame").classList.remove("lit");$("#light-flame").setAttribute("aria-pressed","false");$("#light-flame").textContent="LIGHT A DIGITAL FLAME";$("#tribute").textContent="";document.dispatchEvent(new Event("sentinel:journeyreset"));update();window.scrollTo({top:0,behavior:"instant"});history.replaceState(null,"",location.pathname+location.search);setTimeout(()=>{ready=true;visit()},300)}});
const menu=$("#mission"),dossier=$("#dossier"),dialogState=new WeakMap();
function restoreDialog(el){const saved=dialogState.get(el);if(!saved)return;dialogState.delete(el);document.body.style.overflow=saved.overflow;dwell.clear();if(saved.focus?.isConnected)saved.focus.focus({preventScroll:true});if(el===menu)$("#open-menu").setAttribute("aria-expanded","false")}
function openDialog(el){if(el.open||document.querySelector("dialog[open]"))return false;dwell.clear();dialogState.set(el,{overflow:document.body.style.overflow,focus:document.activeElement});if(typeof el.showModal==="function")el.showModal();else el.setAttribute("open","");document.body.style.overflow="hidden";return true}
function closeDialog(el){if(!el.open&&!el.hasAttribute("open"))return;if(typeof el.close==="function")el.close();else el.removeAttribute("open");restoreDialog(el)}
$("#open-menu").addEventListener("click",()=>{if(openDialog(menu))$("#open-menu").setAttribute("aria-expanded","true")});$("#close-menu").addEventListener("click",()=>closeDialog(menu));$$("nav a",menu).forEach(a=>a.addEventListener("click",()=>closeDialog(menu)));[menu,dossier].forEach(el=>{el.addEventListener("cancel",e=>{e.preventDefault();closeDialog(el)});el.addEventListener("close",()=>restoreDialog(el));el.addEventListener("click",e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(el)}})});$("#close-dossier").addEventListener("click",()=>closeDialog(dossier));
const bios={cariappa:["PUBLIC RECORD / 001","Field Marshal K. M. Cariappa","15 January 1949","Cariappa took command of the Indian Army from its last British Commander-in-Chief. His appointment became the basis for Army Day, observed on 15 January each year. His connection to Kodagu is celebrated as part of Karnataka's military heritage.","https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1790154&lang=2&reg=48"],thimayya:["PUBLIC RECORD / 002","General K. S. Thimayya","A legacy of leadership","General Thimayya served as Chief of the Army Staff. In 2017 the Army Chief unveiled statues honouring him and Cariappa at Gonikoppal in Kodagu. The museum in Madikeri preserves his legacy.","https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1508246&lang=2&reg=48"]};
function node(tag,txt,cls){const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e}
$$("[data-dossier]").forEach(b=>b.addEventListener("click",()=>{const d=bios[b.dataset.dossier],c=$("#dossier-content"),a=node("a","Read official public record ↗");a.href=d[4];a.target="_blank";a.rel="noopener";c.replaceChildren(node("p",d[0],"mono"),node("h2",d[1]),node("h3",d[2]),node("p",d[3]),a);openDialog(dossier)}));
const intro=$("#intro"),canvas=$("#smoke"),ctx=canvas.getContext("2d");
let animation=0,timer=0,runStart=0,previousOverflow="",priorFocus=null;
const MUSIC_PREF="sentinel-music-v16-enabled",AC=window.AudioContext||window.webkitAudioContext;
let audio=null,soundEnabled=get(MUSIC_PREF,true)!==false,soundGraph=null,musicTimer=0,nextBar=0,bar=0,noise=null,impulse=null,quiet=false,unavailable=!AC;
let remembrancePhase = null;
const beat=60/76,barLength=beat*4,frequency=m=>440*Math.pow(2,(m-69)/12);
// Quiet Resolve: a composed 24-bar instrumental theme, in D minor.
// Each variation keeps a coherent harmonic arc rather than repeating a four-note phrase.
const score=[
 [38,[50,57,62,65,69],[69,null,72,74]],
 [34,[46,53,57,62,65],[77,76,74,null]],
 [41,[53,60,65,67,69],[72,null,69,67]],
 [36,[48,55,60,62,67],[69,67,null,null]],
 [38,[50,57,62,65,69],[69,72,74,77]],
 [34,[46,53,57,62,65],[81,79,77,74]],
 [43,[55,62,65,69,70],[74,null,72,70]],
 [33,[45,52,57,61,64],[69,67,64,null]],
 [38,[50,57,62,65,69],[74,77,81,79]],
 [34,[46,53,57,62,65],[77,74,72,null]],
 [41,[53,60,64,65,69],[72,76,77,79]],
 [36,[48,55,60,62,67],[76,74,72,null]],
 [43,[55,62,65,69,70],[74,77,79,82]],
 [34,[46,53,57,62,65],[81,77,74,null]],
 [38,[50,57,62,65,69],[72,74,77,76]],
 [33,[45,52,57,61,64],[74,69,67,null]],
 [34,[46,53,57,62,65],[77,null,74,72]],
 [41,[53,60,64,65,69],[69,72,76,null]],
 [36,[48,55,60,62,67],[79,76,74,72]],
 [38,[50,57,62,65,69],[74,null,69,null]],
 [43,[55,62,65,69,70],[70,74,77,74]],
 [34,[46,53,57,62,65],[72,69,65,null]],
 [33,[45,52,57,61,64],[64,67,69,73]],
 [38,[50,57,62,65,69],[74,null,69,null]]
];
function soundUI(){
 const playing=!!soundGraph&&audio?.state==="running"&&!document.hidden;
 const state=unavailable?"unavailable":!soundEnabled?"off":playing?"playing":"waiting";
 const header=$("#sound"),opening=$("#intro-sound");
 header.textContent=unavailable?"MUSIC UNAVAILABLE":!soundEnabled?"MUSIC OFF":playing?"MUSIC ON":"PLAY MUSIC";
 header.setAttribute("aria-pressed",String(soundEnabled&&!unavailable));
 header.setAttribute("aria-label",unavailable?"Music unavailable":!soundEnabled?"Enable background music":playing?"Mute background music":"Start enabled background music");
 header.title=state==="waiting"?"Tap to play enabled music.":state==="playing"?"Mute soundtrack":"Enable soundtrack";
 header.dataset.audioState=state;opening.dataset.audioState=state;
 opening.textContent=unavailable?"MUSIC UNAVAILABLE":!soundEnabled?"PLAY MUSIC":playing?"MUTE MUSIC":"PLAY MUSIC";for(const b of $(".music-disable"))b.hidden=state!=="waiting";
 opening.setAttribute("aria-pressed",String(soundEnabled&&!unavailable));
 header.disabled=opening.disabled=unavailable;
}
function gainNode(value=1){const n=audio.createGain();n.gain.value=value;return n}
function panNode(pan){if(!audio.createStereoPanner)return gainNode();const n=audio.createStereoPanner();n.pan.value=pan;return n}
function musicLevel() {
 if (remembrancePhase === "black") return 0;
 return quiet || remembrancePhase === "flame" ? .12 : .48;
}
function holdGain(gain, now) {
 if (typeof gain.cancelAndHoldAtTime === "function") {
  gain.cancelAndHoldAtTime(now);
 } else {
  const currentLevel = gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(currentLevel, now);
 }
}
function fadeMusic(duration) {
 if (!soundGraph || audio?.state !== "running") return;
 const gain = soundGraph.master.gain;
 const now = audio.currentTime;
 holdGain(gain, now);
 gain.linearRampToValueAtTime(musicLevel(), now + duration);
}
function buildMusicGraph(){
 const input=gainNode(),master=gainNode(0),dry=gainNode(.88),wet=gainNode(.20);
 const compress=audio.createDynamicsCompressor();compress.threshold.value=-18;compress.knee.value=18;compress.ratio.value=3.5;compress.attack.value=.015;compress.release.value=.28;
 input.connect(dry);dry.connect(compress);
 if(audio.createConvolver){
  if(!impulse){const length=Math.ceil(audio.sampleRate*1.85);impulse=audio.createBuffer(2,length,audio.sampleRate);for(let ch=0;ch<2;ch++){const d=impulse.getChannelData(ch);let last=0;for(let i=0;i<length;i++){const t=i/audio.sampleRate;last=.62*last+.38*(Math.random()*2-1);d[i]=t<.024?0:last*Math.exp(-3.8*t)*(1-Math.exp(-60*(t-.024)))}}}
  const reverb=audio.createConvolver();reverb.buffer=impulse;const tone=audio.createBiquadFilter();tone.type="lowpass";tone.frequency.value=2200;input.connect(reverb);reverb.connect(tone);tone.connect(wet);wet.connect(compress);
 }
 compress.connect(master);master.connect(audio.destination);master.gain.setTargetAtTime(musicLevel(),audio.currentTime,.35);
 return {input,master,nodes:[input,dry,wet,compress,master]};
}
function voice(m,t,d,volume,kind,pan=0){
 if(m==null||!soundGraph||!audio)return;const destination=soundGraph.input,filter=audio.createBiquadFilter(),envelope=gainNode(0),stereo=panNode(pan);
 filter.type="lowpass";filter.Q.value=.55;
 const freq=frequency(m),isPluck=kind==="piano",isBass=kind==="bass",isHorn=kind==="horn";
 const partials=isPluck?[["triangle",1,0,.76],["sine",2.001,0,.20],["sine",3.002,0,.08]]:isBass?[["sine",1,0,.78],["triangle",2,0,.18]]:isHorn?[["triangle",1,-3,.60],["sawtooth",1,4,.27],["sine",2,0,.13]]:[["triangle",1,-7,.48],["sawtooth",1,7,.24],["triangle",1.002,0,.28]];
 filter.frequency.setValueAtTime(isPluck?3200:isBass?420:isHorn?650:760,t);
 if(isHorn){filter.frequency.linearRampToValueAtTime(1650,t+Math.min(.34,d*.36));filter.frequency.linearRampToValueAtTime(850,t+d*.85)}
 if(kind==="strings")filter.frequency.linearRampToValueAtTime(1620,t+Math.min(.75,d*.48));
 if(isPluck){
  envelope.gain.setValueAtTime(.0001,t);envelope.gain.exponentialRampToValueAtTime(volume,t+.018);envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*.24),t+Math.min(.28,d*.42));envelope.gain.exponentialRampToValueAtTime(.0001,t+d);
 }else{
  const attack=isBass?.15:isHorn?Math.min(.22,d*.28):Math.min(.52,d*.35);
  envelope.gain.setValueAtTime(.0001,t);envelope.gain.linearRampToValueAtTime(volume,t+attack);envelope.gain.linearRampToValueAtTime(volume*.82,t+Math.max(attack+.01,d*.74));envelope.gain.exponentialRampToValueAtTime(.0001,t+d);
 }
 filter.connect(envelope);envelope.connect(stereo);stereo.connect(destination);
 const oscillators=[];
 for(const [wave,mult,detune,amp] of partials){const osc=audio.createOscillator(),mix=gainNode(amp);osc.type=wave;osc.frequency.value=freq*mult;osc.detune.value=detune;osc.connect(mix);mix.connect(filter);oscillators.push([osc,mix]);osc.start(t);osc.stop(t+d+.025)}
 oscillators[0][0].onended=()=>{for(const [osc,mix] of oscillators){osc.disconnect();mix.disconnect()}filter.disconnect();envelope.disconnect();stereo.disconnect()};
}
function drum(t,volume,kind){
 if(!soundGraph||!audio)return;
 const dest=soundGraph.input,g=gainNode(0);
 g.connect(dest);
 if(kind==="low"){
  const o=audio.createOscillator();o.type="sine";o.frequency.setValueAtTime(83,t);o.frequency.exponentialRampToValueAtTime(43,t+.32);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.73);return;
 }
 if(!noise){noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.9),audio.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const src=audio.createBufferSource(),f=audio.createBiquadFilter();src.buffer=noise;f.type="bandpass";f.frequency.value=kind==="swell"?1450:540;f.Q.value=.65;
 const d=kind==="swell"?.84:.24;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+(kind==="swell"?.51:.012));g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(f);f.connect(g);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()};src.start(t);src.stop(t+d+.01);
}
function scheduleBar(t,index){
 const [root,chord,melody]=score[index%score.length],phase=index%score.length;
 const rise=phase<4?.68:phase<8?.86:phase<16?1:phase<20?.82:.65;
 // Broad legato harmonies, distinct left/right voices, and low cello-like foundation.
 voice(root,t,barLength*1.04,.10*rise,"bass",0);
 voice(root+12,t+.035,barLength*1.02,.042*rise,"strings",-.25);
 chord.forEach((m,i)=>voice(m,t+i*.035,barLength*1.035,.025*rise,"strings",(i-2)*.17));
 // A flowing, restrained piano figure; the melody is arranged in longer brass phrases.
 const arp=[0,2,3,4,2,3,1,2];
 arp.forEach((n,i)=>voice(chord[n]+(i%4===3?12:0),t+i*beat*.5,beat*.89,.045*rise*(i%2===0?1:.72),"piano",i%2===0?-.27:.27));
 melody.forEach((m,i)=>{if(m==null)return;const sustain=melody[i+1]==null&&i<3?beat*1.69:beat*.92;voice(m,t+i*beat,sustain,.057*rise,"horn",.08);if(phase>=8&&phase<16&&i%2===0)voice(m-12,t+i*beat+.025,sustain,.022,"horn",-.18)});
 if(phase>=4&&phase<20){drum(t,.115*rise,"low");drum(t+beat*2,.069*rise,"low");if(phase>=8&&phase<16){drum(t+beat,.027,"brush");drum(t+beat*3,.035,"brush")}}
 if([3,7,11,15,19,23].includes(phase))drum(t+beat*2.91,.040*rise,"swell");
}
function queue(){
 if(!soundEnabled||!audio||audio.state!=="running"||!soundGraph||document.hidden)return;
 if(nextBar<audio.currentTime-.15)nextBar=audio.currentTime+.045;
 while(nextBar<audio.currentTime+.55){scheduleBar(nextBar,bar++);nextBar+=barLength}
}
function stopSound(){
 clearInterval(musicTimer);musicTimer=0;const old=soundGraph;soundGraph=null;
 if(!audio||!old){if(audio?.state==="running"&&(!soundEnabled||document.hidden))audio.suspend().catch(()=>{});soundUI();return}
 const now=audio.currentTime;holdGain(old.master.gain,now);old.master.gain.setTargetAtTime(0,now,.065);
 setTimeout(()=>{try{old.nodes.forEach(n=>n.disconnect())}catch{}if((!soundEnabled||document.hidden)&&!soundGraph&&audio.state==="running")audio.suspend().catch(()=>{})},360);
 soundUI();
}
function engineSound(){
 if(!soundEnabled||unavailable||!audio||audio.state!=="running"||document.hidden||soundGraph)return;
 soundGraph=buildMusicGraph();nextBar=audio.currentTime+.065;queue();musicTimer=setInterval(queue,150);soundUI();
}
function startMusic(){
 if(!soundEnabled||unavailable||document.hidden)return;
 try{
  if(!audio){audio=new AC();audio.addEventListener("statechange",()=>{if(audio.state==="running")engineSound();else if(soundGraph)stopSound();soundUI()})}
  if(audio.state==="running")engineSound();else audio.resume().then(()=>{engineSound();soundUI()}).catch(()=>soundUI());
 }catch{unavailable=true;soundUI()}
}
function toggleSound(){
 if(unavailable)return;
 if(soundEnabled&&(!soundGraph||audio?.state!=="running")){startMusic();soundUI();return}
 soundEnabled=!soundEnabled;put(MUSIC_PREF,soundEnabled);
 if(soundEnabled)startMusic();else stopSound();soundUI();
}
$("#sound").addEventListener("click",toggleSound);$("#intro-sound").addEventListener("click",toggleSound);$(".music-disable").forEach(b=>b.addEventListener("click",()=>{soundEnabled=false;put(MUSIC_PREF,false);stopSound();soundUI()}));
// No unrelated pointer or keyboard event starts the soundtrack.
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSound();else if(soundEnabled&&audio)startMusic()});
const remembrance = $("#remembrance");
if (remembrance) {
 remembrance.addEventListener("sentinel:remembrance-cue", ({ detail }) => {
  if (detail === "black") {
   remembrancePhase = "black";
   fadeMusic(.65); // The matte reaches full opacity at 17% of 3.8 seconds.
  } else if (detail === "flame") {
   remembrancePhase = "flame";
   fadeMusic(1.15);
  } else if (detail === "end" && remembrancePhase) {
   remembrancePhase = null;
   fadeMusic(.65);
  }
 });
 if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
   quiet = entry.isIntersecting;
   if (!remembrancePhase && soundGraph && audio?.state === "running") {
    soundGraph.master.gain.setTargetAtTime(musicLevel(), audio.currentTime, .65);
   }
  }, { threshold: .25 }).observe(remembrance);
 }
}
soundUI();
let bootElapsed=0,bootLast=0,bootPaused=false,bootEnding=false,bootWatchdog=0,introInert=[];const bootDuration=3800;
function closeIntro(){if(intro.hidden)return;clearTimeout(timer);clearTimeout(bootWatchdog);cancelAnimationFrame(animation);animation=0;intro.hidden=true;for(const e of introInert)e.inert=false;introInert=[];try{sessionStorage.setItem("sentinel-intro-seen","1")}catch{}intro.classList.remove("boot-running","boot-paused","boot-exit");document.body.style.overflow=previousOverflow;document.removeEventListener("keydown",introKeys);const focus=priorFocus?.isConnected&&priorFocus!==document.body&&priorFocus.getClientRects().length?priorFocus:$(".hero .cta");focus?.focus({preventScroll:true});visit();document.dispatchEvent(new Event("sentinel:introclosed"))}
function introKeys(e){if(e.key==="Escape")closeIntro();if(e.key==="Tab"){const buttons=$$("button",intro).filter(b=>!b.disabled),i=buttons.indexOf(document.activeElement);if(!buttons.length)return;e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()}}
function bootTick(t){animation=0;if(intro.hidden||bootPaused||bootEnding)return;if(bootLast)bootElapsed+=Math.min(100,t-bootLast);bootLast=t;const p=Math.min(1,bootElapsed/bootDuration);$("#boot-fill").style.transform="scaleX("+p+")";$("#boot-percent").textContent=String(Math.floor(p*100)).padStart(2,"0")+"%";const label=p<.26?"INITIALISING EXPERIENCE":p<.55?"LAND / SEA / SKY":p<.83?"OPENING HERITAGE ARCHIVE":"READY TO EXPLORE";if($("#boot-status").textContent!==label)$("#boot-status").textContent=label;if(p<1)animation=requestAnimationFrame(bootTick);else{bootEnding=true;intro.classList.add("boot-exit");timer=setTimeout(closeIntro,380)}}
function startIntro(){if(!intro.hidden)return;previousOverflow=document.body.style.overflow;priorFocus=document.activeElement;bootElapsed=0;bootLast=0;bootPaused=false;bootEnding=false;intro.classList.remove("boot-running","boot-paused","boot-exit");$("#boot-fill").style.transform="scaleX(0)";$("#boot-percent").textContent="00%";$("#boot-status").textContent="INITIALISING EXPERIENCE";$("#pause-intro").disabled=reduce;$("#pause-intro").textContent="Ⅱ PAUSE";$("#pause-intro").setAttribute("aria-pressed","false");$("#pause-intro").setAttribute("aria-label","Pause opening");intro.hidden=false;introInert=[$(".topbar"),$("footer"),...Array.from(intro.parentElement.children).filter(e=>e!==intro)].filter(e=>e&&!e.inert);for(const e of introInert)e.inert=true;document.body.style.overflow="hidden";bootWatchdog=setTimeout(()=>{if(!bootPaused)closeIntro()},12000);document.addEventListener("keydown",introKeys);$("#skip-intro").focus({preventScroll:true});void intro.offsetWidth;intro.classList.add("boot-running");if(reduce){$("#boot-fill").style.transform="scaleX(1)";$("#boot-percent").textContent="100%";$("#boot-status").textContent="READY TO EXPLORE";timer=setTimeout(closeIntro,950)}else animation=requestAnimationFrame(bootTick)}
$("#pause-intro").addEventListener("click",()=>{if(reduce||intro.hidden||bootEnding)return;bootPaused=!bootPaused;intro.classList.toggle("boot-paused",bootPaused);const b=$("#pause-intro");b.textContent=bootPaused?"▶ PLAY":"Ⅱ PAUSE";b.setAttribute("aria-pressed",String(bootPaused));b.setAttribute("aria-label",bootPaused?"Resume opening":"Pause opening");cancelAnimationFrame(animation);animation=0;bootLast=0;if(!bootPaused){clearTimeout(bootWatchdog);bootWatchdog=setTimeout(closeIntro,12000);animation=requestAnimationFrame(bootTick)}});
$("#skip-intro").addEventListener("click",closeIntro);$("#replay").addEventListener("click",()=>{closeDialog(menu);window.scrollTo({top:0,behavior:"instant"});startIntro()});
let introSeen=false;try{introSeen=sessionStorage.getItem("sentinel-intro-seen")==="1"}catch{}matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change",e=>{if(e.matches)closeIntro()});if(!introSeen&&!reduce&&(!location.hash||location.hash==="#home")&&performance.getEntriesByType("navigation")[0]?.type!=="back_forward"){window.scrollTo({top:0,left:0,behavior:"instant"});startIntro()}else visit();
const views={"air":["5/5f","TEJAS_MK1A_preparing_for_first_flight.jpg","Tejas Mk1A preparing for its first flight","Ground preparation: aircraft production and flight testing depend on engineers, technicians and quality checks.","Government of India · GODL-India"],"jet":["","HAL_Tejas_taking_off_at_Aero_India_2011.jpg","Tejas taking off at Aero India 2011","Aero India displays connect aviation technology with public education.","See Wikimedia Commons file for author and licence"],"flight":["a/ae","Tejas_MK1A_flying_at_Aero_India_2025.jpg","Tejas Mk1A at Aero India 2025","Aero India gives the public a window into aviation development and engineering careers.","Government of India · GODL-India"],"formation":["","HAL_TEJAS_MK-1_and_B-1_Lancer.jpg","Tejas aircraft in formation at Aero India 2021","Formation flying illustrates coordination and professional teamwork.","Government of India · GODL-India"]};$$("[data-view]").forEach(b=>b.addEventListener("click",()=>{const v=views[b.dataset.view],img=$("#aircraft-photo"),credit=$("#aircraft-credit");if(!v||!img||!credit)return;$$("[data-view]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));img.style.visibility="visible";img.src=v[0]?"https://upload.wikimedia.org/wikipedia/commons/"+v[0]+"/"+v[1]:"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(v[1])+"?width=1280";img.alt=v[2];credit.href="https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(v[1]);credit.textContent=v[4]+" ↗";$("#part-note").textContent=v[3]}));
const places={Belagavi:["TRAINING / LAND & SKY","Belagavi is associated with Army and Air Force training institutions, including the Maratha Light Infantry Regimental Centre and Airmen Training School.","https://www.indianarmy.nic.in/"],Karwar:["MARITIME / ARABIAN SEA","Project Seabird supports India's Navy through major infrastructure on Karnataka's coast.","https://www.pib.gov.in/PressReleasePage.aspx?PRID=2100103&lang=2&reg=48"],Kodagu:["HERITAGE / LEADERSHIP","The region is associated with Field Marshal Cariappa and General Thimayya, both commemorated at Gonikoppal.","https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1508246&lang=2&reg=48"],Bengaluru:["INNOVATION / AEROSPACE","HAL, BEL and DRDO are important contributors to Bengaluru's defence engineering ecosystem.","https://hal-india.co.in/our-history"]};
$$("[data-place]").forEach(b=>b.addEventListener("click",()=>{const p=b.dataset.place,d=places[p];$$("[data-place]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.place===p)));const a=node("a","Official source ↗");a.href=d[2];a.target="_blank";a.rel="noopener";$("#atlas-info").replaceChildren(node("p",d[0],"mono"),node("h3",p),node("p",d[1]),a)}));
$("#light-flame").addEventListener("click",()=>{$("#flame").classList.add("lit");$("#light-flame").setAttribute("aria-pressed","true");$("#light-flame").textContent="FLAME LIT";$("#tribute").textContent="We remember their service."});
const questions=[
["Who became the first Indian Commander-in-Chief of independent India's Army?",["K. M. Cariappa","K. S. Thimayya","A naval officer"],0,"Army Day commemorates Cariappa's appointment on 15 January 1949.","legends"],
["Which coastal city is associated with Project Seabird?",["Bengaluru","Karwar","Mysuru"],1,"Project Seabird is the naval infrastructure programme at Karwar.","navy"],
["What is Tejas?",["A naval ship","A military academy","A light combat aircraft"],2,"Tejas is a light combat aircraft developed through India's aerospace programme.","air"],
["Which region is associated with Cariappa and Thimayya?",["Kodagu","Karwar","Udupi"],0,"Both leaders are celebrated in Kodagu.","legends"],
["India's highest peacetime gallantry award is:",["Vir Chakra","Ashoka Chakra","Maha Vir Chakra"],1,"The Ashoka Chakra recognises extraordinary peacetime courage.","honour"],
["Which organisation led the design and development of Tejas?",["HAL","ADA","Indian Navy"],1,"ADA led design and development; HAL is the principal industrial production partner.","innovation"],
["In which year did the first Tejas technology demonstrator fly?",["1940","2001","2016"],1,"The demonstrator first flew in January 2001; service induction followed later.","roots"],
["What is the role of the Army Service Corps?",["Logistics and supplies","Aircraft design","Shipbuilding"],0,"The Army Service Corps supports personnel through transport, supplies and logistics.","army"],
["When was Operation Sindoor announced?",["May 2025","May 2023","January 2016"],0,"The operation was announced in May 2025 after the April Pahalgam attack.","sindoor"],
["What does the memorial flame symbolise?",["A training exercise","Remembrance of service and sacrifice","An aircraft engine"],1,"The flame is a symbolic tribute to service, sacrifice and the families who stood beside personnel.","remembrance"]];
let qi=0,answers=[];const quiz=$("#quiz"),scoreEl=$("#score");
function showQuiz(){quiz.replaceChildren();const count=answers.filter((v,i)=>v===questions[i][2]).length;$("#cert-quiz").textContent=answers.length===questions.length?"Knowledge Challenge: "+count+" / "+questions.length:"";scoreEl.textContent=count+" / "+questions.length+" correct · "+answers.length+" answered";
if(qi===questions.length){const h=node("h3","Challenge complete"),p=node("p",count+" / "+questions.length+" correct"),review=node("details",""),sum=node("summary","Review your answers");review.append(sum);questions.forEach((q,i)=>{const line=node("p",(i+1)+". "+q[0]+" — "+(answers[i]===q[2]?"Correct":"Not quite")+". "+q[3]);review.append(line)});const retry=node("button","RETRY CHALLENGE","outline");retry.type="button";retry.onclick=()=>{qi=0;answers=[];showQuiz()};quiz.append(h,p,review,retry);return}
const q=questions[qi],el=node("article","","quiz-item"),title=node("h3",String(qi+1).padStart(2,"0")+" / "+questions.length+" — "+q[0]),feedback=node("p","","quiz-feedback"),next=node("button",qi===questions.length-1?"VIEW RESULTS":"NEXT QUESTION","outline");feedback.setAttribute("role","status");next.type="button";next.hidden=true;el.append(title);const opts=q[1].map((v,j)=>{const b=node("button",v);b.type="button";b.setAttribute("aria-pressed","false");b.onclick=()=>{if(answers.length>qi)return;answers.push(j);opts.forEach((x,k)=>{x.disabled=true;x.setAttribute("aria-pressed",String(k===j));if(k===q[2])x.classList.add("good");else if(k===j)x.classList.add("bad")});feedback.textContent=(j===q[2]?"Correct. ":"Not quite. Correct answer: "+q[1][q[2]]+". ")+q[3];const link=node("a","Explore relevant chapter ↗");link.href="#"+q[4];feedback.append(document.createElement("br"),link);scoreEl.textContent=answers.filter((v,i)=>v===questions[i][2]).length+" / "+questions.length+" correct · "+answers.length+" answered";next.hidden=false;if(answers.length===questions.length)$("#cert-quiz").textContent="Knowledge Challenge: "+answers.filter((v,i)=>v===questions[i][2]).length+" / "+questions.length};el.append(b);return b});next.onclick=()=>{qi++;showQuiz();quiz.querySelector("h3")?.focus({preventScroll:true})};title.tabIndex=-1;el.append(feedback,next);quiz.append(el)}
showQuiz();
$("#visitor-name").addEventListener("input",e=>{$("#preview-name").textContent=e.target.value.trim()||"Your name";update()});
const completionDate=()=>new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"});$("#cert-date").textContent=completionDate();let downloading=false;
function makePDF(name,date){const c=document.createElement("canvas");c.width=2400;c.height=1697;const x=c.getContext("2d");if(!x)throw Error("Canvas unavailable");x.fillStyle="#f7f6f2";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#34383c";x.lineWidth=5;x.strokeRect(36,36,2328,1625);x.lineWidth=2;x.strokeRect(54,54,2292,1589);x.lineWidth=7;for(const [a,b,dx,dy] of [[76,76,1,1],[2324,76,-1,1],[76,1621,1,-1],[2324,1621,-1,-1]]){x.beginPath();x.moveTo(a+dx*66,b);x.lineTo(a,b);x.lineTo(a,b+dy*66);x.stroke()}
x.textAlign="center";x.textBaseline="middle";function text(s,y,sz,font="Georgia",weight="",cx=1200,color="#24292e"){x.fillStyle=color;x.font=(weight?weight+" ":"")+sz+"px "+font;x.fillText(s,cx,y)}
x.save();x.translate(1100,95);x.scale(200/128,200/128);x.fillStyle="#101317";x.strokeStyle="#8a9299";x.lineWidth=2;x.beginPath();x.arc(64,64,60,0,Math.PI*2);x.fill();x.stroke();x.strokeStyle="#515a62";x.lineWidth=1;x.beginPath();x.arc(64,64,53,0,Math.PI*2);x.stroke();x.strokeStyle="#b3b9bf";x.lineWidth=2;for(const [a,b,c,d] of [[64,4,64,13],[64,115,64,124],[4,64,13,64],[115,64,124,64],[22,22,28,28],[100,100,106,106],[22,106,28,100],[100,28,106,22]]){x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}function path(points,color){x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=color;x.fill()}path([[64,24],[80,49],[111,61],[83,66],[77,83],[64,75],[51,83],[45,66],[17,61],[48,49]],"#cdd2d6");path([[64,29],[58,54],[64,61],[70,54]],"#343b43");x.strokeStyle="#a3abb2";for(const a of [[[28,84],[45,92],[83,92],[100,84]],[[35,94],[49,101],[79,101],[93,94]]]){x.beginPath();a.forEach(([p,q],i)=>i?x.lineTo(p,q):x.moveTo(p,q));x.stroke()}x.fillStyle="#e4e7e9";x.font="bold 8px Arial";x.fillText("SENTINEL",64,112);x.restore();
text("THE SENTINEL EXPERIENCE",345,30,"monospace");text("KARNATAKA × INDIAN ARMED FORCES",404,42,"Arial","bold");text("Certificate of Completion",550,100);text("THIS CERTIFIES THAT",661,32,"monospace");let size=95;do{x.font="italic "+size+"px Georgia";if(x.measureText(name).width<=1960)break;size-=2}while(size>28);text(name,790,size,"Georgia","italic");x.strokeStyle="#858b90";x.lineWidth=2;x.beginPath();x.moveTo(350,875);x.lineTo(2050,875);x.stroke();text("has completed the educational journey exploring Karnataka's heritage,",969,43);text("service and contributions to the Indian Armed Forces.",1027,43);for(const [cx,a,b] of [[510,"Aarya","PROJECT CREATOR"],[1200,date,"DATE OF COMPLETION"],[1890,"Isaac R D","PROJECT CREATOR"]]){x.beginPath();x.moveTo(cx-250,1260);x.lineTo(cx+250,1260);x.stroke();text(a,1320,42,"Georgia","italic",cx);text(b,1380,23,"monospace","",cx)}text("Independent school exhibition · Not an official military accreditation",1514,27,"Arial");text("One State. Three Forces. One Nation.",1562,25,"Georgia","italic");if(answers.length===questions.length)text("Knowledge Challenge: "+answers.filter((v,i)=>v===questions[i][2]).length+" / "+questions.length,1170,28,"Arial");
const jpg=atob(c.toDataURL("image/jpeg",.91).split(",")[1]);const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;const push=s=>{const b=typeof s==="string"?enc.encode(s):s;chunks.push(b);pos+=b.length};function obj(i,s){offsets[i]=pos;push(i+" 0 obj\n");push(s);push("\nendobj\n")};push("%PDF-1.4\n");obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");obj(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");offsets[4]=pos;push("4 0 obj\n<< /Type /XObject /Subtype /Image /Width 2400 /Height 1697 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpg.length+" >>\nstream\n");push(Uint8Array.from(jpg,ch=>ch.charCodeAt(0)));push("\nendstream\nendobj\n");const cmd="q\n842 0 0 595 0 0 cm\n/Im0 Do\nQ\n";obj(5,"<< /Length "+enc.encode(cmd).length+" >>\nstream\n"+cmd+"endstream");const start=pos;push("xref\n0 6\n0000000000 65535 f \n");for(let i=1;i<=5;i++)push(String(offsets[i]).padStart(10,"0")+" 00000 n \n");push("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");return new Blob(chunks,{type:"application/pdf"})}
$("#certificate-form").addEventListener("submit",e=>{e.preventDefault();const name=$("#visitor-name").value.trim();if(downloading||seen.size<required||!name)return;if(!confirm("Are you sure you want to conclude your journey and download the certificate?"))return;downloading=true;$("#download").disabled=true;try{const date=completionDate();$("#cert-date").textContent=date;const blob=makePDF(name,date),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Sentinel-Certificate.pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);$("#eligibility").textContent="Certificate prepared. Check your browser's downloads."}catch{$("#eligibility").textContent="PDF could not be prepared on this device. Please try another browser."}finally{setTimeout(()=>{downloading=false;update()},1500)}});
$$("img").forEach(img=>{const fail=()=>{img.closest(".photo")?.classList.add("failed");if(img.classList.contains("hero-image")||img.classList.contains("intro-photo")||img.closest(".force-hero")||img.closest(".connection-card"))img.style.visibility="hidden";if(img.id==="aircraft-photo"){$("#part-note").textContent="Photo could not be loaded. Use another view or open its source link."}};img.addEventListener("error",fail);img.addEventListener("load",()=>{img.style.visibility="visible";img.closest(".photo")?.classList.remove("failed")});if(img.getAttribute("src")&&img.complete&&img.naturalWidth===0)fail()});
})();