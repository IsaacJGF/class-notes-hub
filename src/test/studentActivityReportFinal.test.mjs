import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {loadReport} from '../../tools/aep-audit/fixtures.mjs';
import {coherentCases,makeUiFixture,uiCases} from '../../tools/aep-audit/coherent-pr05.mjs';
const {buildStudentActivityReportHtml}=await loadReport();
const fmt=n=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
for(const {id,report,summary,expected} of coherentCases){
 test('AEP-05 cálculo e relatório: '+id,()=>{
  const before=structuredClone(report),d=new JSDOM(buildStudentActivityReportHtml(report)).window.document;
  assert.deepEqual([...d.querySelectorAll('.metric-value')].map(e=>e.textContent),[String(summary.onTime),String(summary.late),String(summary.pending),fmt(summary.activityGrade)+' / '+fmt(summary.totalPoints)+' pts']);
  const rows=[...d.querySelectorAll('.activity-row')];assert.equal(rows.length,expected.length);
  rows.forEach((row,i)=>{
   assert(row.classList.contains('status-'+expected[i].status));
   assert.equal(row.querySelector('.activity-points').textContent,fmt(expected[i].earnedPoints)+' / '+fmt(summary.activityValue)+' pts');
   assert.equal(!!row.querySelector('.adjusted-note'),expected[i].deadlineAdjusted);
  });
  assert(!/Pontuação extra|Aproveitamento/.test(d.querySelector('.summary').textContent));
  assert.deepEqual(report,before);
 });
}
test('AEP-05 fixture de interface contempla três trimestres e pontuação extra registrada',()=>{
 const data=makeUiFixture();
 assert.equal(data.students.length,1);
 for(const c of uiCases){
  assert.equal(data.activities.filter(a=>a.term===c.report.term).length,c.report.activities.length);
  assert.equal(data.evaluationComponents.find(a=>a.term===c.report.term&&a.kind==='activities').maxPoints,c.report.activityMaximum);
  assert.equal(data.componentScores.find(s=>s.componentId===data.evaluationComponents.find(a=>a.term===c.report.term&&a.blockId==='PE').id).score,2.75);
 }
});
