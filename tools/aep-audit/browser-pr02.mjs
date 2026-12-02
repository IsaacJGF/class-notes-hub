import { chromium } from 'playwright';
import { readFileSync,writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2);const cases=JSON.parse(readFileSync(path.join(out,'manifest.json'),'utf8'));
const browser=await chromium.launch();const results=[];
try{
 for(const {id,values,activities} of cases){
  for(const version of ['original','candidato']){
   const page=await browser.newPage({viewport:{width:688,height:1080}});
   const file=path.join(out,id+'-'+version);
   try{
    await page.route('**/*',r=>r.abort());await page.setContent(readFileSync(file+'.html','utf8'));
    const measure=()=>page.locator('.summary').evaluate(e=>{const r=e.getBoundingClientRect(),grid=e.querySelector('.metrics'),g=grid.getBoundingClientRect();return {height:r.height,width:e.clientWidth,scrollWidth:e.scrollWidth,gridWidth:grid.clientWidth,gridScrollWidth:grid.scrollWidth,columns:getComputedStyle(grid).gridTemplateColumns,values:[...e.querySelectorAll('.metric-value')].map(v=>v.textContent),labels:[...e.querySelectorAll('.metric-label')].map(v=>v.textContent),items:[...e.querySelectorAll('.metric')].map(x=>({width:x.clientWidth,scrollWidth:x.scrollWidth,top:x.getBoundingClientRect().top-g.top})),colors:[...e.querySelectorAll('.metric-value')].map(x=>getComputedStyle(x).color),background:getComputedStyle(grid).backgroundColor};});
    const m=await measure();assert.equal(await page.locator('.activity-card').count(),activities);
    if(version==='candidato'){
     assert.deepEqual(m.values,values);assert.deepEqual(m.labels,['No prazo','Com atraso','Pendentes','Nota das atividades']);
     assert(m.scrollWidth<=m.width+1&&m.gridScrollWidth<=m.gridWidth+1,id+' summary overflow');
     assert(m.items.every(x=>x.scrollWidth<=x.width+1),id+' metric overflow');
     assert(m.items.every(x=>Math.abs(x.top-m.items[0].top)<1),id+' summary not single row');
     assert.deepEqual(m.colors,['rgb(22, 101, 52)','rgb(146, 64, 14)','rgb(156, 48, 62)','rgb(53, 79, 120)']);
    }
    await page.screenshot({path:file+'.png',fullPage:true});
    await page.pdf({path:file+'.pdf',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
    let narrow=null;
    if(version==='candidato'){
     await page.setViewportSize({width:320,height:800});narrow=await measure();
     assert(narrow.scrollWidth<=narrow.width+1&&narrow.gridScrollWidth<=narrow.gridWidth+1,id+' narrow summary overflow');
     assert(narrow.items.every(x=>x.scrollWidth<=x.width+1),id+' narrow metric overflow');
     assert(narrow.items[0].top===narrow.items[1].top&&narrow.items[2].top===narrow.items[3].top&&narrow.items[2].top>narrow.items[0].top,id+' expected 2x2 layout');
     await page.locator('.summary').screenshot({path:file+'-320px.png'});
    }
    results.push({id,version,...m,narrow});
   }finally{await page.close();}
  }
 }
 for(const {id} of cases){const [old,next]=results.filter(r=>r.id===id);assert(next.height<old.height,id+' summary not compacted');}
 console.log(JSON.stringify(results.map(r=>({id:r.id,version:r.version,height:r.height,narrowHeight:r.narrow?.height}))));
}finally{await browser.close();writeFileSync(path.join(out,'resultados.json'),JSON.stringify(results,null,2));}
