import {overlaps, available} from './schedule.js';
const encoder = new TextEncoder();
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
const bad = (message, status=400) => json({error:message},status);
const hex = bytes => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hash(text) {return hex(await crypto.subtle.digest('SHA-256',encoder.encode(text)));}
async function derive(password,salt) {
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256));
}
async function body(request) {try {return await request.json();} catch {return null;}}
function validDate(s) {return typeof s==='string' && /^\d{4}-\d\d-\d\dT/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString()===s;}
function cleanEvent(raw) {
 if (!raw || typeof raw.title!=='string' || !raw.title.trim() || raw.title.length>160 || !validDate(raw.starts_at) || !validDate(raw.ends_at)) return null;
 if (raw.starts_at>=raw.ends_at || Date.parse(raw.ends_at)-Date.parse(raw.starts_at)>86400000) return null;
 const meet_url=(raw.meet_url || '').trim();
 if (meet_url && (!/^https:\/\//i.test(meet_url) || meet_url.length>1000)) return null;
 return {title:raw.title.trim(),starts_at:raw.starts_at,ends_at:raw.ends_at,location:String(raw.location||'').slice(0,300),meet_url,notes:String(raw.notes||'').slice(0,3000)};
}
async function session(request,db) {
 const token=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if (!token) return null;
 return db.prepare('SELECT users.id, users.name, users.email, users.timezone FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=? AND expires_at>?').bind(await hash(token),new Date().toISOString()).first();
}
async function issueSession(db,userId) {
 const token=random(32);
 await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),userId,new Date(Date.now()+30*86400000).toISOString()).run();
 return token;
}
async function conflicts(db,userId,event,exclude='') {
 return (await db.prepare("SELECT id,title,starts_at,ends_at FROM events WHERE user_id=? AND id!=? AND status!='cancelled' AND starts_at<? AND ends_at>? ORDER BY starts_at").bind(userId,exclude,event.ends_at,event.starts_at).all()).results;
}
async function api(request,env,url) {
 const db=env.DB, path=url.pathname, method=request.method;
 if (path==='/api/health' && method==='GET') {
  await db.prepare('SELECT id,name,email,salt,password_hash,timezone,created_at FROM users LIMIT 1').first();
  await db.prepare('SELECT token_hash,user_id,expires_at FROM sessions LIMIT 1').first();
  await db.prepare('SELECT id,user_id,title,starts_at,ends_at,location,meet_url,notes,status,created_at,updated_at FROM events LIMIT 1').first();
  return json({status:'ready'});
 }
 if (path==='/api/register' && method==='POST') {
  const b=await body(request), name=String(b?.name||'').trim(), email=String(b?.email||'').trim().toLowerCase();
  if (!name || name.length>100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || typeof b?.password!=='string' || b.password.length<8 || b.password.length>128) return bad('Ingresa nombre, correo y una contraseña de al menos 8 caracteres.');
  const id=crypto.randomUUID(), salt=random(16);
  if (await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first()) return bad('Este correo ya tiene una cuenta. Pulsa Ingresar.',409);
  const passwordHash=await derive(b.password,salt);
  try {await db.prepare('INSERT INTO users(id,name,email,salt,password_hash,created_at) VALUES(?,?,?,?,?,?)').bind(id,name,email,salt,passwordHash,new Date().toISOString()).run();}
  catch (error) {
   if (/UNIQUE constraint failed: users\.email/i.test(String(error))) return bad('Este correo ya tiene una cuenta. Pulsa Ingresar.',409);
   throw error;
  }
  return json({token:await issueSession(db,id),user:{id,name,email,timezone:'America/Lima'}},201);
 }
 if (path==='/api/login' && method==='POST') {
  const b=await body(request), email=String(b?.email||'').trim().toLowerCase();
  const user=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
  if (!user) return bad('Correo o contraseña incorrectos.',401);
  const actual=await derive(String(b?.password||''),user.salt);
  if (actual!==user.password_hash) return bad('Correo o contraseña incorrectos.',401);
  return json({token:await issueSession(db,user.id),user:{id:user.id,name:user.name,email:user.email,timezone:user.timezone}});
 }
 const user=await session(request,db);
 if (!user) return bad('Inicia sesión para continuar.',401);
 if (path==='/api/me' && method==='GET') return json({user});
 if (path==='/api/logout' && method==='POST') {
  const token=request.headers.get('authorization').slice(7);
  await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(token)).run();
  return json({ok:true});
 }
 if (path==='/api/events/upcoming' && method==='GET') {
  const after=url.searchParams.get('after')||new Date().toISOString(),before=url.searchParams.get('before');
  const cursorAt=url.searchParams.get('cursor_at'),cursorId=url.searchParams.get('cursor_id');
  if (!validDate(after)||(before&&(!validDate(before)||before<=after))||Boolean(cursorAt)!==Boolean(cursorId)||(cursorAt&&(!validDate(cursorAt)||!/^[-a-f0-9]{36}$/i.test(cursorId)))) return bad('Rango o página de consulta inválidos.');
  const base="WHERE user_id=? AND status='pending' AND ends_at>?"+(before?' AND starts_at<?':'');
  const params=[user.id,after,...(before?[before]:[])];
  const total=(await db.prepare(`SELECT COUNT(*) AS total FROM events ${base}`).bind(...params).first()).total;
  const page=await db.prepare(`SELECT id,title,starts_at,ends_at,location,meet_url,notes,status FROM events ${base}${cursorAt?' AND (starts_at>? OR (starts_at=? AND id>?))':''} ORDER BY starts_at,id LIMIT 51`).bind(...params,...(cursorAt?[cursorAt,cursorAt,cursorId]:[])).all();
  const items=page.results.slice(0,50),last=items.at(-1);
  return json({events:items,total,next:page.results.length>50?{cursor_at:last.starts_at,cursor_id:last.id}:null});
 }
 if (path==='/api/events' && method==='GET') {
  const from=url.searchParams.get('from')||new Date(Date.now()-30*86400000).toISOString();
  const to=url.searchParams.get('to')||new Date(Date.now()+180*86400000).toISOString();
  if (!validDate(from)||!validDate(to)||from>=to||Date.parse(to)-Date.parse(from)>366*86400000) return bad('Rango de fechas inválido.');
  const rows=await db.prepare('SELECT id,title,starts_at,ends_at,location,meet_url,notes,status,created_at,updated_at FROM events WHERE user_id=? AND starts_at<? AND ends_at>? ORDER BY starts_at LIMIT 1000').bind(user.id,to,from).all();
  return json({events:rows.results});
 }
 if (path==='/api/events' && method==='POST') {
  const e=cleanEvent(await body(request)); if (!e) return bad('Revisa título, horario y enlace HTTPS.');
  const overlapping=await conflicts(db,user.id,e); if (overlapping.length) return json({error:'Este horario coincide con otra actividad.',conflicts:overlapping},409);
  const id=crypto.randomUUID(), now=new Date().toISOString();
  await db.prepare('INSERT INTO events(id,user_id,title,starts_at,ends_at,location,meet_url,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id,user.id,e.title,e.starts_at,e.ends_at,e.location,e.meet_url,e.notes,now,now).run();
  return json({event:{id,...e,status:'pending',created_at:now,updated_at:now}},201);
 }
 const match=path.match(/^\/api\/events\/([a-f0-9-]{36})$/);
 if (match && (method==='PUT'||method==='DELETE')) {
  const prior=await db.prepare('SELECT id FROM events WHERE id=? AND user_id=?').bind(match[1],user.id).first();
  if (!prior) return bad('Actividad no encontrada.',404);
  if (method==='DELETE') {await db.prepare('DELETE FROM events WHERE id=? AND user_id=?').bind(match[1],user.id).run();return json({ok:true});}
  const raw=await body(request), e=cleanEvent(raw);
  if (!e || !['pending','done','cancelled'].includes(raw.status)) return bad('Datos de actividad inválidos.');
  const overlapping=raw.status==='cancelled'?[]:await conflicts(db,user.id,e,match[1]);
  if (overlapping.length) return json({error:'Este horario coincide con otra actividad.',conflicts:overlapping},409);
  await db.prepare('UPDATE events SET title=?,starts_at=?,ends_at=?,location=?,meet_url=?,notes=?,status=?,updated_at=? WHERE id=? AND user_id=?').bind(e.title,e.starts_at,e.ends_at,e.location,e.meet_url,e.notes,raw.status,new Date().toISOString(),match[1],user.id).run();
  return json({ok:true});
 }
 if (path==='/api/availability' && method==='GET') {
  const from=url.searchParams.get('from'),to=url.searchParams.get('to');
  if (!validDate(from)||!validDate(to)||from>=to||Date.parse(to)-Date.parse(from)>86400000) return bad('Consulta un rango de hasta 24 horas.');
  const rows=await db.prepare("SELECT starts_at,ends_at,status FROM events WHERE user_id=? AND status!='cancelled' AND starts_at<? AND ends_at>? ORDER BY starts_at").bind(user.id,to,from).all();
  return json({slots:available(rows.results,from,to)});
 }
 return bad('Ruta no encontrada.',404);
}
export default {async fetch(request,env) {
 const url=new URL(request.url);
 if (!url.pathname.startsWith('/api/')) return bad('Ruta no encontrada.',404);
 if (!env.DB) return bad('La base de datos aún no está conectada a Cloudflare Pages.',503);
 try {return await api(request,env,url);} catch (error) {console.error(error);return bad('Ocurrió un problema. Intenta nuevamente.',500);}
}};
