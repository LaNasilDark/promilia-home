"use strict";
const Calc = ((db) => {
  const jobById = id => db.jobs.find(j => j.id === id);
  const petById = id => db.pets.find(p => p.id === id);
  const rates = new Map(db.scores.map(x => [x.id,x]));
  const valid = n => Number.isInteger(n) && rates.has(n);
  const eligible = (j,p) => !!p?.labor[j.labor] && (!j.sizes || j.sizes.includes(p.size));
  const allowed = (j,w) => j.talents.filter(id => !w.pet || petById(w.pet)?.groups.includes(id));
  const selectedSites = (j,o) => j.world.filter(x => o.sites.includes(x.id));
  const hasWheels = j => [20041,20201].includes(j.id);
  const techValue = (j,o) => j.tech.filter(x=>o.tech.includes(x.id)).reduce((n,x)=>n+x.rate,0) + (hasWheels(j)?400*(o.wheels||0):0);
  function lines(j,o) {
    if(j.type==='牧场'){
      const source=petById(o.ranch);
      if(!source)throw new Error('请选择放养奇波');
      return source.farm.map(id=>({...db.ranchDrops[id],id,key:'r'+id,place:source.name}));
    }
    return [...j.lines,...selectedSites(j,o).flatMap(x=>x.lines.map(l=>({...l,place:x.place})))];
  }
  function targets(j,o){
    const seen = new Map();
    if(j.id===130051) seen.set('eggs','全部奇波蛋');
    for(const line of lines(j,o)) seen.set(line.key,line.name);
    return Array.from(seen,([key,name])=>({key,name}));
  }
  const isTarget = (l,t) => t==='eggs' ? l.egg : l.key===t;
  // Reproduce the client's single-precision quality-time calculation, then the time floor.
  const f=Math.fround;
  function previewSeconds(base,r,buffs,flat,hatch){
    const qualityTime=f(base-f(base*f(r/10000)));
    const quality=f(f(base-qualityTime)/base);
    if(hatch) return Math.max(5,Math.floor(f(f(base*f(1-quality))-flat)));
    const pool=buffs.reduce((x,y)=>f(x+f(y/10000)),0);
    return Math.max(1,Math.floor(f(f(base*f(1-pool))*f(1-quality))));
  }
  function context(j,o){
    const active=lines(j,o).filter(l => isTarget(l,o.target));
    if(!active.length)throw new Error('请选择已解锁的产物');
    if(hasWheels(j)&&(!Number.isInteger(o.wheels)||o.wheels<0||o.wheels>3))throw new Error('请检查水车数量');
    const mods=j.tech.filter(x=>o.tech.includes(x.id)).map(x=>x.rate);
    if(hasWheels(j))mods.push(o.wheels*400);
    return {j,o,active,tech:techValue(j,o),mods};
  }
  function validate(j,w){
    if(!valid(w.score))throw new Error('评分必须是 1 至 100 的整数');
    if(w.pet&&!eligible(j,petById(w.pet)))throw new Error('奇波工种或体型不匹配');
    if(w.talent!==0&&(!allowed(j,w).includes(w.talent)||![1,2,3].includes(w.level)))throw new Error('该设施或奇波不支持所选天赋');
  }
  // Keep percentage parameters in basis points until this step. Each worker has exactly one talent field.
  function run(ctx,w,m,detail=false){
    const {j,active,tech}=ctx;
    const r=rates.get(w.score)[j.field],t=db.talents[w.talent],v=t?.values[w.level-1]||0;
    const speed=[2001,2011].includes(t?.code)?v:0;
    const bonus=t?.code===2004?v:0;
    const flat=t?.code===4001?v:0;
    let total=0;
    const items=[];
    for(const line of active){
      const fixed=line.kind==='fixed';
      const eligibleDouble=!fixed && (!line.egg||m.eggs) && (!t?.element||t.element===line.element);
      const twice=eligibleDouble?bonus:0;
      let time=line.sec;
      if(j.type==='孵化'){
        time=previewSeconds(time,r,[],flat,true);
      } else if(j.type==='加工') {
        time=previewSeconds(time,r,[speed,...ctx.mods],0,false);
      } else if(!fixed) {
        if(m.mode==='add' && ['采集','牧场'].includes(j.type))time=time*(10000-r-speed-tech)/10000;
        else time=time*(10000-r)*(10000-speed-tech)/1e8;
      }
      if(!(time>0))throw new Error('间隔超出计算范围');
      const daily=86400/time * line.n * ((line.p??10000)/10000) * (1+twice/10000);
      total+=daily;
      if(detail)items.push({...line,time,twice,daily});
    }
    return {total,items,r,speed,tech,flat,bonus};
  }
  const compare=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1,a,b)?0:a>b?1:-1;
  function threshold(ctx,w,goal,m){
    // Seek first strict win, including time-floor plateaus. Never extrapolate beyond the lookup table.
    let lo=1,hi=101;
    while(lo<hi){
      let mid=Math.floor((lo+hi)/2);
      const value=run(ctx,{...w,score:mid},m).total;
      if(compare(value,goal)>0)hi=mid;else lo=mid+1;
    }
    return lo===101?null:lo;
  }
  function scenarios(ctx,ws){
    const {j,active}=ctx;
    const testStacking=['采集','牧场'].includes(j.type)&&(ctx.tech>0||ws.some(w=>db.talents[w.talent]?.code===2001));
    let levels=testStacking?['split','add']:j.type==='孵化'?['after']:['split'];
    const eggUnknown=active.some(l=>l.egg)&&ws.some(w=>db.talents[w.talent]?.code===2004);
    const labels={split:j.type==='加工'?'加工预览':testStacking?'分组乘算':'仅评分减时',add:'合并加算',after:'先减比例，再减秒数'};
    return levels.flatMap(mode=>(eggUnknown?[false,true]:[false]).map(eggs=>({
      mode,eggs,label:labels[mode]+(eggUnknown?(eggs?' · 蛋可翻倍':' · 蛋不翻倍'):'')
    })));
  }
  function solve(j,o,ws){
    for(const w of ws)validate(j,w);
    const ctx=context(j,o);
    return scenarios(ctx,ws).map(m=>{
      const [a,b]=ws.map(w=>run(ctx,w,m,true));
      const win=compare(a.total,b.total);
      const pct=win?(Math.max(a.total,b.total)/Math.min(a.total,b.total)-1)*100:0;
      return {...m,a,b,win,pct,ta:threshold(ctx,ws[0],b.total,m),tb:threshold(ctx,ws[1],a.total,m)};
    });
  }
  return {jobById,petById,valid,eligible,allowed,selectedSites,techValue,hasWheels,lines,targets,context,validate,run,compare,threshold,scenarios,solve};
})(typeof module!=='undefined'?require('./data.js'):HOME);
if(typeof module!=='undefined')module.exports=Calc;
