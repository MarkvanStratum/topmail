import geoip from 'geoip-lite';
import {isIP} from 'node:net';
import {countries} from './countries.js';
const valid = new Set(countries);
export function signupCountry(ip){
  try { if(typeof ip !== 'string' || !isIP(ip)) return null;
    const code=geoip.lookup(ip)?.country;
    return valid.has(code)?code:null;
  } catch { return null; }
}
