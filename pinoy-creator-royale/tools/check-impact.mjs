// Stop the replay clock during screen capture to keep short effects visible
// even on machines with slow canvas readback. Use the replay server's URL.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {join} from 'node:path';
export async function checkImpact(origin,out){
 const browser=await chromium.launch({args:['--disable-webgl']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2027-01-02T00:00:00Z')});
  await page.clock.pauseAt(new Date('2027-01-02T00:00:01Z'));
  await page.goto(origin+'?view=practice&drill=finish#kiko');
  await page.evaluate(async()=>{await kongLoading;await document.fonts.ready});
  assert(await page.evaluate(()=>kong?.cast&&kong.software));
  const tap=async selector=>{
   const box=await page.locator(selector).boundingBox();
   assert(box,selector);
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  };
  async function until(predicate,tick=69){
   for(let i=0;i<70;i++){
    await page.clock.fastForward(tick);
    if(await page.evaluate(predicate))return
   }
   throw Error('Replay did not reach '+predicate)
  }
  await page.clock.fastForward(65);
  await tap('.actions .viral');
  await until(()=>sim.sequence?.elapsed>2.29);
  const ko=page.locator('#cutCall');
  assert(await ko.isVisible());assert.equal(await ko.innerText(),'K.O.');
  assert.equal(await page.locator('#cutTag i.lit').count(),3);
  assert.equal(await page.evaluate(()=>sim.actors[1].hp),0);
  await page.screenshot({path:join(out,'finish','ko.png')});
  assert(await ko.isVisible());
  await until(()=>!sim.sequence&&sim.actors[1].hp>0);
  await page.selectOption('#drills','combo');
  await page.evaluate(()=>{prefs.soft=false});
  await page.clock.fastForward(65);
  await tap('.actions .viral');
  await until(()=>hitstop>.07,32);
  const sample=()=>page.evaluate(()=>{
   const [a,b]=sim.actors;
   return {time:a.elapsed,dx:Math.abs(b.x-visibleActor(b).x),life:particles[0]?.life,hp:b.hp}
  });
  const impact=await sample();
  assert(impact.dx>.25&&impact.life>0);
  await page.clock.fastForward(35);
  const next=await sample();
  assert.equal(impact.time,next.time);assert.equal(impact.hp,next.hp);
  assert.equal(impact.dx,next.dx);assert(next.life<impact.life);
  await page.screenshot({path:join(out,'viral.png')});
  await until(()=>!hitstop&&sim.actors[0].elapsed>.39);
  assert.equal((await sample()).dx,0);
  assert.deepEqual(errors,[]);
  console.log('K.O., drill reset, Viral contact, moving sparks and pushback verified')
 }finally{await browser.close()}
}
