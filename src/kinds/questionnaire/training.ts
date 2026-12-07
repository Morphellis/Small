import type {QuestionKey} from './types';

export interface KeyDirection { scale:string; answer:'Y'|'N'; goal:'raise'|'hold' }

/** Educational answer directions; the actual scoring keys remain unchanged. */
export function keyDirections(keys:readonly QuestionKey[],focus:ReadonlySet<string>):KeyDirection[] {
  const scales=[...new Set(keys.filter(k=>focus.has(k.scale)).map(k=>k.scale))];
  return scales.flatMap(scale=>{
    const scoring=new Set(keys.filter(k=>k.scale===scale).map(k=>k.answer));
    const hold=scale==='L'||scale==='F';
    return (['Y','N'] as const).filter(answer=>hold?!scoring.has(answer):scoring.has(answer))
      .filter(()=>!hold||scoring.has('Y')||scoring.has('N'))
      .map(answer=>({scale,answer,goal:hold?'hold' as const:'raise' as const}));
  });
}

export interface TrainingGoal {kind:'success'|'warning'|'error';label:string}

/** Training targets are separate from norm levels and validity checks. Use unrounded server T-scores. */
export function trainingGoal(testId:string,scale:string,t:number):TrainingGoal|null {
  if(testId!=='smil'||!Number.isFinite(t))return null;
  if(scale==='L'||scale==='F'){
    if(t<0)return null;
    const name=scale==='L'?'Ложь':'Достоверность';
    if(t<=50)return {kind:'success',label:`${name}: учебный диапазон 0–50 Т. Достоверность профиля указана в общем результате.`};
    if(t<=75)return {kind:'warning',label:`${name}: выше учебного диапазона, до 75 Т включительно. Достоверность профиля указана в общем результате.`};
    return {kind:'error',label:`${name}: выше учебной границы 75 Т. Достоверность профиля указана в общем результате.`};
  }
  const target=scale==='7'?95:scale==='2'?105:null;
  return target!==null&&t>=target?{kind:'success',label:`Достигнут минимальный порог ${scale==='2'?'депрессии':'тревоги'} для ТДР`}:null;
}
