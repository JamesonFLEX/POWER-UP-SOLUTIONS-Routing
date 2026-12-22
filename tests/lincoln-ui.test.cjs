const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dir=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const script=html.split('<script type="module">')[1].split('</script>')[0].replace(/^import[^\n]*$/gm,'');
const logic=fs.readFileSync(path.join(dir,'lincoln-routing.js'),'utf8');
const appIDs=['app','tabs','authBtn','teamBtn','syncStatus','rocklinBtn','stocktonBtn','lincolnBtn','campaignSummary','installBtn','startAddress','startStatus'];
const office='https://aca-prod.accela.com/lincolnca/default.aspx';
const base={city:'Lincoln',city_boundary_verified:true,address:'100 Example Street',sold:'2026-11-22',zip:'95648',latitude:38.9001,longitude:-121.301,property_type:'Single family',sale_source_url:'https://example.com/closed/1'};
const input={windowStart:'2025-12-10',windowEnd:'2026-12-09',permitSource:office,coverage:'Synthetic test only.',homes:[
 {...base,permit_status:'found',permit_verified:true,permit_checked:'2026-12-09',permit_source_url:office,permit_records:[{permit_number:'TEST-01',type:'Residential solar',status:'Finaled',record_date:'2026-11-06'}]},
 {...base,address:"101 O'Example St",permit_status:'none',permit_verified:true,permit_lookup_complete:true,permit_source_url:office,permit_source_note:'Exact APN, property address and portal scope checked.',permit_checked:'2026-12-09',permit_records:[]},
 {...base,address:'103 Example St',permit_status:'none',permit_verified:true,permit_lookup_complete:false,permit_source_url:office,permit_source_note:'Incomplete search',permit_checked:'2026-12-09',permit_records:[]},
 {...base,address:'110 Example St',latitude:null,longitude:null}
]};
const stop=(city,zip)=>({address:'1 Test Way',city,zip,sold:'2026-10-01',price:500000,permit_status:'none',record_key:city.toLowerCase()+'|1 test way',latitude:38.8,longitude:-121.2});
const route=(city,zip)=>[{day:1,drive_minutes:1,door_minutes:1,total_minutes:2,miles:1,start_note:'Test start',parts:[{label:'A',start_stop:1,end_stop:1,url:'https://www.google.com/maps'}],stops:[stop(city,zip)]}];
const chunkDocs=(name,value)=>{const s=JSON.stringify(value),a=s.slice(0,Math.ceil(s.length/2)),b=s.slice(a.length);return[{id:name+'_0',data:()=>({dataset:name,index:0,total:2,payload:a})},{id:name+'_1',data:()=>({dataset:name,index:1,total:2,payload:b})}]};
const cloudData=rows=>rows==null?[]:[...chunkDocs('rocklin',route('Rocklin','95765')),...chunkDocs('stockton',route('Stockton','95209')),...chunkDocs('lincoln',rows)];
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0))};
function launch(rows,signedIn=false,email='test@example.com'){
 const element=()=>({value:'',textContent:'',innerHTML:'',style:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(){},classList:{toggle(){}}});
 const byId=Object.fromEntries(appIDs.map(id=>[id,element()]));
 const localStorage={removeItem(k){delete this[k]}};
 const saved=[];
 const context={
  console, setTimeout,clearTimeout,URL,URLSearchParams,localStorage,
  location:{search:'?market=lincoln'},alert:m=>{throw Error(m)},addEventListener(){},
  document:{getElementById:id=>byId[id], body:element()},
  navigator:{onLine:true,geolocation:{getCurrentPosition(cb){cb({coords:{latitude:38.991,longitude:-121.301}})}}},
  fetch:async(url)=>url.includes('nominatim')
    ?{ok:true,json:async()=>[{lat:'38.90',lon:'-121.3'}]}
    :{ok:true,json:async()=>({entries:{}})},
  initializeApp:()=>({}),getAuth:()=>({}),getFirestore:()=>({}),GoogleAuthProvider:class{},
  onAuthStateChanged:(a,cb)=>cb(signedIn?{uid:'test',email}:null),
  getRedirectResult:async()=>{},signInWithRedirect:async()=>{},signInWithPopup:async()=>{},signOut:async()=>{},
  collection:(db,name)=>name,doc:()=>{},getDocs:async name=>({docs:name==='routeData'?cloudData(rows):[]}),initializeFirestore:()=>({}),persistentLocalCache:()=>({}),persistentMultipleTabManager:()=>({}),terminate:async()=>{},clearIndexedDbPersistence:async()=>{},onSnapshot:(r,cb)=>{cb({forEach:()=>{}});return()=>{}},
  setDoc:async(...args)=>saved.push(args),deleteDoc:async()=>{},writeBatch:()=>({set:()=>{},commit:async()=>{}}),serverTimestamp:()=>new Date(),
 };
 context.window=context;
 const vmc=vm.createContext(context);
 vm.runInContext(logic,vmc,{filename:'lincoln-routing.js'});
 vm.runInContext(script,vmc,{filename:'index.html inline module'});
 return {vmc,byId,localStorage,saved,main:()=>byId.app.innerHTML};
}
(async()=>{
 const html2=html;
 assert.doesNotMatch(html2,/"address":"/,'route data must not be embedded in index.html');
 assert.doesNotMatch(html2,/<script src="lincoln-data\.js"/);
 assert.ok(!fs.existsSync(path.join(dir,'lincoln-data.js')));
 const missing=launch({...input,homes:[]},true);await settle();
 assert.match(missing.main(),/No verified route stops in this snapshot/);
 assert.match(missing.main(),/not evidence of zero home sales/);
 assert.equal(missing.byId.lincolnBtn.attrs['aria-pressed'],'true');
 const guest=launch(input);await settle();
 assert.match(guest.main(),/Team sign-in required/);
 assert.doesNotMatch(guest.main(),/Example Street/);
 assert.doesNotMatch(guest.byId.campaignSummary.textContent,/doors/);
 const notLoaded=launch(null,true);await settle();
 assert.match(notLoaded.main(),/Routes are being set up/);
 assert.doesNotMatch(notLoaded.main(),/Load route data/);
 const ownerEmpty=launch(null,true,'solarjameson@gmail.com');await settle();
 assert.match(ownerEmpty.main(),/Load route data/);
 const p=launch(input,true);await settle();
 assert.match(p.main(),/Lincoln • Day 1 • 3 doors/);
 assert.match(p.main(),/permit-badge permit-none/);
 assert.match(p.main(),/permit-badge permit-review/);
 assert.match(p.main(),/permit-badge permit-found/);
 assert.match(p.main(),/TEST-01/);
 assert.match(p.main(),/Portal record date 2026-11-06/);
 assert.doesNotMatch(p.main(),/Applied 2026-11-06/);
 assert.match(p.main(),/https:\/\/example\.com\/closed\/1/);
 assert.match(decodeURIComponent(p.main()),/Lincoln, CA 95648/);
 p.vmc.setPermitFilter('none');
 assert.doesNotMatch(p.main(),/class="permit-badge permit-review"/);
 assert.doesNotMatch(p.main(),/class="permit-badge permit-found"/);
 assert.match(p.main(),/101 O&#39;Example St/);
 assert.match(p.main(),/lincoln\|101 o&#39;example st\|95648/);
 await p.vmc.setCheck("lincoln|101 o'example st|95648",'follow',true);
 assert.equal(p.localStorage["pus-lincoln%7C101%20o'example%20st%7C95648-follow-up"],'1');
 p.vmc.clearAllFilters();
 p.byId.startAddress.value='123 Start St, Lincoln';
 await p.vmc.optimizeFromStart();
 assert.match(decodeURIComponent(p.main()),/origin=123 Start St, Lincoln/);
 p.vmc.useCurrentLocation();
 assert.match(decodeURIComponent(p.main()),/origin=38.991,-121.301/);
 p.vmc.selectDay(2);
 assert.match(p.main(),/Addresses without verified route coordinates/);
 assert.doesNotMatch(p.main(),/class="startbox"/);
 p.vmc.setMarket('rocklin');
 assert.match(p.main(),/Rocklin • Day 1/);
 p.vmc.setMarket('stockton');
 assert.match(p.main(),/Stockton • Day 1/);
 p.vmc.setMarket('lincoln');
 assert.match(p.main(),/Lincoln • Day 2/);
 p.vmc.setMarket('constructor');
 assert.match(p.main(),/Lincoln • Day 2/);
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.webmanifest')));
 assert.match(manifest.start_url,/v=18/);
 assert.ok(manifest.shortcuts.some(x=>x.url.endsWith('market=lincoln')));
 assert.match(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),/lincoln-routing\.js/);
 assert.doesNotMatch(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),/lincoln-data\.js/);
 console.log('Lincoln entry-point logic PASS: auth wall, data behind sign-in, owner import prompt, empty state, evidence, labels, filters, outcomes, dynamic start, address-only view, other cities, day state and PWA resources.');
})().catch(e=>{console.error(e);process.exitCode=1;});
