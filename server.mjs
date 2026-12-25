import http from 'node:http';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {makeApi} from './src/api.mjs';
const root=fileURLToPath(new URL('.',import.meta.url)),dataDir=resolve(process.env.DATA_DIR||join(root,'.runtime'));
await mkdir(dataDir,{recursive:true});
const rooms=new Map();let queue=Promise.resolve();
async function get(code){if(rooms.has(code))return structuredClone(rooms.get(code));try{const r=JSON.parse(await readFile(join(dataDir,code+'.json'),'utf8'));rooms.set(code,r);return structuredClone(r)}catch{return null}}
function locked(fn){const task=queue.then(fn);queue=task.catch(()=>{});return task}
async function write(r){const path=join(dataDir,r.code+'.json');await writeFile(path+'.tmp',JSON.stringify(r));await rename(path+'.tmp',path);rooms.set(r.code,structuredClone(r))}
const store={get,insert:r=>locked(async()=>{if(await get(r.code))return false;await write(r);return true}),cas:(r,old)=>locked(async()=>{const prev=await get(r.code);if(!prev||prev.rev!==old)return false;await write(r);return true})};
const api=makeApi(store);const routes={'/':'public/index.html','/index.html':'public/index.html','/style.css':'public/style.css','/app.mjs':'public/app.mjs','/engine.mjs':'src/engine.mjs'};
const MIME={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8'};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');let response;if(url.pathname.startsWith('/api/')){const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>15000){res.writeHead(413);res.end();return}chunks.push(c)}response=await api(new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}))}else{const file=routes[url.pathname];response=file?new Response(await readFile(join(root,file)),{headers:{'content-type':MIME[file.split('.').at(-1)]}}):new Response('Not found',{status:404})}res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))}catch(e){console.error(e);res.writeHead(500);res.end('Server error')}});
server.listen(Number(process.env.PORT)||3000,process.env.HOST||'0.0.0.0',()=>console.log('Metro Capital: http://localhost:'+server.address().port));
