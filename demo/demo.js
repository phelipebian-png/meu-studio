/* Modo DEMONSTRAÇÃO do Salão.
   Carregado ANTES do app. Usa chaves de armazenamento próprias (localStorage, IndexedDB e cache do
   service worker), diferentes das do app real, e gera dados fictícios com datas relativas a hoje.
   Nada aqui lê ou escreve nos dados do app real. */
(function(){
'use strict';
var CF=window.STUDIO_CFG=window.STUDIO_CFG||{};
CF.demo=true;
CF.key='meustudio.demo.v1';
CF.instKey='meustudio.demo.inst';
CF.lockKey='meustudio.demo.lock';
CF.idb='studio-demo-photos';
CF.cachePrefix='demo-';
CF.sw='sw.js';
CF.agendar='../agendar/?demo=1';
/* restauração pedida: apaga só as chaves DA DEMO antes do app carregar (o app regrava ao sair da página, por isso não dá para apagar na hora) */
try{if(localStorage.getItem('meustudio.demo.reset')==='1'){localStorage.removeItem(CF.key);localStorage.removeItem('meustudio.demo.tip');localStorage.removeItem('meustudio.demo.reset')}}catch(e){}

function pad(n){return String(n).padStart(2,'0')}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function addDays(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d}
function ds(n){return iso(addDays(n))}
function hm(m){return pad(Math.floor(m/60))+':'+pad(m%60)}
function tm(t){var p=t.split(':');return +p[0]*60+ +p[1]}
function rnd(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- dados ---------- */
var STOCK=[
 ['i1','Gel construtor 25 g','g',18,10,70,25,1],
 ['i2','Primer sem ácido 11 ml','ml',2.4,3,45,11,1],
 ['i3','Base e top coat gel 15 ml','ml',22,8,38,15,1],
 ['i4','Esmalte em gel (coleção) 15 ml','ml',0,0,22,15,0],
 ['i5','Algodão 100 g','g',60,30,22,100,1],
 ['i6','Lixas (kit 10)','un',6,4,28,10,1],
 ['i7','Luvas descartáveis (caixa 100)','un',34,40,40,100,1],
 ['i8','Acetona 1 L','ml',620,200,18,1000,1]
];
var SVC=[
 ['s1','Manicure',45,45,'#e879a9',14,[['i4',0.4],['i8',8],['i5',0.5]]],
 ['s2','Pedicure',60,60,'#a78bfa',28,[['i4',0.4],['i8',10],['i5',0.8],['i7',2]]],
 ['s3','Mão e pé',100,100,'#60a5fa',14,[['i4',0.8],['i8',15],['i5',1.2],['i7',2]]],
 ['s4','Alongamento em gel',190,150,'#34d399',21,[['i1',1.5],['i2',0.3],['i3',0.6],['i4',0.4],['i6',0.2],['i7',2]]],
 ['s5','Manutenção de alongamento',140,120,'#fbbf24',21,[['i1',1],['i2',0.3],['i3',0.5],['i4',0.4],['i6',0.2],['i7',2]]],
 ['s6','Esmaltação em gel',70,60,'#fb923c',15,[['i2',0.3],['i3',0.6],['i4',0.4],['i6',0.1],['i7',2]]],
 ['s7','Banho de gel',120,90,'#f87171',21,[['i1',1],['i2',0.3],['i3',0.5],['i4',0.4],['i6',0.2],['i7',2]]],
 ['s8','Remoção',35,30,'#2dd4bf',0,[['i8',10],['i5',0.5]]],
 ['s9','Nail art (por unha)',8,15,'#e879a9',0,[]]
];
/* id, nome, telefone fictício, status, aniversário (offset em dias ou ano-mês-dia), obs */
var CLIENTS=[
 ['c1','Camila Ribeiro','(11) 90000-0101','vip','1991-03-14','Gosta de francesinha e cores nude.'],
 ['c2','Beatriz Montenegro','(11) 90000-0102','vip','1994-07-22','Sempre pontual. Prefere unhas curtas e quadradas.'],
 ['c3','Larissa Duarte','(11) 90000-0103','ativo','1989-11-02','Pede nail art em todas as manutenções.'],
 ['c4','Juliana Prado','(11) 90000-0104','ativo','1996-01-30','Comprou pacote de manutenções.'],
 ['c5','Fernanda Lacerda','(11) 90000-0105','ativo','1990-09-09',''],
 ['c6','Patrícia Nogueira','(11) 90000-0106','ativo','1985-05-18','Gosta de tons terrosos.'],
 ['c7','Renata Albuquerque','(11) 90000-0107','ativo','1993-12-05',''],
 ['c8','Mariana Teixeira','(11) 90000-0108','ativo','1998-04-27','Indicada pela Camila.'],
 ['c9','Aline Carvalho','(11) 90000-0109','ativo','1992-08-16','Está sem vir há um tempo.'],
 ['c10','Vanessa Moura','(11) 90000-0110','ativo','1995-02-11','Já faltou uma vez sem avisar.'],
 ['c11','Daniela Siqueira','(11) 90000-0111','novo','1997-10-20','Veio pelo Instagram.'],
 ['c12','Luiza Bragança','(11) 90000-0112','novo','2000-06-03',''],
 ['c13','Gabriela Fontes','(11) 90000-0113','ativo','1988-01-25','Prefere atendimento pela manhã.'],
 ['c14','Tatiane Rocha','(11) 90000-0114','inativo','1991-07-07','Mudou de bairro.']
];

function makeSeed(){
  var R=rnd(+iso(new Date()).replace(/-/g,''));
  var now=new Date(), nowMin=now.getHours()*60+now.getMinutes();
  var rate={'Crédito':3.5,'Débito':1.5};
  function fee(m,v){return Math.round(v*(rate[m]||0))/100}
  var S={v:1,demoDay:iso(new Date()),clients:[],appts:[],cash:[],stock:[],stockLog:[],services:[],blocks:[],fixed:[],wait:[],templates:null};
  /* estoque e serviços */
  STOCK.forEach(function(r){S.stock.push({id:r[0],name:r[1],unit:r[2],qty:r[3],min:r[4],track:!!r[7],packPrice:r[5],packQty:r[6],cost:r[5]/r[6]})});
  var itemById={};S.stock.forEach(function(i){itemById[i.id]=i});
  SVC.forEach(function(r){S.services.push({id:r[0],name:r[1],price:r[2],dur:r[3],color:r[4],ret:r[5],uses:r[6].map(function(u){return {itemId:u[0],qty:u[1]}})})});
  var svcByName={};S.services.forEach(function(s){svcByName[s.name]=s});
  /* clientes */
  var bdays={c5:3,c13:11};
  CLIENTS.forEach(function(r){
    var bd=r[4];if(bdays[r[0]]!=null){var d=addDays(bdays[r[0]]);bd=(1990+(+r[0].slice(1)%8))+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
    S.clients.push({id:r[0],name:r[1],phone:r[2],birthday:bd,status:r[3],notes:r[5],pk:[],ft:{},an:{allergy:'',uses:'',size:'',health:''}});
  });
  var cl={};S.clients.forEach(function(c){cl[c.id]=c});
  cl.c2.ft={shape:'Quadrado curto',tech:'Esmaltação em gel',color:'Nude rosado',len:'Curto',notes:'Sem nail art.'};
  cl.c1.ft={shape:'Amendoado',tech:'Alongamento em gel',color:'Francesinha',len:'Médio',notes:'Faz manutenção a cada 3 semanas.'};
  cl.c3.ft={shape:'Stiletto curto',tech:'Banho de gel',color:'Cores vivas',len:'Médio',notes:'Pede arte nas unhas anelares.'};
  cl.c6.an.allergy='Alergia a acrilato (usar só gel)';
  cl.c6.an.uses='Usa anticoncepcional';
  cl.c13.an.health='Gestante (3º trimestre): evitar produtos com cheiro forte.';
  cl.c8.ref='c1';cl.c12.ref='c1';
  /* atendimentos */
  var slotsStart=[540,630,780,900,990]; /* 09:00 10:30 13:00 15:00 16:30 */
  function hoursOf(date){var dow=new Date(date+'T12:00:00').getDay();return dow===0?{s:540,e:840}:{s:540,e:dow===6?1020:1140}}
  var BRK=[720,780];
  function limits(date){
    var h=hoursOf(date),out=[];
    slotsStart.forEach(function(st,i){
      if(st<h.s||st>=h.e)return;
      var nx=slotsStart[i+1]||h.e;if(nx>h.e)nx=h.e;
      if(st<BRK[0]&&nx>BRK[0]&&dow(date)!==0)nx=BRK[0];
      out.push([st,nx-st]);
    });
    return out;
  }
  function dow(date){return new Date(date+'T12:00:00').getDay()}
  function matCost(sv){return Math.round(sv.uses.reduce(function(c,u){return c+u.qty*itemById[u.itemId].cost},0)*100)/100}
  function stockUsed(sv){return sv.uses.map(function(u){var it=itemById[u.itemId];return it.track?{itemId:u.itemId,qty:u.qty,cost:it.cost}:{itemId:u.itemId,qty:u.qty,cost:it.cost,nt:1}})}
  var seq=0,busy={},used={};
  function mk(o){
    var sv=svcByName[o.svc];
    busy[o.date+o.start]=1;used[o.date+o.cid]=1;
    var a={id:'a'+(++seq),status:o.status||'agendado',clientId:o.cid,date:o.date,time:hm(o.start),service:sv.name,price:o.price!=null?o.price:sv.price,notes:o.notes||'',dur:sv.dur,alerted:false,nudged:false};
    if(o.dep){a.dep=o.dep;a.depPaid=!!o.depPaid;if(o.depPaid){var ce={id:'cd'+seq,type:'in',date:o.depDate||o.date,amount:o.dep,method:'Pix',fee:0,desc:'Sinal — '+cl[o.cid].name+' — '+sv.name,apptId:a.id,dep:true};S.cash.push(ce);a.depCashId=ce.id}}
    if(o.conf)a.conf='ok';
    if(o.noshow)a.noshow=true;
    if(a.status==='concluido'){
      a.stockUsed=stockUsed(sv);a.matCost=matCost(sv);
      if(o.pkg){a.pkId='pk1'}
      else{
        var m=o.method||['Pix','Pix','Crédito','Débito','Dinheiro'][Math.floor(R()*5)];
        var rest=Math.max(0,a.price-(a.depPaid?a.dep:0));
        if(rest>0)S.cash.push({id:'cc'+seq,type:'in',date:a.date,amount:rest,method:m,fee:fee(m,rest),desc:cl[o.cid].name+' — '+sv.name+(a.depPaid?' (restante)':''),apptId:a.id});
      }
    }
    S.appts.push(a);return a;
  }
  var REG=['c1','c1','c2','c2','c3','c3','c4','c5','c6','c7','c8','c13','c10','c11','c12'];
  var RANDOM_SVC=['s1','s1','s2','s3','s4','s5','s5','s6','s6','s6','s7','s7','s8'];
  function pick(a){return a[Math.floor(R()*a.length)]}

  function plan(date,n,status,startFrom){
    var lim=limits(date),taken={},c=0,g=0;
    while(c<n&&g++<40&&lim.length){
      var slot=lim[Math.floor(R()*lim.length)];
      if(taken[slot[0]]||busy[date+slot[0]])continue;
      if(startFrom!=null&&slot[0]<=startFrom)continue;
      var el=RANDOM_SVC.map(function(id){return S.services.filter(function(s){return s.id===id})[0]}).filter(function(s){return s.dur<=slot[1]});
      if(!el.length)continue;
      var sv=pick(el),cid=pick(REG);
      if(used[date+cid])continue;
      if(date===ds(5)&&slot[0]<990&&slot[0]+sv.dur>900)continue;
      used[date+cid]=1;taken[slot[0]]=1;c++;
      var o={cid:cid,date:date,start:slot[0],svc:sv.name,status:status};
      mk(o);
    }
  }
  /* pedido que veio pelo link */
  mk({cid:'c12',date:ds(2),start:630,svc:'Manicure',status:'agendado',notes:'Pedido pelo link',dep:0});
  used[ds(2)+'c12']=1;
  /* pacote da Juliana: 2 das 4 sessões já usadas */
  S.clients.filter(function(c){return c.id==='c4'})[0].pk=[{id:'pk1',name:'Pacote 4 manutenções',svc:'Manutenção de alongamento',left:2,total:4,price:480,date:ds(-30)}];
  S.cash.push({id:'cpk',type:'in',date:ds(-30),amount:480,method:'Pix',fee:0,desc:'Pacote 4 manutenções — Juliana Prado',pkg:true});
  [-23,-9].forEach(function(n){mk({cid:'c4',date:ds(n),start:780,svc:'Manutenção de alongamento',status:'concluido',pkg:true})});
  /* quem está sem vir há tempo */
  mk({cid:'c9',date:ds(-55),start:900,svc:'Manutenção de alongamento',status:'concluido',method:'Pix'});
  mk({cid:'c14',date:ds(-95),start:540,svc:'Esmaltação em gel',status:'concluido',method:'Crédito'});
  /* faltou e cancelou */
  mk({cid:'c10',date:ds(-12),start:990,svc:'Alongamento em gel',status:'cancelado',noshow:true});
  mk({cid:'c7',date:ds(-4),start:540,svc:'Pedicure',status:'cancelado'});
  /* últimos 42 dias */
  for(var i=-42;i<=-1;i++){var d=ds(i),dw=dow(d);plan(d,dw===0?1:2+Math.floor(R()*3),'concluido')}
  /* hoje */
  var today=ds(0),tcli=['c3','c5','c1','c2','c8'],tsvc=['Esmaltação em gel','Manicure','Manutenção de alongamento','Banho de gel','Alongamento em gel'],ti=0;
  var tl=limits(today);
  slotsStart.forEach(function(st,i){
    var lm=tl.filter(function(x){return x[0]===st})[0];if(!lm)return;
    var sv=svcByName[tsvc[i]];if(sv.dur>lm[1]){sv=S.services.filter(function(s){return s.dur<=lm[1]&&s.id!=='s9'&&s.id!=='s8'})[0]}
    if(!sv)return;
    var done=st+sv.dur<=nowMin;
    mk({cid:tcli[i],date:today,start:st,svc:sv.name,status:done?'concluido':'agendado',conf:!done&&i%2===0,dep:i===4?60:0,depPaid:i===4,depDate:ds(-3),notes:i===1?'Cliente pediu cor nude':''});
  });
  /* próximos dias */
  for(var j=1;j<=14;j++){
    var dd=ds(j),dw2=dow(dd);
    if(j===3){continue} /* dia bloqueado abaixo */
    plan(dd,dw2===0?1:(j<=7?2+Math.floor(R()*2):1+Math.floor(R()*2)),'agendado');
  }
  S.appts.filter(function(a){return a.status==='agendado'&&a.date>today}).forEach(function(a,k){
    if(k%3===0)a.conf='ok';
    var c=cl[a.clientId];
    if(c.status==='novo'&&!a.dep){a.dep=Math.round(a.price*0.3);a.depPaid=k%2===0;if(a.depPaid){var ce={id:'cs'+a.id,type:'in',date:ds(-1),amount:a.dep,method:'Pix',fee:0,desc:'Sinal — '+c.name+' — '+a.service,apptId:a.id,dep:true};S.cash.push(ce);a.depCashId=ce.id}}
  });
  /* lista de espera */
  S.wait.push({id:'w1',clientId:'c11',svc:'Alongamento em gel',note:'Prefere sábado de manhã',added:ds(-2)});
  S.wait.push({id:'w2',clientId:'c13',svc:'Mão e pé',note:'Qualquer manhã da semana que vem',added:ds(-1)});
  /* bloqueios: um dia inteiro e um horário */
  S.blocks.push({id:'b1',date:ds(3),all:true,s:'',e:'',note:'Dia de curso',rep:0,to:''});
  S.blocks.push({id:'b2',date:ds(5),all:false,s:'15:00',e:'16:30',note:'Dentista',rep:0,to:''});
  /* despesas fixas e saídas do caixa */
  S.fixed=[{id:'f1',name:'Aluguel da sala',amount:550,every:1},{id:'f2',name:'Internet',amount:100,every:1},{id:'f3',name:'Imposto MEI',amount:75,every:1},{id:'f4',name:'Trocar brocas da retífica',amount:90,every:6}];
  [[-38,'Reposição de gel e primer',240,'Material','Pix'],[-20,'Esmaltes em gel (4 cores)',88,'Material','Crédito'],[-9,'Luvas e algodão',62,'Material','Pix'],[-26,'Anúncio no Instagram',50,'Marketing','Crédito'],[-14,'Transporte para curso',34,'Transporte','Dinheiro'],[-3,'Lixas e acetona',57,'Material','Débito']].forEach(function(r,k){
    S.cash.push({id:'co'+k,type:'out',date:ds(r[0]),amount:r[2],method:r[4],fee:0,desc:r[1],cat:r[3]});
  });
  /* histórico de movimento do estoque */
  S.stockLog=[
    {id:'l1',ts:Date.now()-86400000*20,itemId:'i1',name:'Gel construtor 25 g',unit:'g',delta:25,after:25,reason:'Reposição',apptId:''},
    {id:'l2',ts:Date.now()-86400000*3,itemId:'i2',name:'Primer sem ácido 11 ml',unit:'ml',delta:-0.3,after:2.4,reason:'Atendimento: Camila Ribeiro — Manutenção de alongamento',apptId:''}
  ];
  /* configurações */
  var wk=[];for(var k=0;k<7;k++){wk.push(k===0?{on:true,s:'09:00',e:'14:00',bs:'',be:''}:{on:true,s:'09:00',e:k===6?'17:00':'19:00',bs:k===6?'':'12:00',be:k===6?'':'13:00'})}
  S.settings={studioName:'Studio Lavanda',waNum:'5511900000000',pixKey:'contato@studiolavanda.exemplo',feeCredit:3.5,feeDebit:1.5,loyaltyN:8,loyaltyPrize:'Esmaltação em gel grátis',remind:30,workDays:[0,1,2,3,4,5,6],workStart:'09:00',workEnd:'19:00',week:wk};
  seedPhotos();
  return S;
}

/* ---------- fotos de exemplo (desenhadas na hora, sem arquivos) ---------- */
function nailPic(w,pal,shape){
  var cv=document.createElement('canvas');cv.width=cv.height=w;var x=cv.getContext('2d'),k=w/960;
  var g=x.createLinearGradient(0,0,w,w);g.addColorStop(0,'#f4e9ee');g.addColorStop(1,'#e2d7ef');x.fillStyle=g;x.fillRect(0,0,w,w);
  for(var i=0;i<5;i++){
    var cx=(120+i*180)*k,top=(220+Math.abs(i-2)*60)*k,nw=120*k,nh=(300-Math.abs(i-2)*20)*k;
    x.save();x.translate(cx,top+nh/2);x.rotate((i-2)*0.06);
    var f=x.createLinearGradient(-nw,-nh/2,nw,nh/2);f.addColorStop(0,pal[i%pal.length][0]);f.addColorStop(1,pal[i%pal.length][1]);
    x.fillStyle=f;x.beginPath();
    var r=shape==='square'?14*k:nw/2;
    x.moveTo(-nw/2,nh/2);x.lineTo(-nw/2,-nh/2+r);x.quadraticCurveTo(-nw/2,-nh/2,-nw/2+r,-nh/2);x.lineTo(nw/2-r,-nh/2);x.quadraticCurveTo(nw/2,-nh/2,nw/2,-nh/2+r);x.lineTo(nw/2,nh/2);
    x.quadraticCurveTo(0,nh/2+40*k,-nw/2,nh/2);x.fill();
    x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(-nw/5,-nh/6,nw/10,nh/5,0,0,7);x.fill();
    if(i===2&&shape!=='square'){x.fillStyle='rgba(255,255,255,.85)';for(var s=0;s<4;s++){x.beginPath();x.arc(-10*k+s*14*k,nh/4-s*10*k,5*k,0,7);x.fill()}}
    x.restore();
  }
  return cv;
}
function toBlob(cv){return new Promise(function(r){cv.toBlob(r,'image/jpeg',0.82)})}
function seedPhotos(){
  if(!window.indexedDB)return;
  var P={a:[['#f3b6c9','#e879a9'],['#f6d3de','#e8a1bd']],b:[['#ede0d4','#d9bfa6']],c:[['#c9b6f2','#8f72ef'],['#9be0d0','#34b99f'],['#f9d27a','#f2a33a']]};
  var defs=[
    ['c1',-6,'Alongamento amendoado',P.a,'round'],['c1',-27,'Francesinha',P.b,'round'],
    ['c2',-10,'Esmaltação nude',P.b,'square'],
    ['c3',-8,'Banho de gel com arte',P.c,'round'],['c3',-29,'Cores vivas',P.c.slice().reverse(),'round'],['c3',-41,'Stiletto curto',P.a,'round']
  ];
  var r=indexedDB.open(CF.idb,1);
  r.onupgradeneeded=function(){var s=r.result.createObjectStore('photos',{keyPath:'id'});s.createIndex('clientId','clientId')};
  r.onsuccess=function(){
    var db=r.result;
    Promise.all(defs.map(function(d,i){var c=nailPic(960,d[3],d[4]),t=nailPic(320,d[3],d[4]);return Promise.all([toBlob(c),toBlob(t)]).then(function(b){return {id:'p'+i,clientId:d[0],date:ds(d[1]),caption:d[2],ts:Date.now()+i,blob:b[0],thumb:b[1]}})})).then(function(list){
      var tx=db.transaction('photos','readwrite'),s=tx.objectStore('photos');s.clear();list.forEach(function(p){s.put(p)});
      tx.oncomplete=function(){db.close()};tx.onerror=tx.onabort=function(){db.close()};
    });
  };
}
function clearPhotos(cb){
  if(!window.indexedDB)return cb();
  var fin=0,done=function(){if(!fin){fin=1;cb()}};setTimeout(done,1500);
  try{var r=indexedDB.deleteDatabase(CF.idb);r.onsuccess=r.onerror=r.onblocked=done}catch(e){done()}
}

CF.seed=makeSeed;

/* ---------- avisos e restauração ---------- */
CF.hojeTop=function(){
  var off=false;try{off=localStorage.getItem('meustudio.demo.tip')==='1'}catch(e){}
  if(off)return '';
  return '<div class="card" id="demoTip" style="border-color:var(--acc)"><b>👋 Bem-vinda à demonstração</b><div class="note" style="margin:6px 0 10px">Este é um studio de exemplo, já com clientes, agenda, caixa e estoque preenchidos (tudo fictício). Pode mexer à vontade: marque um atendimento como concluído, cadastre uma cliente, veja o Caixa e o Estoque. Nada disso afeta nenhum app real.</div><div class="stack"><button class="btn sm" data-act="demoTipOff">Entendi</button><button class="btn sm sec" data-act="demoReset">Restaurar dados de exemplo</button></div></div>';
};
CF.settingsHtml=function(){
  return '<details class="cfg" data-cfg="demo" open><summary><span class="cfg-t">Demonstração</span><span class="cfg-s">dados fictícios</span></summary><div class="cfg-b"><p class="note">Todos os nomes, telefones e valores deste app são inventados e as datas se ajustam a cada dia. Se bagunçar tudo, é só restaurar.</p><div class="stack"><button class="btn sec" data-act="demoReset">Restaurar dados de exemplo</button></div></div></details>';
};
var armed=0;
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act="demoReset"],[data-act="demoTipOff"]');if(!b)return;
  e.stopPropagation();e.preventDefault();
  if(b.getAttribute('data-act')==='demoTipOff'){try{localStorage.setItem('meustudio.demo.tip','1')}catch(er){}var t=document.getElementById('demoTip');if(t)t.remove();return}
  if(!armed){armed=1;b.textContent='Toque de novo para confirmar';setTimeout(function(){armed=0},4000);return}
  try{localStorage.setItem('meustudio.demo.reset','1')}catch(er){}
  clearPhotos(function(){location.reload()});
},true);

function tag(){
  var d=document.createElement('div');d.id='demoTag';d.textContent='DEMONSTRAÇÃO · dados fictícios';
  d.style.cssText='position:fixed;bottom:calc(env(safe-area-inset-bottom) + 70px);left:50%;transform:translateX(-50%);z-index:9;font:600 9px/1 var(--sans,system-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--mut);opacity:.75;pointer-events:none;white-space:nowrap';
  document.body.appendChild(d);
}
if(document.body)tag();else document.addEventListener('DOMContentLoaded',tag);
})();
