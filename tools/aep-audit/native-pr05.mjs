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

 // End-to-end: the actual ActivitySummary menu constructs the report and invokes the real preload + IPC.
 const fixture=JSON.parse(await fs.readFile(path.join(out,'ui-fixture.json'),'utf8'));
 const ids=JSON.parse(await fs.readFile(path.join(out,'ui-cases.json'),'utf8'));
 const manifest=JSON.parse(await fs.readFile(path.join(out,'manifest.json'),'utf8'));
 await page.evaluate(data=>localStorage.setItem('school_control_data',JSON.stringify(data)),fixture);
 await page.reload();const nav=page.getByRole('navigation',{name:'Cadastro e turmas'});await nav.waitFor();
 await nav.getByRole('button',{name:'Turma Fictícia A',exact:true}).click();
 const storage=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('school_control_data')));
 const before=await storage();
 for(const id of ids){
  const item=manifest.find(c=>c.id===id),target=path.join(out,'native-ui-'+id+'.pdf');
  await page.getByLabel('Selecionar trimestre',{exact:true}).selectOption(String(item.term));
  await page.getByRole('tablist',{name:'Blocos de notas',exact:true}).getByRole('tab',{name:'AEP',exact:true}).click();
  const activityTab=page.getByRole('tablist',{name:'Ramificações de AEP',exact:true}).getByRole('tab',{name:/^Atividades automática$/});
  await activityTab.click();
  const region=page.getByRole('region',{name:'Planilha de atividades',exact:true});
  const actions=region.getByRole('button',{name:'Ações de '+item.student,exact:true});
  await actions.waitFor();
  // Fixed renderer clock avoids a minute rollover in the generated footer.
  await page.clock.setFixedTime(new Date('2026-12-01T21:14:00'));
  const footer=await page.evaluate(()=> 'Gerado em '+new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeStyle:'short'}).format(new Date()));
  await app.evaluate(({dialog},{target})=>{
   globalThis.__aepAuditDialog=null;
   dialog.showSaveDialog=async(...args)=>{globalThis.__aepAuditDialog=args.at(-1);return {canceled:false,filePath:target};};
  },{target});
  await actions.click();await page.getByRole('menuitem',{name:'Imprimir / salvar relatório em PDF',exact:true}).click();
  await page.getByText('Relatório salvo em PDF',{exact:true}).last().waitFor();
  // Wait for this exact file, not a toast from the previous report.
  for(let i=0;i<120;i++){try{await fs.access(target);break;}catch{await new Promise(r=>setTimeout(r,250));}}
  assert.equal((await fs.readFile(target)).subarray(0,5).toString(),'%PDF-');
  const opts=await app.evaluate(()=>globalThis.__aepAuditDialog);
  assert(opts.defaultPath.endsWith(item.filename));assert.deepEqual(opts.filters,[{name:'Documento PDF',extensions:['pdf']}]);
  assert.deepEqual(await storage(),before);
  await page.screenshot({path:path.join(out,'native-ui-'+id+'.png')});
  results.push({id,mode:'ui-save',footer,filename:item.filename});
 }
}finally{await app.close();await fs.writeFile(path.join(out,'native-results.json'),JSON.stringify(results,null,2));await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300});}
