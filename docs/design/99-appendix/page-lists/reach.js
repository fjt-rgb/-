const fs=require('fs'),path=require('path');
const SRC='/Users/neo/git/web-wework-connect-mobile_20260826/src', TB='/Users/neo/git/taro-base_20260826';
let s=fs.readFileSync(SRC+'/app.config.ts','utf8').replace('export default','module.exports=');const m={exports:{}};new Function('module',s)(m);const c=m.exports;
const pages=new Set(c.pages);for(const p of c.subpackages)for(const q of p.pages)pages.add(p.root+'/'+q);
const exts=['.tsx','.ts','.jsx','.js','/index.tsx','/index.ts','/index.js','/index.jsx'];
function resolve(from,spec){let base;
 if(spec.startsWith('@/'))base=SRC+'/'+spec.slice(2);else if(spec.startsWith('taro-base/'))base=TB+'/'+spec.slice(10);else if(spec.startsWith('.'))base=path.resolve(path.dirname(from),spec);else return null;
 if(fs.existsSync(base)&&fs.statSync(base).isFile())return base;for(const e of exts)if(fs.existsSync(base+e))return base+e;return null}
const cache={};
function scan(f){if(cache[f])return cache[f];const r={imports:[],urls:[]};cache[f]=r;let t;try{t=fs.readFileSync(f,'utf8')}catch{return r}
 for(const mm of t.matchAll(/(?:import|from|require\()\s*['"]([^'"]+)['"]/g)){const x=resolve(f,mm[1]);if(x&&/\.(tsx?|jsx?)$/.test(x))r.imports.push(x)}
 for(const mm of t.matchAll(/['"`]\/?((?:pages|subpages|subpacket|compon|star-maps|native|main)\/[A-Za-z0-9_\-\/]+?)(?:\/index)?(?:\?|['"`$])/g)){r.urls.push(mm[1])}
 return r}
function pageFile(p){if(p.startsWith('file:'))return p.slice(5);for(const e of ['.tsx','.ts','.js','.jsx']){if(fs.existsSync(SRC+'/'+p+e))return SRC+'/'+p+e}return null}
function norm(u){u=u.replace(/^\//,'');if(pages.has(u))return u;if(pages.has(u+'/index'))return u+'/index';return null}
function urlsOfPage(p){const f=pageFile(p);if(!f)return {urls:[],files:[]};const seen=new Set();const st=[f];const urls=new Set();
 while(st.length){const x=st.pop();if(seen.has(x))continue;seen.add(x);const r=scan(x);r.urls.forEach(u=>urls.add(u));
  // only follow imports that are not other pages' entry files
  r.imports.forEach(i=>{st.push(i)})}
 return {urls:[...urls],files:[...seen]}}
const roots=process.argv.slice(2);
const dist={};const q=[];const files={};const unresolved=new Set();
roots.forEach(r=>{dist[r]=0;q.push(r)});
while(q.length){const p=q.shift();const {urls,files:fs_}=urlsOfPage(p);files[p]=fs_.length;
 for(const u of urls){const n=norm(u);if(!n){unresolved.add(u);continue}if((process.env.EXCL||'').split(',').includes(n))continue;if(!(n in dist)){dist[n]=dist[p]+1;q.push(n)}}}
const out=Object.keys(dist).sort();
fs.writeFileSync(path.join(__dirname,'reachable.json'),JSON.stringify({dist,unresolved:[...unresolved]},null,1));
console.log('reachable',out.length,'of',pages.size);
const byRoot={};out.forEach(p=>{const k=p.split('/').slice(0,2).join('/');byRoot[k]=(byRoot[k]||0)+1});console.log(byRoot);
console.log('unresolved sample',[...unresolved].slice(0,30));
