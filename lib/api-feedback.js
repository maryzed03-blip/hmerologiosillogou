import {getDocument,createDocument,queryCollection,deleteDocument} from "./firestore-rest.js";
import {timingSafeEqual} from "node:crypto";

const COLLECTION = "event_testimonials";
const dateOK = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const uuidOK = s => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
const clean = v => typeof v === "string" ? v.trim() : "";
const identity = d => String(d.data.created_at || d.createTime || "");
const isAdmin = code => {
  const secret = clean(process.env.ADMIN_CODE);
  if (!secret || secret.length < 6 || !clean(code)) return false;
  const a=Buffer.from(secret), b=Buffer.from(clean(code));
  return a.length===b.length && timingSafeEqual(a,b);
};
function view(doc) {
  const d=doc.data;
  return {id:doc.id,event:d.event,title:d.title,name:d.name,comment:d.comment,created_at:d.created_at};
}
export function makeFeedbackHandler(db = {getDocument,createDocument,queryCollection,deleteDocument}, adminCheck = isAdmin) {
  async function booking(event) {
    const d = await db.getDocument("bookings",event);
    return d?.data.is_public === true ? d : null;
  }
  return async function handler(req,res) {
    res.setHeader("Access-Control-Allow-Origin","*");
    res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers","Content-Type");
    res.setHeader("Cache-Control","no-store");
    if(req.method==="OPTIONS")return res.status(204).end();
    try {
      if(req.method==="GET"){
        const event=req.query?.event;
        if(event!==undefined && !dateOK(event))return res.status(400).json({ok:false});
        const rows=await db.queryCollection(COLLECTION,event?"event":null,event,event?{}:{orderBy:"created_at",limit:120});
        const sorted=rows.filter(x=>x.data.consent===true&&dateOK(x.data.event)).sort((a,b)=>String(b.data.created_at).localeCompare(String(a.data.created_at)));
        const events=[...new Set(sorted.map(x=>x.data.event))];
        const live=new Map();
        for(let i=0;i<events.length;i+=12)await Promise.all(events.slice(i,i+12).map(async e=>live.set(e,await booking(e))));
        const visible=sorted.filter(x=>{const b=live.get(x.data.event);return b&&identity(b)===x.data.event_identity;});
        const limit=event?visible.length:12;
        return res.status(200).json({ok:true,items:visible.slice(0,limit).map(x=>({...view(x),title:live.get(x.data.event).data.topic||"Δράση Συλλόγου"}))});
      }
      if(req.method!=="POST")return res.status(405).json({ok:false});
      const b=typeof req.body==="string"?JSON.parse(req.body):req.body||{};
      if(b.action==="admin-list" || b.action==="delete"){
        if(!adminCheck(b.code))return res.status(403).json({ok:false,code:"ADMIN_REQUIRED"});
        if(b.action==="delete"){
          if(!uuidOK(b.id))return res.status(400).json({ok:false});
          await db.deleteDocument(COLLECTION,b.id);
          return res.status(200).json({ok:true});
        }
        const rows=await db.queryCollection(COLLECTION);
        return res.status(200).json({ok:true,items:rows.sort((a,b)=>String(b.data.created_at).localeCompare(String(a.data.created_at))).map(view)});
      }
      if(b.action!=="submit" || !dateOK(b.event) || !uuidOK(b.id) || b.consent!==true || b.website) return res.status(400).json({ok:false,code:"INVALID_INPUT"});
      const name=clean(b.name), comment=clean(b.comment);
      if(!name||name.length>60||!comment||comment.length>1800)return res.status(400).json({ok:false,code:"INVALID_INPUT"});
      const event=await booking(b.event);
      if(!event)return res.status(404).json({ok:false,code:"EVENT_NOT_FOUND"});
      const data={event:b.event,event_identity:identity(event),title:clean(event.data.topic)||"Δράση Συλλόγου",name,comment,consent:true,created_at:new Date().toISOString()};
      try{await db.createDocument(COLLECTION,b.id,data);}
      catch(error){
        if(!["ALREADY_EXISTS","FAILED_PRECONDITION"].includes(error.code))throw error;
        const old=await db.getDocument(COLLECTION,b.id);
        if(!old||["event","event_identity","name","comment"].some(k=>old.data[k]!==data[k]))return res.status(409).json({ok:false,code:"SUBMISSION_CONFLICT"});
      }
      return res.status(200).json({ok:true});
    }catch(error){console.error("Feedback request failed",error.code||error.name);return res.status(503).json({ok:false,code:"TEMPORARY_FAILURE"});}
  };
}
export default makeFeedbackHandler();
