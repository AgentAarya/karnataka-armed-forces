const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const h=fs.readFileSync('index.html','utf8'),j=fs.readFileSync('js/cinematic-v16.js','utf8'),a=fs.readFileSync('js/sentinel-v16-music.js','utf8');
for(const f of fs.readdirSync('js').filter(f=>['cinematic-v16.js','sentinel-v16-music.js','motion-v15.js','editorial-v6.js','remembrance-lock-v17.js'].includes(f)))new vm.Script(fs.readFileSync('js/'+f,'utf8'),{filename:f});
assert.equal((h.match(/<h1\b/g)||[]).length,1);assert.equal((h.match(/data-chapter>/g)||[]).length,11);
const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const m of h.matchAll(/href="#([^"]+)"/g))assert(ids.includes(m[1]),'missing anchor '+m[1]);
assert(a.includes('Math.ceil(ids.length*.7)'));assert(a.includes('document.querySelector("dialog[open]")'));assert(a.includes('sentinel:journeyreset'));assert(j.includes('this.selectScene(i)'));assert(!j.includes('this.sceneButtons.forEach(b=>b.addEventListener'));assert(j.includes('this.outdoors.visible=!this.hangar.visible'));assert(!h.includes('class="cin-file"'));assert(j.includes('disposeGraph(gltf.scene)'));
console.log('PASS: syntax, heading, chapter count, unique IDs, anchors, critical source invariants');
