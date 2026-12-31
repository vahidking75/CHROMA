import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
const root = 'dist';
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? walk(join(dir,e.name)) : join(dir,e.name)))).flat();
}
const files = (await walk(root)).filter(f => relative(root,f) !== 'sw.js').sort();
const hash = createHash('sha256'); hash.update(await readFile('scripts/build-sw.mjs'));
for (const f of files) { hash.update(relative(root,f)); hash.update(await readFile(f)); }
const version = hash.digest('hex').slice(0,20);
const paths = files.map(f => './' + relative(root,f).replaceAll('\\','/'));
await writeFile(join(root,'sw.js'), `// Generated from the production build, no remote or imported audio cached.\nconst PREFIX='chroma-'+new URL(self.registration.scope).pathname+'-';\nconst CACHE=PREFIX+'${version}';\nconst FILES=${JSON.stringify(paths)};\nconst STATIC=new Set(FILES.map(p=>new URL(p,self.registration.scope).href));\n// Media can be served as HTTP 206 by browser/CDN range caches. It must not block shell installation.
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);const media=FILES.filter(p=>p.endsWith('.mp3'));await cache.addAll(FILES.filter(p=>!media.includes(p)));await Promise.allSettled(media.map(async p=>{const response=await fetch(p,{cache:'reload'});if(response.status===200)await cache.put(p,response);}));})()));\nself.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))));\nself.addEventListener('fetch',event=>{\n const request=event.request,u=new URL(request.url);\n if(request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;\n if(request.mode==='navigate'){event.respondWith(fetch(request).catch(async()=>await caches.match(new URL('./index.html',self.registration.scope))||Response.error()));return;}\n if(!STATIC.has(u.href))return;\n event.respondWith((async()=>{const cache=await caches.open(CACHE),saved=await cache.match(u.href);\n const range=request.headers.get('range');if(range){if(!saved)return fetch(request); const m=/^bytes=(\\d*)-(\\d*)$/.exec(range);if(!m)return fetch(request);const b=await saved.arrayBuffer(),n=b.byteLength;let a=m[1]?Number(m[1]):Math.max(0,n-Number(m[2])),z=m[1]?(m[2]?Math.min(n-1,Number(m[2])):n-1):n-1;if(!n||a<0||a>=n||z<a)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':saved.headers.get('content-type')||'application/octet-stream','Content-Range':'bytes '+a+'-'+z+'/'+n,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}});}\n if(saved)return saved;const response=await fetch(request);if(response.status===200)await cache.put(u.href,response.clone()).catch(()=>{});return response;})());\n});\n`);
console.log('PWA build',version,files.length,'static files');
