const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.join(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'landscape');
for(const item of manifest.icons){const bytes=fs.readFileSync(path.join(dir,item.src));assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');const [w,h]=item.sizes.split('x').map(Number);assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);}
assert(manifest.icons.some(i=>i.purpose==='maskable'&&i.sizes==='512x512'));
const root='https://example.test/manila-run/',shell=root+'index.html',listeners={},stores=new Map();let offline=false,failWrite=false,claimed=false,skipped=false,netCalls=0;
const key=r=>typeof r==='string'?r:r.url;
class FakeRequest{constructor(url,opts={}){Object.assign(this,{url,method:'GET',mode:'same-origin'},opts)}}
const response=(body,ok=true)=>({body,ok,type:'basic',clone(){return response(body,ok)}});
const caches={async open(name){
 if(!stores.has(name))stores.set(name,new Map());const data=stores.get(name);
 return {async addAll(reqs){for(const r of reqs)data.set(key(r),response('cached '+key(r)))},async match(r){return data.get(key(r))},async put(r,v){if(failWrite)throw Error('quota');data.set(key(r),v)}};
},async keys(){return [...stores.keys()]},async delete(name){return stores.delete(name)}};
stores.set('unrelated-homepage-cache',new Map());stores.set('manila-run-pasada-shell-v0.15',new Map());
const ctx={self:{registration:{scope:root},clients:{claim:async()=>{claimed=true}},skipWaiting:async()=>{skipped=true},addEventListener:(name,fn)=>listeners[name]=fn},caches,URL,Request:FakeRequest,fetch:async r=>{netCalls++;if(offline)throw Error('offline');return response('network '+key(r))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),ctx);
async function lifecycle(name){let result;listeners[name]({waitUntil:p=>result=p});await result;}
function dispatch(url,mode='navigate',method='GET'){let result;listeners.fetch({request:new FakeRequest(url,{mode,method}),respondWith:p=>result=p});return result;}
(async()=>{
 await lifecycle('install');assert(skipped);await lifecycle('activate');assert(claimed);assert(stores.has('unrelated-homepage-cache'));assert(!stores.has('manila-run-pasada-shell-v0.15'));
 assert.equal(dispatch('https://example.test/app-ads.txt'),undefined);assert.equal(dispatch('https://example.test/'),undefined);assert.equal(dispatch('https://outside.test/manila-run/index.html'),undefined);assert.equal(dispatch(shell,'navigate','POST'),undefined);
 let v=await dispatch(shell+'?version=4767865');assert.equal(v.body,'network '+shell+'?version=4767865');offline=true;
 v=await dispatch(root);assert.equal(v.body,'network '+shell+'?version=4767865');v=await dispatch(shell+'?another=1');assert(v.body.includes('version=4767865'));
 const count=netCalls;v=await dispatch(root+'icons/pasada-192.png','same-origin');assert(v.body.startsWith('cached'));assert.equal(netCalls,count);
 assert.equal(dispatch(root+'tests/pwa.cjs','same-origin'),undefined);offline=false;failWrite=true;v=await dispatch(shell+'?online=1');assert.equal(v.body,'network '+shell+'?online=1');
 console.log('PASS manifest and icon sizes, install/activate, scoped offline navigation, versioned links, unrelated cache protection and quota fallback');
})().catch(error=>{console.error(error);process.exitCode=1});
