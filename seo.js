import {withMetaPixel} from './meta-pixel.js';
import {extraPages} from "./extra-seo.js";
import {installLegal} from "./legal.js";

import {readFileSync} from "node:fs";
import {catalogs, choose, languageBar, localePath, direction, translate} from "./locales.js";

const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function sourcePages(domain,free){
 const offer=free?'100% free email account':'Personal email account';

 const pages=[
 ['/',
 free?`Free Private Email – We Never Sell or Exploit Your Personal Data`:`${offer} – Create your email address`,
 free
 ? 'Create a free email account without a phone number or ID. No advertising profiles or sale of personal data. Send and receive email with Topmail.'
 : 'Create a personal email address with just a username and password. No phone number or ID required. Send and receive emails from your browser.',
 `Your email. Your privacy. Your freedom.`,
 [
 [free?'100% free to use':'Simple email access',free?'Enjoy your own personal email account completely free of charge. No hidden fees. Just create an account and start using it.':'Create a personal email account and access your inbox directly from your browser.'],
 ['No phone number or ID','Register with a username and password. No SMS verification or mandatory two-factor authentication.'],
 ['Privacy without unnecessary data', 'We do not sell personal data or use it for advertising profiles. We process account and message information to provide email, protect the service and meet legal obligations.'],
 ['Your own email address',`Choose an available username at ${domain}. Your account has a personal inbox, sent messages and drafts.`],
 ['Email from your browser','Read messages, compose plain-text emails, reply, forward and search your mailbox without installing an app.'],
 ['Organise your inbox','Move messages to archive, trash or spam folders. Download attachments from messages you receive.']
 ]],

 ['/create-email-account',
 free?'Create a free email account':'Create an email account',
 free?'Create your free email address with Topmail. No phone number, ID documents or mandatory SMS verification required.':'Learn how to choose an email address and open a personal webmail account.',
 free?'How to create a free email account':'How to create an email account',
 [
 ['Choose your address',`Pick a memorable username. Your address will end in @${domain}. Avoid including sensitive personal details in your username.`],
 ['Choose a strong password','Use a unique password of at least 12 characters. A password manager can help you store it safely. Add an optional recovery email from your account settings.'],
 ['Start using your inbox','After registration, sign in to your mailbox. Use Compose to enter a recipient, subject and message. Send a test message to a trusted contact and ask them to reply.']
 ]],

 ['/webmail',
 'Webmail features and browser email',
 'Explore browser-based email, message folders, search and attachments.',
 'Webmail: your email in a browser',
 [
 ['What is webmail?','Webmail lets you read and send email through a website rather than installing a desktop mail client. You can access it from a compatible browser.'],
 ['Inbox and sent mail','Incoming messages appear in your inbox. Sent messages are stored after submission to the outbound mail provider; submission does not guarantee delivery.'],
 ['Current capabilities','The service supports plain-text messages, single-recipient sending, drafts, attachments and folder management. IMAP and POP access are not currently supported.']
 ]],

 ['/guides/choose-email-address',
 'How to choose a personal email address',
 'Practical advice for choosing a memorable, professional email address.',
 'Choosing a personal email address',
 [
 ['Make it easy to share','A short name or a combination of initials and surname is easier to dictate and remember. Avoid long strings of numbers.'],
 ['Think about your audience','For job applications and professional correspondence, a neutral username is often a better choice than a nickname.'],
 ['Protect your privacy','Avoid using your birth date, phone number or home address in your email username. Use different passwords for different services.']
 ]],

 ['/guides/send-email',
 'How to send an email with an attachment',
 'Learn to compose, address and send an email and attach a file.',
 'How to send an email',
 [
 ['Write your message','Open Compose, enter the recipient address and add a clear subject. Write your message and check the recipient before sending.'],
 ['Add an attachment','Choose a file using the attachment input. Individual files are limited to 5 MB and the combined message size is limited. For large files, consider a trusted file-sharing service.'],
 ['Check delivery','A message in Sent means it was submitted for delivery. If a recipient does not receive it, check the address and ask them to check their spam folder.']
 ]],

 ['/guides/organise-inbox',
 'How to organise your email inbox',
 'Use search, archive, drafts and folders to manage everyday email.',
 'How to organise your inbox',
 [
 ['Archive messages','Move messages you want to keep but no longer need in your inbox to Archive.'],
 ['Find a message','Search by sender, subject or message text within the selected folder. Try a distinctive word if you cannot remember the full subject.'],
 ['Handle unwanted messages','Move suspicious messages to Spam and avoid opening unexpected attachments. The current spam folder is manual, not an automatic spam filter.']
 ]],

 ['/help',
 'Email help and frequently asked questions',
 'Find answers about accounts, attachments, passwords and email delivery.',
 'Email help',
 [
 ['Is Topmail free?',free?'Yes. Topmail is 100% free to use. There are no hidden fees.':'Topmail provides personal email accounts.'],
 ['Do I need a phone number or ID?','No. You can register with just a username and password. No phone number, ID documents, SMS verification or mandatory two-factor authentication is required.'],
 ['Can I send and receive email?','Yes. You can send and receive email online. Delivery may be delayed or filtered by other providers.'],
 ['Can I recover my password?','Yes, if you have verified an external recovery email. Use the Forgot your password link on the sign-in page.'],
 ['Can I use a desktop email client?','Not currently. Access your mailbox through the web interface.'],
 ['Are there sending limits?','Yes. Accounts currently have a limit of 20 outgoing messages per 24 hours.']
 ]]
 ];

 return [...pages,...extraPages(domain,free)];
}

export function installSEO(app,{domain,signup}) {

 const origin = new URL(process.env.SITE_URL || 'https://topmail.fit').origin;
 const brand=process.env.SITE_NAME || 'Topmail';
 const free=process.env.FREE_PLAN==='true';
 const ready=signup && process.env.SEO_INDEXABLE==='true';

 const pages=sourcePages(domain,free);
 installLegal(app,{origin,brand});

 const render=(page,lang)=>{

 const t=x=>translate(lang,x,domain);

 const [path,title,description,h1,sections]=[
 page[0],
 ...page.slice(1,4).map(t),
 page[4].map(a=>a.map(t))
 ];

 const url=origin+localePath(lang,path);

 const links=pages.map(([p,v])=>
 `<a href="${localePath(lang,p)}">${esc(t(v))}</a>`
 ).join('');

 const alternates=Object.keys(catalogs).map(l=>
 `<link rel="alternate" hreflang="${l}" href="${esc(origin+localePath(l,path))}">`
 ).join('')+
 `<link rel="alternate" hreflang="x-default" href="${esc(origin+path)}">`;

 const schema=JSON.stringify({
 '@context':'https://schema.org',
 '@type':'WebPage',
 name:title,
 description,
 url,
 inLanguage:lang,
 isPartOf:{
 '@type':'WebSite',
 name:brand,
 url:origin+'/'
 }
 }).replace(/</g,'\\u003c');

 return `<!doctype html>
<html lang="${lang}" dir="${direction(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">

<title>${esc(title)} | ${esc(brand)}</title>

<meta name="description" content="${esc(description)}">
<meta name="robots" content="${ready?'index,follow':'noindex,follow'}">

<link rel="canonical" href="${esc(url)}">

${alternates}

<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:site_name" content="${esc(brand)}">

<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#1e3a5f">

${process.env.GOOGLE_SITE_VERIFICATION
?`<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}">`
:''}

<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/seo.css">

<script type="application/ld+json">${schema}</script>



</head>

<body class="${path==='/'?'privacy-home':''}">

<a class="skip" href="#content">${esc(t('Skip to content'))}</a>

<header>

<a class="brand" href="${localePath(lang,'/')}"><img class="topmail-mark" src="/favicon.svg" alt=""><span>${esc(brand)}</span></a>

<nav aria-label="Main navigation">
<a href="${localePath(lang,'/webmail')}">${esc(t('Features'))}</a>
<a href="/privacy">Privacy</a>
<a href="${localePath(lang,'/help')}">${esc(t('Help'))}</a>
<a href="${localePath(lang,'/login')}">${esc(t('Sign in'))}</a>
</nav>

${languageBar(lang,path)}

</header>

<main id="content">

${path==='/'?`<section class="privacy-statement" aria-labelledby="privacy-statement-title">
<svg class="privacy-statement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/></svg>
<h2 id="privacy-statement-title">Your personal data is not our business.</h2>
<p class="privacy-promise">No unnecessary data collection. No profiling. No data selling. Ever.</p>
<p class="privacy-detail">We provide email, not advertising profiles. We do not sell your personal data, track your mailbox activity or read your emails for advertising purposes.</p>
<p class="privacy-detail">Our email service is independent of Google. We do not use Google Analytics or Google advertising trackers, and we do not share your mailbox data with Big Tech for advertising purposes.</p>
</section><section class="privacy-hero">
<div class="hero-copy"><p class="eyebrow">${free?'FREE EMAIL · PRIVACY FIRST':'PERSONAL EMAIL · PRIVACY FIRST'}</p>
<h1>Your email.<br>Your privacy.<br><span>Your freedom.</span></h1>
<p class="lead">${free?'Free email':'Personal email'} without a phone number or ID. No advertising profiles. No selling your personal data. Just the email service you need.</p>
<div class="hero-actions"><a class="cta" href="${localePath(lang,'/register')}">${signup?'Create your '+(free?'free ':'')+'email':'View registration status'} →</a><a class="secondary" href="${localePath(lang,'/login')}">Sign in</a></div>
<p class="hero-note">${signup?'Just a username and password.':'New registrations are currently closed.'} ${free?'No subscription fees.':''}</p></div>
<div class="privacy-visual"><div class="visual-top"><span class="visual-mark">✦</span><span>YOUR SPACE ONLINE</span></div><div class="envelope" aria-hidden="true"><svg viewBox="0 0 240 150" fill="none"><rect x="16" y="20" width="208" height="110" rx="18" stroke="currentColor" stroke-width="3"/><path d="m20 30 100 70 100-70M20 120l70-53m130 53-70-53" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="191" cy="111" r="30" fill="#b9f5d5" stroke="#102e35" stroke-width="4"/><path d="m178 111 9 9 17-19" stroke="#102e35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="visual-address">you@${esc(domain)}</div><div class="visual-caption">Your inbox. Not an advertising profile.</div></div></section>
<section class="privacy-pillars" aria-label="Our commitments"><article><span>01 / SIMPLICITY</span><h2>No phone. No ID.</h2><p>Choose a username and password. No mandatory SMS verification or identity documents.</p></article><article><span>02 / PRIVACY</span><h2>No data selling.</h2><p>We do not sell personal data or use your email activity to build advertising profiles.</p></article><article><span>03 / ACCESS</span><h2>${free?'Free means free.':'Email made simple.'}</h2><p>${free?'No paid subscription or hidden fees.':'Access your email directly in your browser.'} Send and receive email online.</p></article></section>
<section class="privacy-explain"><div><p class="eyebrow">TRANSPARENCY BY DESIGN</p><h2>Only the information needed to run your email.</h2></div><div><p>We do not ask for your real name, phone number or identity documents at signup. We store your account details, messages and necessary operational information to deliver email, prevent abuse and meet legal obligations.</p><p>Our website uses HTTPS. Ordinary email is not end-to-end encrypted. Learn exactly what we process and why in our <a href="/privacy">Privacy Policy</a>.</p></div></section>
<section class="privacy-explain" aria-labelledby="advertising-transparency-title"><div><p class="eyebrow">ADVERTISING WITHOUT SURVEILLANCE</p><h2 id="advertising-transparency-title">Free email. Not personal advertising profiles.</h2></div><div><p>Topmail may be supported by advertising, but we do things differently. Think of traditional television advertising: advertisements are shown to a broad audience, rather than individually selected based on private conversations, personal interests or browsing history.</p><p>Advertisements inside Topmail may be shown worldwide or selected using general criteria such as country or campaign availability. We do not read your emails, monitor your mailbox activity for advertising purposes or build personal advertising profiles to determine which advertisements you see.</p><p>We believe advertising can support a free service without compromising the privacy of your correspondence. Learn more in our <a href="/terms">Terms and Conditions</a>.</p></div></section>`:`<section class="hero">

<p class="eyebrow">
${esc(t(path==='/'?(free?'100% FREE EMAIL. ZERO HASSLE.':'EMAIL. ZERO HASSLE.'):'PERSONAL WEBMAIL'))}
</p>

<h1>${esc(h1)}</h1>

<p>${esc(description)}</p>

<a class="cta" href="${localePath(lang,'/register')}">
${esc(t(signup?'Create Email Account Now':'View registration status'))}
</a>

<a class="secondary" href="${localePath(lang,'/login')}">
${esc(t('Sign in'))}
</a>

${path==='/'&&free?`
<p class="status">
<strong>✓ ${esc(t('100% free to use. No hidden fees.'))}</strong>
</p>
`:''}

${path==='/'&&signup?`
<p class="status">
${esc(t('No phone number. No ID documents. Just a username and password.'))}
</p>
`:''}

${!signup?`
<p class="status">
${esc(t('New registrations are currently closed.'))}
</p>
`:''}

</section>`}

${path==='/'?'<h2 class="feature-heading">Everything you need for everyday email</h2>':''}
<div class="sections">

${sections.map(([h,b])=>
`<section>
<h2>${esc(h)}</h2>
<p>${esc(b)}</p>
</section>`
).join('')}

</div>

<section class="resources">

<h2>${esc(t('Explore email resources'))}</h2>

<nav aria-label="Email resources">
${links}
</nav>

</section>

</main>

<footer>
© ${new Date().getFullYear()} ${esc(brand)} ·
<a href="${localePath(lang,'/help')}">${esc(t('Help'))}</a> · <a href="/terms">Terms and Conditions</a> · <a href="/privacy">Privacy Policy</a>
</footer>

</body>
</html>`;

 };

 for(const lang of Object.keys(catalogs))
 for(const page of pages)
 app.get(localePath(lang,page[0]),(q,s)=>{
 s.set('Cache-Control','public, max-age=300');
 s.type('html').send(withMetaPixel(q,s,render(page,lang)));
 });

 app.get('/language/:lang',(q,s)=>{

 const lang=q.params.lang;

 if(!Object.hasOwn(catalogs,lang))
 return s.sendStatus(404);

 const path=String(q.query.path||'/');

 const allowed=[
 ...pages.map(p=>p[0]),
 '/login',
 '/register'
 ];

 s.cookie('language',lang,{
 maxAge:31536000000,
 sameSite:'lax',
 secure:true
 });

 s.set('Cache-Control','no-store')
 .redirect(303,localePath(lang,allowed.includes(path)?path:'/'));

 });

 app.get('/locale-suggestion',(q,s)=>
 s.set('Cache-Control','private, no-store')
 .json({language:choose(q)})
 );

 app.get('/robots.txt',(q,s)=>
 s.type('text/plain').send(
 `User-agent: *
Disallow: /api/
Disallow: /inbound
Disallow: /language/
Disallow: /translations/
Disallow: /admin
Disallow: /admin-api
${ready?'':'# Public pages carry noindex until launch.\n'}Sitemap: ${origin}/sitemap.xml
`
 )
 );

 app.get('/sitemap.xml',(q,s)=>
 s.type('application/xml').send(
 `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ready?Object.keys(catalogs).flatMap(l=>
 pages.map(([p])=>
 `<url><loc>${esc(origin+localePath(l,p))}</loc></url>`
 )
 ).join('')+['/terms','/privacy'].map(p=>`<url><loc>${esc(origin+p)}</loc></url>`).join(''):''}
</urlset>`
 )
 );

 for(const lang of Object.keys(catalogs))
 app.get(
 ['/login','/register']
 .map(p=>localePath(lang,p))
 .concat(lang==='en'?['/webmail.html']:[]),
 (q,s)=>{

 s.set({
 'X-Robots-Tag':'noindex, nofollow',
 'Cache-Control':'no-store'
 });

 let html=readFileSync(
 new URL('./public/webmail.html',import.meta.url),
 'utf8'
 );

 html=html
 .replace('lang="en"',`lang="${lang}" dir="${direction(lang)}"`)
 .replace(
 '</header>',
 languageBar(
 lang,
 q.path.endsWith('register')?'/register':'/login'
 )+'</header>'
 );

 html=html
 .replace(/>([^<>]+)</g,(m,v)=>
 v.trim()?`>${esc(translate(lang,v,domain))}<`:m
 )
 .replace(/placeholder="([^"]+)"/g,(m,v)=>
 `placeholder="${esc(translate(lang,v,domain))}"`
 );

 s.type('html').send(html);

 });

 app.get('/translations/:lang',(q,s)=>
 s.json(
 Object.hasOwn(catalogs,q.params.lang)
 ?catalogs[q.params.lang]
 :{}
 )
 );

}
