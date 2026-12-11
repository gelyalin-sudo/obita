import test from 'node:test';import assert from 'node:assert/strict';
import {labelRegions,validateRegions} from '../server/plan-labels.mjs';
const regions=[{id:'region-1',points:[{x:.1,y:.1},{x:.8,y:.1},{x:.8,y:.4},{x:.4,y:.4},{x:.4,y:.8},{x:.1,y:.8}]}];
const settings={key:'test',model:'gpt-5.4-mini'};
function upstream(rooms){return async()=>({ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({rooms,warnings:[]})}]}]})});}
test('AI can label a region but cannot replace its six-corner geometry',async()=>{const r=await labelRegions('image','reference',regions,settings,{fetchImpl:upstream([{regionId:'region-1',name:'Кухня',type:'kitchen',areaM2:9.7}])});assert.deepEqual(r.plan.rooms[0].points,regions[0].points);assert.equal(r.plan.rooms[0].areaM2,9.7);assert.equal(r.plan.rooms[0].reviewed,false);});
test('unknown or duplicate region identifiers are rejected, not reassigned silently',async()=>{for(const ids of [['unknown'],['region-1','region-1']])await assert.rejects(labelRegions('image','reference',regions,settings,{fetchImpl:upstream(ids.map(regionId=>({regionId,name:'Комната',type:'living',areaM2:null})))}));});
test('unlabelled geometry is preserved explicitly as unknown',async()=>{const r=await labelRegions('image','reference',regions,settings,{fetchImpl:upstream([])});assert.equal(r.plan.rooms.length,1);assert.match(r.plan.rooms[0].name,/Помещение/);assert.ok(r.plan.warnings.some(v=>v.includes('подпись')));});
test('candidate boundary rejects invalid geometry and excessive count',()=>{assert.throws(()=>validateRegions([{id:'r',points:[{x:2,y:0}]}]));assert.throws(()=>validateRegions(Array(31).fill(regions[0])));});
