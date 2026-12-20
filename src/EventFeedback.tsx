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
function Quote({item}:{item:Item}){return <blockquote className="rounded-xl border border-[#174B49]/10 bg-[#FFF9F3] p-4"><span aria-hidden="true" className="font-serif text-4xl leading-none text-[#008D8B]">“</span><p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{item.comment}</p><footer className="mt-3 text-xs font-bold text-[#174B49]">{item.name}</footer></blockquote>;}
export function EventFeedback({event,title,formOnly=false}:{event:string;title:string;formOnly?:boolean}){
 const [items,setItems]=useState<Item[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(false),[name,setName]=useState(""),[comment,setComment]=useState(""),[consent,setConsent]=useState(false),[website,setWebsite]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),id=useRef(""),lastPayload=useRef("");
 function load(){setLoading(true);setLoadError(false);return request(undefined,event).then(d=>setItems(d.items)).catch(()=>setLoadError(true)).finally(()=>setLoading(false));}
 useEffect(()=>{void load();},[event]);
 async function submit(e:FormEvent){e.preventDefault();if(lock.current||sent)return;lock.current=true;setBusy(true);setError("");const payload=JSON.stringify([event,name.trim(),comment.trim()]);
 try{if(lastPayload.current!==payload){id.current=crypto.randomUUID();lastPayload.current=payload;}await request({action:"submit",event,id:id.current,name,comment,consent,website});setSent(true);void load();}catch(e){setError(e instanceof Error&&e.message==="EVENT_NOT_FOUND"?"Η δράση δεν είναι πλέον διαθέσιμη.":"Η αποστολή δεν ολοκληρώθηκε. Δοκίμασε ξανά — το κείμενό σου διατηρείται.");}finally{lock.current=false;setBusy(false);}}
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
 <div><h2 className="mb-3 font-serif text-xl">Τι κρατούν οι συμμετέχοντες</h2>{loading?<p className="text-sm text-slate-500">Φόρτωση μαρτυριών…</p>:loadError?<button type="button" onClick={()=>void load()} className="underline text-sm">Δεν φορτώθηκαν οι μαρτυρίες — επανάληψη</button>:items.length?<div className="grid gap-3 sm:grid-cols-2">{items.map(item=><Quote key={item.id} item={item}/>)}</div>:<p className="text-sm text-slate-500">Δεν υπάρχουν ακόμη μαρτυρίες.</p>}</div>
 </section>;
}
export function FeedbackAdmin({code}:{code:string}){
 const [items,setItems]=useState<Item[]>([]),[open,setOpen]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function load(){setBusy(true);setError("");try{setItems((await request({action:"admin-list",code})).items);}catch{setError("Δεν ήταν δυνατή η πρόσβαση. Απαιτείται ασφαλής κωδικός Διοίκησης (τουλάχιστον 6 χαρακτήρες).");}finally{setBusy(false);}}
 return <section className="sepsyg-admin-panel"><div className="sepsyg-admin-panel-head"><h3>Μαρτυρίες συμμετεχόντων</h3><button type="button" onClick={()=>{setOpen(!open);if(!open)void load();}}>{open?"Κλείσιμο":"Προβολή"}</button></div>{open&&<div className="space-y-3">{busy&&<p>Φόρτωση…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&!items.length&&<p>Δεν υπάρχουν μαρτυρίες.</p>}{items.map(item=><div key={item.id} className="rounded-xl border p-3"><strong>{item.title} · {item.event}</strong><Quote item={item}/><button type="button" disabled={busy} className="text-sm text-red-700 underline" onClick={async()=>{if(!confirm("Οριστική αφαίρεση της μαρτυρίας;"))return;setBusy(true);try{await request({action:"delete",id:item.id,code});setItems(prev=>prev.filter(x=>x.id!==item.id));}catch{setError("Δεν έγινε η αφαίρεση.");}finally{setBusy(false);}}}>Αφαίρεση</button></div>)}</div>}</section>;
}
