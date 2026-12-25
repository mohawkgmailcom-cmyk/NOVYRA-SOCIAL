const fs = require('fs');
const raw = process.env.SERVER_URL || '';
let url; try { url = new URL(raw); } catch { throw Error('Set repository variable NOVYRA_SERVER_URL to your public HTTPS server URL'); }
if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw Error('Use HTTPS origin only, without path or credentials');
const config = JSON.parse(fs.readFileSync('capacitor.config.json','utf8'));
config.server = {url: url.origin, cleartext: false};
fs.writeFileSync('capacitor.config.json', JSON.stringify(config,null,2));
