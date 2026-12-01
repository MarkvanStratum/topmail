(()=>{
 const lead=document.currentScript.dataset.lead==='1';
 const key='topmail-meta-consent-v1';
 let started=false;
 function read(){try{return localStorage.getItem(key)}catch{return null}}
 function save(v){try{localStorage.setItem(key,v)}catch{}}
 function start(){if(started)return;started=true;
 !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
 fbq('set','autoConfig',false,'29966955472911995');
 fbq('init','29966955472911995');
 fbq('track','PageView');
 if(lead)fbq('track','Lead');
 }
 const control=document.createElement('button');control.type='button';control.textContent='Advertising privacy choices';control.style.cssText='font:inherit;background:none;border:0;text-decoration:underline;cursor:pointer;color:inherit;padding:8px';
 const host=document.querySelector('footer')||document.body;host.append(control);
 function prompt(){if(document.getElementById('meta-consent'))return;
 const box=document.createElement('section');box.id='meta-consent';box.setAttribute('aria-label','Advertising measurement consent');box.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;max-width:620px;margin:auto;z-index:9999;background:white;color:#172033;border:1px solid #aab6c8;border-radius:12px;padding:16px;box-shadow:0 4px 24px #0003;font:15px system-ui';
 const p=document.createElement('p');p.textContent='Allow optional Meta advertising measurement? Meta may receive page visits, registration events and browser/device information. This is not required to use Topmail.';box.append(p);
 for(const [label,value] of [['Accept','yes'],['Decline','no']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='margin:4px 8px 4px 0;padding:8px 16px;cursor:pointer';b.onclick=()=>{save(value);box.remove();if(value==='yes'){if(started&&window.fbq)fbq('consent','grant');else start()}else if(started&&window.fbq)fbq('consent','revoke')};box.append(b)}
 const a=document.createElement('a');a.href='/privacy';a.textContent='Privacy policy';box.append(a);document.body.append(box);
 }
 control.onclick=prompt;
 const choice=read();if(choice==='yes')start();else if(choice!=='no')prompt();
})();
