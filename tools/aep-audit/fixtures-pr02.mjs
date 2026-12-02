import { fixture, cases, loadReport } from './fixtures.mjs';
export { fixture, loadReport };
export const cases02 = [
 ...cases,
 {id:'extra-zero',report:{...fixture,extraPoints:0}},
 {id:'extra-positivo',report:{...fixture,extraPoints:2.75}},
 {id:'todos-pendentes',report:{...fixture,onTime:0,late:0,pending:6,activityGrade:0,weightedPercentage:0,activities:fixture.activities.map(a=>({...a,status:'pending',markedAt:undefined,earnedPoints:0}))}},
 {id:'nota-maxima',report:{...fixture,onTime:6,late:0,pending:0,activityGrade:20,activityMaximum:20,weightedPercentage:100,activities:fixture.activities.map(a=>({...a,status:'on-time',markedAt:a.deadline??'2026-03-09',earnedPoints:3.33,maximumPoints:3.33}))}},
 {id:'maximo-zero',report:{...fixture,activityGrade:0,activityMaximum:0,activities:fixture.activities.map(a=>({...a,earnedPoints:0,maximumPoints:0}))}},
];