import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='qa/2026-12-06/developer-retest';
const proof=join(root,'proof');
mkdirSync(proof,{recursive:true});
const files=[];
function retain(source,name){
  const destination=join(proof,name);
  mkdirSync(join(destination,'..'),{recursive:true});
  copyFileSync(source,destination);
  files.push({file:relative(root,destination).replaceAll('\\','/'),source:relative(root,source).replaceAll('\\','/'),sha256:createHash('sha256').update(readFileSync(destination)).digest('hex')});
}
function walk(folder,fn){
  if(!existsSync(folder))return;
  for(const entry of readdirSync(folder,{withFileTypes:true})){
    const p=join(folder,entry.name);
    if(entry.isDirectory())walk(p,fn);else fn(p,entry.name);
  }
}
const finalRoot=join(root,'acceptance-final');
walk(finalRoot,(path,name)=>{
  if((name.startsWith('NFQA-')&&name.endsWith('.png'))||name==='csp-negative-control.json') retain(path,relative(finalRoot,path));
});
walk(join(root,'csp-before'),(path,name)=>{if(name==='trace.zip')retain(path,'csp-firefox-before-trace.zip');});
const log=readFileSync(join(root,'acceptance-final.log'),'utf8');
const counts={chromium:{pass:0,fail:0,skip:0},firefox:{pass:0,fail:0,skip:0},webkit:{pass:0,fail:0,skip:0}};
for(const line of log.split('\n')){
  const match=line.match(/^\s*(ok|x|-)\s+\d+\s+\[(chromium|firefox|webkit)\]/);
  if(match)counts[match[2]][{ok:'pass',x:'fail','-':'skip'}[match[1]]]++;
}
writeFileSync(join(root,'evidence-manifest.json'),JSON.stringify({commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts,files},null,2));
console.log(JSON.stringify({counts,retained:files.length},null,2));
