import {traceRooms} from './plan-trace.mjs';
import {assessContours} from './plan-alignment.mjs';
import {emptyPlan,validatePlan,validPolygon,areaM2,reviewIssues,roomTypes} from './plan-core.mjs';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors=['#839279','#869dab','#b58c82','#b7a277','#9893aa','#83aaa0'];
let sourceRaster=null,alignment={available:false,rooms:[]},showContours=true,replacingRoom='';
const suspect=id=>alignment.rooms.some(r=>r.id===id&&r.suspect);
let plan=emptyPlan(),image=null,imageURL='',width=1000,height=750,name='',selected='',tool='select',pending=[],history=[],zoom=1,showSource=true,busy=false,controller=null,api={enabled:false},drag=null,saveQueue=Promise.resolve(),noticeTimer;
const uid=()=>crypto.randomUUID();
const active=()=>plan.rooms.find(r=>r.id===selected)||plan.walls.find(r=>r.id===selected)||plan.openings.find(r=>r.id===selected);
const coords=p=>`${(p.x*width).toFixed(2)},${(p.y*height).toFixed(2)}`;
const hasDraft=()=>!!image||plan.rooms.length>0;
function notice(text){$('#message').textContent=text;$('#message').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#message').hidden=true,7000);}
function snapshot(){return {plan:structuredClone(plan),features:$('#features-reviewed').checked,approximate:$('#allow-approximate').checked};}
function remember(){history.push(snapshot());if(history.length>40)history.shift();}
function invalidate(){plan.confirmedAt=null;$('#features-reviewed').checked=false;$('#confirmed').hidden=true;}
function persist(){const data={plan:structuredClone(plan),image,width,height,name,features:$('#features-reviewed').checked,approximate:$('#allow-approximate').checked};saveQueue=saveQueue.catch(()=>{}).then(()=>window.ObitaPlanStore.put(data));saveQueue.then(()=>$('#save-state').textContent='Черновик сохранён в этом браузере').catch(()=>{$('#save-state').textContent='Не удалось сохранить. Скачайте план.';});return saveQueue;}
function changed({invalidateReview=true}={}){if(invalidateReview)invalidate();persist();render();}
function formatArea(r){const a=r.areaM2??areaM2(r,plan.scale,width,height);return a===null?'Площадь не указана':`${a.toFixed(2)} м²${r.areaM2===null?' · по масштабу':''}`;}
function paint(){
  alignment=sourceRaster?assessContours(plan.rooms,sourceRaster):{available:false,rooms:[]};
  const flagged=plan.rooms.filter(r=>suspect(r.id));
  $('#alignment-notice').hidden=!plan.rooms.length;$('#alignment-notice').textContent=flagged.length?'Нужно сверить контуры: '+flagged.map(r=>r.name).join(', ')+'. На границах есть разрывы или слабые линии, в том числе дверные и оконные проёмы. Сверьте пунктир с исходником.':!alignment.available?'Автоматически сопоставить контуры с линиями этого изображения не удалось. Сверьте все границы с исходником.':'Явных расхождений с линиями изображения не найдено. Это не подтверждение точности: проверьте названия комнат, проёмы и каждый угол.';
  $('#alignment-notice').classList.toggle('suspect',flagged.length>0);
  $('#plan-canvas').setAttribute('viewBox',`0 0 ${width} ${height}`);
  $('#empty-state').hidden=!!image;
  const viewport=$('#canvas-scroll'),padding=parseFloat(getComputedStyle($('#canvas-wrap')).paddingLeft)*2;
  const fit=Math.max(100,Math.min(viewport.clientWidth-padding,(viewport.clientHeight-padding)*width/height));
  $('#plan-canvas').style.width=fit*zoom+'px';$('#canvas-wrap').style.width=Math.max(viewport.clientWidth,fit*zoom+padding)+'px';$('#zoom-value').value=Math.round(zoom*100)+'%';
  const sw=width/350,fs=width/55;
  let html=image&&showSource?`<image href="${esc(imageURL)}" width="${width}" height="${height}" opacity=".78"/>`:'';
  if(!showContours){$('#plan-art').innerHTML=html;return;}
  html+=plan.rooms.map((r,i)=>{const p=r.points.reduce((a,p)=>({x:a.x+p.x/r.points.length,y:a.y+p.y/r.points.length}),{x:0,y:0});return `<g><polygon class="plan-room" data-id="${esc(r.id)}" points="${r.points.map(coords).join(' ')}" fill="${colors[i%colors.length]}" fill-opacity="${r.id===selected?.35:.17}" stroke="${suspect(r.id)?'#b13939':r.id===selected?'#673039':colors[i%colors.length]}" stroke-dasharray="${suspect(r.id)?sw*3:0}" stroke-width="${sw}" tabindex="0" role="button" aria-label="Выбрать ${esc(r.name)}"/><text x="${p.x*width}" y="${p.y*height}" text-anchor="middle" font-family="sans-serif" font-size="${fs}" fill="#26373f" stroke="#fff" stroke-width="${sw}" paint-order="stroke" pointer-events="none">${esc(r.name)}</text></g>`;}).join('');
  for(const line of [...plan.walls,...plan.openings])html+=`<line class="plan-line" data-id="${esc(line.id)}" x1="${line.a.x*width}" y1="${line.a.y*height}" x2="${line.b.x*width}" y2="${line.b.y*height}" stroke="${line.id===selected?'#673039':line.kind==='door'?'#a15b3e':line.kind==='window'?'#408494':'#283b45'}" stroke-width="${line.kind?sw*2.6:sw*1.6}" stroke-linecap="round" tabindex="0" role="button" aria-label="Выбрать ${line.kind==='door'?'дверь':line.kind==='window'?'окно':'стену'}"/>`;
  if(plan.scale){const s=plan.scale;html+=`<line x1="${s.a.x*width}" y1="${s.a.y*height}" x2="${s.b.x*width}" y2="${s.b.y*height}" stroke="#673039" stroke-width="${sw}" stroke-dasharray="${sw*2}"/><text x="${(s.a.x+s.b.x)/2*width}" y="${(s.a.y+s.b.y)/2*height-sw*3}" fill="#673039" font-size="${fs}" stroke="white" stroke-width="${sw}" paint-order="stroke">${s.meters} м</text>`;}
  const object=active(),points=object?.points||object&&[object.a,object.b]||[];
  if(tool==='select')html+=points.map((p,i)=>`<circle class="vertex" data-vertex="${i}" cx="${p.x*width}" cy="${p.y*height}" r="${sw*2.4}" fill="white" stroke="#673039" stroke-width="${sw*.7}" tabindex="0" role="button" aria-label="Точка ${i+1}: двигайте стрелками"/>`).join('');
  if(pending.length)html+=`<polyline points="${pending.map(coords).join(' ')}" fill="none" stroke="#673039" stroke-width="${sw}" stroke-dasharray="${sw*2}"/>`+pending.map(p=>`<circle cx="${p.x*width}" cy="${p.y*height}" r="${sw*2}" fill="#673039"/>`).join('');
  $('#plan-art').innerHTML=html;
}
function inspector(){const obj=active(),isRoom=!!obj?.points;$('#inspector').hidden=!obj;if(!obj)return;
  $('#inspector').innerHTML=isRoom?`<h2>Проверка помещения</h2><label>Название<input id="room-name" required maxlength="70" value="${esc(obj.name)}"></label><label>Назначение<select id="room-type">${Object.entries(roomTypes).map(([k,v])=>`<option value="${k}" ${obj.type===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Площадь с плана, м²<input id="room-area" type="number" min="0.1" max="2000" step="0.01" placeholder="Не читается / не знаю" value="${obj.areaM2??''}"></label><p class="hint">${plan.scale?'По контуру: '+areaM2(obj,plan.scale,width,height).toFixed(2)+' м².':'Для расчёта площади задайте масштаб.'} Чтобы исправить форму, двигайте точки на плане. С клавиатуры — стрелки, Shift для точной правки.</p><label class="check"><input id="room-reviewed" type="checkbox" ${obj.reviewed?'checked':''}>Название и границы верны</label><button id="retrace-room" class="quiet">Перерисовать контур</button><button id="delete-object" class="quiet danger">Удалить помещение</button>`:`<h2>${obj.kind==='door'?'Дверь':obj.kind==='window'?'Окно':'Стена'}</h2><p class="hint">Двигайте концы отрезка на плане. Дверь и окно отмечаются вдоль проёма.</p><button id="delete-object" class="quiet danger">Удалить объект</button>`;
  for(const [id,key] of [['room-name','name'],['room-type','type'],['room-area','areaM2'],['room-reviewed','reviewed']]){
    const field=$('#'+id);if(!field)continue;
    const textField=['name','areaM2'].includes(key);
    field.addEventListener(textField?'input':'change',e=>{
      const current=active();if(!current)return;
      const value=key==='reviewed'?e.target.checked:key==='areaM2'?(e.target.value===''?null:Number(e.target.value)):e.target.value;
      if(key==='name'&&!String(value).trim()||key==='areaM2'&&value!==null&&(!Number.isFinite(value)||value<.1||value>2000)){e.target.setCustomValidity('Укажите корректное значение.');current.reviewed=false;$('#room-reviewed').checked=false;invalidate();persist();summary();return;}
      e.target.setCustomValidity('');remember();current[key]=value;if(key!=='reviewed')current.reviewed=false;
      invalidate();persist();
      if(textField){paint();summary();$('#room-reviewed').checked=false;const row=$('#room-list').querySelector(`[data-room="${CSS.escape(current.id)}"]`);if(row){row.querySelector('span:nth-child(2)').innerHTML=esc(current.name)+`<small>${formatArea(current)}</small>`;row.querySelector('.review-check').textContent='○';row.querySelector('.review-check').setAttribute('aria-label','Нужно проверить');}}
      else render();
    });
  }
  if($('#retrace-room'))$('#retrace-room').onclick=()=>{const id=selected;setTool('room');replacingRoom=id;$('#tool-help').textContent='Обведите эту комнату по исходнику. Старый контур заменится только после замыкания нового.';};
  $('#delete-object').onclick=()=>{remember();for(const list of ['rooms','walls','openings'])plan[list]=plan[list].filter(o=>o.id!==selected);selected='';changed();};
}
function readableWarning(v){return String(v).replace(/region-\d+/g,id=>plan.rooms.find(r=>r.id===id)?.name||'Помещение').replace(/areaM2=null/g,'общая площадь не заполнена').replace(/для areaM2 использована/g,'использована').replace(/areaM2/g,'площадь');}
function summary(){
  const issues=reviewIssues(plan,width,height),needsApproximate=!plan.scale||!plan.walls.length||!plan.openings.some(o=>o.kind==='door');
  $('#issues').innerHTML=issues.length?`<ul>${issues.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'<p class="hint">Масштаб задан, помещения отмечены. Проверьте проёмы и замечания ниже.</p>';
  $('#ai-warnings').innerHTML=plan.warnings.length?`<details open><summary>Замечания к исходному плану (${plan.warnings.length})</summary><ul>${plan.warnings.map(v=>`<li>${esc(readableWarning(v))}</li>`).join('')}</ul></details>`:'';
  $('#approximate-wrap').hidden=!needsApproximate;
  const invalidField=!!$('#inspector').querySelector(':invalid');if($('#room-reviewed'))$('#room-reviewed').disabled=busy||invalidField;
  $('#confirm').disabled=busy||invalidField||!plan.rooms.length||plan.rooms.some(r=>!r.reviewed)||!$('#features-reviewed').checked||needsApproximate&&!$('#allow-approximate').checked;
  $('#confirm-help').textContent=invalidField?'Исправьте название или площадь выбранной комнаты.':!plan.rooms.length?'Добавьте комнаты на план.':plan.rooms.some(r=>!r.reviewed)?'Выберите каждую комнату и отметьте, что её границы верны.':!$('#features-reviewed').checked?'Подтвердите проверку стен, дверей и окон.':needsApproximate?'Можно принять как приблизительный эскиз.':'План готов к подтверждению.';
  $('#confirmed').hidden=!plan.confirmedAt;
}
function render(){
  paint();
  $('#room-count').textContent=plan.rooms.length;$('#file-title').textContent=name||'Загрузить изображение';
  $('#source-label').textContent=plan.source==='ai'?'Черновик ИИ — проверьте все границы':plan.source==='example'?'Учебный пример · не результат анализа вашего файла':plan.source==='trace'?'Контуры по изображению · подписи ещё не прочитаны':'Ваша ручная разметка';
  $('#room-list').innerHTML=plan.rooms.length?plan.rooms.map((r,i)=>`<button class="room-row ${r.id===selected?'selected':''}" data-room="${esc(r.id)}"><span class="room-dot" style="background:${colors[i%colors.length]}"></span><span>${esc(r.name)}<small>${formatArea(r)}${suspect(r.id)?' · Сверьте контур':''}</small></span><span class="review-check" aria-label="${r.reviewed?'Проверено':'Нужно проверить'}">${r.reviewed?'✓':'○'}</span></button>`).join(''):'<p class="hint">Добавьте контур комнаты или запустите распознавание.</p>';
  $('#room-list').querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{if(busy)return;selected=b.dataset.room;setTool('select');});
  $('#undo').disabled=!history.length||busy;$('#export-plan').disabled=!image||busy;
  $('#trace-rooms').disabled=!image||busy;$('#analyze').disabled=!image||!api.enabled||busy||!$('#analysis-consent').checked;
  $('#cancel-analysis').hidden=!busy;$('#plan-file').disabled=busy;$('#example').disabled=busy;$('#import-plan').disabled=busy;$('#add-room').disabled=!image||busy;
  document.querySelectorAll('[data-tool]').forEach(b=>{b.disabled=!image||busy;b.classList.toggle('active',b.dataset.tool===tool);b.setAttribute('aria-pressed',String(b.dataset.tool===tool));});
  $('#finish-room').hidden=tool!=='room'||pending.length<3;$('#cancel-drawing').hidden=!pending.length;
  document.body.classList.toggle('drawing',tool!=='select');
  inspector();summary();
  $('#inspector').querySelectorAll('input,select,button').forEach(el=>el.disabled=busy);summary();
}
const hints={select:'Выберите объект. Перетаскивайте его точки; стрелки тоже работают.',room:'Поставьте точки по внутренним углам комнаты, затем нажмите «Замкнуть контур».',wall:'Две точки вдоль стены. Длинную стену можно разделить на отрезки.',door:'Две точки по краям дверного проёма, вдоль стены.',window:'Две точки по краям окна, вдоль стены.',scale:'Отметьте два конца известного расстояния, затем введите его длину.'};
function setTool(value){if(busy)return;tool=value;pending=[];replacingRoom='';if(value!=='select'){showContours=true;$('#toggle-contours').textContent='Только исходник';}$('#tool-help').textContent=hints[tool];render();}
function resetImage(blob,w,h,fileName,raster){sourceRaster=raster||null;showContours=true;replacingRoom='';$('#toggle-contours').textContent='Только исходник';if(imageURL)URL.revokeObjectURL(imageURL);image=blob;imageURL=URL.createObjectURL(blob);width=w;height=h;name=fileName;selected='';history=[];pending=[];zoom=1;plan=emptyPlan();tool='select';$('#features-reviewed').checked=false;$('#allow-approximate').checked=false;$('#analysis-consent').checked=false;}
async function prepare(blob){
  if(blob.size>15*1024*1024)throw Error('Файл больше 15 МБ. Сохраните уменьшенную копию.');
  if(!['image/jpeg','image/png','image/webp'].includes(blob.type))throw Error('Для разметки нужен JPG, PNG или WebP. Сохраните страницу PDF как изображение.');
  const bitmap=await createImageBitmap(blob);try{if(bitmap.width*bitmap.height>40000000)throw Error('Изображение слишком большое. Уменьшите его до 40 мегапикселей.');
  const factor=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*factor);canvas.height=Math.round(bitmap.height*factor);const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  let clean=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(clean?.size>4*1024*1024)clean=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));if(!clean||clean.size>4*1024*1024)throw Error('План слишком сложный. Обрежьте поля и загрузите снова.');const preview=document.createElement('canvas'),ratio=Math.min(1,1000/Math.max(canvas.width,canvas.height));preview.width=Math.round(canvas.width*ratio);preview.height=Math.round(canvas.height*ratio);const previewCtx=preview.getContext('2d');previewCtx.drawImage(canvas,0,0,preview.width,preview.height);return {blob:clean,w:canvas.width,h:canvas.height,raster:previewCtx.getImageData(0,0,preview.width,preview.height)};}finally{bitmap.close();}
}
async function loadFile(file){if(!file||busy)return;if(hasDraft()&&!confirm('Заменить текущий план? Скачайте JSON, если хотите сохранить предыдущий вариант.'))return;try{const p=await prepare(file);resetImage(p.blob,p.w,p.h,file.name,p.raster);await persist();render();notice('План загружен. Можно распознать или разметить комнаты.');}catch(e){notice(e.message);}finally{$('#plan-file').value='';}}
$('#plan-file').onchange=e=>loadFile(e.target.files[0]);
for(const event of ['dragenter','dragover'])$('#upload-zone').addEventListener(event,e=>{e.preventDefault();$('#upload-zone').classList.add('drag');});
$('#upload-zone').ondragleave=()=>$('#upload-zone').classList.remove('drag');
$('#upload-zone').ondrop=e=>{e.preventDefault();$('#upload-zone').classList.remove('drag');if(e.dataTransfer.files.length!==1)return notice('Выберите одно изображение плана.');loadFile(e.dataTransfer.files[0]);};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));$('#add-room').onclick=()=>setTool('room');$('#cancel-drawing').onclick=()=>setTool(tool);
$('#finish-room').onclick=()=>{if(!validPolygon(pending))return notice('Контур пересекает себя или слишком мал. Отмените его и поставьте точки по порядку.');if(replacingRoom){const room=plan.rooms.find(r=>r.id===replacingRoom);if(room){remember();room.points=structuredClone(pending);room.reviewed=false;selected=room.id;pending=[];tool='select';replacingRoom='';$('#tool-help').textContent=hints.select;changed();return;}}remember();const r={id:uid(),name:'Комната '+(plan.rooms.length+1),type:'other',points:structuredClone(pending),areaM2:null,reviewed:false};if(plan.rooms.length>=30)return notice('Можно добавить до 30 помещений.');plan.rooms.push(r);selected=r.id;pending=[];tool='select';changed();};
function eventPoint(e){const svg=$('#plan-canvas'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return {x:Math.max(0,Math.min(1,p.x/width)),y:Math.max(0,Math.min(1,p.y/height))};}
const svg=$('#plan-canvas');
svg.addEventListener('pointerdown',e=>{if(!image||busy||e.button!==0)return;const vertex=e.target.closest('[data-vertex]');if(tool==='select'&&vertex){e.preventDefault();remember();drag={index:Number(vertex.dataset.vertex),before:structuredClone(plan)};svg.setPointerCapture(e.pointerId);return;}
  if(tool==='select'){selected=e.target.closest('[data-id]')?.dataset.id||'';render();return;}
  pending.push(eventPoint(e));
  if(tool==='room'){if(pending.length>40){pending.pop();notice('В контуре может быть до 40 точек.');}render();return;}
  if(pending.length===2){if(Math.hypot(pending[0].x-pending[1].x,pending[0].y-pending[1].y)<.005){pending.pop();notice('Точки слишком близко. Выберите более длинный отрезок.');return;}
    if(tool==='scale'){$('#scale-dialog').showModal();$('#scale-meters').value='';$('#scale-meters').focus();}
    else{const list=tool==='wall'?plan.walls:plan.openings;if(list.length>=(tool==='wall'?200:100)){pending=[];notice('Достигнут предел объектов.');return;}remember();const obj={id:uid(),a:pending[0],b:pending[1]};if(tool!=='wall')obj.kind=tool;list.push(obj);pending=[];changed();}
  }paint();
});
function moveVertex(index,p){const obj=active();if(!obj)return;if(obj.points){obj.points[index]=p;obj.reviewed=false;}else obj[index===0?'a':'b']=p;}
svg.addEventListener('pointermove',e=>{if(!drag)return;moveVertex(drag.index,eventPoint(e));paint();});
svg.addEventListener('pointerup',()=>{if(!drag)return;try{validatePlan(plan);}catch(err){plan=drag.before;history.pop();notice(err.message);}drag=null;changed();});
svg.addEventListener('pointercancel',()=>{if(drag){plan=drag.before;history.pop();drag=null;render();}});
svg.addEventListener('keydown',e=>{if(busy)return;const v=e.target.closest('[data-vertex]');if(v&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();remember();const i=Number(v.dataset.vertex),obj=active(),p=structuredClone(obj.points?obj.points[i]:obj[i===0?'a':'b']),d=e.shiftKey?.0005:.003;p.x=Math.max(0,Math.min(1,p.x+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0)));p.y=Math.max(0,Math.min(1,p.y+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)));moveVertex(i,p);try{validatePlan(plan);}catch(err){plan=history.pop().plan;notice(err.message);}changed();svg.querySelector(`[data-vertex="${i}"]`)?.focus();}else if(['Enter',' '].includes(e.key)&&e.target.dataset.id){e.preventDefault();selected=e.target.dataset.id;render();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#scale-dialog').open&&!busy){pending=[];setTool('select');}});
$('#scale-form').onsubmit=e=>{e.preventDefault();const meters=Number($('#scale-meters').value);if(!(meters>=.05&&meters<=100)||pending.length!==2)return;remember();plan.scale={a:pending[0],b:pending[1],meters};pending=[];tool='select';$('#scale-dialog').close();changed();};
$('#cancel-scale').onclick=()=>$('#scale-dialog').close();$('#scale-dialog').addEventListener('close',()=>{pending=[];render();});
$('#undo').onclick=()=>{const prev=history.pop();if(!prev||busy)return;plan=prev.plan;selected='';pending=[];$('#features-reviewed').checked=prev.features;$('#allow-approximate').checked=prev.approximate;persist();render();};
$('#zoom-in').onclick=()=>{zoom=Math.min(3,zoom+.25);paint();};$('#zoom-out').onclick=()=>{zoom=Math.max(.5,zoom-.25);paint();};$('#fit').onclick=()=>{zoom=1;paint();$('#canvas-scroll').scrollTo(0,0);};
$('#toggle-contours').onclick=()=>{showContours=!showContours;if(!showContours){showSource=true;$('#toggle-source').textContent='Скрыть подложку';$('#toggle-source').setAttribute('aria-pressed','true');}$('#toggle-contours').textContent=showContours?'Только исходник':'Показать контуры';paint();};
$('#toggle-source').onclick=()=>{showSource=!showSource;$('#toggle-source').textContent=showSource?'Скрыть подложку':'Показать подложку';$('#toggle-source').setAttribute('aria-pressed',String(showSource));paint();};
for(const id of ['features-reviewed','allow-approximate'])$('#'+id).onchange=()=>{plan.confirmedAt=null;persist();summary();};
$('#analysis-consent').onchange=()=>render();
function tracedDraft(){
 if(!sourceRaster)throw Error('Сначала загрузите изображение плана.');
 const result=traceRooms(sourceRaster);
 if(!result.rooms.length)throw Error('Не удалось надёжно замкнуть стены на этом изображении. Автоматические границы не созданы. Можно обвести помещения вручную.');
 remember();plan={...emptyPlan(),source:'trace',warnings:result.warnings,rooms:result.rooms.map((r,i)=>({id:r.id,points:r.points,name:`Помещение ${i+1}`,type:'other',areaM2:null,reviewed:false}))};selected=plan.rooms[0].id;invalidate();persist();render();return result.rooms;
}
$('#trace-rooms').onclick=()=>{if(!image||busy)return;if(plan.rooms.length&&!confirm('Выделить границы заново? Текущую разметку можно будет вернуть кнопкой отмены.'))return;try{tracedDraft();notice('Контуры выделены по стенам. Проверьте их форму; ИИ может прочитать названия и площади.');}catch(e){notice(e.message);}};
async function coordinateReference(regions){
 const bitmap=await createImageBitmap(image);try{const canvas=document.createElement('canvas'),ratio=Math.min(1.6,1400/Math.max(bitmap.width,bitmap.height));canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [i,r] of regions.entries()){ctx.beginPath();r.points.forEach((p,j)=>ctx[j?'lineTo':'moveTo'](p.x*canvas.width,p.y*canvas.height));ctx.closePath();ctx.strokeStyle='#0477b5';ctx.lineWidth=2;ctx.stroke();const seed=r.seed||r.points[0],x=seed.x*canvas.width,y=seed.y*canvas.height;ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#003f65';ctx.fillText(String(i+1),x,y);}
 const reference=canvas.toDataURL('image/jpeg',.85);return reference.length<=1400000?reference:undefined;
 }finally{bitmap.close();}
}
const dataURL=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
$('#analyze').onclick=async()=>{
  if(!image||busy||!api.enabled||!$('#analysis-consent').checked)return;
  if(plan.rooms.length&&!confirm('Новый анализ заменит текущую разметку. Продолжить? Изменение можно отменить.'))return;
  busy=true;controller=new AbortController();let canceled=false;$('#cancel-analysis').onclick=()=>{canceled=true;controller.abort();};const timer=setTimeout(()=>controller.abort(),120000);render();$('#analysis-progress').textContent='Выделяем стены по изображению, затем читаем подписи. Обычно это занимает до двух минут.';
  try{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const regions=tracedDraft();const response=await fetch('api/plan/analyze',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','X-Plan-Access-Code':$('#access-code').value},body:JSON.stringify({image:await dataURL(image),coordinateReference:await coordinateReference(regions),regions:regions.map(r=>({id:r.id,points:r.points}))})});const result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось распознать план.');const next=validatePlan(result.plan);if(!next.rooms.length){plan.warnings=next.warnings;notice(next.warnings[0]||'На изображении не найдены комнаты. Попробуйте другой план.');}else{remember();plan=next;plan.source='ai';plan.confirmedAt=null;plan.rooms.forEach(r=>r.reviewed=false);selected=plan.rooms[0].id;invalidate();notice('Черновик готов. Проверьте каждую комнату и масштаб.');}persist();}
  catch(e){notice(e.name==='AbortError'?(canceled?'Ожидание отменено. Текущая разметка сохранена.':'Время ожидания истекло. Попробуйте ещё раз или разметьте план вручную.'):e.message);}
  finally{clearTimeout(timer);busy=false;controller=null;$('#analysis-progress').textContent='';render();}
};
$('#confirm').onclick=async()=>{
  if($('#confirm').disabled)return;try{plan=validatePlan(plan);plan.approximate=!plan.scale||!plan.walls.length||!plan.openings.some(o=>o.kind==='door');plan.confirmedAt=new Date().toISOString();await persist();render();$('#confirmed').scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){plan.confirmedAt=null;render();notice('Не удалось сохранить подтверждение. Скачайте план и проверьте доступ к хранилищу браузера.');}
};
$('#export-plan').onclick=async()=>{try{const payload={format:'obita-plan',version:1,name,width,height,plan:validatePlan(plan),image:await dataURL(image)};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='obita-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){notice(e.message);}};
$('#import-plan').onchange=async e=>{const file=e.target.files[0];try{if(!file)return;if(file.size>7*1024*1024)throw Error('JSON больше 7 МБ.');if(hasDraft()&&!confirm('Открыть сохранённый план вместо текущего?'))return;const data=JSON.parse(await file.text());if(data.format!=='obita-plan'||typeof data.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(data.image))throw Error('Выберите JSON, скачанный из редактора Обиты.');const next=validatePlan(data.plan),blob=await (await fetch(data.image)).blob(),p=await prepare(blob);resetImage(p.blob,p.w,p.h,String(data.name||'План из JSON').slice(0,200),p.raster);plan=next;plan.confirmedAt=null;plan.rooms.forEach(r=>r.reviewed=false);await persist();render();notice('План открыт. Подтвердите помещения перед продолжением.');}catch(err){notice(err.message);}finally{e.target.value='';}};
$('#example').onclick=async()=>{
  if(hasDraft()&&!confirm('Открыть учебный пример вместо текущего плана?'))return;
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=750;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,750);ctx.strokeStyle='#353a3c';ctx.lineWidth=8;ctx.strokeRect(90,60,820,442.5);ctx.beginPath();ctx.moveTo(570,60);ctx.lineTo(570,502.5);ctx.moveTo(570,255);ctx.lineTo(910,255);ctx.moveTo(90,375);ctx.lineTo(570,375);ctx.stroke();ctx.font='20px sans-serif';ctx.fillStyle='#555';ctx.fillText('Жилая комната',225,250);ctx.fillText('Кухня',690,195);ctx.fillText('Прихожая',245,470);ctx.fillText('Ванная',690,410);ctx.font='16px sans-serif';ctx.fillText('5,00 м',280,40);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));resetImage(blob,1000,750,'Учебный план',ctx.getImageData(0,0,1000,750));plan.source='example';
  const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  plan.rooms=[['Гостиная','living',rect(.095,.085,.47,.41)],['Кухня','kitchen',rect(.575,.085,.33,.25)],['Прихожая','hall',rect(.095,.505,.47,.16)],['Ванная','bath',rect(.575,.345,.33,.32)]].map(([name,type,points])=>({id:uid(),name,type,points,areaM2:null,reviewed:false}));
  plan.walls=[[[.09,.08],[.91,.08]],[[.91,.08],[.91,.67]],[[.91,.67],[.09,.67]],[[.09,.67],[.09,.08]],[[.57,.08],[.57,.67]],[[.09,.5],[.57,.5]],[[.57,.34],[.91,.34]]].map(([a,b])=>({id:uid(),a:{x:a[0],y:a[1]},b:{x:b[0],y:b[1]}}));
  plan.openings=[['door',.25,.5,.34,.5],['door',.57,.21,.57,.29],['door',.57,.56,.57,.64],['door',.09,.53,.09,.63],['window',.25,.08,.43,.08],['window',.69,.08,.83,.08]].map(([kind,x,y,xx,yy])=>({id:uid(),kind,a:{x,y},b:{x:xx,y:yy}}));
  plan.warnings=['Учебная схема для знакомства с редактором. Это не анализ вашего файла.'];selected=plan.rooms[0].id;await persist();render();notice('Учебный пример. Попробуйте поправить комнату и задать масштаб.');
};
async function boot(){
  try{const draft=await window.ObitaPlanStore.get();if(draft?.image){const p=await prepare(draft.image);resetImage(p.blob,p.w,p.h,draft.name,p.raster);if(draft.plan){plan=validatePlan(draft.plan);$('#features-reviewed').checked=draft.features===true;$('#allow-approximate').checked=draft.approximate===true;}selected=plan.rooms[0]?.id||'';}}catch(e){notice(e.message);}
  render();
  try{const r=await fetch('api/plan/status',{signal:AbortSignal.timeout(6000)});if(r.ok){const body=await r.json();api={enabled:body.enabled===true,requiresCode:body.requiresCode===true};}}catch{}
  $('#api-status').textContent=api.enabled?'ИИ доступен':'Ручной режим';$('#api-help').textContent=api.enabled?'Границы определяются по линиям плана; ИИ читает подписи и площади. Открытые зоны могут иметь общий контур.':'Автоанализ ещё не подключён. Добавляйте комнаты и проёмы инструментами справа — ручная разметка уже работает.';
  $('#consent-wrap').hidden=!api.enabled;$('#access-wrap').hidden=!api.requiresCode;render();
}
new ResizeObserver(()=>paint()).observe($('#canvas-scroll'));
await boot();
