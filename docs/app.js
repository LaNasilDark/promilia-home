(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),D=HOME,C=Calc;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`;
const num=(x,p=2)=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:p,minimumFractionDigits:p});
const qty=x=>x>0&&x<0.01?num(x,5):num(x,2);
const pct=x=>x>0&&x<0.005?'<0.005%':num(x)+'%';
const clock=x=>{
 const cc=Math.round(x*100)/100,h=Math.floor(cc/3600),m=Math.floor(cc/60)%60,s=+(cc%60).toFixed(2);
 return (h?h+'小时':'')+(m?m+'分':'')+(s||(!h&&!m)?s+'秒':'');
};
const cards=$('#workers'),key='starhome-v1',letters=['A','B'];
const pick=()=>({score:50,pet:0,talent:0,level:3});
function initial(j){
 let ws=[pick(),{...pick(),score:55}];ws.forEach((w,i)=>w.talent=j.talents[i]||0);
 return {ws,sites:[],tech:[],wheels:0,ranch:500023,target:j.id===130051?'eggs':j.type==='牧场'?'r12041':j.lines[0].key};
}
let memory={id:130051,by:{},duration:1},notice='';
try {const st=JSON.parse(localStorage.getItem(key));if(st&&C.jobById(st.id)&&st.by&&[1,7,1/24].includes(st.duration))memory=st;}catch{}
let job,state,variants=[],variant=0;
function save(){
 try{localStorage.setItem(key,JSON.stringify(memory));}
 catch{notice='浏览器未允许保存。刷新后输入会丢失。';}
}
function start(id,reset=false){
 job=C.jobById(id); memory.id=id;
 let v=memory.by[id];
 try{
  if(reset||!v||v.ws.length!==2||!Array.isArray(v.sites)||!Array.isArray(v.tech))throw Error();
  v.ws.forEach(w=>C.validate(job,w));C.context(job,v);
 }catch{v=initial(job)}
 state=memory.by[id]=v;
 $('#job').value=String(id);$('#duration').value=String(memory.duration);
 $('#settings').hidden=true;$('#toggle').setAttribute('aria-expanded','false');
 $('#toggle').hidden=!job.world.length&&!job.tech.length&&!C.hasWheels(job);
 variant=0;settings();workers();update()
}
function settings(){
 $('#ranchBox').hidden=job.type!=='牧场';
 if(job.type==='牧场')$('#ranch').value=String(state.ranch);
 const goals=C.targets(job,state);
 if(!goals.some(x=>x.key===state.target))state.target=goals[0].key;
 $('#target').innerHTML=goals.map(x=>opt(x.key,x.name)).join('');
 $('#target').value=state.target;
 const sites=C.selectedSites(job,state);
 let info=job.type==='采集'?`野外设施 ${sites.length} / ${job.world.length}　·　暂存 ${job.slots+sites.reduce((n,s)=>n+s.slots,0)} 格`:
 job.type==='孵化'?'普通孵化桩　·　基础 5 小时':job.type==='牧场'?'单只放养　·　照料加成待实测':'单队列连续加工　·　材料充足';
 if(job.tech.length||C.hasWheels(job))info+=`　·　心得${C.hasWheels(job)?'及水车':''}减时 ${pct(C.techValue(job,state)/100)}`;
 $('#settingSummary').textContent=info;
 const check=(k,x,sub)=>`<label class="option"><input type="checkbox" data-key="${k}" value="${x.id}" ${state[k].includes(x.id)?'checked':''}><span>${esc(k==='sites'?x.place+' · '+x.name:x.name)}<small>${esc(sub)}</small></span></label>`;
 $('#settings').innerHTML=(job.tech.length?`<h3>已生效的家园心得</h3><div class="options">${job.tech.map(t=>check('tech',t,'间隔 −'+pct(t.rate/100))).join('')}</div>`:'')+(C.hasWheels(job)?`<label class="row selectrow">生效水车数量<select id="wheels">${[0,1,2,3].map(n=>opt(n,n+' 座 · 减时 '+n*4+'%')).join('')}</select></label>`:'')+(job.world.length?`<div class="row sectionTitle"><h3>已建野外设施</h3><button class="link" id="allSites" type="button">${sites.length===job.world.length?'清空点位':'全部建成'}</button></div><div class="options">${job.world.map(x=>check('sites',x,[x.affix,x.extra,x.slots?'+'+x.slots+' 格':'',x.lines.length>=8?'追加各类元素微粒':x.lines.map(l=>l.name).join('、')].filter(Boolean).join(' · '))).join('')}</div>`:'');
 if($('#wheels'))$('#wheels').value=String(state.wheels);
}
function workers(){
 $('#jobInfo').textContent=`${D.labor[job.labor]}工种 · 每只最多选一项天赋`;
 const species=D.pets.filter(p=>C.eligible(job,p)).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
 cards.innerHTML=state.ws.map((w,i)=>{
 const k=letters[i],set=C.allowed(job,w);
 return `<article class="panel worker ${i?'blue':'green'}" data-i="${i}">
 <div class="row whead"><h2><b class="badge">${k}</b> 奇波 ${k}</h2><select aria-label="奇波 ${k} 的物种" class="pet">${opt(0,'不限物种')+species.map(p=>opt(p.id,p.name+(sameNames.has(p.name)?' #'+p.id:''))).join('')}</select></div>
 <div class="row scoreHead"><label for="score${k}">${D.labor[job.labor]}评分</label><span class="smalltext muted rangeText"></span></div>
 <div class="row scoreRow"><div class="numfield"><button type="button" data-step="-1" aria-label="${k} 评分减一">−</button><input type="number" class="score" id="score${k}" aria-label="${k} ${D.labor[job.labor]}评分" inputmode="numeric" min="1" max="100" step="1" value="${w.score}"><button type="button" data-step="1" aria-label="${k} 评分加一">+</button></div>
 <input aria-label="${k} 调整评分" type="range" min="1" max="100" step="1" class="slide" value="${w.score}"></div>
 <div class="field talents"><label for="tal${k}">适用天赋</label><div class="row"><select id="tal${k}" class="talent">${opt(0,'无相关天赋')+set.map(t=>opt(t,D.talents[t].name)).join('')}</select>
 <div class="levels" role="group" aria-label="奇波 ${k} 天赋等级">${['Ⅰ','Ⅱ','Ⅲ'].map((v,i)=>`<button type="button" data-level="${i+1}" aria-label="${k} 天赋 ${i+1} 级">${v}</button>`).join('')}</div></div></div>
 <div class="hint"></div></article>`}).join('');
 $$('.worker').forEach((el,i)=>{el.querySelector('.pet').value=String(state.ws[i].pet);el.querySelector('.talent').value=String(state.ws[i].talent)});
}
function reflect(){
 let error=false;
 $$('.worker').forEach((el,i)=>{
 const w=state.ws[i],p=C.petById(w.pet),t=D.talents[w.talent],valid=C.valid(w.score),input=el.querySelector('.score');
 if(!valid)error=true;
 input.setAttribute('aria-invalid',String(!valid));
 el.querySelector('.rangeText').textContent=p?'物种基础 '+p.labor[job.labor].join('–'):'按面板录入 1–100';
 const slider=el.querySelector('.slide');
 if(valid)slider.value=String(w.score);
 slider.style.setProperty('--pc',((Number(slider.value)-1)/99*100)+'%');
 el.querySelectorAll('[data-level]').forEach(b=>{b.disabled=!t;b.setAttribute('aria-pressed',String(!!t&&+b.dataset.level===w.level))});
 let value=t?.values[w.level-1],effect=!t?'无天赋修正':({2001:'间隔 −',2011:'加工耗时 −',2004:(t.element?t.name[0]+'元素':'成功后')+'双倍概率 ',2013:'返材概率 ',5001:'饱腹消耗 −'}[t.code]||'')+pct(value/100);
 if(t?.code===4001)effect='孵化 −'+clock(value);
 const hint=el.querySelector('.hint');
 hint.classList.toggle('error',!valid);
 hint.textContent=valid?'评分减时 '+pct(D.scores[w.score-1][job.field]/100)+'　·　'+effect:'请输入 1 至 100 之间的整数评分';
 });
 return !error;
}
function buildTable(headers,rows,cl=''){return `<div class="scroll"><table class="${cl}"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function getUnit(){
 return job.type==='孵化'||state.target==='eggs'||C.context(job,state).active[0].egg?'枚':job.id===20241?'次':'份';
}
const per=()=>memory.duration===1?'天':memory.duration===7?'周':'小时';
const winTitle=v=>v.win===0?'持平':(v.win>0?'A':'B')+' 领先 '+pct(v.pct);
function update(){
 if(!reflect()){
  $('#result').innerHTML='<div class="invalid" role="alert">请先修正评分，再比较产出。</div>';$$('#compare .results').forEach(x=>x.hidden=true);return;
 }
 variants=C.solve(job,state,state.ws);save();
 $$('#compare .results').forEach(x=>x.hidden=false);
 if(variant>=variants.length)variant=0;
 const uniform=variants.every(v=>v.win===variants[0].win);
 const margins=variants.map(v=>v.pct),min=Math.min(...margins),max=Math.max(...margins);
 const mark=uniform?winTitle(variants[0]).split(' ')[0]:'取决于假设';
 const main=uniform?(mark==='持平'?'当前条件下产出持平':`奇波 ${mark} 领先 ${pct(min)}${max-min>.005?' – '+pct(max):''}`):'更换假设会改变排名';
 const unit=getUnit()+' / '+per();
 const reason=variants.length===1?(['孵化','加工'].includes(job.type)?'按客户端时间预览估算':'按配置间隔估算'):uniform?'各组假设的排名一致':variants.filter(v=>v.win>0).length+' 种 A 领先，'+variants.filter(v=>v.win<0).length+' 种 B 领先'+(variants.some(v=>!v.win)?'，其余持平':'')+'。各情形不代表发生概率。';
 const range=key=>{const values=variants.map(v=>v[key].total*memory.duration);return qty(Math.min(...values))+(Math.max(...values)-Math.min(...values)>1e-7&&qty(Math.min(...values))!==qty(Math.max(...values))?' – '+qty(Math.max(...values)):'')};
 $('#result').innerHTML=`<div class="verdict ${uniform?'':'conditional'}"><div><div class="micro">${esc($('#target').selectedOptions[0].textContent)} · ${unit}</div><h2>${main}</h2><div class="smalltext">${reason}</div></div><div class="row totals"><div><div class="micro">A 预期产出</div><strong>${range('a')}</strong></div><div><div class="micro">B 预期产出</div><strong>${range('b')}</strong></div></div></div>`;
 $('#resultHeading').textContent=variants.length>1?'不同假设下的结果':'产出与反超门槛';
 const cut=x=>x===null?'无法反超':x+' 分';
 $('#matrix').innerHTML=buildTable(['假设 / '+unit,'A 产出','B 产出','比较结果','A 反超需','B 反超需'],variants.map(v=>[v.label,qty(v.a.total*memory.duration),qty(v.b.total*memory.duration),`<strong class="${v.win>0?'acol':v.win<0?'bcol':''}">${winTitle(v)}</strong>`,cut(v.ta),cut(v.tb)]));
 let notes=['反超分数固定对手当前配置，只改变这一方的评分，在 1–100 分中求严格胜出的最低分。'];
 if(job.type==='采集')notes.push('采集叠加仍待实测。'+(variants.length===4?'“蛋可翻倍”仅改变成功后的数量，不提高出蛋概率。':''));
 if(job.type==='加工')notes.push('按单队列计算，最短 1 秒并向下取整。比较完成份数，不保证品质，不折算返材和饱腹收益。');
 if(job.type==='孵化')notes.push('孵化先应用照料评分，再扣除天赋固定秒数。');
 if(job.type==='牧场')notes.push('放养奇波决定产物，照料评分的实际生效范围待验证。');
 if(state.ws.some(w=>[5001,2013].includes(D.talents[w.talent]?.code)))notes.push('节食或返材不计入产量。');
 $('#explain').textContent=notes.join(' ')+notice;
 $('#variant').innerHTML=variants.map((v,i)=>opt(i,v.label)).join('');$('#variant').value=String(variant);
 details();
}
function details(){
 const v=variants[variant];
 const fmt=(x)=>`${clock(x.time)}${x.twice?' · 双倍 '+pct(x.twice/100):''}`;
 const data=v.a.items.map((a,i)=>{const b=v.b.items[i];return [`${esc(a.name)}<small>${a.place?esc(a.place)+' · ':''}${a.kind==='fixed'?'固定追加':a.kind==='unlock'?'解锁产出':job.type==='加工'?'配方':'基础'}</small>`,`${clock(a.sec)}<small>×${a.n} · ${pct((a.p??10000)/100)}</small>`,fmt(a),fmt(b),qty(a.daily*memory.duration),qty(b.daily*memory.duration)]});
 $('#detail').innerHTML=buildTable(['来源','基础 / 数量 / 概率','A 间隔','B 间隔','A / '+per(),'B / '+per()],data)+`<p class="note">长期均值按有效工时折算，假设饱腹、材料和仓储均充足。${job.type==='采集'?'固定追加单独计时。游戏中的下一次收获可能不同。':'不包含补单时间。'}</p>`;
}
function changeSetting(e){
 const x=e.target,k=x.dataset.key;
 if(k){state[k]=Array.from($('#settings').querySelectorAll('input[data-key="'+k+'"]:checked'),n=>Number(n.value));}
 else if(x.id==='wheels')state.wheels=+x.value;else return;
 const val=x.value;variant=0;settings();update();
 const old=k?$('#settings').querySelector('[data-key="'+k+'"][value="'+val+'"]'):$('#wheels');old?.focus({preventScroll:true});
}
cards.addEventListener('input',e=>{
 const el=e.target,card=el.closest('.worker'),w=state.ws[+card.dataset.i];
 if(el.matches('.score,.slide')){
 w.score=el.valueAsNumber;
 if(el.matches('.slide'))card.querySelector('.score').value=String(w.score);
 update();
 }
});
cards.addEventListener('change',e=>{
 const el=e.target,card=el.closest('.worker'),w=state.ws[+card.dataset.i];
 if(el.matches('.pet')){
  w.pet=+el.value;
  if(!C.allowed(job,w).includes(w.talent))w.talent=0;
  const prior=+card.dataset.i;workers();$$('.pet')[prior].focus({preventScroll:true});
 }else if(el.matches('.talent'))w.talent=+el.value;else return;
 variant=0;update();
});
cards.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const card=b.closest('.worker'),w=state.ws[+card.dataset.i];
 if(b.dataset.level)w.level=Number(b.dataset.level);
 if(b.dataset.step){w.score=Math.min(100,Math.max(1,(C.valid(w.score)?w.score:50)+Number(b.dataset.step)));card.querySelector('.score').value=String(w.score)}
 update();
});
$('#job').innerHTML=['采集','加工','孵化','牧场'].map(t=>`<optgroup label="${t}">${D.jobs.filter(j=>j.type===t).map(j=>opt(j.id,j.name+' · '+D.labor[j.labor])).join('')}</optgroup>`).join('');
$('#job').onchange=e=>start(+e.target.value);
$('#target').onchange=e=>{state.target=e.target.value;variant=0;update()};
$('#variant').onchange=e=>{variant=+e.target.value;details()};
$('#duration').onchange=e=>{memory.duration=+e.target.value;update()};
$('#swap').onclick=()=>{state.ws.reverse();workers();update()};
$('#reset').onclick=()=>{memory.duration=1;start(job.id,true)};
$('#settings').onchange=changeSetting;
$('#settings').onclick=e=>{if(e.target.id==='allSites'){state.sites=state.sites.length===job.world.length?[]:job.world.map(s=>s.id);settings();variant=0;update();$('#allSites').focus({preventScroll:true})}};
$('#toggle').onclick=()=>{let el=$('#settings');el.hidden=!el.hidden;$('#toggle').setAttribute('aria-expanded',String(!el.hidden))};
const sameNames=new Set(D.pets.filter((p,i)=>D.pets.findIndex(q=>q.name===p.name)!==i).map(p=>p.name));
$('#ranch').innerHTML=[...D.pets].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN')).map(p=>opt(p.id,p.name+(sameNames.has(p.name)?' #'+p.id:''))).join('');
$('#ranch').onchange=e=>{state.ranch=+e.target.value;settings();variant=0;update()};
const tabs={compare:['家园派驻计算器','选好设施，输入两只奇波的评分和天赋，比较长期产出。'],lookup:['工种与奇波图鉴','查每一分对应的实际参数，了解物种与适用天赋。'],method:['计算依据与限制','区分配置数值、客户端预览和仍待验证的结算规则。']};
function route(){
 const hash=location.hash.slice(1),page=Object.hasOwn(tabs,hash)?hash:'compare';
 for(const id in tabs)$('#'+id).hidden=page!==id;
 $('#title').textContent=tabs[page][0];$('#subtitle').textContent=tabs[page][1];
 $$('nav a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
start(memory.id);route();

function showScore(){
 const score=$('#lookscore').valueAsNumber;
 if(!C.valid(score)){$('#scorechart').textContent='评分仅支持 1 至 100 的整数';return}
 const items=[['采集','伐木、采矿、元素、照料','GatherTimeReduct'],['普通加工','燃火、手工、元素','TimeReduct'],['锻造','锻造','AccessoryTimeReduct'],['孵化','照料','EggTimeReduct'],['牧场照料','照料','PastureTimeReduct'],['浇水','浇水','WaterTimeReduct'],['播种不耗种','耕作','SeedRecycle'],['收获获种','耕作','SeedHarvest']];
 $('#scorechart').innerHTML=buildTable(['用途','适用工种','当前评分效果','下一级效果'],items.map(([name,labor,field])=>{
  const cell=n=>n>100?'已到表尾':(field.startsWith('Seed')?'概率 +':'减时 ')+pct(D.scores[n-1][field]/100);
  return [name,labor,cell(score),cell(score+1)];
 }));
}
let limit=18;
function findPets(){
 const s=$('#search').value.trim().toLowerCase(),labor=Number($('#labor').value);
 const ps=D.pets.filter(p=>(!labor||p.labor[labor])&&[p.name,p.id,...p.groups.map(g=>D.talents[g]?.name)].join(' ').toLowerCase().includes(s));
 $('#matches').textContent=ps.length+' 条记录';
 $('#species').innerHTML=ps.length?buildTable(['奇波','工种基础范围','可出现的天赋'],ps.slice(0,limit).map(p=>[
 `${esc(p.name)}<small>#${p.id}</small>`,
 Object.entries(p.labor).map(([id,r])=>D.labor[id]+' '+r.join('–')).join('<br>'),
 [...new Set(p.groups.map(g=>D.talents[g].name))].map(esc).join('、')
 ]),'petlist'):'<p>没有匹配记录，请调整搜索词或工种。</p>';
 $('#more').hidden=ps.length<=limit;
}
$('#lookscore').oninput=showScore;
$('#labor').innerHTML=opt(0,'全部工种')+Object.entries(D.labor).map(([id,name])=>opt(id,name)).join('');
$('#search').oninput=$('#labor').onchange=()=>{limit=18;findPets()};
$('#more').onclick=()=>{limit+=30;findPets()};
showScore();findPets();
const gh='https://github.com/',snap=gh+'X-Zero-L/AzurPromiliaData/blob/9af959edb37ddbd432402ade149afcbf05c15963/CN/',src=gh+'P0pola/Azur-Promilia-SourceCode/blob/cfa5582a265dff41a2858598f8cde47371297d15/Assembly-CSharp/',home=src+'Lens.Gameplay.UI.Home/',buff=home+'HomeStoreModule_HomeBuff.cs#L';
const links=[
 ['3292500 版本记录',snap+'version.json'],['3217420 国服对照表',gh+'Promilia-Repositories/APData/tree/26438bd0bb418dc3031add905218ba7234ae7520/table'],
 ...[['工种效率','home_labor_efficiency'],['物种与天赋池','pet_home_talent'],['家园天赋','home_talent'],['家园心得','home_technology'],['合并类型','home_buff'],['采集间隔','products_collection'],['掉落率与数量','home_drop'],['野外点增益','home_buff_params'],['配方','products'],['奇波蛋','pet_egg']].map(([t,p])=>[t,snap+'tables/'+p+'.json']),
 ['试用天赋例外',gh+'Promilia-Repositories/APData/blob/26438bd0bb418dc3031add905218ba7234ae7520/table/pet_interim.json#L82'],
 ['天赋遍历',buff+854],['采集上下文',buff+281],['采集经验预览',src+'Azur.Gameplay.Table/TDHomeBuildingHomecollectionTable.cs#L270'],['追加产物分流',home+'HomeStoreModule_WorldCollect.cs#L613'],['加工时间',buff+1302],['评分减时',buff+1417],['生产参数分流',buff+1535],['孵化顺序',src+'Lens.Gameplay.UI/PetStore.cs#L1124'],['牧场照料',src+'Lens.Gameplay.UI/ModuleStationInfo.cs#L630'],['牧场产物',src+'Lens.Gameplay.UI/ModuleRanchPetInfo.cs#L114']];
$('#citations').innerHTML=links.map(([n,href])=>`<a target="_blank" rel="noreferrer noopener" href="${href}">${n}</a>`).join('');
})();
