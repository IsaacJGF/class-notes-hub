import { execFileSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadReport,cases02 } from './fixtures-pr02.mjs';
const [base,out]=process.argv.slice(2);
const original=await loadReport(execFileSync('git',['show',base+':src/lib/studentActivityReport.ts'],{encoding:'utf8'}));
const candidate=await loadReport();mkdirSync(out,{recursive:true});
const section=s=>s.match(/<section class="summary"[^>]*>[\s\S]*?<\/section>/)?.[0];
const strip=s=>s.replace(/<section class="summary"[^>]*>[\s\S]*?<\/section>/,'').replace(/    \.summary \{[\s\S]*?(?=    \.section-title \{)/,'').replace(/      \.metrics \{[^\n]*\}\n/,'');
const fmt=n=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const manifest=[];
for(const {id,report} of cases02){
 const before=original.buildStudentActivityReportHtml(report),after=candidate.buildStudentActivityReportHtml(report);
 assert(section(before)&&section(after),id+' summary missing');
 assert.equal(strip(before),strip(after),id+' markup or CSS outside summary changed');
 assert.equal(original.makeStudentActivityReportFilename(report.studentName,report.term),candidate.makeStudentActivityReportFilename(report.studentName,report.term));
 const values=[String(report.onTime),String(report.late),String(report.pending),fmt(report.activityGrade)+' / '+fmt(report.activityMaximum)+' pts'];
 const doc=new JSDOM(after).window.document;
 assert.deepEqual([...doc.querySelectorAll('.summary .metric-value')].map(e=>e.textContent),values);
 assert(!/Aproveitamento|Pontuação extra/.test(doc.querySelector('.summary').textContent));
 writeFileSync(path.join(out,id+'-original.html'),before);writeFileSync(path.join(out,id+'-candidato.html'),after);
 manifest.push({id,values,activities:report.activities.length});
}
writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
console.log(manifest.length+' comparisons: report outside summary identical, filenames and numerical values preserved');
