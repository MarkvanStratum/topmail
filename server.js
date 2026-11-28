import {legalVersion} from './legal.js';
import {installAdmin} from './admin.js';
import {installSEO} from './seo.js';
import express from 'express';import pg from 'pg';import bcrypt from 'bcryptjs';import helmet from 'helmet';import rateLimit from 'express-rate-limit';import cookieParser from 'cookie-parser';import crypto from 'node:crypto';import nodemailer from 'nodemailer';import {simpleParser} from 'mailparser';
const {DATABASE_URL,MAIL_DOMAIN,INBOUND_SECRET,SMTP_HOST,SMTP_USER,SMTP_PASS,SMTP_PORT='587',PORT='8080',PUBLIC_SIGNUP='false'}=process.env;
if(!DATABASE_URL||!MAIL_DOMAIN||!INBOUND_SECRET||INBOUND_SECRET.length<32)throw Error('Configure DATABASE_URL, MAIL_DOMAIN and a 32+ character INBOUND_SECRET');
const db=new pg.Pool({connectionString:DATABASE_URL});const app=express();app.set('trust proxy',1);
const strictHelmet=helmet();
// Permit Google Ads on public pages, including the registration confirmation.
const adsHelmet=helmet({contentSecurityPolicy:false,crossOriginOpenerPolicy:false,crossOriginEmbedderPolicy:false,crossOriginResourcePolicy:false,originAgentCluster:false,referrerPolicy:{policy:'strict-origin-when-cross-origin'}});
app.use((q,s,n)=>{const privateRoute=/^\/(?:admin(?:[\/-]|$)|api(?:\/|$)|inbound(?:\/|$))/.test(q.path)||/(?:^|\/)(?:login|webmail\.html|recovery|recovery-settings)\/?$/.test(q.path);return (privateRoute?strictHelmet:adsHelmet)(q,s,n)});app.use(cookieParser());app.use(['/api','/inbound'],(q,s,n)=>{s.set({'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'});n()});app.use(express.json({limit:'12mb'}));
await db.query(`CREATE TABLE IF NOT EXISTS users(id bigserial PRIMARY KEY,address text UNIQUE NOT NULL,password text NOT NULL);CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY,uid bigint REFERENCES users(id) ON DELETE CASCADE,expires timestamptz NOT NULL);CREATE TABLE IF NOT EXISTS messages(id bigserial PRIMARY KEY,uid bigint REFERENCES users(id) ON DELETE CASCADE,folder text NOT NULL,sender text NOT NULL,recipient text NOT NULL,subject text NOT NULL,body text NOT NULL,attachments jsonb NOT NULL DEFAULT '[]',created timestamptz DEFAULT now(),seen boolean DEFAULT false);CREATE INDEX IF NOT EXISTS msg_owner ON messages(uid,folder,created);CREATE TABLE IF NOT EXISTS sends(uid bigint,created timestamptz DEFAULT now());`);
await installAdmin(app,db);
await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_hash text; ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version text; ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz; ALTER TABLE sessions ADD COLUMN IF NOT EXISTS signup_pending boolean NOT NULL DEFAULT false');
const wrap=f=>(req,res,next)=>Promise.resolve(f(req,res,next)).catch(next);const hash=s=>crypto.createHash('sha256').update(s).digest('hex');const auth=wrap(async(req,res,next)=>{const t=req.cookies.session;if(!t)return res.sendStatus(401);const r=await db.query('SELECT users.id,address FROM sessions JOIN users ON users.id=sessions.uid WHERE token=$1 AND expires>now()',[hash(t)]);if(!r.rows.length)return res.sendStatus(401);req.user=r.rows[0];if(!['GET','HEAD'].includes(req.method)&&req.get('x-mail-client')!=='1')return res.sendStatus(403);next()});
const limiter=rateLimit({windowMs:900000,limit:15});
async function session(res,id,signup=false){const t=crypto.randomBytes(32).toString('hex');await db.query("INSERT INTO sessions(token,uid,expires,signup_pending) VALUES($1,$2,now()+interval '7 days',$3)",[hash(t),id,signup]);res.cookie('session',t,{httpOnly:true,secure:true,sameSite:'strict',maxAge:604800000});}
app.post('/api/register',limiter,wrap(async(req,res)=>{if(PUBLIC_SIGNUP!=='true')return res.status(403).json({error:'Registration is closed'});const {username,password,acceptTerms}=req.body;if(acceptTerms!=='yes')return res.status(400).json({error:'Please accept the Terms and acknowledge the Privacy Policy'});if(typeof username!=='string'||!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)||['admin','postmaster','abuse','support','security','root'].includes(username)||typeof password!=='string'||password.length<3||Buffer.byteLength(password)>72)return res.status(400).json({error:'Choose a valid username and password of at least 3 characters and at most 72 bytes'});const address=username+'@'+MAIL_DOMAIN;const r=await db.query('INSERT INTO users(address,password,terms_version,terms_accepted_at) VALUES($1,$2,$3,now()) ON CONFLICT DO NOTHING RETURNING id',[address,await bcrypt.hash(password,12),legalVersion]);if(!r.rows.length)return res.status(409).json({error:'Address unavailable'});await session(res,r.rows[0].id,true);res.json({address})}));
app.post('/api/login',limiter,wrap(async(req,res)=>{const {address,password}=req.body;if(typeof address!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)return res.sendStatus(400);const r=await db.query('SELECT * FROM users WHERE address=$1',[address.toLowerCase()]);if(!r.rows.length||!await bcrypt.compare(password,r.rows[0].password))return res.status(401).json({error:'Invalid credentials'});await session(res,r.rows[0].id);res.json({address:r.rows[0].address})}));
// Recovery codes are generated only for authenticated users and stored as hashes.
app.post('/api/recovery/setup',limiter,auth,wrap(async(q,s)=>{
 const {password}=q.body;
 if(typeof password!=='string'||Buffer.byteLength(password)>72)return s.sendStatus(400);
 const r=await db.query('SELECT password FROM users WHERE id=$1',[q.user.id]);
 if(!r.rows.length||!await bcrypt.compare(password,r.rows[0].password))return s.status(403).json({error:'Incorrect password'});
 const code=crypto.randomBytes(24).toString('hex').match(/.{1,8}/g).join('-');
 const updated=await db.query('UPDATE users SET recovery_hash=$1 WHERE id=$2 AND password=$3',[hash(code.replaceAll('-','')),q.user.id,r.rows[0].password]);
 if(!updated.rowCount)return s.status(409).json({error:'Please sign in again'});
 s.json({code});
}));
app.post('/api/recovery/reset',limiter,wrap(async(q,s)=>{
 const {address,code,password}=q.body;
 if(q.get('x-mail-client')!=='1'||typeof address!=='string'||address.length>320||typeof code!=='string'||code.length>100||typeof password!=='string'||password.length<3||Buffer.byteLength(password)>72)return s.status(400).json({error:'Enter a valid address, recovery code and new password'});
 const normalized=code.trim().toLowerCase().replace(/[\s-]/g,'');
 if(!/^[a-f0-9]{48}$/.test(normalized))return s.status(400).json({error:'Invalid address or recovery code'});
 const digest=hash(normalized);const account=await db.query('SELECT id FROM users WHERE address=$1 AND recovery_hash=$2',[address.trim().toLowerCase(),digest]);
 if(!account.rowCount)return s.status(400).json({error:'Invalid address or recovery code'});
 const nextPassword=await bcrypt.hash(password,12);const nextCode=crypto.randomBytes(24).toString('hex').match(/.{1,8}/g).join('-');
 const c=await db.connect();try{await c.query('BEGIN');const r=await c.query('UPDATE users SET password=$1,recovery_hash=$2 WHERE id=$3 AND recovery_hash=$4 RETURNING id',[nextPassword,hash(nextCode.replaceAll('-','')),account.rows[0].id,digest]);if(!r.rowCount){await c.query('ROLLBACK');return s.status(400).json({error:'Invalid address or recovery code'});}await c.query('DELETE FROM sessions WHERE uid=$1',[r.rows[0].id]);await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
 s.clearCookie('session',{httpOnly:true,secure:true,sameSite:'strict'});s.json({code:nextCode});
}));
app.get(['/recovery','/recovery-settings'],(q,s)=>{s.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});s.sendFile(new URL('./public/recovery.html',import.meta.url).pathname)});
app.get('/api/config',(q,s)=>s.json({domain:MAIL_DOMAIN,signup:PUBLIC_SIGNUP==='true'}));app.get('/api/me',auth,(q,s)=>s.json(q.user));app.post('/api/logout',auth,wrap(async(q,s)=>{await db.query('DELETE FROM sessions WHERE token=$1',[hash(q.cookies.session)]);s.clearCookie('session');s.json({ok:true})}));
app.get('/api/messages',auth,wrap(async(q,s)=>{const r=await db.query('SELECT id,folder,sender,recipient,subject,created,seen FROM messages WHERE uid=$1 AND folder=$2 AND (subject ILIKE $3 OR sender ILIKE $3 OR body ILIKE $3) ORDER BY created DESC LIMIT 200',[q.user.id,q.query.folder||'inbox','%'+(q.query.search||'')+'%']);s.json(r.rows)}));
app.get('/api/messages/:id',auth,wrap(async(q,s)=>{const r=await db.query('UPDATE messages SET seen=true WHERE uid=$1 AND id=$2 RETURNING *',[q.user.id,q.params.id]);s.json(r.rows[0]||null)}));
app.post('/api/messages/:id/move',auth,wrap(async(q,s)=>{if(!['trash','inbox','archive','spam'].includes(q.body.folder))return s.sendStatus(400);await db.query('UPDATE messages SET folder=$1 WHERE uid=$2 AND id=$3',[q.body.folder,q.user.id,q.params.id]);s.json({ok:true})}));
const transport=SMTP_HOST?nodemailer.createTransport({host:SMTP_HOST,port:Number(SMTP_PORT),secure:Number(SMTP_PORT)===465,requireTLS:Number(SMTP_PORT)!==465,auth:{user:SMTP_USER,pass:SMTP_PASS}}):null;
app.post('/api/compose',auth,wrap(async(q,s)=>{const {to='',subject='',body='',attachments=[],draft=false}=q.body;if(typeof to!=='string'||typeof subject!=='string'||typeof body!=='string'||subject.length>300||body.length>200000||!Array.isArray(attachments)||attachments.length>5||attachments.some(a=>typeof a.name!=='string'||typeof a.data!=='string'||a.data.length>7000000)||attachments.reduce((n,a)=>n+a.data.length,0)>10000000)return s.sendStatus(400);if(!draft){if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)||!transport)return s.status(400).json({error:'Valid recipient and configured SMTP required'});const c=await db.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock($1::bigint)',[q.user.id]);const r=await c.query("SELECT count(*) FROM sends WHERE uid=$1 AND created>now()-interval '24 hours'",[q.user.id]);if(Number(r.rows[0].count)>=20){await c.query('ROLLBACK');return s.status(429).json({error:'Daily limit reached'});}await c.query('INSERT INTO sends(uid) VALUES($1)',[q.user.id]);await c.query('COMMIT')}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}await transport.sendMail({from:q.user.address,to,subject,text:body,attachments:attachments.map(a=>({filename:a.name,content:Buffer.from(a.data,'base64')}))});}await db.query('INSERT INTO messages(uid,folder,sender,recipient,subject,body,attachments,seen,direction) VALUES($1,$2,$3,$4,$5,$6,$7,true,$8)',[q.user.id,draft?'drafts':'sent',q.user.address,to,subject,body,JSON.stringify(attachments),draft?'draft':'sent']);s.json({ok:true})}));
app.post('/inbound/recipient',wrap(async(q,s)=>{
    const supplied=q.get('authorization')||'';

    if(!crypto.timingSafeEqual(
        Buffer.from(hash(supplied)),
        Buffer.from(hash('Bearer '+INBOUND_SECRET))
    ))return s.sendStatus(403);

    const {recipient}=q.body;

    if(typeof recipient!=='string')
        return s.sendStatus(400);

    const r=await db.query(
        'SELECT id FROM users WHERE address=$1',
        [recipient.toLowerCase()]
    );

    s.json({exists:r.rows.length>0});
}));
app.post('/inbound',wrap(async(q,s)=>{const supplied=q.get('authorization')||'';if(!crypto.timingSafeEqual(Buffer.from(hash(supplied)),Buffer.from(hash('Bearer '+INBOUND_SECRET))))return s.sendStatus(403);const {recipient,raw}=q.body;if(typeof recipient!=='string'||typeof raw!=='string')return s.sendStatus(400);const r=await db.query('SELECT id FROM users WHERE address=$1',[recipient.toLowerCase()]);if(!r.rows.length)return s.sendStatus(404);const m=await simpleParser(Buffer.from(raw,'base64'));const a=m.attachments.filter(x=>x.size<=5000000).slice(0,5).map(x=>({name:x.filename||'attachment',data:x.content.toString('base64')}));await db.query('INSERT INTO messages(uid,folder,sender,recipient,subject,body,attachments,direction) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[r.rows[0].id,'inbox',m.from?.text||'Unknown',recipient,(m.subject||'').slice(0,300),(m.text||'').slice(0,200000),JSON.stringify(a),'received']);s.json({ok:true})}));
app.get('/thank-you',wrap(async(q,s)=>{
 s.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
 const token=q.cookies.session;if(!token)return s.redirect('/login');
 const r=await db.query('UPDATE sessions SET signup_pending=false WHERE token=$1 AND expires>now() AND signup_pending=true RETURNING uid',[hash(token)]);
 if(!r.rows.length)return s.redirect('/login');
 s.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Account created | Topmail</title><link rel="stylesheet" href="/seo.css"><script defer src="/ads-tracking.js?v=20261128-2"></script></head><body><header><a class="brand" href="/">✦ Topmail</a></header><main id="signup-success" data-conversion="${crypto.randomUUID()}"><h1>Your email account has been successfully created.</h1><p>Welcome to Topmail. Your inbox is ready.</p><p><a href="/recovery-settings">Set up password recovery (recommended)</a></p><p><a href="/login">Continue to your inbox</a></p><noscript><p>Use the link above to open your inbox.</p></noscript></main></body></html>`);
}));
installSEO(app,{domain:MAIL_DOMAIN,signup:PUBLIC_SIGNUP==='true'});app.use(express.static('public',{index:false}));app.use((q,s)=>s.status(404).set('X-Robots-Tag','noindex').type('text/plain').send('Page not found'));app.use((err,q,s,n)=>{console.error(err.message);s.status(500).json({error:'Request failed'});});app.listen(Number(PORT),'0.0.0.0');
