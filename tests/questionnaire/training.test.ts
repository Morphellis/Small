import {describe,expect,test} from 'vitest';
import {keyDirections,trainingGoal} from '../../src/kinds/questionnaire/training';
import fs from 'node:fs';
import {smil} from '../../server/tests/smil/definition';
import {computeProfile} from '../../server/questionnaire/engine';

test('real completed QA profiles retain authoritative validity and separate educational wording',()=>{
 for(const [fixture,scale,t,valid] of [['F76','F',76,true],['L73','L',73,false]] as const){
  const saved=JSON.parse(fs.readFileSync(`qa/2026-12-07/release-review/fixtures/smil-${fixture}.progress.json`,'utf8'));
  const profile=computeProfile(smil,saved.entries['smil-trainer-v1'].answers);
  expect(profile.answered).toBe(566);expect(profile.t[scale]).toBe(t);expect(profile.validity.valid).toBe(valid);
  expect(trainingGoal('smil',scale,t)?.label).toContain('учебн');
  expect(trainingGoal('smil',scale,t)?.label).not.toMatch(/недействителен|Скоро тест/);
 }
});

for(const [scale,t,exceeded] of [['L',70,false],['L',71,true],['F',75,false],['F',76,false],['F',80,false],['F',81,true]] as const)
test(`SMIL validity contract and educational range stay separate at ${scale}=${t}`,()=>{
 const result=smil.validity({raw:{L:0,F:0,K:0},t:{L:35,F:37,K:27,[scale]:t}});
 expect(result.checks.find(c=>c.scale===scale)?.exceeded).toBe(exceeded);
 expect(result.valid).toBe(!exceeded);
 expect(trainingGoal('smil',scale,t)?.label).toContain('Достоверность профиля указана в общем результате.');
});

describe('SMIL educational goals, independent of validity',()=>{
 for(const scale of ['L','F'])for(const[t,kind]of[[0,'success'],[50,'success'],[50.0001,'warning'],[75,'warning'],[75.0001,'error'],[80,'error'],[120,'error']] as const)test(`${scale} ${t} -> ${kind}`,()=>expect(trainingGoal('smil',scale,t)?.kind).toBe(kind));
 for(const[scale,target]of[['7',95],['2',105]] as const)test(`${scale} boundary and reversal`,()=>{expect(trainingGoal('smil',scale,target-.001)).toBeNull();expect(trainingGoal('smil',scale,target)?.kind).toBe('success');expect(trainingGoal('smil',scale,target+10)?.kind).toBe('success');});
 test('no targets in other tests or unsupported scales',()=>{for(const id of ['smol','mmil'])for(const scale of ['L','F','2','7'])expect(trainingGoal(id,scale,105)).toBeNull();expect(trainingGoal('smil','K',40)).toBeNull();});
 test('invalid and below-range values do not receive a success mark',()=>{for(const t of [NaN,Infinity,-Infinity,-1])expect(trainingGoal('smil','L',t)).toBeNull();});
});
describe('answer directions do not change scoring keys',()=>{
 test('L and F are inverted, K and clinical scales keep their positive direction',()=>{
  const keys=[{scale:'L',answer:'N' as const},{scale:'F',answer:'Y' as const},{scale:'K',answer:'N' as const},{scale:'2',answer:'Y' as const}];
  expect(keyDirections(keys,new Set(['L','F','K','2']))).toEqual([{scale:'L',answer:'Y',goal:'hold'},{scale:'F',answer:'N',goal:'hold'},{scale:'K',answer:'N',goal:'raise'},{scale:'2',answer:'Y',goal:'raise'}]);
  expect(keys[0].answer).toBe('N');expect(keys[1].answer).toBe('Y');
 });
 test('conflicting goals remain separate',()=>expect(keyDirections([{scale:'F',answer:'Y'},{scale:'2',answer:'Y'}],new Set(['F','2']))).toEqual([{scale:'F',answer:'N',goal:'hold'},{scale:'2',answer:'Y',goal:'raise'}]));
 test('unselected and control items have no directions',()=>{expect(keyDirections([],new Set(['L','F']))).toEqual([]);expect(keyDirections([{scale:'F',answer:'Y'}],new Set(['2']))).toEqual([]);expect(keyDirections([{scale:'F',answer:'?'}],new Set(['F']))).toEqual([]);});
 test('if both binary answers score a control scale, no safe answer is invented',()=>expect(keyDirections([{scale:'F',answer:'Y'},{scale:'F',answer:'N'}],new Set(['F']))).toEqual([]));
});

test('tooltip wording follows the scale and state',()=>{
 for(const [scale,name] of [['L','Ложь'],['F','Достоверность']]){
  expect(trainingGoal('smil',scale,50)?.label).toBe(`${name}: учебный диапазон 0–50 Т. Достоверность профиля указана в общем результате.`);
  expect(trainingGoal('smil',scale,75)?.label).toBe(`${name}: выше учебного диапазона, до 75 Т включительно. Достоверность профиля указана в общем результате.`);
  expect(trainingGoal('smil',scale,76)?.label).toBe(`${name}: выше учебной границы 75 Т. Достоверность профиля указана в общем результате.`);
 }
 expect(trainingGoal('smil','2',105)?.label).toBe('Достигнут минимальный порог депрессии для ТДР');
 expect(trainingGoal('smil','7',95)?.label).toBe('Достигнут минимальный порог тревоги для ТДР');
});
