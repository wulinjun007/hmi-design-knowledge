'use strict';
const search = document.querySelector('[data-search]');
const result = document.querySelector('[data-results]');
const status = document.querySelector('[data-search-status]');
const normalize = input => String(input ?? '').normalize('NFKC').toLowerCase();
const cockpit = document.querySelector('[data-cockpit]');
if(cockpit){
  const signals={park:['22°','驻车 · 车辆已确认设定为 22°C。'],drive:['22°','行驶 · 保留常用调节。详细设置在驻车时继续。'],unknown:['22°','信号未知 · 显示上次确认值，标记为待确认。']};
  const controls=[...cockpit.querySelectorAll('[data-state]')];
  controls.forEach(control=>control.addEventListener('click',()=>{
    const state=signals[control.dataset.state];
    controls.forEach(item=>item.setAttribute('aria-pressed',String(item===control)));
    cockpit.querySelector('[data-temp]').textContent=state[0];
    cockpit.querySelector('output').value=state[1];
  }));
}
const catalog = document.querySelector('[data-catalog]');
if(catalog){
  const category = document.querySelector('[data-category]');
  const order = document.querySelector('[data-order]');
  const term = document.querySelector('[data-filter]');
  const count = document.querySelector('[data-count]');
  const entries = [...catalog.children];
  function filterItems(){
    let total=0;
    const words=normalize(term.value).trim().split(/\s+/).filter(Boolean);
    const by=order.value;
    const visible=entries.filter(row=>{
      row.hidden = Boolean(category.value && row.dataset.category !== category.value) || !words.every(word=>normalize(row.textContent).includes(word));
      total+=Number(!row.hidden);
      return !row.hidden;
    });
    if(by!=='curated')visible.sort((a,b)=>Number(b.dataset[by]||-1)-Number(a.dataset[by]||-1)||entries.indexOf(a)-entries.indexOf(b));
    visible.forEach(row=>catalog.append(row));
    count.textContent=total?`显示 ${total} 条资料`:'没有符合筛选条件的资料。';
  }
  category.addEventListener('change',filterItems);
  term.addEventListener('input',filterItems);
  order.addEventListener('change',filterItems);
}
if(search && result && status){
  let searchIndex;
  let pending;
  function onSearch(){
    const words=normalize(search.value).trim().split(/\s+/).filter(Boolean);
    result.replaceChildren();
    if(!words.length){status.textContent='可以搜索文章标题、车载术语和正文。';return;}
    if(!searchIndex){status.textContent='搜索索引还未载入，请稍后再试。';return;}
    const hits=searchIndex.map(item=>{
      const title=normalize(item.title), prose=normalize(item.body);
      const scores=words.map(word=>title.includes(word)?4:prose.includes(word)?1:0);
      return {item,start:prose.indexOf(words[0]),score:scores.every(Boolean)?scores.reduce((a,b)=>a+b,0):0};
    }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
    status.textContent=hits.length?`找到 ${hits.length} 条${hits.length>80?'，显示前 80 条':''}`:'没有匹配结果。试试「中控」「HUD」或「超时」。';
    for(const {item,start} of hits.slice(0,80)){
      const row=document.createElement('li');const link=document.createElement('a');const meta=document.createElement('small');
      link.href=item.path;link.textContent=item.title;
      meta.textContent=`${item.label} · ${item.body.slice(Math.max(0,start-20),Math.max(0,start-20)+85)}${item.body.length>85?'…':''}`;
      link.append(meta); row.append(link); result.append(row);
    }
  }
  search.addEventListener('input',()=>{clearTimeout(pending);pending=setTimeout(onSearch,100);});
  fetch('search-index.json').then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>{searchIndex=data;onSearch();}).catch(()=>{status.textContent='暂时无法载入搜索索引。可以从导航直接浏览各栏目。';});
}
