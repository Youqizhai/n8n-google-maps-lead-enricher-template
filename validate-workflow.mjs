import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const file = path => readFileSync(new URL(path,import.meta.url),'utf8');
const raw = file('workflow.json'), workflow=JSON.parse(raw);
const nodes=new Map(workflow.nodes.map(node=>[node.name,node]));
assert.equal(workflow.active,false);
assert.equal(nodes.size,workflow.nodes.length);
assert.equal(new Set(workflow.nodes.map(n=>n.id)).size,nodes.size);
const seen=new Set(), queue=['Manual Trigger','Error Trigger'];
let edges=0;
for(const [source,ports] of Object.entries(workflow.connections)){
  assert(nodes.has(source),source);
  for(const group of ports.main) for(const edge of group){
    assert(nodes.has(edge.node),edge.node);assert.equal(edge.type,'main');assert.equal(edge.index,0);edges++;
  }
}
while(queue.length){
  const name=queue.pop();if(seen.has(name))continue;seen.add(name);
  for(const port of workflow.connections[name]?.main ?? [])for(const edge of port)queue.push(edge.node);
}
const notes=workflow.nodes.filter(node=>node.type==='n8n-nodes-base.stickyNote');
assert.equal(notes.length,9);
const overview=notes.filter(n=>n.parameters.color===1);
assert.equal(overview.length,1);
for(const note of notes){
  assert(!seen.has(note.name));
  const {content,color}=note.parameters;
  const count=content.trim().split(/\s+/).length;
  if(color===1){
    assert(count>=100 && count<=300);
    assert(content.includes('### How it works') && content.includes('### Setup'));
  }else assert(color===7 && count<50);
}
assert.equal(seen.size,nodes.size-notes.length,'unreachable node');
function audit(value){
  if(!value || typeof value!=='object') return;
  for(const [key,entry] of Object.entries(value)){
    assert(!/^(?:password|token|apiKey|authorization|accessToken|credentials|sendHeaders)$/i.test(key),'Unexpected secret-bearing key: '+key);
    audit(entry);
  }
}
audit(workflow);
assert(!/apify_api_[a-z\d_-]{12,}|Bearer\s+[a-z\d._-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|[?&](?:token|api_key)=/i.test(raw),'Credential-like literal found');
assert.deepEqual(workflow.pinData,{});
for(const n of nodes.values()){
  if(n.type.endsWith('httpRequest')){
    assert(n.parameters.url.startsWith('=https://api.apify.com/v2/'));
    assert.equal(n.parameters.authentication,'none');assert.equal(n.parameters.genericAuthType,'httpHeaderAuth');assert.equal(n.retryOnFail,undefined);
  }
}
assert.equal(nodes.get('Start budgeted P001 run').parameters.queryParameters.parameters.find(x=>x.name==='maxTotalChargeUsd').value,'={{ String($json.maxChargeUsd) }}');
const config=Object.fromEntries(nodes.get('Config (Set)').parameters.assignments.assignments.map(({name,value})=>[name,value]));
assert.equal(config.demo,true);assert.equal(config.maxChargeUsd,0);
const execute=(name,globals={})=>JSON.parse(JSON.stringify(runInNewContext('(function(){'+nodes.get(name).parameters.jsCode+'})()',globals,{timeout:1000})));
const parse=overrides=>execute('Parse authorized input',{$input:{first:()=>({json:{...config,...overrides}})}})[0].json;
const rows=JSON.parse(file('samples/expected-output.json'));
assert.deepEqual(parse({urls:file('samples/sample-input-domains.csv')}).body.urls,rows.map(r=>r.domain));
assert.throws(()=>parse({demo:false}));assert.throws(()=>parse({maxDomains:1}));
const live={demo:false,urls:'owner.com',apifyActorId:'owner~p001'};
assert.throws(()=>parse(live),/positive maxChargeUsd/);
assert.equal(parse({...live,maxChargeUsd:0.1}).maxChargeUsd,0.1);
assert.equal(parse({...live,inputMode:'datasetId',datasetId:'authorizedStore',maxChargeUsd:0.1}).body.datasetId,'authorizedStore');
assert.deepEqual(execute('Synthetic records',{$input:{first:()=>({json:parse({})})}}).map(i=>i.json),rows);
const flat=execute('Flatten CRM columns',{$input:{all:()=>rows.map(json=>({json}))}}).map(i=>i.json);
for(const row of flat){assert.deepEqual(Object.keys(row),Object.keys(rows[0]));assert(Array.isArray(JSON.parse(row.emails)));assert.equal(typeof row.isHiring,'boolean');}
const guarded=execute('Flatten CRM columns',{$input:{all:()=>[{json:{...rows[0],companyName:'=1+1'}}]}})[0];
assert.equal(guarded.json.companyName,"'=1+1");
const canonical=new URL('../../website-lead-enricher/src/types.ts',import.meta.url);
if(existsSync(canonical)){
  const body=readFileSync(canonical,'utf8').match(/export interface EnrichedDomainRecord \{([^}]+)\}/)[1];
  const fields=[...body.matchAll(/^  (\w+)\??:/gm)].map(match=>match[1]).sort();
  assert.deepEqual(Object.keys(flat[0]).sort(),fields,'P001 contract drift');
}
const schemaURL=new URL('../../website-lead-enricher/.actor/dataset_schema.json',import.meta.url);
if(existsSync(schemaURL)){
  const schema=JSON.parse(readFileSync(schemaURL,'utf8')).fields;
  assert.deepEqual(Object.keys(flat[0]),schema.required,'P001 column order drift');
  for(const row of rows){
    assert(schema.properties.status.enum.includes(row.status));
    for(const email of row.emails) assert.deepEqual(Object.keys(email).sort(),[...schema.properties.emails.items.required].sort());
  }
}
const check=s=>execute('Check completion counts',{$json:s,$:name=>({first:()=>({json:name==='Succeeded?'?{data:{defaultDatasetId:'items'}}:{body:{urls:['one.com','two.com']}}})})})[0].json;
assert.equal(check({processedDomains:2,totalInputDomains:2,partial:false}).partial,false);
assert.equal(check({processedDomains:1,totalInputDomains:2,partial:true,stopReason:'budget_exhausted'}).partial,true);
assert.equal(check({processedDomains:2,totalInputDomains:2,partial:true,stopReason:'dataset_scan_limit'}).partial,true);
const crm=[{id:'C1',domain:'https://www.ACME-ROBOTICS.example/hi',companyName:'Acme Robotics'}];
const compare=(records, settings, partial=false)=>execute('Reconcile CRM by domain',{
 $input:{all:()=>records.map(json=>({json}))},$:key=>({first:()=>({json:key==='Parse authorized input'?settings:{partial}})})
}).map(i=>i.json);
const offline=parse({savedResults:JSON.stringify(rows),crmRows:JSON.stringify(crm)});
assert.deepEqual(offline.saved,rows);
assert.throws(()=>parse({demo:false,savedResults:JSON.stringify(rows)}));
assert.throws(()=>parse({crmRows:JSON.stringify([crm[0],crm[0]])}));
assert.throws(()=>parse({savedResults:'not JSON'}));
const paid=parse({...live,maxChargeUsd:0.1,crmRows:JSON.stringify(crm)});
assert(!('crm' in paid.body)&&!('saved' in paid.body)&&!JSON.stringify(paid.body).includes('C1'));
const fill=compare([rows[0]],offline);
assert.equal(fill.length,1);assert.equal(fill[0].proposedValue,'WordPress');assert.equal(fill[0].crmId,'C1');
assert.equal(compare([rows[0]],paid,true)[0].action,'REVIEW');
assert.equal(compare([rows[0],rows[0]],offline)[0].reason,'ambiguous_domain');
assert.equal(compare([rows[0]],{...offline,crm:[...crm,{...crm[0],id:'C2'}]})[0].reason,'ambiguous_domain');
assert.equal(compare([],offline)[0].reason,'missing_result');
assert.equal(compare([{...rows[0],status:'blocked'}],offline)[0].reason,'blocked_do_not_retry');
assert.equal(compare([{...rows[0],companyName:'Different'}],offline)[0].reason,'conflicting_value');
assert.equal(compare([{...rows[0],companyName:'=1+1'}],{...offline,crm:[{...crm[0],companyName:''}]})[0].proposedValue,"'=1+1");
assert.equal(compare([rows[0]],{...offline,crm:[{...crm[0],cms:'wordpress'}]})[0].action,'KEEP');
assert.equal(compare([rows[0]],{...offline,crm:[]})[0].reason,'no_crm_match');
assert.deepEqual(compare(rows,parse({})).map(i=>i.action),['FILL','KEEP','REVIEW','REVIEW']);
console.log('PASS · '+seen.size+' executable nodes · '+notes.length+' notes · '+edges+' resolved connections · credential audit · positive live budget guard · URL and dataset inputs · partial run branches · '+flat.length+' fixture rows · '+Object.keys(flat[0]).length+' CRM columns');
