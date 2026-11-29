// RxGuard daily reports. Deploy only in the owner's own Google account.
// No patient records, profile fields, IP addresses, or full prescriptions are stored.
const TZ='Asia/Kuwait', MAX_DAILY=10000;
const TYPES=['Missing interaction','Incorrect warning','Medication not found','Incorrect dosage calculation','Technical issue','Suggestion'];
function setup_(){
 const p=PropertiesService.getScriptProperties();
 if(!p.getProperty('SHEET_ID')) {
   const s=SpreadsheetApp.create('RxGuard — private daily reports');
   s.setSpreadsheetTimeZone(TZ);
   const e=s.getSheets()[0];e.setName('Checks');e.appendRow(['Day','Check ID','Alert','Unresolved','Unknown names (JSON)']);
   s.insertSheet('Feedback').appendRow(['Day','Category','Description']);
   p.setProperty('SHEET_ID',s.getId());
 }
 const email=Session.getEffectiveUser().getEmail();
 if(!p.getProperty('RECIPIENT')&&!email)throw new Error('Set RECIPIENT in Script Properties to your own email.');
 if(!p.getProperty('RECIPIENT'))p.setProperty('RECIPIENT',email);
 ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='sendDailyReport_').forEach(t=>ScriptApp.deleteTrigger(t));
 ScriptApp.newTrigger('sendDailyReport_').timeBased().everyDays(1).atHour(0).nearMinute(30).inTimezone(TZ).create();
}
function db_(){const id=PropertiesService.getScriptProperties().getProperty('SHEET_ID');if(!id)throw new Error('Not configured');return SpreadsheetApp.openById(id);}
function day_(d){return Utilities.formatDate(d||new Date(),TZ,'yyyy-MM-dd');}
function response_(ok){return ContentService.createTextOutput(JSON.stringify({ok})).setMimeType(ContentService.MimeType.JSON);}
function safeDrugName_(value){
 if(typeof value!=='string')return '';
 const s=value.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(s.length<2||s.length>60||! /^[\p{L}][\p{L}\p{M} .'-]*$/u.test(s)||/\b(?:patient|name|phone|mobile|civil|id|address|dob|mrn|hospital|email)\b|المريض|اسم المريض|المدني|هاتف|عنوان/i.test(s))return '';
 return s;
}
function validateCheck_(data){
 if(!data||data.type!=='check'||typeof data.id!=='string'||!/^[a-f0-9-]{36}$/i.test(data.id)||typeof data.alert!=='boolean'||typeof data.unresolved!=='boolean')return null;
 if(Object.keys(data).some(k=>!['type','id','alert','unresolved','unknownNames'].includes(k)))return null;
 const raw=Array.isArray(data.unknownNames)?data.unknownNames:[];
 return {id:data.id,alert:data.alert,unresolved:data.unresolved,unknownNames:data.unresolved?[...new Set(raw.slice(0,10).map(safeDrugName_).filter(Boolean))]:[]};
}
function doPost(e){
 let d;try{const body=e.postData.contents;if(body.length>2000)return response_(false);d=validateCheck_(JSON.parse(body));}catch(err){return response_(false);}
 if(!d)return response_(false);
 const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return response_(false);
 try{
   const cache=CacheService.getScriptCache(),key='check:'+d.id;
   if(cache.get(key))return response_(true);
   const p=PropertiesService.getScriptProperties(),day=day_(),countKey='n:'+day,n=Number(p.getProperty(countKey)||0);
   if(n>=MAX_DAILY)return response_(false);
   db_().getSheetByName('Checks').appendRow([day,d.id,d.alert?1:0,d.unresolved?1:0,JSON.stringify(d.unknownNames)]);
   p.setProperty(countKey,String(n+1));cache.put(key,'1',21600);return response_(true);
 }catch(err){return response_(false);}finally{lock.releaseLock();}
}
function validateFeedback_(x){
 if(!x||!TYPES.includes(x.category)||typeof x.description!=='string'||x.honeypot||x.consent!==true)return null;
 const s=x.description.trim();
 if(s.length<8||s.length>600||/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[\s()-]*){7,}|[٠-٩۰-۹]{7,}|\b(?:mrn|civil id|patient name|date of birth|passport)\b|الرقم المدني|اسم المريض/i.test(s))return null;
 return {category:x.category,description:s};
}
function submitFeedback(x){
 const d=validateFeedback_(x);if(!d)return {ok:false,message:'Use fictional examples only. Remove identifiers and keep text between 8 and 600 characters.'};
 const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return {ok:false,message:'Busy. Please try again.'};
 try{const p=PropertiesService.getScriptProperties(),key='f:'+day_(),n=Number(p.getProperty(key)||0);
 if(n>=500)return {ok:false,message:'Daily report capacity reached.'};
 db_().getSheetByName('Feedback').appendRow([day_(),d.category,"'"+d.description]);p.setProperty(key,String(n+1));return {ok:true,message:'Feedback received.'};
 }catch(err){return {ok:false,message:'Could not save feedback. Please try again.'};}finally{lock.releaseLock();}
}
function doGet(){
 const opts=TYPES.map(x=>'<option>'+x+'</option>').join('');
 return HtmlService.createHtmlOutput('<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;max-width:540px;margin:32px auto;padding:0 18px;color:#172b3b}label{display:block;margin:16px 0 6px}select,textarea,button{box-sizing:border-box;font:inherit;width:100%;padding:12px;border:1px solid #bac7cc;border-radius:8px}button{background:#136c70;color:white;margin-top:18px}small{color:#50636a}textarea{min-height:130px}</style></head><body><h1>RxGuard feedback</h1><p>Demonstration only. Do not enter real patient information or upload prescriptions.</p><form id="f"><label for="cat">Type of feedback</label><select id="cat">'+opts+'</select><label for="desc">Describe the issue (fictional examples only)</label><textarea id="desc" required minlength="8" maxlength="600"></textarea><div style="display:none"><input id="hp" tabindex="-1" autocomplete="off"></div><label><input id="consent" type="checkbox" required> I confirm there is no patient-identifying information.</label><button id="send">Submit feedback</button></form><p id="status" role="status" aria-live="polite"></p><script>const f=document.getElementById("f"),b=document.getElementById("send"),s=document.getElementById("status");f.onsubmit=e=>{e.preventDefault();b.disabled=true;s.textContent="Sending…";google.script.run.withSuccessHandler(r=>{s.textContent=r.message;b.disabled=false;if(r.ok)f.reset()}).withFailureHandler(()=>{s.textContent="Not saved. Please try again.";b.disabled=false}).submitFeedback({category:document.getElementById("cat").value,description:document.getElementById("desc").value,honeypot:document.getElementById("hp").value,consent:document.getElementById("consent").checked})};<\/script></body></html>').setTitle('RxGuard feedback');
}
function sendDailyReport_(){
 const p=PropertiesService.getScriptProperties(),email=p.getProperty('RECIPIENT');if(!email)throw new Error('Recipient missing');
 const day=day_(new Date(Date.now()-86400000));if(p.getProperty('LAST_REPORT')===day)return;
 const lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw new Error('Report lock busy');
 try{
 if(p.getProperty('LAST_REPORT')===day)return;
 const ss=db_(),checks=ss.getSheetByName('Checks').getDataRange().getValues().slice(1),feedback=ss.getSheetByName('Feedback').getDataRange().getDisplayValues().slice(1);
 const asDay=x=>x instanceof Date?day_(x):String(x);
 const today=checks.filter(r=>asDay(r[0])===day),notes=feedback.filter(r=>r[0]===day),unknown=new Map();
 today.forEach(r=>{let a=[];try{a=JSON.parse(r[4])}catch(e){};const once=new Set();for(const n of a){const key=String(n).toLowerCase();if(once.has(key))continue;once.add(key);const row=unknown.get(key)||{name:n,count:0};row.count++;unknown.set(key,row);}});
 const names=[...unknown.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
 const body=['RxGuard Kuwait — Daily Report',day+' (Kuwait time)','', 'Completed checks: '+today.length,'Total checks recorded: '+checks.length,'Checks with matched warnings: '+today.filter(r=>Number(r[2])===1).length,'Checks with unresolved medication: '+today.filter(r=>Number(r[3])===1).length,'Feedback received: '+notes.length,'','Unrecognized medication names (automatically collected, unverified):',...(names.length?names.map(x=>x.name+' — '+x.count+' checks'):['None recorded']),'','Feedback (fictional examples only):',...(notes.length?notes.map((r,i)=>(i+1)+'. '+r[1]+' — '+r[2]):['None received']),'','Counts are approximate, may include repeat/test/bot traffic and missed events. No clinical clearance.'].join('\n');
 if(MailApp.getRemainingDailyQuota()<1)throw new Error('Mail quota exhausted');
 MailApp.sendEmail(email,'RxGuard daily report — '+day,body);
 p.setProperty('LAST_REPORT',day);
 }finally{lock.releaseLock();}
}
