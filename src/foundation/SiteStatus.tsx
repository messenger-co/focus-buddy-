import { useEffect, useRef, useState } from "react";
import { AlertCircle, CloudOff, RefreshCw, X } from "lucide-react";
import { useSay } from "./reader";
import "./siteStatus.css";

type UpdateState="idle"|"available"|"error";
const RELOAD_KEY="focus-buddy-update-reloaded";
/** How long after loading a new version may still replace the page by itself. */
export const AUTO_RELOAD_WINDOW_MS=15_000;
/** Separate so tests can observe the reload. */
export const page={reload:()=>window.location.reload()};
let touched=false;
if(typeof window!=="undefined"){
  const mark=()=>{touched=true;};
  for(const type of ["pointerdown","keydown"])
    window.addEventListener(type,mark,{capture:true,once:true});
}
/** A new version found while the page is still loading replaces it at once.
 * Once the student has started using the page, never reload an active study
 * session: only offer the update. */
function reloadIfFresh():boolean{
  if(touched||performance.now()>AUTO_RELOAD_WINDOW_MS)return false;
  try{
    // One automatic reload per tab, so a broken deploy cannot loop.
    if(sessionStorage.getItem(RELOAD_KEY))return false;
    sessionStorage.setItem(RELOAD_KEY,"1");
  }catch{return false;}
  page.reload();
  return true;
}
/** `quietOffline`: the screen says by itself what a lost network means for it. */
export default function SiteStatus({quietOffline=false}:{quietOffline?:boolean}) {
  const say = useSay();
  const [online,setOnline]=useState(
    ()=>typeof navigator==="undefined"||navigator.onLine!==false,
  );
  const [update,setUpdate]=useState<UpdateState>("idle");
  const [dismissed,setDismissed]=useState(false);
  // The offline notice was closed; losing the network again brings it back.
  const [quiet,setQuiet]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const controlled=useRef<ServiceWorker|null>(
    typeof navigator!=="undefined"&&"serviceWorker" in navigator
      ? navigator.serviceWorker.controller:null,
  );

  useEffect(()=>{
    const onOnline=()=>setOnline(true);
    const onOffline=()=>{setOnline(false);setQuiet(false);};
    window.addEventListener("online",onOnline);
    window.addEventListener("offline",onOffline);
    return ()=>{
      window.removeEventListener("online",onOnline);
      window.removeEventListener("offline",onOffline);
    };
  },[]);
  useEffect(()=>{
    if(!("serviceWorker" in navigator))return;
    let live=true;
    let registration:ServiceWorkerRegistration|null=null;
    let installing:ServiceWorker|null=null;
    const announce=()=>{
      if(!live)return;
      if(reloadIfFresh())return;
      setUpdate("available");
      setDismissed(false);
    };
    const onWorkerState=()=>{
      if(installing?.state==="installed"&&controlled.current)announce();
    };
    const listenToInstalling=()=>{
      if(installing)installing.removeEventListener("statechange",onWorkerState);
      installing=registration?.installing||null;
      if(installing){
        installing.addEventListener("statechange",onWorkerState);
        onWorkerState();
      }
    };
    const onControllerChanged=()=>{
      const next=navigator.serviceWorker.controller;
      if(controlled.current&&next&&controlled.current!==next)announce();
      controlled.current=next;
    };
    navigator.serviceWorker.addEventListener("controllerchange",onControllerChanged);
    void navigator.serviceWorker.getRegistration().then(found=>{
      if(!live)return;
      registration=found||null;
      if(!registration)return;
      if(registration.waiting&&controlled.current)announce();
      registration.addEventListener("updatefound",listenToInstalling);
      listenToInstalling();
    }).catch(()=>{
      if(live&&navigator.onLine)setUpdate("error");
    });
    return ()=>{
      live=false;
      navigator.serviceWorker.removeEventListener("controllerchange",onControllerChanged);
      registration?.removeEventListener("updatefound",listenToInstalling);
      installing?.removeEventListener("statechange",onWorkerState);
    };
  },[attempt]);

  if(!online)return quiet||quietOffline?null:(
    <div className="site-status-banner offline" role="status">
      <CloudOff size={19}/>
      <span><strong>Thiết bị đang ngoại tuyến.</strong>{say(" Em vẫn học được trên trang này. Trợ lý AI và phòng thảo luận cần có mạng.")}</span>
      <button className="site-status-close" type="button" aria-label="Đóng thông báo"
        onClick={()=>setQuiet(true)}><X size={17}/></button>
    </div>
  );
  if(dismissed||update==="idle")return null;
  if(update==="error")return(
    <div className="site-status-banner warning" role="status">
      <AlertCircle size={19}/>
      <span><strong>Chưa kiểm tra được bản cập nhật.</strong>{say(" Em vẫn học bình thường.")}</span>
      <button className="site-status-refresh" type="button" onClick={()=>{
        setUpdate("idle");setAttempt(value=>value+1);
      }}>Thử lại</button>
      <button className="site-status-close" type="button"
        aria-label="Đóng thông báo" onClick={()=>setDismissed(true)}><X size={17}/></button>
    </div>
  );
  return(
    <div className="site-status-banner update" role="status">
      <RefreshCw size={19}/>
      <span><strong>Focus Buddy có bản mới.</strong>{say(" Em lưu việc đang làm rồi tải lại nhé.")}</span>
      <button className="site-status-refresh" type="button"
        onClick={()=>window.location.reload()}>Tải phiên bản mới</button>
      <button className="site-status-close" type="button"
        aria-label="Để cập nhật sau" onClick={()=>setDismissed(true)}><X size={17}/></button>
    </div>
  );
}
