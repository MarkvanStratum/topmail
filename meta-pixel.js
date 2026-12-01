import helmet from 'helmet';
const policy=helmet.contentSecurityPolicy({directives:{imgSrc:["'self'",'data:','https://www.facebook.com'],styleSrc:["'self'","'unsafe-inline'"],scriptSrc:["'self'",'https://connect.facebook.net'],connectSrc:["'self'",'https://www.facebook.com','https://connect.facebook.net']}});
export function withMetaPixel(req,res,html,lead=false){
 policy(req,res,()=>{});
 res.set('Referrer-Policy','no-referrer');
 return html.replace('</head>',`<script defer src="/meta-pixel-client.js" data-lead="${lead?'1':'0'}"></script></head>`);
}
