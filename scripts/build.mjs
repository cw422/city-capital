import {readFile,writeFile,mkdir,rm,cp} from 'node:fs/promises';
const manifest=JSON.parse(await readFile('.openai/hosting.json','utf8').catch(()=>'{"d1":"DB"}'));const files={};
for(const [url,file,type] of [['/index.html','public/index.html','text/html; charset=utf-8'],['/style.css','public/style.css','text/css; charset=utf-8'],['/app.mjs','public/app.mjs','text/javascript; charset=utf-8'],['/engine.mjs','src/engine.mjs','text/javascript; charset=utf-8']])files[url]={type,body:await readFile(file,'utf8')};
let source='const ASSET_FILES='+JSON.stringify(files)+';\n';
for(const filename of ['src/engine.mjs','src/api.mjs','src/worker.mjs']){let s=await readFile(filename,'utf8');s=s.replace(/^import .*;\s*$/gm,'').replace(/^export (?!default )/gm,'');source+=s+'\n'}
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await writeFile('dist/server/index.js',source);await writeFile('dist/.openai/hosting.json',JSON.stringify(manifest));await cp('drizzle','dist/drizzle',{recursive:true});console.log('Worker built');
