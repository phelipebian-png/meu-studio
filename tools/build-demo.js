#!/usr/bin/env node
/* Gera a pasta demo/ a partir do app real (index.html, sw.js, manifest).
   Uso: node tools/build-demo.js        (grava)
        node tools/build-demo.js --check (falha se demo/ estiver desatualizada)
   O código do app é o MESMO; só mudam caminhos (../), título, manifest, service worker
   e o carregamento de demo/demo.js, que dá chaves de armazenamento próprias. */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=path.join(root,'demo');
const check=process.argv.includes('--check');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function rep(a,b){const n=html.split(a).length-1;if(n!==1)throw new Error('trecho esperado 1x, achei '+n+': '+a);html=html.replace(a,()=>b)}
rep('<link rel="apple-touch-icon" href="icon-180.png">','<link rel="apple-touch-icon" href="icon-180.png">');
rep('<meta name="apple-mobile-web-app-title" content="Ana Bianzeno">','<meta name="apple-mobile-web-app-title" content="Salão Demo">');
rep('<title>Ana Bianzeno</title>','<title>Salão · Demonstração</title>');
/* identidade da Ana (logo, telas de abertura do iPhone) não vai para a demo: ela usa ícones e abertura próprios, genéricos */
html=html.replace(/<link rel="apple-touch-startup-image"[^>]*>\n/g,'');
html=html.replace(/<img class="gl"[^>]*>/,'<div class="gw">Salão</div>');
rep('url(fonts/inter.woff2)','url(../fonts/inter.woff2)');

rep('<script src="agendar/core.js"></script>','<script src="demo.js"></script>\n<script src="../agendar/core.js"></script>');
/* o app real traz listas prontas com os materiais, preços e despesas da Ana: na demo ficam vazias */
function emptyList(name){const re=new RegExp('var '+name+'=\\[[\\s\\S]*?\\];\\n');const m=html.match(re);if(!m)throw new Error('lista não achada: '+name);html=html.replace(m[0],()=>'var '+name+'=[];\n')}
['PRESET_ITEMS','P_KIT','P_GEN','PRESET_SVC','PRESET_FIX'].forEach(emptyList);
rep('Ex.: Studio Ana Flávia','Ex.: Studio Lavanda');
rep('Carregar despesas da Ana','Carregar despesas');
rep('Carregar os 20 materiais da Ana e os consumos dos procedimentos?','Carregar materiais?');
{const m=html.match(/function presetCard\(\)\{[\s\S]*?\n\}\n/);if(!m)throw new Error('presetCard não achada');html=html.replace(m[0],()=>'function presetCard(){return \'\'}\n')}

html=html.replace(/\/\* -+ materiais padrão da Ana[^*]*\*\//,'/* materiais padrão */');
const leak=html.match(/Ana\b|Bluwe|Helen Color|UZE|Colorama|Impala|Risqu|Johnson|Descarpack|CutiNutri|Repos/g);
if(leak)throw new Error('sobrou texto da Ana na demo: '+[...new Set(leak)].join(', '));
const ver=(html.match(/var APP_VERSION='v(\d+)'/)||[])[1];
if(!ver)throw new Error('APP_VERSION não achado');
const man=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
man.name='Salão · Demonstração';man.short_name='Salão Demo';man.description='Versão de demonstração do Salão, com dados fictícios.';
man.id='./';man.start_url='./';man.scope='./';
man.background_color='#000000';man.theme_color='#000000';
const sw=`const C='demo-v${ver}',F=['./','index.html','manifest.webmanifest','demo.js','../agendar/index.html','../agendar/core.js','../fonts/inter.woff2','icon-180.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>r.ok?caches.open(C).then(c=>c.put(u,r)):0).catch(()=>0))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('demo-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
`;
const files={'index.html':html,'manifest.webmanifest':JSON.stringify(man,null,1)+'\n','sw.js':sw};
let bad=0;
for(const [n,c] of Object.entries(files)){
  const p=path.join(out,n);
  if(check){if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==c){console.error('desatualizado: demo/'+n);bad=1}}
  else fs.writeFileSync(p,c);
}
if(check&&bad){console.error('Rode: node tools/build-demo.js');process.exit(1)}
console.log(check?'demo/ está em dia':'demo/ gerada (cache demo-v'+ver+')');
