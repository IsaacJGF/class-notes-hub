import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadReport, fixture, cases } from '../../tools/aep-audit/fixtures.mjs';

const { buildStudentActivityReportHtml, makeStudentActivityReportFilename } = await loadReport();
for (const {id,report} of cases) {
  test('AEP-01 cabeçalho: '+id, () => {
    const before = structuredClone(report);
    const doc = new JSDOM(buildStudentActivityReportHtml(report)).window.document;
    const header = doc.querySelector('.report-header');
    assert.equal(header.querySelectorAll('h1').length, 1);
    assert.equal(header.querySelector('h1').textContent, report.studentName);
    assert.equal(header.querySelector('.student-meta').textContent, 'Turma '+report.turmaName+' · '+report.term+'º trimestre · AEP');
    assert.equal(header.querySelector('.eyebrow'), null);
    assert.equal(header.querySelectorAll('script,img').length,0);
    assert(!header.textContent.includes('Relatório individual de atividades'));
    assert(!header.textContent.includes('Diário do Professor · AEP'));
    assert.equal(doc.querySelectorAll('.activity-card').length, report.activities.length);
    assert.equal(doc.querySelectorAll('.metric').length,4);
    assert.equal(doc.querySelectorAll('.summary .metric-grade').length,1);
    assert(!doc.querySelector('.summary').textContent.includes('Pontuação extra:'));
    assert(!doc.querySelector('.summary').textContent.includes('Aproveitamento'));
    assert.deepEqual(report,before);
  });
}
test('AEP-01 mantém nota, datas, estados e nome do arquivo',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 assert.equal(doc.querySelector('.metric-grade .metric-value').textContent,'7,83 / 10,00 pts');
 assert(!doc.querySelector('.summary').textContent.includes('78,33%'));
 assert.equal(doc.querySelectorAll('.status-pill-on-time').length,4);
 assert.equal(doc.querySelectorAll('.status-pill-late').length,1);
 assert.equal(doc.querySelectorAll('.status-pill-pending').length,1);
 assert.match(doc.querySelector('.activity-list').textContent,/21\/11\/2026/);
 assert.equal(makeStudentActivityReportFilename('João Teste',3),'Relatorio_Atividades_Joao_Teste_3o_trimestre.pdf');
});

test('AEP-02 quatro indicadores com rótulos e valores preservados',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 const summary=doc.querySelector('.summary');
 assert.deepEqual([...summary.querySelectorAll('.metric-label')].map(e=>e.textContent),['No prazo','Com atraso','Pendentes','Nota das atividades']);
 assert.deepEqual([...summary.querySelectorAll('.metric-value')].map(e=>e.textContent),['4','1','1','7,83 / 10,00 pts']);
 assert.equal(summary.querySelectorAll('.metrics').length,1);
 assert.equal(summary.querySelector('.grade-summary'),null);
});
test('AEP-02 percentual e extras não afetam HTML',()=>{
 const original=buildStudentActivityReportHtml(fixture);
 for(const extraPoints of [null,0,2.75,100]){
  for(const weightedPercentage of [0,78.33,100]){
   assert.equal(buildStudentActivityReportHtml({...fixture,extraPoints,weightedPercentage}),original);
  }
 }
});
test('AEP-02 preserva nota calculada em vez de somar parcelas arredondadas',()=>{
 assert.notEqual(fixture.activities.reduce((sum,a)=>sum+a.earnedPoints,0).toFixed(2),'7.83');
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 assert.equal(doc.querySelector('.metric-grade .metric-value').textContent,'7,83 / 10,00 pts');
});
test('AEP-02 nota zero, nota máxima e máximo zero',()=>{
 for(const [grade,max,expected] of [[0,10,'0,00 / 10,00 pts'],[20,20,'20,00 / 20,00 pts'],[0,0,'0,00 / 0,00 pts'],[7.25,12.5,'7,25 / 12,50 pts']]){
  const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activityGrade:grade,activityMaximum:max})).window.document;
  assert.equal(doc.querySelector('.metric-grade .metric-value').textContent,expected);
 }
});
test('AEP-02 relatório vazio preserva zeros e estado vazio',()=>{
 const report={...fixture,activities:[],onTime:0,late:0,pending:0,activityGrade:0};
 const doc=new JSDOM(buildStudentActivityReportHtml(report)).window.document;
 assert.deepEqual([...doc.querySelectorAll('.summary .metric-value')].map(e=>e.textContent),['0','0','0','0,00 / 10,00 pts']);
 assert(doc.querySelector('.empty-state'));
});
