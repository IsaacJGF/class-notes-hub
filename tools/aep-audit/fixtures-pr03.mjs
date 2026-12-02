import { fixture, loadReport, cases02 } from './fixtures-pr02.mjs';
export {loadReport};
function many(count){
 const activities=Array.from({length:count},(_,i)=>({...fixture.activities[i%6],name:'Atividade fictícia '+String(i+1).padStart(2,'0'),deadlineAdjusted:i%11===3}));
 return {...fixture,activities,onTime:activities.filter(a=>a.status==='on-time').length,late:activities.filter(a=>a.status==='late').length,pending:activities.filter(a=>a.status==='pending').length};
}
export const cases03=[
 ...cases02,
 ...[1,15,30,50].map(n=>({id:'atividades-'+n,report:many(n)})),
 {id:'atividade-longa',report:{...fixture,activities:fixture.activities.map((a,i)=>i===0?{...a,name:'Revisão de Física e resolução de exercícios contextualizados '.repeat(5).trim()}:a)}},
 {id:'atividade-sem-espacos',report:{...fixture,activities:fixture.activities.map((a,i)=>i===0?{...a,name:'A'.repeat(220)}:a)}},
 {id:'prazo-ajustado',report:{...fixture,activities:fixture.activities.map((a,i)=>i===3?{...a,deadlineAdjusted:true}:a)}},
 {id:'atividade-caracteres',report:{...fixture,activities:fixture.activities.map((a,i)=>i===0?{...a,name:'Revisão & prática <img src=x onerror=alert(1)> "teste"',date:'<script>x</script>'}:a)}},
];