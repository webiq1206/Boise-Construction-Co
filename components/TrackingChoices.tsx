"use client";
import {useEffect, useState, type ReactNode} from "react";
import {usePathname} from "next/navigation";

const key = "p5_construction_measurement";
function blocked() {
  return (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl || navigator.doNotTrack === "1";
}
export function TrackingChoices({children}: {children:ReactNode}) {
  const path=usePathname();
  const [choice,setChoice]=useState<boolean|null>(null);
  const [ready,setReady]=useState(false);
  const [open,setOpen]=useState(false);
  const [restricted,setRestricted]=useState(false);
  useEffect(()=>{
    function refresh(){
      const locked=Boolean(blocked());
      setRestricted(locked);
      const value=document.cookie.split(";").map(c=>c.trim()).find(c=>c.startsWith(key+"="));
      const next=locked?false:value===key+"=yes"?true:value===key+"=no"?false:null;
      setChoice(next);
      if(next!==null)apply(next);
      setReady(true);
    }
    refresh();
    window.addEventListener("focus",refresh);
    return ()=>window.removeEventListener("focus",refresh);
  },[]);
  function apply(enabled:boolean){
    const state=enabled?"granted":"denied";
    window.p5UpdateConsent?.({ad_storage:state,ad_user_data:state,analytics_storage:state,ad_personalization:"denied"});
    if(!enabled){
      for(const item of ["p5_attribution_first_v1","p5_attribution_latest_v1","p5.quote-attribution.v1","p5_entry_path"]){
        try{sessionStorage.removeItem(item);}catch{}
      }
      try{localStorage.removeItem("p5_acquisition_v1");}catch{}
      const vendors=window as unknown as {fbq?:(...args:string[])=>void;clarity?:(...args:unknown[])=>void};
      try{vendors.fbq?.("consent","revoke");vendors.clarity?.("consent",false);}catch{}
    }
  }
  function save(allow:boolean){
    const next=allow&&!blocked();
    try{document.cookie=key+"="+(next?"yes":"no")+"; Path=/; Max-Age=15552000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");}catch{}
    apply(Boolean(next));setChoice(Boolean(next));setOpen(false);
    if(next)try{(window as unknown as {fbq?:(...args:string[])=>void}).fbq?.("consent","grant");}catch{}
  }
  if(!ready||/^\/(admin|portal|api)(\/|$)/.test(path||""))return null;
  return <>
    {choice===true&&children}
    {choice!==null&&!open?<div className="bg-stone-900 px-5 pt-3 pb-32 text-center text-white md:pb-4"><button type="button" className="min-h-11 underline" onClick={()=>setOpen(true)}>Privacy choices</button></div>:
    <aside aria-label="Privacy choices" className="fixed inset-x-3 bottom-24 z-[100] mx-auto max-h-[65dvh] max-w-xl overflow-auto rounded-xl border border-stone-300 bg-white p-5 text-stone-900 shadow-xl">
      <strong>Optional tracking</strong>
      <p className="my-2 text-sm">{restricted?"Your browser has turned off optional tracking.":"May we use Google, Meta and Microsoft Clarity to measure visits, ad responses and site use? You can request an estimate either way."} <a className="underline" href="/privacy-policy">Privacy policy</a></p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="min-h-11 rounded border border-stone-800 px-4" onClick={()=>save(false)}>{restricted?"Close":"Decline"}</button>
        {!restricted&&<button type="button" className="min-h-11 rounded bg-stone-900 px-4 text-white" onClick={()=>save(true)}>Allow tracking</button>}
      </div>
    </aside>}
  </>;
}
