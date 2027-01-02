// Development only. Launch the upstream runner against this checkout, without
// real accounts, external data or the optional private matchmaking service.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, mkdtempSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {once} from 'node:events';
import {checkImpact} from './check-impact.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const runner=process.argv[2]?resolve(process.argv[2]):join(root,'.agents/skills/web-game-playtest/scripts/playtest.mjs');
// gamedev-skills/awesome-gamedev-agent-skills @ 1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74
const expected='feae01bc8d3fcd748f202d4ecade561c5b6149c2a737df994e0a2870bab41c7f';
if(createHash('sha256').update(readFileSync(runner)).digest('hex')!==expected)
 throw Error('Unexpected playtest runner. See the pinned revision in README.md.');
const out=mkdtempSync(join(tmpdir(),'bardagulan-'));
console.log('Replay files',out);
const mime={webmanifest:'application/manifest+json',html:'text/html',png:'image/png',
 js:'text/javascript',glb:'model/gltf-binary',webp:'image/webp'};
const server=createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html';
 const type=mime[name.split('.').pop()];
 if(req.method==='GET'&&/^[a-z0-9-]+\.(?:js|html|webp|glb|png|webmanifest)$/.test(name)){
  let bytes;
  try{bytes=readFileSync(join(root,name))}catch{}
  if(bytes){res.writeHead(200,{'Content-Type':type});res.end(bytes);return}
 }
 res.writeHead(404);res.end()
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
try{
 for(const [name,portrait] of [['practice',false],['practice',true],['finish',false],['playtest',false]]){
  const scenario=JSON.parse(readFileSync(join(root,'tools',name+'.json'),'utf8'));
  if(portrait)scenario.viewport.reverse();
  const id=portrait?'portrait':name;
  const plan=join(out,id+'.json');
  writeFileSync(plan,JSON.stringify(scenario,null,2));
  const url='http://127.0.0.1:'+server.address().port+'/'+(name==='finish'?'?view=practice&drill=finish':name==='practice'?'?view=practice':'')+'#kiko';
  const child=spawn(process.execPath,[runner,url,'--plan',plan,'--out',join(out,id),'--timeout-ms','60000'],
   {stdio:'inherit',cwd:root});
  const [status]=await once(child,'exit');
  if(status!==0)process.exitCode=1
 }
 await checkImpact('http://127.0.0.1:'+server.address().port+'/',out);
}finally{server.close()}
