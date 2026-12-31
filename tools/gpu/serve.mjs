// A small server for measuring on a real machine (this machine only).   node tools/gpu/serve.mjs 8179   index.html?gpu=1 gets page.js; ask.mjs talks to that page
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {randomBytes} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=path.join(root,'.swarm/gpu'),port=+process.argv[2]||8179,key=randomBytes(16).toString('hex');
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'key-'+port),key,{mode:0o600});
const TYPE={js:'text/javascript',mjs:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4'};
const jobs=[],waits=new Map();let page=null,n=0;
const body=q=>new Promise(r=>{const L=[];q.on('data',d=>L.push(d));q.on('end',()=>r(Buffer.concat(L)))}),feed=()=>{if(page&&jobs.length){const p=page;page=null;p.end(JSON.stringify(jobs.shift()))}};
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://x'),p=decodeURIComponent(u.pathname);s.setHeader('Cache-Control','no-store');s.setHeader('Cross-Origin-Opener-Policy','same-origin');s.setHeader('Cross-Origin-Embedder-Policy','require-corp');
 const own=q.headers.host===`127.0.0.1:${port}`&&(!q.headers.origin||q.headers.origin===`http://127.0.0.1:${port}`);if(!own){s.statusCode=403;return s.end()}
 if(p==='/__ask'){if(q.headers['x-key']!==key){s.statusCode=403;return s.end()}const id=++n;jobs.push({id,code:(await body(q)).toString()});waits.set(id,s);return feed()}
 if(p==='/__job'){page?.end('null');page=s;s.on('close',()=>{if(page===s)page=null});setTimeout(()=>{if(page===s){page=null;s.end('null')}},20000);return feed()}
 if(p==='/__done'){const w=waits.get(+u.searchParams.get('id'));waits.delete(+u.searchParams.get('id'));w?.end(await body(q));return s.end()}
 if(p==='/__file'){fs.writeFileSync(path.join(out,path.basename(u.searchParams.get('name')||'x')),await body(q));return s.end()}
 const f=path.join(root,p==='/'?'index.html':p);if(!f.startsWith(root+path.sep)||p==='/sw.js'||p.startsWith('/.')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.statusCode=404;return s.end()}
 s.setHeader('Content-Type',TYPE[path.extname(f).slice(1)]||'application/octet-stream');
 if(p.endsWith('index.html')&&u.searchParams.has('gpu'))return s.end(fs.readFileSync(f,'utf8').replace(/<head>/i,'<head><script src="/tools/gpu/page.js"></script>'));
 fs.createReadStream(f).pipe(s)}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
