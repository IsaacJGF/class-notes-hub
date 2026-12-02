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
    assert(doc.querySelector('.grade-summary').textContent.includes('Pontuação extra:'));
    assert(doc.querySelector('.metrics').textContent.includes('Aproveitamento'));
    assert.deepEqual(report,before);
  });
}
test('AEP-01 mantém nota, datas, estados e nome do arquivo',()=>{
 const doc=new JSDOM(buildStudentActivityReportHtml(fixture)).window.document;
 assert.match(doc.querySelector('.grade-summary').textContent,/7,83 \/ 10,00 pts/);
 assert.match(doc.querySelector('.metric:last-child').textContent,/78,33%/);
 assert.equal(doc.querySelectorAll('.status-pill-on-time').length,4);
 assert.equal(doc.querySelectorAll('.status-pill-late').length,1);
 assert.equal(doc.querySelectorAll('.status-pill-pending').length,1);
 assert.match(doc.querySelector('.activity-list').textContent,/21\/11\/2026/);
 assert.equal(makeStudentActivityReportFilename('João Teste',3),'Relatorio_Atividades_Joao_Teste_3o_trimestre.pdf');
});
