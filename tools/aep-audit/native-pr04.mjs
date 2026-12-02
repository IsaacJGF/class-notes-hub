import { _electron as electron } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const [out,root]=process.argv.slice(2);
const profile=await fs.mkdtemp(path.join(out,'profile-'));
const app=await electron.launch({executablePath:path.join(root,'node_modules','electron','dist','electron.exe'),args:['--user-data-dir='+profile,root],cwd:root,timeout:60000});
const results=[];
try{
 const page=await app.firstWindow();await page.waitForLoadState('domcontentloaded');
 assert(await page.evaluate(()=>typeof window.diarioDesktop?.saveStudentActivityReport==='function'));
 assert.equal(await app.evaluate(({app})=>app.getPath('userData')),profile);
 const invoke=async(id,mode)=>{
  const target=path.join(out,'native-'+id+'.pdf');
  const html=await fs.readFile(path.join(out,id+'-candidato.html'),'utf8');
  await app.evaluate(({dialog},{target,mode})=>{
   dialog.showSaveDialog=async()=>mode==='cancel'?{canceled:true,filePath:undefined}:{canceled:false,filePath:target};
  },{target,mode});
  const request={html,fileName:'Relatorio_Atividades_Teste_1o_trimestre.pdf'};
  const reply=await page.evaluate(req=>window.diarioDesktop.saveStudentActivityReport(req),request);
  if(mode==='cancel'){assert.equal(reply.canceled,true);await assert.rejects(fs.access(target));}
  else {assert.equal(reply.canceled,false);assert.equal(reply.filePath,target);assert.equal((await fs.readFile(target)).subarray(0,5).toString(),'%PDF-');}
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1);
  results.push({id,mode,reply});
 };
 await invoke('vazio','cancel');await invoke('vazio','save');await invoke('seis','save');await invoke('atividades-15','save');await invoke('atividades-30','save');await invoke('atividades-50','save');
}finally{await app.close();await fs.writeFile(path.join(out,'native-results.json'),JSON.stringify(results,null,2));await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300});}
