import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadReport, cases } from './fixtures.mjs';
const [base,out]=process.argv.slice(2);
const oldSource=execFileSync('git',['show',base+':src/lib/studentActivityReport.ts'],{encoding:'utf8'});
const original=await loadReport(oldSource), candidate=await loadReport();
mkdirSync(out,{recursive:true});
for(const {id,report} of cases){
 const before=original.buildStudentActivityReportHtml(report), after=candidate.buildStudentActivityReportHtml(report);
 // All content after the header must remain exactly identical, including summary, activities and footer.
 assert.equal(before.split('</header>')[1],after.split('</header>')[1],id+' body changed');
 assert.equal(before.split('    .summary {')[1].split('</style>')[0],after.split('    .summary {')[1].split('</style>')[0],id+' styles outside header changed');
 assert.equal(original.makeStudentActivityReportFilename(report.studentName,report.term),candidate.makeStudentActivityReportFilename(report.studentName,report.term));
 writeFileSync(path.join(out,id+'-original.html'),before);writeFileSync(path.join(out,id+'-candidato.html'),after);
}
console.log('6 comparisons: unchanged report body, non-header CSS and filenames');
