import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2),cases=JSON.parse(readFileSync(path.join(out,'manifest.json'),'utf8')),browser=await chromium.launch(),results=[];
try{
 for(const {id,activities} of cases){
  for(const version of ['original','candidato']){
   const page=await browser.newPage({viewport:{width:703,height:1032}});
   const file=path.join(out,id+'-'+version);
   try{
    await page.route('**/*',r=>r.abort());await page.setContent(readFileSync(file+'.html','utf8'));
    assert.equal(await page.locator(version==='original'?'.activity-card':'.activity-row').count(),activities);
    assert.equal(await page.locator('.report-footer').count(),1);
    await page.screenshot({path:file+'.png',fullPage:true});
    await page.pdf({path:file+'.pdf',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
    await page.emulateMedia({media:'print'});
    const print=await page.evaluate(()=>({headerHeight:document.querySelector('.report-header').getBoundingClientRect().height,summaryHeight:document.querySelector('.summary').getBoundingClientRect().height,activityHeight:document.querySelector('section:has(.section-title)').getBoundingClientRect().height,width:document.documentElement.scrollWidth,viewport:innerWidth,rows:[...document.querySelectorAll('.activity-row,.activity-card')].map(e=>e.getBoundingClientRect().height),font:getComputedStyle(document.querySelector('.activity-table')??document.body).fontSize,thead:document.querySelector('thead')?getComputedStyle(document.querySelector('thead')).display:null,footer:document.querySelector('.report-footer').textContent}));
    if(version==='candidato'){
     assert(print.width<=print.viewport+1,id+' print overflow');
     assert(print.rows.every(h=>h<1000),id+' row too tall');
     if(activities)assert.equal(print.thead,'table-header-group');
    }
    results.push({id,version,...print});
   }finally{await page.close();}
  }
 }
}finally{await browser.close();writeFileSync(path.join(out,'resultados.json'),JSON.stringify(results,null,2));}
