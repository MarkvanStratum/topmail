(()=>{
const key='topmail_ads_consent';let choice;try{choice=localStorage.getItem(key)}catch{};
window.dataLayer=window.dataLayer||[];
let loaded=false;
function load(){if(loaded)return;loaded=true;window.dataLayer.push({ 'gtm.start':Date.now(),event:'gtm.js'});const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtm.js?id=GTM-W7KMXSCF';document.head.append(script)}
function consent(value){choice=value;try{localStorage.setItem(key,value)}catch{};if(value==='yes')load();else if(loaded)location.reload()}
window.topmailRegistration=()=>{if(choice==='yes')window.dataLayer.push({event:'topmail_registration'});};
// Do not load the container for an existing authenticated mailbox session.
async function init(){if(document.getElementById('mail')){try{const r=await fetch('/api/me');if(r.ok)return}catch{}}
if(choice==='yes')load();
const box=document.createElement('aside');const msg=document.createElement('span');msg.textContent='Allow optional Google Ads measurement to help us understand sign-ups? ';const yes=document.createElement('button');yes.textContent='Allow';const no=document.createElement('button');no.textContent='Decline';const settings=document.createElement('button');settings.textContent='Advertising privacy settings';settings.type='button';yes.type=no.type='button';box.append(msg,yes,no);box.hidden=choice==='yes'||choice==='no';settings.onclick=()=>{box.hidden=!box.hidden};yes.onclick=()=>{consent('yes');box.hidden=true};no.onclick=()=>{consent('no');box.hidden=true};document.body.append(box,settings)}
init();
})();
