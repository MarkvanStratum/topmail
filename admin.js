import {countries} from './countries.js';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import {fileURLToPath} from 'node:url';
const digest=x=>crypto.createHash('sha256').update(x).digest();
export async function installAdmin(app,db){
 await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_country text; ALTER TABLE users ADD COLUMN IF NOT EXISTS registered_at timestamptz; ALTER TABLE users ALTER COLUMN registered_at SET DEFAULT now(); ALTER TABLE messages ADD COLUMN IF NOT EXISTS direction text; UPDATE messages SET direction=CASE WHEN folder='sent' THEN 'sent' WHEN folder='drafts' THEN 'draft' WHEN folder='inbox' THEN 'received' ELSE 'unknown' END WHERE direction IS NULL; CREATE INDEX IF NOT EXISTS admin_message_direction ON messages(direction,created); CREATE INDEX IF NOT EXISTS admin_registered ON users(registered_at); CREATE INDEX IF NOT EXISTS admin_user_direction ON messages(uid,direction);`);
 const {ADMIN_USER,ADMIN_PASSWORD}=process.env;
 const protect=(q,s,n)=>{s.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});if(!ADMIN_USER||!ADMIN_PASSWORD)return s.sendStatus(503);const h=q.get('authorization')||'';let u='',p='';if(h.startsWith('Basic ')){const v=Buffer.from(h.slice(6),'base64').toString();const i=v.indexOf(':');if(i>=0){u=v.slice(0,i);p=v.slice(i+1)}}const ok=crypto.timingSafeEqual(digest(u),digest(ADMIN_USER)) & crypto.timingSafeEqual(digest(p),digest(ADMIN_PASSWORD));if(!ok){return limit(q,s,()=>{s.set('WWW-Authenticate','Basic realm="Topmail Admin", charset="UTF-8"');return s.sendStatus(401)})}n()};
 const limit=rateLimit({windowMs:900000,limit:30,skipSuccessfulRequests:true});
 app.use(['/admin','/admin-api'],protect);
 const wrap=f=>(q,s,n)=>Promise.resolve(f(q,s)).catch(n);
 app.get('/admin',(q,s)=>s.sendFile(fileURLToPath(new URL('./admin.html',import.meta.url))));
 app.get('/admin/client.js',(q,s)=>s.sendFile(fileURLToPath(new URL('./admin-client.js',import.meta.url))));
 app.get('/admin/style.css',(q,s)=>s.sendFile(fileURLToPath(new URL('./admin.css',import.meta.url))));
 app.get('/admin-api/stats',wrap(async(q,s)=>{
 const {rows:[totals]}=await db.query(`SELECT (SELECT count(*) FROM users) accounts,(SELECT count(*) FROM users WHERE registered_at IS NULL) unknown_dates,(SELECT count(*) FROM users WHERE registered_at >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') today,(SELECT count(*) FROM users WHERE registered_at >= (date_trunc('day',now() AT TIME ZONE 'UTC')-interval '1 day') AT TIME ZONE 'UTC' AND registered_at < date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') yesterday,(SELECT count(*) FROM users WHERE registered_at >= now()-interval '7 days') week,(SELECT count(*) FROM users WHERE registered_at >= now()-interval '30 days') month,count(*) FILTER(WHERE direction='sent') sent,count(*) FILTER(WHERE direction='received') received,count(*) FILTER(WHERE direction='sent' AND created >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') sent_today,count(*) FILTER(WHERE direction='received' AND created >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') received_today,count(*) FILTER(WHERE direction='unknown') unknown_messages FROM messages`);
 const {rows:days}=await db.query(`WITH d AS (SELECT generate_series((now() AT TIME ZONE 'UTC')::date-29,(now() AT TIME ZONE 'UTC')::date,'1 day')::date day),u AS (SELECT (registered_at AT TIME ZONE 'UTC')::date day,count(*) registrations FROM users WHERE registered_at >= now()-interval '30 days' GROUP BY 1),m AS (SELECT (created AT TIME ZONE 'UTC')::date day,count(*) FILTER(WHERE direction='sent') sent,count(*) FILTER(WHERE direction='received') received FROM messages WHERE created >= now()-interval '30 days' GROUP BY 1) SELECT to_char(d.day,'YYYY-MM-DD') day,coalesce(registrations,0) registrations,coalesce(sent,0) sent,coalesce(received,0) received FROM d LEFT JOIN u USING(day) LEFT JOIN m USING(day) ORDER BY d.day`);s.json({totals,days});}));
 app.get('/admin-api/accounts',wrap(async(q,s)=>{const search=String(q.query.search||'').slice(0,200);const page=Math.min(100000,Math.max(0,parseInt(q.query.page)||0));const {rows}=await db.query(`SELECT u.address,u.registered_at,u.signup_country,(SELECT count(*) FROM messages WHERE uid=u.id AND direction='sent') sent,(SELECT count(*) FROM messages WHERE uid=u.id AND direction='received') received FROM (SELECT id,address,registered_at,signup_country FROM users WHERE strpos(lower(address),lower($1))>0 ORDER BY id DESC LIMIT 51 OFFSET $2) u`,[search,page*50]);s.json({accounts:rows.slice(0,50),more:rows.length>50});}));
 await db.query(`CREATE TABLE IF NOT EXISTS inbox_ads(id bigserial PRIMARY KEY,title text NOT NULL,subtitle text NOT NULL,icon text NOT NULL DEFAULT '',body text NOT NULL,button text NOT NULL,url text NOT NULL,active boolean NOT NULL DEFAULT false,created timestamptz NOT NULL DEFAULT now())`);
 await db.query("ALTER TABLE inbox_ads ADD COLUMN IF NOT EXISTS countries text[] NOT NULL DEFAULT '{}'");
 app.get('/admin-api/countries',wrap(async(q,s)=>s.json(countries)));
 app.get('/admin-api/ads',wrap(async(q,s)=>s.json((await db.query('SELECT * FROM inbox_ads ORDER BY id DESC')).rows)));
 app.post('/admin-api/ads',wrap(async(q,s)=>{
 if(q.get('x-ad-admin')!=='1')return s.sendStatus(403);
 const {id,title,subtitle,icon='',body,button,url,active,countries:target=[]}=q.body;
 if(!Array.isArray(target)||target.length>countries.length||target.some(c=>!countries.includes(c)))return s.status(400).json({error:"Invalid target countries"});
 const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
 let dest;try{dest=new URL(url)}catch{return s.status(400).json({error:'Invalid destination URL'})}
 if(dest.protocol!=='https:'||dest.username||dest.password||!valid(title,120)||!valid(subtitle,200)||!valid(body,20000)||!valid(button,60)||!valid(url,2000)||typeof active!=='boolean'||typeof icon!=='string'||icon.length>400000|| (icon&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(icon)))return s.status(400).json({error:'Invalid advertisement fields; use an HTTPS URL and a PNG, JPEG or WebP icon.'});
 const args=[title,subtitle,icon,body,button,url,active,[...new Set(target)]];
 if(id!=null){if(!/^\d+$/.test(String(id)))return s.sendStatus(400);const r=await db.query('UPDATE inbox_ads SET title=$1,subtitle=$2,icon=$3,body=$4,button=$5,url=$6,active=$7,countries=$8 WHERE id=$9 RETURNING id',[...args,id]);if(!r.rowCount)return s.sendStatus(404)}else await db.query('INSERT INTO inbox_ads(title,subtitle,icon,body,button,url,active,countries) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',args);s.json({ok:true});
 }));
 app.post('/admin-api/ads/:id/delete',wrap(async(q,s)=>{if(q.get('x-ad-admin')!=='1')return s.sendStatus(403);if(!/^\d+$/.test(q.params.id))return s.sendStatus(400);await db.query('DELETE FROM inbox_ads WHERE id=$1',[q.params.id]);s.json({ok:true})}));
}
