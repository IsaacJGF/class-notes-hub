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
    assert.equal(doc.querySelectorAll('.activity-row').length, report.activities.length);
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
 assert.equal(doc.querySelectorAll('.status-label-on-time').length,4);
 assert.equal(doc.querySelectorAll('.status-label-late').length,1);
 assert.equal(doc.querySelectorAll('.status-label-pending').length,1);
 assert.match(doc.querySelector('.activities-section').textContent,/21\/11\/2026/);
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

test('AEP-03 tabela semântica de seis colunas e ordem original',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 assert.deepEqual([...doc.querySelectorAll('.activity-table thead th')].map(e=>e.textContent),['Atividade','Data','Prazo','Entrega','Situação','Pontuação']);
 assert.equal(doc.querySelectorAll('.activity-table thead th[scope=col]').length,6);
 assert.equal(doc.querySelectorAll('.activity-row th[scope=row]').length,6);
 assert.deepEqual([...doc.querySelectorAll('.activity-title')].map(e=>e.textContent),fixture.activities.map(a=>a.name));
 assert.deepEqual([...doc.querySelectorAll('.activity-index')].map(e=>e.textContent),['01','02','03','04','05','06']);
 assert.equal(doc.querySelectorAll('.activity-card').length,0);
});
test('AEP-03 preserva datas completas, ausência de prazo e entrega pendente',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 const rows=[...doc.querySelectorAll('.activity-row')];
 assert.equal(rows[0].querySelector('.activity-date').textContent,'09/03/2026');
 assert.equal(rows[0].querySelector('.activity-deadline').textContent,'Sem prazo definido');
 assert.equal(rows[3].querySelector('.activity-deadline').textContent,'10/04/2026');
 assert.equal(rows[3].querySelector('.activity-delivery').textContent,'21/11/2026');
 assert.equal(rows[5].querySelector('.activity-delivery').textContent,'Não entregue');
});
test('AEP-03 preserva estados, pontuação obtida e máxima e ajuste manual',()=>{
 const activities=fixture.activities.map((a,i)=>({...a,deadlineAdjusted:i===3}));
 const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activities})).window.document;
 const rows=[...doc.querySelectorAll('.activity-row')];
 assert.deepEqual(rows.map(r=>r.querySelector('.status-label').textContent),['Entregue no prazo','Entregue no prazo','Entregue no prazo','Entregue com atraso','Entregue no prazo','Pendente']);
 assert.equal(rows[3].querySelector('.activity-points').textContent,'1,17 / 1,67 pts');
 assert.equal(rows[5].querySelector('.activity-points').textContent,'0,00 / 1,67 pts');
 assert.equal(doc.querySelectorAll('.adjusted-note').length,1);
 assert.equal(rows[3].querySelector('.adjusted-note').textContent,'Classificação de prazo ajustada pelo professor.');
});
test('AEP-03 texto dinâmico das atividades permanece escapado',()=>{
 const activity={...fixture.activities[0],name:'Revisão <img src=x onerror=alert(1)> & "teste"',date:'<script>x</script>',deadline:'<b>prazo</b>',markedAt:'<em>entrega</em>'};
 const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activities:[activity]})).window.document;
 assert.equal(doc.querySelector('.activity-title').textContent,activity.name);
 assert.equal(doc.querySelector('.activity-date').textContent,activity.date);
 assert.equal(doc.querySelector('.activity-deadline').textContent,activity.deadline);
 assert.equal(doc.querySelector('.activity-delivery').textContent,activity.markedAt);
 assert.equal(doc.querySelectorAll('.activity-table img,.activity-table script,.activity-table b,.activity-table em').length,0);
});
test('AEP-03 estado vazio sem tabela vazia',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activities:[]})).window.document;
 assert.equal(doc.querySelector('.activity-table'),null);
 assert.equal(doc.querySelector('.empty-state').textContent,'Nenhuma atividade cadastrada para esta turma neste trimestre.');
});
test('AEP-03 relatórios de 1, 15, 30 e 50 atividades não descartam registros',()=>{
 for(const count of [1,15,30,50]){
  const activities=Array.from({length:count},(_,i)=>({...fixture.activities[i%6],name:'Registro '+(i+1)}));
  const report={...fixture,activities};const snapshot=structuredClone(report);
  const doc=new JSDOM(buildStudentActivityReportHtml(report)).window.document;
  assert.equal(doc.querySelectorAll('.activity-row').length,count);
  assert.equal([...doc.querySelectorAll('.activity-row')].at(-1).querySelector('.activity-title').textContent,'Registro '+count);
  assert.deepEqual(report,snapshot);
 }
});

test('AEP-04 última atividade e rodapé estão no mesmo grupo de impressão',()=>{
 for(const count of [1,6,15,30,50]){
  const activities=Array.from({length:count},(_,i)=>({...fixture.activities[i%6],name:'Registro '+(i+1)}));
  const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activities})).window.document;
  const tail=doc.querySelector('.activity-tail');
  assert.equal(tail.querySelectorAll('.activity-row').length,1);
  assert.equal(tail.querySelector('.activity-title').textContent,'Registro '+count);
  assert.equal(tail.querySelector('.report-footer').textContent,'Gerado em '+fixture.generatedAt);
  assert.equal(doc.querySelectorAll('.report-footer').length,1);
  assert.equal(doc.querySelectorAll('.activity-row').length,count);
  assert.equal(tail.querySelector('.report-footer-row td').colSpan,6);
 }
});
test('AEP-04 estado vazio mantém rodapé junto da mensagem',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml({...fixture,activities:[]})).window.document;
 assert(doc.querySelector('.empty-report .empty-state'));
 assert.equal(doc.querySelector('.empty-report .report-footer').textContent,'Gerado em '+fixture.generatedAt);
 assert.equal(doc.querySelectorAll('.report-footer').length,1);
});
test('AEP-04 regras de impressão A4, margens, cabeçalho repetido e proteção do rodapé',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 const css=doc.querySelector('style').textContent;
 assert.match(css,/@page\s*\{\s*size: A4 portrait; margin: 12mm;/);
 assert.match(css,/\.activity-table thead\s*\{[^}]*display: table-header-group/);
 assert.match(css,/\.activity-tail, \.empty-report\s*\{[^}]*break-inside: avoid/);
 assert.match(css,/\.activity-tail \.activity-row\s*\{[^}]*break-after: avoid/);
});
