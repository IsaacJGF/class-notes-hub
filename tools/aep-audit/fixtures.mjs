import { readFileSync } from 'node:fs';
import ts from 'typescript';
export async function loadReport(source = readFileSync(new URL('../../src/lib/studentActivityReport.ts', import.meta.url), 'utf8')) {
  // Resolve only the Vite alias; use the real academic formatting module.
  const academic = new URL('../../src/lib/academicTerms.ts', import.meta.url).href;
  const js = ts.transpileModule(source.replace('"@/lib/academicTerms"', JSON.stringify(academic)), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
}
export const fixture = {
  studentName: 'Estudante Fictício 01', turmaName: '3A', term: 1, generatedAt: '1 de dezembro de 2026 às 21:14',
  onTime: 4, late: 1, pending: 1, weightedPercentage: 78.33, activityGrade: 7.83, activityMaximum: 10, extraPoints: null,
  activities: Array.from({length: 6}, (_, i) => ({
    name: 'Atividade fictícia ' + (i+1), date: '2026-03-09',
    ...(i===3?{deadline:'2026-04-10'}:{}),
    status: i===3?'late':i===5?'pending':'on-time',
    ...(i===5?{}:{markedAt:'2026-11-21'}),
    earnedPoints: i===3?1.17:i===5?0:1.67, maximumPoints: 1.67, deadlineAdjusted:false
  }))
};
export const cases = [
  {id:'curto', report:{...fixture, studentName:'Aluno Teste'}},
  {id:'seis', report:fixture},
  {id:'longo', report:{...fixture, studentName:'Estudante Fictício de Nome Composto '.repeat(6).trim(), turmaName:'Turma fictícia de identificação extensa',term:2}},
  {id:'sem-espacos', report:{...fixture, studentName:'A'.repeat(180),turmaName:'T'.repeat(90),term:3}},
  {id:'caracteres', report:{...fixture, studentName:'João & Luísa <img src=x onerror=alert(1)> "Teste"',turmaName:"3B & <Teste> 'A'",term:3}},
  {id:'vazio', report:{...fixture, activities:[],onTime:0,late:0,pending:0,weightedPercentage:0,activityGrade:0}},
];
