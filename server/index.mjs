import {designSettings,designStatus,searchInspiration,createConcept,createRoomImage} from './design-api.mjs';
import {labelRegions,validateRegions} from './plan-labels.mjs';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {ApiError,settings,available,authorize,validateImage,analyze,createLimiter} from './plan-api.mjs';

export function createApp({env=process.env,fetchImpl=fetch,root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)))}={}){
  const s=settings(env),limiter=createLimiter(s),ds=designSettings(env,s),designLimiter=createLimiter({dailyLimit:Number(env.DESIGN_DAILY_LIMIT)||10,concurrent:1});
  const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
  return createServer(async(req,res)=>{
    const url=new URL(req.url,'http://local');
    if(url.pathname==='/api/plan/status'&&req.method==='GET')return json(res,200,{enabled:available(s),requiresCode:!!s.code});
    if(url.pathname==='/api/plan/analyze'){
      if(req.method!=='POST')return json(res,405,{error:'Используйте POST.'});
      let release;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),110000);
      res.on('close',()=>{if(!res.writableEnded)controller.abort();});
      try{
        const origin=req.headers.origin;
        if(origin&&new URL(origin).host!==req.headers.host)throw new ApiError(403,'Откройте анализатор на адресе сайта.');
        authorize(req.headers['x-plan-access-code'],s);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ApiError(415,'Нужен запрос JSON.');
        if(Number(req.headers['content-length'])>7200000)throw new ApiError(413,'Изображение слишком большое.');
        const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>7200000)throw new ApiError(413,'Изображение слишком большое.');chunks.push(chunk);}
        let body;try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{throw new ApiError(400,'Не удалось прочитать запрос.');}
        const image=validateImage(body);let coordinateReference;if(body.coordinateReference!==undefined){if(typeof body.coordinateReference!=='string'||body.coordinateReference.length>1400000)throw new ApiError(413,'Координатная подложка слишком большая.');coordinateReference=validateImage({image:body.coordinateReference});}const regions=body.regions===undefined?null:validateRegions(body.regions);release=limiter.take();
        json(res,200,regions?await labelRegions(image,coordinateReference,regions,s,{fetchImpl,signal:controller.signal}):await analyze(image,s,{fetchImpl,signal:controller.signal,coordinateReference}));
      }catch(e){if(!res.destroyed)json(res,e.status||500,{error:e instanceof ApiError?e.message:'Не удалось обработать план. Попробуйте ещё раз.'});}
      finally{clearTimeout(timer);release?.();}return;
    }
    if(url.pathname==='/api/design/status'&&req.method==='GET')return json(res,200,designStatus(ds));
    if(['/api/design/inspiration','/api/design/concept','/api/design/image'].includes(url.pathname)){
      if(req.method!=='POST')return json(res,405,{error:'Используйте POST.'});
      let release;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),url.pathname.endsWith('/image')?240000:110000);
      res.on('close',()=>{if(!res.writableEnded)controller.abort();});
      try{
        const origin=req.headers.origin;if(origin&&new URL(origin).host!==req.headers.host)throw new ApiError(403,'Откройте проект на адресе сайта.');
        authorize(req.headers['x-plan-access-code'],ds);
        if(!req.headers['content-type']?.startsWith('application/json'))throw new ApiError(415,'Нужен запрос JSON.');
        const chunks=[];let size=0;if(Number(req.headers['content-length'])>12000000)throw new ApiError(413,'Слишком много изображений. Уменьшите референсы.');
        for await(const chunk of req){size+=chunk.length;if(size>12000000)throw new ApiError(413,'Слишком много изображений. Уменьшите референсы.');chunks.push(chunk);}
        let body;try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{throw new ApiError(400,'Не удалось прочитать проект.');}
        release=designLimiter.take();const options={fetchImpl,signal:controller.signal};
        json(res,200,await (url.pathname.endsWith('/inspiration')?searchInspiration:url.pathname.endsWith('/concept')?createConcept:createRoomImage)(body,ds,options));
      }catch(e){if(!res.destroyed)json(res,e.status||500,{error:e instanceof ApiError?e.message:'Не удалось создать дизайн. Проект сохранён в браузере.'});}
      finally{clearTimeout(timer);release?.();}return;
    }
    if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Маршрут не найден.'});
    if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Метод недоступен.'});
    try{
      const decoded=decodeURIComponent(url.pathname),path=resolve(root,'.'+decoded+(decoded.endsWith('/')?'index.html':''));
      if(!path.startsWith(root+sep)||decoded.split('/').some(p=>p.startsWith('.')))throw Error('path');
      const info=await stat(path);if(!info.isFile())throw Error('file');
      const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.gz':'application/gzip'};
      res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Cache-Control':'no-cache','Content-Length':info.size});
      res.end(req.method==='HEAD'?undefined:await readFile(path));
    }catch{json(res,404,{error:'Страница не найдена.'});}
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  createApp().listen(Number(process.env.PORT)||8787,process.env.HOST||'127.0.0.1',()=>console.log(`Обита: http://${process.env.HOST||'127.0.0.1'}:${process.env.PORT||8787}/plan-review.html`));
}
