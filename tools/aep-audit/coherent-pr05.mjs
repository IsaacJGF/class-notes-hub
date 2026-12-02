import assert from 'node:assert/strict';
import {getTermActivities,indexActivityRecords,getIndexedActivityRecord,isActivityLate,getActivityEarnedPoints,getStudentTermSummary,normalizeSchoolData,evaluationComponentId,formatPoints} from '../../src/lib/academicTerms.ts';
import {fixture} from './fixtures.mjs';

export const specs=[
 ['real-0',0,10,1,'mixed'],
 ['real-1',1,10,1,'mixed'],
 ['real-6',6,10,1,'mixed'],
 ['real-15',15,12.5,2,'mixed'],
 ['real-30',30,20,2,'mixed'],
 ['real-50',50,10,3,'mixed'],
 ['real-zero',6,0,3,'mixed'],
 ['real-todos-atrasados',6,10,2,'late'],
 ['real-sem-prazo',6,10,3,'none'],
];
const date='2026-03-09',studentId='audit-student',turmaId='audit-class',studentName='Aluno Fictício Auditoria',turmaName='Turma Fictícia A';
export function coherentCase([id,count,max,term,mode]){
 const raw=[],records=[],expected=[];
 for(let i=0;i<count;i++){
  const kind=mode==='late'?2:mode==='none'?0:i%6;
  const activity={id:id+'-'+i,turmaId,term,name:'Registro fictício '+String(i+1).padStart(2,'0'),date,createdAt:date,...(kind===0?{}:{deadline:'2026-03-16'})};
  raw.push(activity);
  // Independent expected states: no deadline, exact deadline, late, override, explicitly pending, missing record.
  const status=kind===2?'late':kind>=4?'pending':'on-time';
  const markedAt=kind===1?'2026-03-16':kind>=4?undefined:'2026-03-20';
  if(kind!==5)records.push({id:'r-'+activity.id,studentId,activityId:activity.id,done:kind!==4,...(markedAt?{markedAt}:{}),...(kind===3?{overrideOnTime:true}:{})});
  expected.push({status,markedAt,deadlineAdjusted:kind===3,earnedPoints:count?max/count*(status==='late'?0.7:status==='pending'?0:1):0});
 }
 // Decoy activities from another class and term must be filtered out.
 const activities=getTermActivities([...raw,{id:'other-class',turmaId:'other',term,name:'Outro',date,createdAt:date},{id:'other-term',turmaId,term:term===3?1:term+1,name:'Outro',date,createdAt:date}],turmaId,term);
 assert.equal(activities.length,count);
 const index=indexActivityRecords(records),summary=getStudentTermSummary(studentId,activities,index,max);
 const onTime=expected.filter(a=>a.status==='on-time').length,late=expected.filter(a=>a.status==='late').length,pending=count-onTime-late;
 const round=n=>Number(n.toFixed(2));
 assert.deepEqual([summary.onTime,summary.late,summary.pending],[onTime,late,pending]);
 assert.equal(summary.totalPoints,max);
 // Allow only the usual half-cent floating-point tie representation; all fixtures are checked against the same independent arithmetic.
 const weighted=onTime+0.7*late;
 assert(Math.abs(summary.activityGrade-(count?round(max*weighted/count):0))<0.001,id+' grade');
 assert(Math.abs(summary.weightedPercentage-(count?round(100*weighted/count):0))<0.001,id+' percentage');
 const rows=activities.map((a,i)=>{
  const r=getIndexedActivityRecord(index,studentId,a.id);
  const status=!r?.done?'pending':isActivityLate(a,r)?'late':'on-time';
  const earnedPoints=getActivityEarnedPoints(a,r,summary.activityValue);
  const deadlineAdjusted=!!r?.done&&!!r?.overrideOnTime;
  assert.equal(status,expected[i].status);
  assert.equal(deadlineAdjusted,expected[i].deadlineAdjusted);
  assert(Math.abs(earnedPoints-expected[i].earnedPoints)<1e-10);
  return {name:a.name,date:a.date,deadline:a.deadline,status,markedAt:r?.done?r.markedAt:undefined,earnedPoints,maximumPoints:summary.activityValue,deadlineAdjusted};
 });
 const report={...fixture,studentName,turmaName,term,onTime:summary.onTime,late:summary.late,pending:summary.pending,activityGrade:summary.activityGrade,activityMaximum:summary.totalPoints,weightedPercentage:summary.weightedPercentage,extraPoints:2.75,activities:rows};
 return {id,report,raw,records,summary,expected,studentId,turmaId};
}
export const coherentCases=specs.map(coherentCase);
export const uiCases=['real-6','real-15','real-50'].map(id=>coherentCases.find(c=>c.id===id));
export function makeUiFixture(){
 const data={schemaVersion:3,students:[{id:studentId,name:studentName,turma:turmaName,createdAt:date}],turmas:[{id:turmaId,name:turmaName}],activities:uiCases.flatMap(c=>c.raw),activityRecords:uiCases.flatMap(c=>c.records),termSettings:uiCases.map(c=>({turmaId,term:c.report.term,totalPoints:c.report.activityMaximum})),studentExtraPoints:[],evaluationComponents:[],componentScores:uiCases.map(c=>({studentId,componentId:evaluationComponentId(turmaId,c.report.term,'PE','default'),score:2.75}))};
 return normalizeSchoolData(data);
}
