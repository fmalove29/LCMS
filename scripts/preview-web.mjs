import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../apps/web/out/',import.meta.url));
const port=Number(process.env.PORT??3000);
const types={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=createServer(async(request,response)=>{
  try{
    const pathname=decodeURIComponent(new URL(request.url??'/',`http://localhost:${port}`).pathname);
    const target=resolve(root,`.${pathname}`);
    if(target!==root.slice(0,-1)&&!target.startsWith(root.endsWith(sep)?root:root+sep)){response.writeHead(403);response.end();return;}
    let file;
    for(const candidate of [target,resolve(target,'index.html'),`${target}.html`]){if((await stat(candidate).catch(()=>null))?.isFile()){file=candidate;break;}}
    if(!file){response.writeHead(404);response.end('Not found');return;}
    response.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store'});
    response.end(await readFile(file));
  }catch{response.writeHead(400);response.end('Invalid request');}
});
server.listen(port,'127.0.0.1',()=>console.log(`LendFlow static preview: http://127.0.0.1:${port}`));
