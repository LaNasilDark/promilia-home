
const assert=require("node:assert/strict");
const d=require("./docs/data.js"),c=require("./docs/engine.js");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} vs ${b}`);
const worker=(score,talent=0,level=3,pet=0)=>({score,talent,level,pet});
const base={target:'eggs',sites:[],tech:[],wheels:0,ranch:500023};
const feed=c.jobById(130051),all={...base,sites:feed.world.map(x=>x.id)};
const hunters=[worker(50,200401),worker(55,200402)];
assert.equal(d.jobs.length,25);
assert.equal(d.pets.length,215);
assert.equal(d.scores.length,100);
assert.equal(d.jobs.flatMap(j=>j.world).length,36);
for(let i=0;i<100;i++){
 const x=d.scores[i];assert.equal(x.id,i+1);
 for(const k of Object.keys(x))if(k!=='id'){
  assert(Number.isInteger(x[k])&&x[k]>=0&&x[k]<10000);
  if(i)assert(x[k]>=d.scores[i-1][k],k);
 }
}
for(const score of [0,-1,101,50.1,NaN,Infinity,null,'10'])assert.throws(()=>c.validate(feed,worker(score)));
assert.throws(()=>c.validate(feed,worker(50,[200401,200402])));
assert.throws(()=>c.validate(feed,worker(50,200301)));
assert.throws(()=>c.validate(feed,worker(50,200401,4)));
assert.throws(()=>c.validate(feed,worker(50,200401,3,500001)));
assert.throws(()=>c.context(feed,{...base,target:'14-40003001'}));
assert.equal(d.scores[49].GatherTimeReduct,1619);
assert.equal(d.scores[99].TimeReduct,9000);
assert.equal(d.scores[99].GatherTimeReduct,3182);
assert.equal(c.techValue(feed,{...base,tech:[2012101,2204301,1002301]}),952);
let compare=c.solve(feed,base,hunters);
assert.deepEqual(compare.map(x=>x.win),[1,-1,1,1]);
assert.deepEqual(compare.map(x=>x.tb),[78,53,83,59]);
close(compare[1].a.items[0].time,39276*.8381*.9);
close(compare[3].a.items[0].time,39276*.7381);
close(compare[1].b.total/compare[0].b.total,1.1);
close(compare[1].a.total,compare[0].a.total);
const testTech=c.solve(feed,{...base,tech:[1002501,2012101]},hunters);
close(testTech[0].a.items[0].time,39276*.8381*(1-.1-.0476*2));
const noTalent=worker(50);
for(let mask=0;mask<64;mask++){
 const opts={...base,sites:all.sites.filter((id,i)=>mask&(1<<i))};
 const total=c.solve(feed,opts,[noTalent,noTalent])[0];
 const gold=86400/39276+((mask&1)?.5:0)+((mask&8)?2.5:0)+opts.sites.length*.08;
 close(total.a.total,gold/.8381);
 assert.equal(total.win,0);
}
const fixed=c.solve(feed,{...all,target:'3-308000'},hunters)[0];
assert.equal(fixed.a.items[1].time,19188);
close(fixed.a.items[1].daily,4*86400/19188);
assert.equal(fixed.b.items[1].twice,0);
let el=c.jobById(130041),fire=worker(50,200504);
for(const l of el.lines){
 const v=c.solve(el,{...base,target:l.key},[fire,noTalent])[0];
 close(v.a.total/v.b.total,l.element===1?1.1:1);
}
const egg=c.solve(c.jobById(30231),{...base,target:'hatch'},[worker(50,500102),noTalent])[0];
assert.equal(egg.b.items[0].time,8244);assert.equal(egg.a.items[0].time,6444);
const smelt=c.jobById(20201),recipe=smelt.lines.find(x=>x.sec===12);
const prod=c.solve(smelt,{...base,target:recipe.key,tech:[1104801]},[worker(50,300301),worker(100)])[0];
assert.equal(prod.a.items[0].time,4);assert.equal(prod.b.items[0].time,1);
assert.equal(prod.ta,null);assert(prod.tb<=100);
let thresholdChecks=0,caseCount=0;
for(const j of d.jobs){
 const opts={...base,sites:j.world.map(x=>x.id),tech:j.tech.map(x=>x.id)};
 for(const target of c.targets(j,opts)){
  opts.target=target.key;
  const ctx=c.context(j,opts),ws=[worker(52,j.talents[0]),worker(61,j.talents[1])];
  for(const m of c.solve(j,opts,ws)){
   caseCount++;
   for(const [person,goal,answer] of [[ws[0],m.b.total,m.ta],[ws[1],m.a.total,m.tb]]){
    let first=null,prev=0;
    for(let s=1;s<=100;s++){
     const result=c.run(ctx,{...person,score:s},m).total;
     assert(Number.isFinite(result)&&result>0&&result>=prev);
     if(first===null&&result>goal+1e-10*Math.max(1,goal))first=s;
     prev=result;
    }
    assert.equal(first,answer);thresholdChecks++;
   }
  }
 }
}
for(const p of d.pets){
 for(const k of p.groups)assert(d.talents[k]);
 for(const k of p.farm)assert(d.ranchDrops[k].sec>0&&d.ranchDrops[k].name);
}
console.log({facilities:d.jobs.length,world:36,pets:d.pets.length,feedMasks:64,caseCount,thresholdChecks});

