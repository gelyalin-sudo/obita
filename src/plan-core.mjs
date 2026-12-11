// Shared by the editor, API boundary and tests. Coordinates refer to the entire image.
export const roomTypes = {living:'Гостиная',bedroom:'Спальня',child:'Детская',office:'Кабинет',kitchen:'Кухня',studio:'Кухня-гостиная',hall:'Прихожая',bath:'Ванная',wc:'Туалет',wardrobe:'Гардеробная',balcony:'Балкон',other:'Другое'};
export const emptyPlan = () => ({version:1,rooms:[],walls:[],openings:[],warnings:[],scale:null,confirmedAt:null,approximate:true,source:'manual'});
const number = (v,min,max) => typeof v==='number' && Number.isFinite(v) && v>=min && v<=max;
const point = p => p && number(p.x,0,1) && number(p.y,0,1);
const text = (s,max=200) => typeof s==='string' && s.length<=max;
export function signedArea(points){return points.reduce((a,p,i)=>{const q=points[(i+1)%points.length];return a+p.x*q.y-q.x*p.y;},0)/2;}
function orient(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function intersects(a,b,c,d){
  const o=[orient(a,b,c),orient(a,b,d),orient(c,d,a),orient(c,d,b)];
  const between=(p,q,r)=>Math.min(p.x,r.x)-1e-9<=q.x&&q.x<=Math.max(p.x,r.x)+1e-9&&Math.min(p.y,r.y)-1e-9<=q.y&&q.y<=Math.max(p.y,r.y)+1e-9;
  return o[0]*o[1]<0&&o[2]*o[3]<0 || Math.abs(o[0])<1e-9&&between(a,c,b) || Math.abs(o[1])<1e-9&&between(a,d,b) || Math.abs(o[2])<1e-9&&between(c,a,d) || Math.abs(o[3])<1e-9&&between(c,b,d);
}
export function validPolygon(points){
  if(!Array.isArray(points)||points.length<3||points.length>40||!points.every(point)||Math.abs(signedArea(points))<.00001)return false;
  for(let i=0;i<points.length;i++){
    const b=points[(i+1)%points.length];if(Math.hypot(points[i].x-b.x,points[i].y-b.y)<.0001)return false;
    for(let j=i+1;j<points.length;j++){if(j===i+1||i===0&&j===points.length-1)continue;if(intersects(points[i],b,points[j],points[(j+1)%points.length]))return false;}
  }return true;
}
export function validatePlan(input){
  if(!input||input.version!==1)throw Error('Неизвестный формат плана. Нужна версия 1.');
  if(!Array.isArray(input.rooms)||input.rooms.length>30||!Array.isArray(input.walls)||input.walls.length>200||!Array.isArray(input.openings)||input.openings.length>100)throw Error('Слишком много объектов или повреждённый план.');
  const ids=new Set();const id=v=>{if(!text(v,80)||!v||ids.has(v))throw Error('У объектов должны быть разные идентификаторы.');ids.add(v);return v;};
  const rooms=input.rooms.map(r=>{
    if(!text(r.name,70)||!r.name.trim()||!Object.hasOwn(roomTypes,r.type)||!validPolygon(r.points)||!(r.areaM2===null||number(r.areaM2,.1,2000)))throw Error('Проверьте названия, площади и контуры помещений. Контуры не должны пересекать сами себя.');
    return {id:id(r.id),name:r.name.trim(),type:r.type,points:r.points.map(p=>({x:p.x,y:p.y})),areaM2:r.areaM2,reviewed:r.reviewed===true};
  });
  const line=(v)=>{if(!point(v.a)||!point(v.b)||Math.hypot(v.a.x-v.b.x,v.a.y-v.b.y)<.0001)throw Error('Стена или проём должны иметь две разные точки на плане.');return {id:id(v.id),a:{x:v.a.x,y:v.a.y},b:{x:v.b.x,y:v.b.y}};};
  const walls=input.walls.map(line),openings=input.openings.map(v=>{if(!['door','window'].includes(v.kind))throw Error('Неизвестный тип проёма.');return {...line(v),kind:v.kind};});
  if(!Array.isArray(input.warnings)||input.warnings.length>30||!input.warnings.every(v=>text(v,500)))throw Error('Некорректные замечания к плану.');
  let scale=null;if(input.scale){const s=input.scale;if(!point(s.a)||!point(s.b)||!number(s.meters,.05,100)||Math.hypot(s.a.x-s.b.x,s.a.y-s.b.y)<.005)throw Error('Проверьте отрезок масштаба и его длину.');scale={a:{...s.a},b:{...s.b},meters:s.meters};}
  return {version:1,rooms,walls,openings,warnings:[...input.warnings],scale,source:['ai','example','trace'].includes(input.source)?input.source:'manual',approximate:!scale||input.approximate!==false,confirmedAt:typeof input.confirmedAt==='string'?input.confirmedAt:null};
}
export function areaM2(room,scale,width,height){
  if(!scale)return null;
  const px=Math.hypot((scale.b.x-scale.a.x)*width,(scale.b.y-scale.a.y)*height),factor=scale.meters/px;
  return Math.abs(signedArea(room.points))*width*height*factor*factor;
}
export function reviewIssues(plan,width,height){
  const issues=[];
  if(!plan.rooms.length)issues.push('Добавьте хотя бы одно помещение.');
  if(plan.rooms.some(r=>!r.reviewed))issues.push('Проверьте каждое помещение и отметьте его в списке.');
  if(!plan.scale)issues.push('Масштаб не задан: реальные размеры неизвестны.');
  if(!plan.walls.length)issues.push('Стены ещё не размечены.');
  if(!plan.openings.some(o=>o.kind==='door'))issues.push('Двери ещё не размечены.');
  for(const r of plan.rooms){const a=areaM2(r,plan.scale,width,height);if(a&&r.areaM2&&Math.abs(a-r.areaM2)/r.areaM2>.15)issues.push(`${r.name}: площадь по контуру отличается от указанной больше чем на 15%. Проверьте масштаб и границы.`);}
  return issues;
}
export const analysisSchema = {
  type:'object',additionalProperties:false,required:['rooms','walls','openings','warnings'],properties:{
    rooms:{type:'array',items:{$ref:'#/$defs/room'}},walls:{type:'array',items:{$ref:'#/$defs/line'}},
    openings:{type:'array',items:{type:'object',additionalProperties:false,required:['id','kind','a','b'],properties:{id:{type:'string'},kind:{type:'string',enum:['door','window']},a:{$ref:'#/$defs/point'},b:{$ref:'#/$defs/point'}}}},
    warnings:{type:'array',items:{type:'string'}}
  },$defs:{
    point:{type:'object',additionalProperties:false,required:['x','y'],properties:{x:{type:'number'},y:{type:'number'}}},
    line:{type:'object',additionalProperties:false,required:['id','a','b'],properties:{id:{type:'string'},a:{$ref:'#/$defs/point'},b:{$ref:'#/$defs/point'}}},
    room:{type:'object',additionalProperties:false,required:['id','name','type','points','areaM2'],properties:{id:{type:'string'},name:{type:'string'},type:{type:'string',enum:Object.keys(roomTypes)},points:{type:'array',items:{$ref:'#/$defs/point'}},areaM2:{type:['number','null']}}}
  }
};
