import {useEffect,useState} from 'react';
type InstallEvent = Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export default function InstallPwa(){
 const [event,setEvent]=useState<InstallEvent|null>(null);
 useEffect(()=>{const ready=(e:Event)=>{e.preventDefault();setEvent(e as InstallEvent)};const done=()=>setEvent(null);window.addEventListener('beforeinstallprompt',ready);window.addEventListener('appinstalled',done);return()=>{window.removeEventListener('beforeinstallprompt',ready);window.removeEventListener('appinstalled',done)}},[]);
 if(!event)return null;
 return <button type="button" aria-label="AutoVision X uygulamasını yükle" className="fixed right-4 top-20 z-50 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg" onClick={async()=>{try{await event.prompt();await event.userChoice;}finally{setEvent(null)}}}>↓ Uygulamayı yükle</button>;
}