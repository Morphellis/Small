const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root='qa/2026-12-06/mobile-fixes',label=process.argv[2]||'full';
const input=label==='full'?'browser-results.json':label+'-results.json';
const data=JSON.parse(fs.readFileSync(path.join(root,input),'utf8'));
const proof=path.join(root,'proof',label);fs.mkdirSync(proof,{recursive:true});
const records=[];
function walk(suite){for(const spec of suite.specs||[])for(const test of spec.tests||[]){records.push({title:spec.title,project:test.projectName,status:test.status,results:test.results.map(r=>({status:r.status,duration:r.duration,error:r.error?.message}))});for(const[resultIndex,r]of test.results.entries())for(const[aIndex,a]of(r.attachments||[]).entries()){if(a.body&&a.contentType==='application/json'){const file=crypto.createHash('sha256').update(test.projectName+spec.title+resultIndex+aIndex).digest('hex').slice(0,12)+'.json';fs.writeFileSync(path.join(proof,file),Buffer.from(a.body,'base64'));}}}for(const s of suite.suites||[])walk(s);}
for(const suite of data.suites)walk(suite);
function copy(dir){if(!fs.existsSync(dir))return;for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const src=path.join(dir,entry.name);if(entry.isDirectory())copy(src);else if(/\.(png|json)$/.test(entry.name)&&entry.name!=='.last-run.json'){const hash=crypto.createHash('sha256').update(src).digest('hex').slice(0,10);fs.copyFileSync(src,path.join(proof,hash+'-'+entry.name));}}}
copy('test-results');
fs.writeFileSync(path.join(root,label+'-summary.json'),JSON.stringify({codeCommit:'e3dcfdf83c26b223e1134135449d39b03b30fbe3',stats:data.stats,records},null,2));console.log(JSON.stringify({label,stats:data.stats,records:records.length,proofs:fs.readdirSync(proof).length}));
