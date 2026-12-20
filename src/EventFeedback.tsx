import {useEffect,useRef,useState,type FormEvent} from "react";
type Item={id:string;event:string;title:string;name:string;comment:string;created_at:string};
const endpoint="/api/actions?route=feedback";
const btn="rounded-full bg-[#008D8B] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";
const field="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800";
const question="Σε τι σε βοήθησε η συμμετοχή σου στη συγκεκριμένη δράση; Τι κρατάς από την εμπειρία σου;";
export const feedbackUrl=(event:string)=>`${window.location.origin}/events?event=${encodeURIComponent(event)}&feedback=1`;
async function request(body?:object,event?:string){
 const r=await fetch(endpoint+(event?"&event="+encodeURIComponent(event):""),body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
 const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.code||"FAILED");return d;
}
export function FeedbackCopy({event}:{event:string}){
 const [copied,setCopied]=useState(false);
 return <button type="button" className="rounded-lg border border-[#008D8B] px-3 py-2 text-sm font-semibold text-[#006B68]" onClick={async()=>{try{await navigator.clipboard.writeText(feedbackUrl(event));setCopied(true);}catch{window.prompt("Αντέγραψε τον σύνδεσμο feedback",feedbackUrl(event));}}}>{copied?"✓ Αντιγράφηκε":"Αντιγραφή συνδέσμου feedback"}</button>;
}
function Quote({item,compact=false}:{item:Item;compact?:boolean}){
 return <blockquote className={`m-0 flex min-w-0 flex-col rounded-2xl border border-[#174B49]/10 bg-white p-5 shadow-sm ${compact?"h-full":"sm:p-6"}`}>
 <span aria-hidden="true" className="block font-serif text-5xl leading-none text-[#008D8B]">“</span>
 <p className={`whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 sm:text-base ${compact?"mb-4 line-clamp-5":"mb-4"}`}>{item.comment}</p>
 <footer className="mt-auto border-t border-[#174B49]/10 pt-3 text-sm font-bold text-[#174B49]">{item.name}</footer>
 </blockquote>;
}
function FeedbackCarousel({items,loading,error,retry,event,title,background,preview=false}:{items:Item[];loading:boolean;error:boolean;retry:()=>void;event:string;title:string;background?:string;preview?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),allButton=useRef<HTMLButtonElement>(null),track=useRef<HTMLDivElement>(null);
 const [overflow,setOverflow]=useState(false),[paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[touching,setTouching]=useState(false),[reducedMotion,setReducedMotion]=useState(false);
 const lastInteraction=useRef(0);
 useEffect(()=>{
   const media=window.matchMedia("(prefers-reduced-motion: reduce)");
   const sync=()=>setReducedMotion(media.matches);
   sync();media.addEventListener("change",sync);
   return ()=>media.removeEventListener("change",sync);
 },[]);
 useEffect(()=>{
   const el=track.current;
   if(!el){setOverflow(false);return;}
   const measure=()=>setOverflow(el.scrollWidth-el.clientWidth>3);
   measure();
   const observer=new ResizeObserver(measure);observer.observe(el);
   if(el.firstElementChild)observer.observe(el.firstElementChild);
   return ()=>observer.disconnect();
 },[items.length,loading,error]);
 useEffect(()=>{
   if(!overflow||paused||hovered||focused||touching||reducedMotion)return;
   const timer=window.setInterval(()=>{
     const el=track.current;
     if(!el||dialog.current?.open||document.hidden||Date.now()-lastInteraction.current<5500)return;
     const max=el.scrollWidth-el.clientWidth;
     const first=el.children[0] as HTMLElement|undefined;
     const second=el.children[1] as HTMLElement|undefined;
     if(max<=3||!first||!second)return;
     const step=second.offsetLeft-first.offsetLeft;
     if(step<=0)return;
     if(el.scrollLeft>=max-3){el.scrollTo({left:0,behavior:"auto"});return;}
     const next=Math.min(max,(Math.floor((el.scrollLeft+3)/step)+1)*step);
     el.scrollTo({left:next,behavior:"smooth"});
   },5500);
   return ()=>window.clearInterval(timer);
 },[overflow,paused,hovered,focused,touching,reducedMotion,items.length]);
 const openAll=()=>{lastInteraction.current=Date.now();dialog.current?.showModal();};
 return <section id="testimonials" aria-label="Μαρτυρίες συμμετεχόντων" className="relative isolate mt-6 overflow-hidden rounded-[26px] bg-[#174B49] px-4 py-9 text-white sm:px-8 sm:py-12">
 {background&&<img src={background} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover" loading="lazy"/>}
 <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[#102e2d]/65"/>
 <div className="mx-auto max-w-6xl text-center">
 <h2 className="font-serif text-3xl font-medium sm:text-4xl">Τι κρατούν οι συμμετέχοντες</h2>
 {loading?<p role="status" className="mt-6">Φόρτωση μαρτυριών…</p>:error?<button type="button" onClick={retry} className="mt-6 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#174B49]">Δεν φορτώθηκαν — επανάληψη</button>:items.length?
 <div className="mt-6">
 <div ref={track} role="region" aria-label="Μαρτυρίες σε καρουζέλ" tabIndex={overflow?0:undefined}
 onPointerEnter={e=>{if(e.pointerType==="mouse")setHovered(true);}}
 onPointerLeave={e=>{if(e.pointerType==="mouse")setHovered(false);}}
 onFocus={()=>setFocused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}
 onTouchStart={()=>{setTouching(true);lastInteraction.current=Date.now();}} onTouchEnd={()=>{setTouching(false);lastInteraction.current=Date.now();}} onTouchCancel={()=>setTouching(false)}
 onWheel={()=>{lastInteraction.current=Date.now();}}
 className={`relative flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-2 text-left outline-offset-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${items.length===1?"sm:justify-center":items.length===2?"lg:justify-center":""}`}>
 {items.map(item=><div key={item.id} className="w-full min-w-0 shrink-0 snap-start sm:w-[calc(50%_-_0.375rem)] lg:w-[calc(33.333333%_-_0.5rem)]"><Quote item={item} compact/></div>)}
 </div>
 {overflow&&!reducedMotion&&<button type="button" aria-pressed={paused} className="mt-1 rounded px-2 py-1 text-[11px] text-white/90 underline underline-offset-2" onClick={()=>setPaused(v=>!v)}>{paused?"Συνέχιση κύλισης":"Παύση κύλισης"}</button>}
 </div>:<p className="mx-auto mt-6 max-w-lg rounded-2xl bg-white/95 p-5 text-[#174B49]">Δεν υπάρχουν ακόμη μαρτυρίες.</p>}
 <div className="mt-6 flex flex-wrap justify-center gap-3">
 {!preview&&items.length>0&&<button ref={allButton} type="button" onClick={openAll} className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#174B49]">Δες τα όλα ({items.length})</button>}
 {!preview&&<a href={feedbackUrl(event)} className="rounded-full border border-white/80 bg-black/20 px-5 py-3 text-sm font-bold text-white hover:bg-black/40">Μοιράσου την εμπειρία σου</a>}
 </div>
 </div>
 <dialog ref={dialog} onClose={()=>{lastInteraction.current=Date.now();allButton.current?.focus();}} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}} aria-label="Όλες οι μαρτυρίες" className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-5xl overflow-hidden rounded-2xl border-0 bg-[#174B49] p-0 text-white shadow-2xl backdrop:bg-black/60">
 <div className="relative isolate flex max-h-[85dvh] flex-col overflow-hidden">
 {background&&<img src={background} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"/>}
 <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[#102e2d]/65"/>
 <div className="relative z-10 flex shrink-0 items-start justify-between gap-3 border-b border-white/20 p-4 sm:p-6">
 <div><h2 className="font-serif text-2xl">Όλες οι μαρτυρίες ({items.length})</h2><p className="mt-1 text-sm text-white/90">{title}</p></div>
 <button type="button" aria-label="Κλείσιμο μαρτυριών" onClick={()=>dialog.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/60 bg-black/20 text-xl">×</button>
 </div>
 <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
 <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><Quote key={item.id} item={item}/>)}</div>
 </div>
 </div>
 </dialog>
 </section>;
}
export function EventFeedback({event,title,formOnly=false,background,preview=false}:{event:string;title:string;formOnly?:boolean;background?:string;preview?:boolean}){
 const [items,setItems]=useState<Item[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(false),[name,setName]=useState(""),[comment,setComment]=useState(""),[consent,setConsent]=useState(false),[website,setWebsite]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),id=useRef(""),lastPayload=useRef("");
 function load(){setLoading(true);setLoadError(false);return request(undefined,event).then(d=>setItems(d.items)).catch(()=>setLoadError(true)).finally(()=>setLoading(false));}
 useEffect(()=>{if(preview||formOnly){setLoading(false);return;}void load();},[event,preview,formOnly]);
 async function submit(e:FormEvent){e.preventDefault();if(lock.current||sent)return;lock.current=true;setBusy(true);setError("");const payload=JSON.stringify([event,name.trim(),comment.trim()]);
 try{if(lastPayload.current!==payload){id.current=crypto.randomUUID();lastPayload.current=payload;}await request({action:"submit",event,id:id.current,name,comment,consent,website});setSent(true);}catch(e){setError(e instanceof Error&&e.message==="EVENT_NOT_FOUND"?"Η δράση δεν είναι πλέον διαθέσιμη.":"Η αποστολή δεν ολοκληρώθηκε. Δοκίμασε ξανά — το κείμενό σου διατηρείται.");}finally{lock.current=false;setBusy(false);}}
 if(!formOnly)return <FeedbackCarousel items={preview?[]:items} loading={!preview&&loading} error={!preview&&loadError} retry={()=>void load()} event={event} title={title} background={background} preview={preview}/>;
 return <section id="testimonials" className="mt-6 space-y-5 rounded-2xl border border-[#174B49]/10 bg-white p-5 text-[#174B49]">
 {formOnly&&<><h1 className="font-serif text-2xl">{title}</h1><p className="text-sm text-slate-500">{new Date(event+"T12:00:00").toLocaleDateString("el-GR",{dateStyle:"long"})}</p></>}
 <h2 className="font-serif text-2xl">Μοιράσου την εμπειρία σου</h2>
 {sent?<p role="status" className="rounded-xl bg-emerald-50 p-4">✓ Ευχαριστούμε! Η μαρτυρία σου δημοσιεύτηκε.</p>:<form onSubmit={submit} className="space-y-4">
 <p className="text-sm leading-6">{question}</p><p className="text-sm leading-6 text-slate-600">Οι παραπάνω ερωτήσεις είναι ενδεικτικές. Μπορείς να μοιραστείς ελεύθερα τις σκέψεις, τις εντυπώσεις ή οτιδήποτε νιώθεις ότι έχει αξία για εσένα.</p><p className="text-sm text-slate-600">Η μαρτυρία σου είναι πολύτιμη για εμάς και για όσους επιθυμούν να γνωρίσουν τις δράσεις του Συλλόγου μας.</p>
 <label className="block text-sm font-semibold">Μικρό όνομα<input className={field} required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>
 <label className="block text-sm font-semibold">Η εμπειρία σου<textarea className={field} rows={5} required maxLength={1800} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Μοιράσου την εμπειρία σου με δικά σου λόγια…"/></label>
 <div hidden><label>Ιστοσελίδα<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>
 <p className="text-xs leading-5 text-slate-500">Μην αναφέρεις προσωπικά ή ευαίσθητα στοιχεία δικά σου ή άλλων συμμετεχόντων. Η μαρτυρία εμφανίζεται δημόσια αμέσως.</p>
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" required checked={consent} onChange={e=>setConsent(e.target.checked)}/>Συναινώ στη δημόσια εμφάνιση της μαρτυρίας μου μαζί με το μικρό μου όνομα, στη δράση και στην αρχική ιστοσελίδα του Συλλόγου.</label>
 {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
 <button type="submit" className={btn} disabled={busy||!consent||!name.trim()||!comment.trim()}>{busy?"Αποστολή…":"Αποστολή εμπειρίας"}</button></form>}

 </section>;
}
export function FeedbackAdmin({code}:{code:string}){
 const [items,setItems]=useState<Item[]>([]),[open,setOpen]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function load(){setBusy(true);setError("");try{setItems((await request({action:"admin-list",code})).items);}catch{setError("Δεν ήταν δυνατή η πρόσβαση. Απαιτείται ασφαλής κωδικός Διοίκησης (τουλάχιστον 6 χαρακτήρες).");}finally{setBusy(false);}}
 return <section className="sepsyg-admin-panel"><div className="sepsyg-admin-panel-head"><h3>Μαρτυρίες συμμετεχόντων</h3><button type="button" onClick={()=>{setOpen(!open);if(!open)void load();}}>{open?"Κλείσιμο":"Προβολή"}</button></div>{open&&<div className="space-y-3">{busy&&<p>Φόρτωση…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&!items.length&&<p>Δεν υπάρχουν μαρτυρίες.</p>}{items.map(item=><div key={item.id} className="rounded-xl border p-3"><strong>{item.title} · {item.event}</strong><Quote item={item}/><button type="button" disabled={busy} className="text-sm text-red-700 underline" onClick={async()=>{if(!confirm("Οριστική αφαίρεση της μαρτυρίας;"))return;setBusy(true);try{await request({action:"delete",id:item.id,code});setItems(prev=>prev.filter(x=>x.id!==item.id));}catch{setError("Δεν έγινε η αφαίρεση.");}finally{setBusy(false);}}}>Αφαίρεση</button></div>)}</div>}</section>;
}
