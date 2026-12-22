const assert=require('node:assert/strict');
require('../lincoln-routing.js');
const official='https://aca-prod.accela.com/lincolnca/default.aspx';
const base={city:'Lincoln',city_boundary_verified:true,address:'100 Example Street',sold:'2026-11-22',zip:'95648',latitude:38.9001,longitude:-121.301,property_type:'Single family',sale_source_url:'https://example.com/closed/1'};
const rows=[
 {...base,permit_status:'found',permit_verified:true,permit_checked:'2026-12-09',permit_source_url:official,permit_records:[{permit_number:'TEST-01',type:'Residential solar',status:'Finaled'}]},
 {...base,address:'100 Example St',sold:'2026-10-02'},
 {...base,address:'101 Example St',permit_status:'none',permit_verified:true,permit_lookup_complete:true,permit_source_url:official,permit_source_note:'Exact APN, property address and portal scope checked.',permit_checked:'2026-12-09',permit_records:[]},
 {...base,address:'103 Example St',permit_status:'none',permit_verified:true,permit_lookup_complete:false,permit_source_url:official,permit_source_note:'Incomplete search',permit_checked:'2026-12-09',permit_records:[]},
 {...base,address:'104 Example St',permit_status:'found',permit_verified:true,permit_source_url:'https://example.net/permit',permit_checked:'2026-12-09',permit_records:[{permit_number:'Unverified'}]},
 {...base,address:'106 Example St',permit_status:'found',permit_verified:true,permit_source_url:official,permit_checked:'2026-12-09',permit_records:[]},
 {...base,address:'108 Example St',permit_status:'none',permit_verified:true,permit_lookup_complete:true,permit_source_url:official,permit_source_note:'Exact APN search.',permit_checked:'2026-12-09',permit_records:[null]},
 {...base,address:'110 Example St',latitude:null,longitude:null},
 {...base,address:'111 Example St',city_boundary_verified:false},
 {...base,address:'112 Example St',property_type:'Condo'},
 {...base,address:'114 Example St',sold:'2025-12-09'},
 {...base,address:'116 Example St',sold:'2026-12-10'},
 {...base,address:'118 Example St',sold:'2026-04-31'},
 {...base,address:'120 Example St',sale_source_url:'javascript:whatever'},
];
const data={windowStart:'2025-12-10',windowEnd:'2026-12-09',permitSource:official,homes:rows};
const prepared=globalThis.LincolnRouting.prepare(data);
assert.deepEqual(prepared.totals,{found:1,none:1,review:5,unmapped:1});
assert.equal(prepared.duplicates,1);
assert.equal(prepared.excluded,6);
assert.equal(prepared.routes.length,2);
assert.equal(prepared.routes[1].manual,true);
assert.equal(prepared.routes[0].stops[0].sold,'2026-11-22');
assert.ok(prepared.homes.every(row=>row.record_key.startsWith('lincoln|')));
assert.equal(globalThis.LincolnRouting.officialLincolnUrl('https://fake.lincolnca.gov.example.com'), '');
assert.deepEqual(globalThis.LincolnRouting.prepare({homes:[base],windowStart:'2026-04-31',windowEnd:'2026-06-01'}).homes,[]);
console.log('Lincoln dataset validation PASS');
// Nearby homes on one street stay together even if a day has only one open slot.
const clusterExample=[
  ...Array.from({length:19},(_,i)=>({...base,address:(201+i*4)+' Orchard Road',latitude:38.91+i*0.00002,longitude:-121.301})),
  {...base,address:'100 Blossom Lane',latitude:38.9095,longitude:-121.302},
  {...base,address:'104 Blossom Lane',latitude:38.90948,longitude:-121.302}
];
const clusters=LincolnRouting.prepare({...data,homes:clusterExample});
assert.equal(clusters.routes.length,2);
assert.equal(clusters.routes.filter(route=>route.stops.some(stop=>stop.address.includes('Blossom'))).length,1);
assert.ok(clusters.routes.every(route=>route.stops.length<=20));
