import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2);const browser=await chromium.launch();const results=[];
try{
 for(const id of ['curto','seis','longo','sem-espacos','caracteres','vazio']){
  for(const version of ['original','candidato']){
   const page=await browser.newPage({viewport:{width:688,height:1080}});
   const file=path.join(out,id+'-'+version);const html=readFileSync(file+'.html','utf8');
   try{
    await page.route('**/*',r=>r.abort());await page.setContent(html);
    const m=await page.locator('.report-header').evaluate(e=>({height:e.getBoundingClientRect().height,width:e.clientWidth,scrollWidth:e.scrollWidth,heading:e.querySelector('h1').textContent,meta:e.querySelector('.student-meta').textContent,fontSize:getComputedStyle(e.querySelector('h1')).fontSize,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
    if(version==='candidato'){
     assert(m.scrollWidth<=m.width+1,id+' header overflow');
     assert(m.documentWidth<=m.viewport+1,id+' document overflow');
     assert.equal(m.fontSize,'34.6667px');
     assert.equal(await page.locator('.report-header img,.report-header script').count(),0);
    }
    await page.screenshot({path:file+'.png',fullPage:true});
    await page.pdf({path:file+'.pdf',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
    results.push({id,version,...m});
   }finally{await page.close();}
  }
 }
 const normal=results.filter(x=>x.id==='seis');assert(normal[1].height<normal[0].height,'header not compacted');
}finally{await browser.close();writeFileSync(path.join(out,'resultados.json'),JSON.stringify(results,null,2));}
