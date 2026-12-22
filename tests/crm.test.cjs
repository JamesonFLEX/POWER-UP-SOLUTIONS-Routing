// CRM logic check with an in-memory Firestore stand-in. Rules themselves are checked in the Firebase emulator.
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'..','crm.js'),'utf8');
const rules=fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8');
const allowed=JSON.parse(rules.match(/function validLead\(\)[\s\S]*?hasOnly\((\[[^\]]+\])\)/)[1].replace(/'/g,'"'));
const ctx={console,setTimeout,Intl,Date,JSON,Math,isFinite,Number,String};vm.createContext(ctx);vm.runInContext(src,ctx);
const writes=[];let listener=null;
const crm=ctx.PowerUpCRM.create({db:{},collection:(db,n)=>n,doc:(a,b,c)=>({id:c||'new1'}),setDoc:async(ref,data)=>writes.push([ref.id,data]),deleteDoc:async()=>{},
  onSnapshot:(c,cb)=>{listener=cb;return()=>{}},serverTimestamp:()=>'ts',owner:'solarjameson@gmail.com',getUser:()=>({email:'rep@example.com',displayName:'Rep'}),onChange:()=>{}});
crm.start();listener({forEach(f){f({id:'L1',data:()=>({name:'Pat',address:'1 Test Way',recordKey:'rocklin|1 test way',stage:'Proposal sent',notes:[]})})}});
assert.equal(crm.state,'ready');
assert.match(crm.stopButton({address:'1 Test Way',record_key:'rocklin|1 test way'}),/In CRM • Proposal sent/);
assert.match(crm.stopButton({address:'2 Other St',record_key:'rocklin|2 other st'}),/Add to CRM/);
assert.match(crm.stopButton({address:"3 O'Brien Ct",record_key:"rocklin|3 o'brien ct"}),/&#39;/,'keys are escaped inside the onclick attribute');
(async()=>{
  // Live lead lookup by route record key
  const lead=crm.leadFor('rocklin|1 test way');assert.equal(lead.stage,'Proposal sent');
  console.log('CRM logic PASS: live lead lookup, route card buttons, escaping, rule field list ('+allowed.length+' fields).');
})().catch(e=>{console.error(e);process.exitCode=1});
// VaultCRM CSV: header names VaultCRM's import matches, one row per lead, formula cells neutralised
{
  const csv=ctx.PowerUpCRM.leadsToCSV([{id:'x',name:'Pat',address:'1 Test Way',stage:'Sold',soldAt:Date.parse('2026-12-20T12:00:00'),projectStage:'PTO',source:'Online',value:15000,notes:[]},{id:'y',name:'=cmd',stage:'New lead',notes:[]}]);
  const lines=csv.replace(/^\ufeff/,'').trim().split('\r\n');
  assert.equal(lines[0],ctx.PowerUpCRM.CSV_HEADERS.join(','));
  assert.match(lines[1],/^Pat — 1 Test Way,Sold,15000,,Pat,Pat,,Website,,PTO,2026-12-20,/);
  assert.match(lines[2],/^'=cmd,/);
  console.log('CRM CSV PASS: VaultCRM headers, sold date and project step, source mapping, formula guard.');
}
