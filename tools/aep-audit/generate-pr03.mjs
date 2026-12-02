import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {loadReport,cases03} from './fixtures-pr03.mjs';
const [base,out]=process.argv.slice(2);
const original=await loadReport(execFileSync('git',['show',base+':src/lib/studentActivityReport.ts'],{encoding:'utf8'})),candidate=await loadReport();
mkdirSync(out,{recursive:true});
const text=(el,selector)=>el.querySelector(selector)?.textContent??null;
const strip=s=>s.replace(/    \.section-title \{[\s\S]*?(?=    \.report-footer \{)/,'').replace(/      \.activity-details \{[^\n]*\}\n|      \.activity-table \{[^\n]*\}\n|      \.activity-card \{[^\n]*\}\n|      \.activity-table-scroll \{[^\n]*\}\n|      \.activity-table thead \{[^\n]*\}\n/g,'').replace(/    <section(?: class="activities-section"[^>]*)?>\n      <h2 class="section-title"[\s\S]*?<\/section>/,'');
const manifest=[];
for(const {id,report} of cases03){
 const before=original.buildStudentActivityReportHtml(report),after=candidate.buildStudentActivityReportHtml(report);
 assert.equal(strip(before),strip(after),id+' changed outside activities');
 const a=new JSDOM(before).window.document,b=new JSDOM(after).window.document;
 const old=[...a.querySelectorAll('.activity-card')].map(r=>({index:text(r,'.activity-index'),name:text(r,'h2'),status:text(r,'.status-pill'),fields:[...r.querySelectorAll('.activity-details strong')].map(e=>e.textContent),adjusted:text(r,'.adjusted-note')}));
 const next=[...b.querySelectorAll('.activity-row')].map(r=>({index:text(r,'.activity-index'),name:text(r,'.activity-title'),status:text(r,'.status-label'),fields:['.activity-date','.activity-deadline','.activity-delivery','.activity-points'].map(s=>text(r,s)),adjusted:text(r,'.adjusted-note')}));
 assert.deepEqual(next,old,id+' activity data changed');
 assert.equal(next.length,report.activities.length);
 assert.equal(text(a,'.empty-state'),text(b,'.empty-state'));
 assert.equal(original.makeStudentActivityReportFilename(report.studentName,report.term),candidate.makeStudentActivityReportFilename(report.studentName,report.term));
 writeFileSync(path.join(out,id+'-original.html'),before);writeFileSync(path.join(out,id+'-candidato.html'),after);
 manifest.push({id,activities:next.length,rows:next});
}
writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));console.log(manifest.length+' comparisons; every activity field and non-activity markup preserved');
