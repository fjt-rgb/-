const fs=require('fs');const SRC='/Users/neo/git/web-wework-connect-mobile_20260826/src';
const r=require('./reachable.json');
let s=fs.readFileSync(SRC+'/app.config.ts','utf8').replace('export default','module.exports=');const m={exports:{}};new Function('module',s)(m);const c=m.exports;
const all=[...c.pages];for(const p of c.subpackages)for(const q of p.pages)all.push(p.root+'/'+q);
function title(p){try{const t=fs.readFileSync(SRC+'/'+p+'.config.ts','utf8');const mm=t.match(/navigationBarTitleText\s*:\s*['"`]([^'"`]*)/);return mm?mm[1]:''}catch{try{const t=fs.readFileSync(SRC+'/'+p+'.json','utf8');const mm=t.match(/navigationBarTitleText"\s*:\s*"([^"]*)/);return mm?mm[1]:''}catch{return '?'}}}
const MOD=[
['00-app','^(main/|pages/page-tabBar|pages/me|pages/index/(guide|me)|subpages/search-city|pages/subpackage/(success|secondMenu|sidebar|template|attachment)|native/)'],
['01-components','^compon/'],
['10-home-data','^pages/subpackage/calendar|^subpages/mission|^star-maps/|^subpacket/'],
['20-interconnect','^subpages/(union|connect|stream)/'],
['30-customer','^subpages/customer/|^pages/subpackage/(groupchat|employee|coupon/|order|market)'],
['40-enterprise','^subpages/(management|team)/|^pages/subpackage/(safety-center|tag|business-center|roles)'],
['50-task','^subpages/task/'],
['60-shop','^subpages/(poi|shop)/|^pages/subpackage/place'],
['70-ip-equipment','^subpages/(ip|equipment)/'],
['80-commerce','^subpages/(product|activitys)/|^pages/subpackage/(transaction|coupons)'],
['90-content','^subpages/(source|content|channel)/'],
];
const out={};const lines=['| 路由 | 标题 | 模块 | 新版可达 | 距入口跳数 |','|---|---|---|---|---|'];
for(const p of all){const mod=(MOD.find(([k,re])=>new RegExp(re).test(p))||['-'])[0];const reach=p in r.dist;
 lines.push(`| \`${p}\` | ${title(p)} | ${mod} | ${reach?'是':'否'} | ${reach?r.dist[p]:''} |`);
 if(reach){(out[mod]=out[mod]||[]).push(`${p}\t${title(p)}`)}}
fs.writeFileSync('pagemap.md',lines.join('\n')+'\n');
for(const k in out){fs.writeFileSync('mod-'+k+'.txt',out[k].join('\n')+'\n');console.log(k,out[k].length)}
