import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../'+file, import.meta.url), 'utf8');
const css = read('admin/css/admin.css');
const js = read('admin/js/admin.js');
const palette = Object.fromEntries([...css.matchAll(/--admin-([\w-]+):\s*(#[\da-f]{6});/gi)].map(m=>[m[1],m[2]]));
function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(pair => parseInt(pair,16)/255);
  return channels.reduce((sum,v,i)=>sum+[0.2126,0.7152,0.0722][i]*
    (v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4),0);
}
function check(fg,bg) {
  const [dark,light]=[luminance(fg),luminance(bg)].sort((a,b)=>a-b);
  assert((light+0.05)/(dark+0.05)>=4.5,fg+' on '+bg);
}
for (const surface of ['bg','card-bg','card-bg-soft']) {
  for (const ink of ['text','muted','accent','danger']) check(palette[ink],palette[surface]);
}
check(palette.success,palette['success-bg']);
check(palette['notice-text'],palette['notice-bg']);
check(palette['notice-accent'],palette['notice-bg']);
assert.notEqual(palette['card-bg'],palette['card-bg-soft']);

// Exercise the actual theme loader without a browser session or private settings.
const overrides=new Map();
const style={setProperty:(key,value)=>overrides.set(key,value),removeProperty:key=>overrides.delete(key)};
const apply=vm.runInNewContext(js.slice(js.indexOf('function readableAdminColor'),js.indexOf('async function loadAdminTheme'))+'\napplyAdminTheme',{document:{documentElement:{style}}});
apply({admin_color_card:'#333333',admin_color_text:'#eeeeee',admin_color_muted:'#888888',admin_color_accent:'#c7a96b'});
assert.equal(overrides.size,0);
apply({admin_color_card:'#f8fafc',admin_color_text:'#172639'});
assert.equal(overrides.get('--admin-card-bg'),'#f8fafc');
assert.equal(overrides.has('--admin-card-bg-soft'),false);
check(overrides.get('--admin-text'),palette['card-bg-soft']);
apply({});
assert.equal(overrides.size,0);

const template=read('docs/admin-page-template.html');
const assets=template.match(/(?:css\/admin\.css|js\/admin\.js)\?v=[\w-]+/g);
assert.equal(assets.length,2);
for(const file of readdirSync(new URL('../admin/',import.meta.url)).filter(name=>name.endsWith('.html'))){
  const html=read('admin/'+file);
  if(!html.includes('admin-wrapper') && !html.includes('css/admin.css')) continue;
  assert(html.includes(assets[0]),file+' shared CSS');
  if(file!=='index.html') assert(html.includes(assets[1]),file+' shared JS');
}
console.log('PASS admin contrast, legacy overrides and shared asset versions');
