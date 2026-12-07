import {mkdirSync,readdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join,relative,dirname,basename} from 'node:path';
import {createHash} from 'node:crypto';
const root='qa/2026-12-06/nfqa001-followup', source=join(root,'browser-output');
const matrix=[],proof=[];
const counts={chromium:{pass:0,fail:0,skip:0},firefox:{pass:0,fail:0,skip:0},webkit:{pass:0,fail:0,skip:0}};
function walk(folder){for(const item of readdirSync(folder,{withFileTypes:true})){
  const path=join(folder,item.name);
  if(item.isDirectory()){walk(path);continue;}
  const rel=relative(source,path);
  if(!rel.startsWith('nfqa-boundaries-'))continue;
  if(!['measurements.json','actions.json','NFQA-001-actions.png','NFQA-001-boundary.png'].includes(item.name))continue;
  const destination=join(root,'proof',rel);
  mkdirSync(dirname(destination),{recursive:true});copyFileSync(path,destination);
  proof.push({file:relative(root,destination).replaceAll('\\','/'),sha256:createHash('sha256').update(readFileSync(destination)).digest('hex')});
  if(item.name==='measurements.json')matrix.push({...JSON.parse(readFileSync(path,'utf8')),browser:basename(dirname(path)).split('-').at(-1),actions:JSON.parse(readFileSync(join(dirname(path),'actions.json'),'utf8'))});
}}
walk(source);
const log=readFileSync(join(root,'browser.log'),'utf8');
for(const line of log.split('\n')){
  const m=line.match(/^\s*(ok|x|-)\s+\d+\s+\[(chromium|firefox|webkit)\]/);
  if(m)counts[m[2]][{ok:'pass',x:'fail','-':'skip'}[m[1]]]++;
}
if(matrix.length!==144)throw Error(`Expected144 boundary cases, got${matrix.length}`);
if(matrix.some(c=>c.measurements.listHeight<=0||c.actions.some(a=>!a.label.fits||!a.label.textFits)))throw Error('Boundary failure in artifacts');
writeFileSync(join(root,'matrix.json'),JSON.stringify(matrix,null,2));
writeFileSync(join(root,'manifest.json'),JSON.stringify({counts,proof},null,2));
console.log(JSON.stringify({counts,boundaryCases:matrix.length,proofFiles:proof.length},null,2));
