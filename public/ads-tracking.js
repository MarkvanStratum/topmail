(()=>{
window.dataLayer=window.dataLayer||[];
let loaded=false;
function load(){if(loaded)return;loaded=true;window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtm.js?id=GTM-W7KMXSCF';document.head.append(script)}
window.topmailRegistration=()=>{load();window.dataLayer.push({event:'topmail_registration'});};
// Do not load the container for an existing authenticated mailbox session.
async function init(){if(document.getElementById('mail')){try{const r=await fetch('/api/me');if(r.ok)return}catch{}}load()}
init();
})();
