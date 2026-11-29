(()=>{
 const key='topmail_ads_choice_v4';
 let choice;try{choice=localStorage.getItem(key)}catch{}
 let loaded=false;
 function load(){if(loaded)return;loaded=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted'});gtag('js',new Date());gtag('set','allow_ad_personalization_signals',false);gtag('config','AW-18599327132',{allow_enhanced_conversions:false});const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id=AW-18599327132';document.head.append(script);
 }
 function microsoftConsent(v){window.uetq.push('consent','update',{ad_storage:v==='yes'?'granted':'denied'})}
 window.uetq=window.uetq||[];
 window.uetq.push('consent','default',{ad_storage:'denied'});
 if(choice==='yes')microsoftConsent(choice);
 const uet=document.createElement('script');uet.async=true;
 uet.src='https://bat.bing.net/bat.js?ti=187301631';
 uet.onload=()=>{if(typeof window.UET!=='function')return;const options={ti:'187301631',enableAutoSpaTracking:false,q:window.uetq};window.uetq=new window.UET(options);window.uetq.push('pageLoad')};
 document.head.append(uet);
 const box=document.createElement('aside');box.className='ads-preferences';box.setAttribute('aria-label','Advertising measurement preferences');const msg=document.createElement('p');msg.textContent='Allow optional Google Ads and Microsoft Advertising measurement of account registrations?';const yes=document.createElement('button'),no=document.createElement('button'),settings=document.createElement('button');yes.textContent='Allow';no.textContent='Decline';settings.textContent='Advertising privacy settings';for(const b of [yes,no,settings])b.type='button';box.append(msg,yes,no);box.hidden=choice==='yes'||choice==='no';settings.onclick=()=>{box.hidden=!box.hidden};function select(v){choice=v;try{localStorage.setItem(key,v)}catch{}box.hidden=true;microsoftConsent(v);if(v==='yes')load();else if(loaded){gtag('consent','update',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});location.reload()}}yes.onclick=()=>select('yes');no.onclick=()=>select('no');document.body.append(box,settings);if(choice==='yes')load();
})();
