import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2),cases=JSON.parse(readFileSync(path.join(out,'manifest.json'),'utf8')),browser=await chromium.launch(),results=[];
try{
 for(const {id,activities,rows} of cases){
  for(const version of ['original','candidato']){
   const page=await browser.newPage({viewport:{width:688,height:1080}});
   const file=path.join(out,id+'-'+version);
   try{
    await page.route('**/*',r=>r.abort());await page.setContent(readFileSync(file+'.html','utf8'));
    const section=page.locator('section').filter({has:page.locator('.section-title')});assert.equal(await section.count(),1);
    const metrics=await section.evaluate(e=>({height:e.getBoundingClientRect().height,width:e.clientWidth,scrollWidth:e.scrollWidth,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,rows:e.querySelectorAll('.activity-card,.activity-row').length,cells:[...e.querySelectorAll('.activity-table th,.activity-table td')].map(c=>({width:c.clientWidth,scrollWidth:c.scrollWidth})),font:e.querySelector('.activity-table')?getComputedStyle(e.querySelector('.activity-table')).fontSize:null}));
    assert.equal(metrics.rows,activities);
    if(version==='candidato'){
     assert(metrics.scrollWidth<=metrics.width+1&&metrics.documentWidth<=metrics.viewport+1,id+' overflow');
     assert(metrics.cells.every(c=>c.scrollWidth<=c.width+1),id+' cell overflow');
     if(activities){
      assert.equal(await page.locator('.activity-table thead th').count(),6);
      assert.deepEqual(await page.locator('.activity-title').allTextContents(),rows.map(r=>r.name));
      assert.deepEqual(await page.locator('.activity-points').allTextContents(),rows.map(r=>r.fields[3]));
      const colors=await page.locator('.status-label').evaluateAll(es=>es.map(e=>({label:e.textContent,color:getComputedStyle(e).color})));
      const expected={'Entregue no prazo':'rgb(22, 101, 52)','Entregue com atraso':'rgb(146, 64, 14)','Pendente':'rgb(156, 48, 62)'};
      assert(colors.every(r=>r.color===expected[r.label]));
     }else assert.equal(await page.locator('.empty-state').count(),1);
    }
    await page.screenshot({path:file+'.png',fullPage:true});
    await page.pdf({path:file+'.pdf',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
    let narrow=null;
    if(version==='candidato'){
     await page.setViewportSize({width:320,height:800});
     narrow=await section.evaluate(e=>{const w=e.querySelector('.activity-table-scroll');return {documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,clientWidth:w?.clientWidth??null,scrollWidth:w?.scrollWidth??null};});
     assert(narrow.documentWidth<=narrow.viewport+1,id+' narrow global overflow');
     if(activities){
      const scroll=page.locator('.activity-table-scroll');
      assert(narrow.scrollWidth>narrow.clientWidth,id+' missing narrow scroll');
      const edge=await scroll.evaluate(e=>{e.scrollLeft=e.scrollWidth;const r=e.getBoundingClientRect(),c=e.querySelector('thead th:last-child').getBoundingClientRect();return {left:e.scrollLeft,reachable:c.right<=r.right+1&&c.left>=r.left-1};});
      assert(edge.left>0&&edge.reachable,id+' final column unreachable');narrow.edge=edge;
      await scroll.evaluate(e=>e.scrollLeft=0);
     }
     await page.screenshot({path:file+'-320px.png',fullPage:true});
    }
    results.push({id,version,...metrics,narrow});
   }finally{await page.close();}
  }
 }
 for(const id of ['seis','atividades-15','atividades-30','atividades-50']){
  const [a,b]=results.filter(r=>r.id===id);assert(b.height<a.height,id+' not compacted');
 }
 console.log(JSON.stringify(results.map(({id,version,height,rows})=>({id,version,height,rows}))));
}finally{await browser.close();writeFileSync(path.join(out,'resultados.json'),JSON.stringify(results,null,2));}
