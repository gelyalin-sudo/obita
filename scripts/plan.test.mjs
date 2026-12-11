import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {emptyPlan,validatePlan,validPolygon,areaM2,reviewIssues} from '../src/plan-core.mjs';
import {analyze,settings,available,validateImage,createLimiter} from '../server/plan-api.mjs';
import {createApp} from '../server/index.mjs';
const rect=[{x:.1,y:.1},{x:.6,y:.1},{x:.6,y:.5},{x:.1,y:.5}];
const sample=()=>({...emptyPlan(),rooms:[{id:'r1',name:'Гостиная',type:'living',points:structuredClone(rect),areaM2:null,reviewed:false}]});
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=';
const upstream=plan=>async()=>new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(plan)}]}]}),{status:200});

test('L-shaped polygons survive validation; self-crossing and degenerate shapes do not',()=>{
 const p=sample();p.rooms[0].points=[{x:.1,y:.1},{x:.9,y:.1},{x:.9,y:.4},{x:.4,y:.4},{x:.4,y:.9},{x:.1,y:.9}];assert.equal(validatePlan(p).rooms[0].points.length,6);
 assert.equal(validPolygon([{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}]),false);
 assert.equal(validPolygon([{x:0,y:0},{x:.5,y:0},{x:1,y:0}]),false);
 assert.equal(validPolygon([{x:0,y:0},{x:1,y:0},{x:1,y:0},{x:0,y:1}]),false);
});
test('untrusted plans reject out-of-image coordinates, duplicates, invalid types and unknown measurements',()=>{
 for(const change of [p=>p.rooms[0].points[0].x=-.1,p=>p.rooms[0].areaM2=NaN,p=>p.rooms[0].type='script',p=>p.rooms.push({...p.rooms[0]})]){const p=sample();change(p);assert.throws(()=>validatePlan(p));}
 assert.equal(validatePlan(sample()).rooms[0].areaM2,null);
});
test('metric area respects non-square image pixels and needs explicit scale',()=>{
 const r=sample().rooms[0],scale={a:{x:0,y:0},b:{x:.5,y:0},meters:5};
 assert.equal(areaM2(r,null,1000,500),null);
 assert.ok(Math.abs(areaM2(r,scale,1000,500)-10)<1e-8);
 assert.ok(Math.abs(areaM2({...r,points:[...r.points].reverse()},scale,1000,500)-10)<1e-8);
 assert.throws(()=>validatePlan({...sample(),scale:{a:{x:0,y:0},b:{x:0,y:0},meters:5}}));
});
test('review identifies unreviewed rooms and discrepancy between printed area and scale',()=>{
 const p=sample();p.rooms[0].areaM2=20;p.scale={a:{x:0,y:0},b:{x:.5,y:0},meters:5};
 assert.ok(reviewIssues(p,1000,500).some(v=>v.includes('15%')));
 assert.ok(reviewIssues(p,1000,500).some(v=>v.includes('каждое помещение')));
});
test('production stays disabled until key, model and a long pilot access code are configured',()=>{
 assert.equal(available(settings({})),false);
 assert.equal(available(settings({OPENAI_API_KEY:'key',OPENAI_PLAN_MODEL:'model',NODE_ENV:'production'})),false);
 assert.equal(available(settings({OPENAI_API_KEY:'key',OPENAI_PLAN_MODEL:'model',NODE_ENV:'production',PLAN_ACCESS_CODE:'long-test-code-123'})),true);
});
test('image boundary rejects remote URLs, SVG and fake MIME payloads',()=>{
 assert.equal(validateImage({image:png}),png);
 for(const image of ['https://example.com/image.png','data:image/svg+xml;base64,PHN2Zz4=','data:image/png;base64,'+Buffer.from('not a real image').toString('base64')])assert.throws(()=>validateImage({image}));
});
test('analysis sends structured schema and never accepts AI confirmation or guessed scale',async()=>{
 let request;const p=sample();p.scale={a:{x:0,y:0},b:{x:1,y:0},meters:5};p.confirmedAt='untrusted';p.rooms[0].reviewed=true;
 const result=await analyze(png,{key:'test-secret',model:'configured-model'},{fetchImpl:async(url,opts)=>{request={url,...JSON.parse(opts.body)};return upstream(p)();}});
 assert.equal(request.store,false);assert.equal(request.text.format.strict,true);assert.equal(request.input[0].content[1].image_url,png);
 assert.equal(result.plan.confirmedAt,null);assert.equal(result.plan.scale,null);assert.equal(result.plan.rooms[0].reviewed,false);
});
test('upstream refusal, incomplete response, wrong geometry, HTTP failure and malformed JSON are handled',async()=>{
 for(const value of [{status:'incomplete',output:[]},{status:'completed',output:[{content:[{type:'refusal'}]}]},{status:'completed',output:[{content:[{type:'output_text',text:'{"rooms": "bad"}'}]}]}])await assert.rejects(analyze(png,{key:'x',model:'x'},{fetchImpl:async()=>Response.json(value)}));
 await assert.rejects(analyze(png,{key:'x',model:'x'},{fetchImpl:async()=>new Response('secret provider detail',{status:401})}),e=>e.status===502&&!e.message.includes('secret'));
 await assert.rejects(analyze(png,{key:'x',model:'x'},{fetchImpl:async()=>new Response('not json')}));
});
test('single-instance pilot has concurrency and daily request caps',()=>{
 const limit=createLimiter({dailyLimit:2,concurrent:1});const release=limit.take();assert.throws(()=>limit.take(),e=>e.status===429);release();release();limit.take()();assert.throws(()=>limit.take(),e=>e.status===429);
});
async function withServer(opts,run){const server=createApp(opts);server.listen(0,'127.0.0.1');await once(server,'listening');try{await run('http://127.0.0.1:'+server.address().port);}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}}
test('no-key service serves manual capability and never calls external API',async()=>{
 await withServer({env:{},fetchImpl:()=>{throw Error('must not call');}},async base=>{assert.deepEqual(await(await fetch(base+'/api/plan/status')).json(),{enabled:false,requiresCode:false});const r=await fetch(base+'/api/plan/analyze',{method:'POST'});assert.equal(r.status,503);});
});
test('HTTP integration validates origin, access code and JSON before calling AI; completed result is a draft',async()=>{
 let calls=0;await withServer({env:{OPENAI_API_KEY:'secret-not-public',OPENAI_PLAN_MODEL:'test',NODE_ENV:'production',PLAN_ACCESS_CODE:'long-test-code-123'},fetchImpl:async(...args)=>{calls++;return upstream(sample())(...args);}},async base=>{
 const post=(headers={},body=JSON.stringify({image:png}))=>fetch(base+'/api/plan/analyze',{method:'POST',headers:{'Content-Type':'application/json',...headers},body});
 assert.equal((await post()).status,401);
 assert.equal((await post({'X-Plan-Access-Code':'long-test-code-123',Origin:'https://other.test'})).status,403);
 assert.equal((await post({'X-Plan-Access-Code':'long-test-code-123'},'{')).status,400);
 assert.equal((await post({'X-Plan-Access-Code':'long-test-code-123'},JSON.stringify({image:png,coordinateReference:'https://example.com/plan.png'}))).status,400);
 assert.equal((await post({'X-Plan-Access-Code':'long-test-code-123'},JSON.stringify({image:png,coordinateReference:'x'.repeat(1400001)}))).status,413);
 assert.equal(calls,0);
 const r=await post({'X-Plan-Access-Code':'long-test-code-123',Origin:base});assert.equal(r.status,200);const data=await r.json();assert.equal(data.plan.rooms[0].name,'Гостиная');assert.equal(data.plan.rooms[0].reviewed,false);assert.equal(calls,1);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal((await fetch(base+'/server/plan-api.mjs')).status,404);
 assert.equal((await fetch(base+'/.env')).status,404);
 });
});


test('coordinate reference is additional evidence and known reasoning models request deliberate tracing',async()=>{
 let request;await analyze(png,{key:'test',model:'gpt-5.4-mini'},{coordinateReference:png,fetchImpl:async(url,opts)=>{request=JSON.parse(opts.body);return upstream(sample())();}});
 const images=request.input[0].content.filter(v=>v.type==='input_image');assert.equal(images.length,2);assert.equal(images[0].image_url,png);assert.equal(images[1].image_url,png);assert.equal(request.reasoning.effort,'medium');
});
test('HTTP routes pixel regions to label-only analysis and preserves exact boundaries',async()=>{
 const region={id:'region-1',points:[{x:.1,y:.1},{x:.6,y:.1},{x:.6,y:.4},{x:.3,y:.4},{x:.3,y:.7},{x:.1,y:.7}]};let request;
 await withServer({env:{OPENAI_API_KEY:'test',OPENAI_PLAN_MODEL:'test'},fetchImpl:async(url,opts)=>{request=JSON.parse(opts.body);return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({rooms:[{regionId:'region-1',name:'Спальня',type:'bedroom',areaM2:16}],warnings:[]})}]}]})};}},async base=>{
 const r=await fetch(base+'/api/plan/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:png,coordinateReference:png,regions:[region]})});assert.equal(r.status,200);assert.deepEqual((await r.json()).plan.rooms[0].points,region.points);assert.equal(request.text.format.name,'room_labels');
 });
});
