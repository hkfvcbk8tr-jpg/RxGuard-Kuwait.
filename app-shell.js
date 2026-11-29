(() => {
 const $=id=>document.getElementById(id);
 const install=$("appInstall"),help=$("installHelp"),status=$("appStatus");
 let promptEvent=null,cacheFallback=document.documentElement.dataset.rxOffline==="true";
 const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 const snapshot="29 Nov 2026";
 function updateStatus(){
  const offline=!navigator.onLine||cacheFallback;
  status.hidden=!offline;
  if(offline)status.textContent="Offline / cached content · Snapshot "+snapshot+". Limited fictional-data screening only; live references and updates may be unavailable. Reconnect and refresh before verifying clinical information.";
 }
 function installState(){install.hidden=standalone();if(standalone())help.hidden=true;}
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;installState();});
 window.addEventListener("appinstalled",()=>{promptEvent=null;installState();});
 install.addEventListener("click",async()=>{
  if(promptEvent){const p=promptEvent;promptEvent=null;try{await p.prompt();await p.userChoice;}catch{}installState();return;}
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  $("installInstructions").textContent=ios?"In Safari, tap Share, then Add to Home Screen. If offered, enable Open as Web App and tap Add.":"Use your browser menu (⋮ or Share), then Install app or Add to Home screen. If unavailable, open in Chrome or another supported browser.";
  help.hidden=!help.hidden;install.setAttribute("aria-expanded",String(!help.hidden));
 });
 $("installClose").onclick=()=>{help.hidden=true;install.setAttribute("aria-expanded","false");install.focus();};
 const media=matchMedia("(max-width:679px)"),profile=$("patientProfile"),rx=$("prescriptionPanel");
 function arrange(){if(media.matches){if(rx.nextElementSibling!==profile)profile.before(rx);}else if(profile.nextElementSibling!==rx)rx.before(profile);}
 arrange();media.addEventListener?.("change",arrange);
 $("mobileProfileJump").onclick=()=>profile.scrollIntoView({block:"start",behavior:"smooth"});
 function keyboard(){const v=window.visualViewport;document.body.classList.toggle("rx-keyboard",!!(v&&window.innerHeight-v.height>150&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||"")));}
 window.visualViewport?.addEventListener("resize",keyboard);document.addEventListener("focusin",keyboard);document.addEventListener("focusout",()=>setTimeout(keyboard,0));
 window.addEventListener("offline",updateStatus);window.addEventListener("online",updateStatus);
 if("serviceWorker" in navigator){
  navigator.serviceWorker.addEventListener("message",e=>{if(e.data?.type==="RX_CACHED_CONTENT"){cacheFallback=true;updateStatus();}});
  navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(()=>{});
 }
 updateStatus();installState();
})();