// A single local draft. No image is sent to the server by this store.
window.ObitaPlanStore={
  async db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('obita-plan-review',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onerror=()=>reject(Error('Браузер не разрешил сохранить план. Скачайте JSON перед выходом.'));r.onsuccess=()=>resolve(r.result);});},
  async get(){const db=await this.db();try{return await new Promise((resolve,reject)=>{const r=db.transaction('drafts').objectStore('drafts').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}},
  async put(value){const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(value,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
};
