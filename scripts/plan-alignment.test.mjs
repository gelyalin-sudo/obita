import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as alignment from '../src/plan-alignment.mjs';
const box=(id,x,y,w,h)=>({id,points:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]});
function raster(width,height,segments){const data=new Uint8ClampedArray(width*height*4).fill(255);for(const [ax,ay,bx,by] of segments){const n=Math.ceil(Math.hypot(bx-ax,by-ay));for(let k=0;k<=n;k++){const x=Math.round(ax+(bx-ax)*k/n),y=Math.round(ay+(by-ay)*k/n);if(x>=0&&x<width&&y>=0&&y<height){const i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=30;}}}return {width,height,data};}
const drawing=raster(400,200,[[40,20,240,20],[240,20,240,160],[240,160,40,160],[40,160,40,20]]);
test('contours on a non-square source image match its wall strokes',()=>{const result=alignment.assessContours([box('right',.1,.1,.5,.7)],drawing);assert.equal(result.available,true);assert.equal(result.rooms[0].suspect,false);});
test('valid rectangles cutting across blank space are flagged instead of trusted',()=>{const result=alignment.assessContours([box('wrong',.25,.3,.5,.6)],drawing);assert.equal(result.rooms[0].suspect,true);assert.ok(result.rooms[0].unsupportedEdges>=2);});
test('a door gap does not invalidate an otherwise well aligned room',()=>{const image=raster(400,200,[[40,20,240,20],[240,20,240,160],[240,160,160,160],[130,160,40,160],[40,160,40,20]]);assert.equal(alignment.assessContours([box('r',.1,.1,.5,.7)],image).rooms[0].suspect,false);});
test('diagonal walls are assessed without being forced into rectangles',()=>{const room={id:'diagonal',points:[{x:.1,y:.1},{x:.8,y:.1},{x:.5,y:.8}]};const image=raster(400,200,[[40,20,320,20],[320,20,200,160],[200,160,40,20]]);assert.equal(alignment.assessContours([room],image).rooms[0].suspect,false);});
test('blank or uniformly dark images never claim verified geometry',()=>{for(const image of [raster(100,100,[]),{width:100,height:100,data:new Uint8ClampedArray(40000).fill(30)}])assert.equal(alignment.assessContours([box('r',.1,.1,.6,.6)],image).available,false);});
