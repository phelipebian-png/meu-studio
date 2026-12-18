/* Lógica da página pública de agendamento (sem servidor). Também usada pelo app e nos testes.
   Link: formato binário compacto (v2) + deflate quando disponível. Links antigos (v1, JSON) continuam abrindo. */
(function(root){
  var STEP=30, NOTICE=120, HORIZON=21, U=5;
  function pad(n){return String(n).padStart(2,'0')}
  function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function tmin(t){var p=(t||'').split(':');return p.length<2||p[0]===''?null:(+p[0])*60+(+p[1])}
  function hhmm(m){return pad(Math.floor(m/60))+':'+pad(m%60)}
  function parseIso(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])}

  /* ---------- base64url / bytes ---------- */
  function bytesToB64(u8){var s='';for(var i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);var b=(typeof btoa==='function'?btoa(s):Buffer.from(s,'binary').toString('base64'));return b.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function b64ToBytes(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var bin=(typeof atob==='function'?atob(s):Buffer.from(s,'base64').toString('binary')),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
  function utf8(s){return typeof TextEncoder!=='undefined'?new TextEncoder().encode(s):new Uint8Array(Buffer.from(s,'utf8'))}
  function unutf8(u){return typeof TextDecoder!=='undefined'?new TextDecoder().decode(u):Buffer.from(u).toString('utf8')}
  /* v1 (JSON) */
  function b64e(s){return bytesToB64(utf8(s))}
  function b64d(s){return unutf8(b64ToBytes(s))}

  /* ---------- dias ---------- */
  function dayNum(y,m,d){return Math.round((Date.UTC(y,m-1,d)-Date.UTC(2020,0,1))/864e5)}
  function numToIso(n){var d=new Date(Date.UTC(2020,0,1+n));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  function isoToNum(s){var p=s.split('-');return dayNum(+p[0],+p[1],+p[2])}

  /* ---------- binário ---------- */
  function W(){this.a=[]}
  W.prototype.b=function(n){this.a.push(n&255)};
  W.prototype.v=function(n){n=Math.max(0,Math.round(n));while(n>=128){this.a.push((n&127)|128);n=Math.floor(n/128)}this.a.push(n)};
  W.prototype.s=function(s){var u=utf8(String(s||''));this.v(u.length);for(var i=0;i<u.length;i++)this.a.push(u[i])};
  function R(u){this.u=u;this.i=0}
  R.prototype.b=function(){if(this.i>=this.u.length)throw new Error('fim');return this.u[this.i++]};
  R.prototype.v=function(){var n=0,m=1,x;do{x=this.b();n+=(x&127)*m;m*=128}while(x&128);return n};
  R.prototype.s=function(){var l=this.v();if(this.i+l>this.u.length)throw new Error('fim');var o=this.u.slice(this.i,this.i+l);this.i+=l;return unutf8(o)};
  function dn(m){return Math.floor(m/U)}   /* para baixo, em unidades de 5 min */
  function up(m){return Math.ceil(m/U)}
  function mergeIv(list){
    var a=list.map(function(x){return [dn(x[0]),up(x[1])]}).sort(function(x,y){return x[0]-y[0]}),out=[];
    a.forEach(function(x){var l=out[out.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else out.push(x.slice())});
    return out;
  }
  /* data: {g:'AAAA-MM-DD', days, n, w, wk:[7×(null|{s,e,bs,be})], sv:[[nome,preço,dur]], b:{data:[[ini,fim]]}} */
  function toBytes(d){
    var w=new W(), g=isoToNum(d.g), days=d.days||HORIZON;
    w.b(2); w.v(g); w.b(days); w.s(d.n||'');
    var dg=String(d.w||'').replace(/\D/g,''); w.v(dg.length);
    for(var i=0;i<dg.length;i+=2){var hi=+dg[i],lo=i+1<dg.length?+dg[i+1]:0;w.b(hi*16+lo)}
    for(var k=0;k<7;k++){
      var c=d.wk[k];
      if(!c||!(c.e>c.s)){w.b(0);continue}
      var br=c.bs!=null&&c.be!=null&&c.be>c.bs;
      w.b(br?2:1); w.v(dn(c.s)); w.v(up(c.e)); if(br){w.v(dn(c.bs));w.v(up(c.be))}
    }
    w.v(d.sv.length);
    d.sv.forEach(function(s){w.s(s[0]);w.v(Math.round((+s[1]||0)*100));w.b(Math.min(255,Math.max(1,Math.round((+s[2]||60)/U))))});
    var keys=[];for(var j=0;j<days;j++){var kk=numToIso(g+j);if(d.b&&d.b[kk]&&d.b[kk].length)keys.push([j,mergeIv(d.b[kk])])}
    w.v(keys.length); var prev=0;
    keys.forEach(function(e){w.v(e[0]-prev);prev=e[0];w.v(e[1].length);var pe=0;e[1].forEach(function(iv){w.v(iv[0]-pe);w.v(iv[1]-iv[0]);pe=iv[1]})});
    /* opcional, no fim: caixa de pedidos online (links antigos não têm; leitores antigos ignoram) */
    if(d.sid){w.b(1);w.s(d.sid)}
    return new Uint8Array(w.a);
  }
  function fromBytes(u){
    var r=new R(u); if(r.b()!==2)throw new Error('versão');
    var g=r.v(), days=r.b(), n=r.s(), nd=r.v(), dg='';
    for(var i=0;i<nd;i+=2){var x=r.b();dg+=Math.floor(x/16);if(i+1<nd)dg+=(x%16)}
    var wk=[];
    for(var k=0;k<7;k++){
      var f=r.b(); if(!f){wk.push(null);continue}
      var s=r.v()*U,e=r.v()*U,o={s:s,e:e,bs:null,be:null}; if(f===2){o.bs=r.v()*U;o.be=r.v()*U} wk.push(o);
    }
    var sv=[],ns=r.v(); for(var q=0;q<ns;q++){var nm=r.s(),pr=r.v()/100,du=r.b()*U;sv.push([nm,pr,du])}
    var b={},nb=r.v(),idx=0;
    for(var z=0;z<nb;z++){idx+=r.v();var cnt=r.v(),pe=0,l=[];for(var y=0;y<cnt;y++){var st=pe+r.v(),ln=r.v();l.push([st*U,(st+ln)*U]);pe=st+ln}b[numToIso(g+idx)]=l}
    if(!sv.length)throw new Error('vazio');
    var sid='';try{if(r.i<u.length&&r.b()===1)sid=r.s()}catch(e){sid=''}
    return {v:2,g:numToIso(g),days:days,n:n,w:dg,wk:wk,sv:sv,b:b,sid:sid};
  }
  function canZip(){return typeof CompressionStream!=='undefined'&&typeof Response!=='undefined'}
  function canUnzip(){return typeof DecompressionStream!=='undefined'&&typeof Response!=='undefined'}
  function pipe(u8,Ctor){var cs=new Ctor('deflate-raw'),w=cs.writable.getWriter();w.write(u8);w.close();return new Response(cs.readable).arrayBuffer().then(function(b){return new Uint8Array(b)})}
  /* devolve '#k=…' (sem compressão) ou '#z=…' (deflate), o que ficar menor */
  function pack(d){
    var raw=toBytes(d), plain='k='+bytesToB64(raw);
    if(!canZip())return Promise.resolve(plain);
    return pipe(raw,CompressionStream).then(function(z){var c='z='+bytesToB64(z);return c.length<plain.length?c:plain}).catch(function(){return plain});
  }
  /* aceita 'k=…', 'z=…' ou 'd=…' (v1). Promise → dados ou null */
  function unpack(frag){
    var m=/^([kzd])=([A-Za-z0-9_-]+)/.exec(frag||''); if(!m)return Promise.resolve(null);
    try{
      if(m[1]==='d')return Promise.resolve(decodeV1(m[2]));
      var u=b64ToBytes(m[2]);
      if(m[1]==='k')return Promise.resolve(fromBytes(u));
      if(!canUnzip())return Promise.resolve({unsupported:true});
      return pipe(u,DecompressionStream).then(fromBytes).catch(function(){return null});
    }catch(e){return Promise.resolve(null)}
  }
  function decodeV1(s){
    try{
      var o=JSON.parse(b64d(s)); if(!(o&&o.v===1&&Array.isArray(o.sv)&&o.sv.length))return null;
      var wk=[],ws=tmin(o.ws),we=tmin(o.we);
      for(var i=0;i<7;i++)wk.push((o.wd||[]).indexOf(i)>=0&&ws!=null&&we!=null&&we>ws?{s:ws,e:we,bs:null,be:null}:null);
      return {v:1,g:iso(new Date(o.t||Date.now())),days:o.days||30,n:o.n||'',w:o.w||'',wk:wk,sv:o.sv,b:o.b||{}};
    }catch(e){return null}
  }

  /* ---------- horários livres ---------- */
  function slots(data,date,dur,now){
    now=now||new Date();
    var d=parseIso(date), c=data.wk&&data.wk[d.getDay()];
    if(!c||!(c.e>c.s))return [];
    var busy=((data.b&&data.b[date])||[]).slice(), out=[], lim=null;
    if(c.bs!=null&&c.be!=null&&c.be>c.bs)busy.push([c.bs,c.be]);
    if(date===iso(now))lim=now.getHours()*60+now.getMinutes()+NOTICE;
    for(var t=c.s;t+dur<=c.e;t+=STEP){
      if(lim!=null&&t<lim)continue;
      var ok=true; for(var i=0;i<busy.length;i++){if(t<busy[i][1]&&busy[i][0]<t+dur){ok=false;break}}
      if(ok)out.push(t);
    }
    return out;
  }
  function days(data,dur,now){
    now=now||new Date(); var out=[], n=Math.min(data.days||HORIZON,HORIZON);
    for(var i=0;i<n;i++){var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i),k=iso(d);out.push({date:k,d:d,free:slots(data,k,dur,now)})}
    return out;
  }

  /* ---------- mensagem do WhatsApp ---------- */
  function clean(s){return String(s||'').replace(/[|\n\r\s]+/g,' ').trim()}
  function brl(n){return 'R$ '+(+n||0).toFixed(2).replace('.',',')}
  function br(date){return date.split('-').reverse().join('/')}
  function totals(list){var d=0,p=0;(list||[]).forEach(function(s){d+=+s[2]||0;p+=+s[1]||0});return {dur:d,price:p}}
  function durTxt(m){var h=Math.floor(m/60),r=m%60;return h?(r?h+'h'+pad(r):h+'h'):m+' min'}
  /* sv = um serviço [nome,preço,dur] ou uma lista deles */
  function message(data,sv,date,t,nome,dayLabel,appUrl){
    var list=Array.isArray(sv[0])?sv:[sv], tt=totals(list), svLine;
    if(list.length===1)svLine='💄 Serviço: '+clean(list[0][0])+' ('+list[0][2]+' min · '+brl(list[0][1])+')\n';
    else svLine='💄 Serviços:\n'+list.map(function(s){return '• '+clean(s[0])+' ('+s[2]+' min · '+brl(s[1])+')'}).join('\n')+'\n⏱ Total: '+durTxt(tt.dur)+' · '+brl(tt.price)+'\n';
    return 'Oi! 💅 Quero agendar '+(list.length>1?'estes serviços':'um horário')+':\n'+
      '👤 Nome: '+clean(nome)+'\n'+svLine+
      '📅 Dia: '+dayLabel+' ('+br(date)+')\n'+
      '🕒 Horário: '+hhmm(t)+'\n'+
      'Pode confirmar? 💖\n\n🔖 ag:'+date.replace(/-/g,'')+'-'+hhmm(t).replace(':','')+(appUrl?'\n\n👉 Para a profissional, toque para aceitar no app:\n'+appUrl+'#p='+encReq(date,t,list.map(function(s){return s[0]}),nome):'');
  }
  /* svc: nome ou lista de nomes (separados por ¦ no código) */
  function encReq(date,t,svc,nome){var names=(Array.isArray(svc)?svc:[svc]).map(function(x){return clean(x).replace(/¦/g,' ')}).join('¦');return bytesToB64(utf8('ag:'+date.replace(/-/g,'')+'-'+hhmm(t).replace(':','')+'|'+names+'|'+clean(nome)))}
  function decReq(tok){try{return unutf8(b64ToBytes(tok))}catch(e){return ''}}
  function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim()}
  var MES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  function plausible(y,m,d){var x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d}
  /* Lê o pedido de forma tolerante. services = nomes cadastrados no app (opcional).
     Devolve {date,time,service,name,code,found} — campos não achados ficam vazios. */
  function parseRequest(text,services,now){
    now=now||new Date();
    var t=String(text||'').replace(/[​-‏‪-‮⁠﻿]/g,'').replace(/ /g,' ').replace(/[‘’]/g,"'").replace(/：/g,':').replace(/[*_~`]/g,'').replace(/\r/g,'');
    var r={date:'',time:'',service:'',services:[],name:'',code:false}, m;
    /* 1) código curto (ag:20261208-0900) ou o formato antigo (ag:2026-12-08T09:00|Serviço|Nome) */
    m=/(?:^|[^a-z])ag\s*[:=]?\s*(\d{4})[-\/. ]?(\d{2})[-\/. ]?(\d{2})[\sT_.-]*(\d{1,2})\s*[:h.]?\s*(\d{2})/i.exec(t);
    if(m&&plausible(+m[1],+m[2],+m[3])&&+m[4]<24&&+m[5]<60){r.date=m[1]+'-'+m[2]+'-'+m[3];r.time=pad(+m[4])+':'+m[5];r.code=true;
      var old=/^\s*\|([^|\n]*)\|([^\n]*)/.exec(t.slice(m.index+m[0].length)); if(old){r.service=old[1].trim();r.name=old[2].trim()}}
    /* 2) data pelas linhas legíveis */
    if(!r.date){
      m=/(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4}|\d{2})(?!\d)/.exec(t);
      if(m){var y=+m[3];if(y<100)y+=2000;if(plausible(y,+m[2],+m[1]))r.date=y+'-'+pad(+m[2])+'-'+pad(+m[1])}
      if(!r.date){
        var nt=norm(t); m=new RegExp('(\\d{1,2})\\s*(?:de\\s+)?('+MES.join('|')+')(?:\\s*(?:de\\s+)?(\\d{4}))?').exec(nt);
        if(m){var mm=MES.indexOf(m[2])+1,yy=m[3]?+m[3]:now.getFullYear();
          if(!m[3]&&new Date(yy,mm-1,+m[1])<new Date(now.getFullYear(),now.getMonth(),now.getDate()-1))yy++;
          if(plausible(yy,mm,+m[1]))r.date=yy+'-'+pad(mm)+'-'+pad(+m[1])}
      }
      if(!r.date){m=/(\d{1,2})\s*\/\s*(\d{1,2})(?![\d\/])/.exec(t);if(m){var y2=now.getFullYear();if(plausible(y2,+m[2],+m[1]))r.date=y2+'-'+pad(+m[2])+'-'+pad(+m[1])}}
    }
    /* 3) horário */
    if(!r.time){
      m=/(?:🕒|hor[aá]rio|[àa]s)\s*[:\-]?\s*(\d{1,2})\s*(?::|h|\.)\s*(\d{2})?/i.exec(t)||/(?:^|[^\d])(\d{1,2})\s*:\s*(\d{2})(?!\d)/.exec(t)||/(?:^|[^\d])(\d{1,2})\s*h(?![a-z])/i.exec(t);
      if(m&&+m[1]<24&&(!m[2]||+m[2]<60))r.time=pad(+m[1])+':'+(m[2]||'00');
    }
    /* 4) serviço(s): lista com • (mensagem nova), nomes conhecidos no texto, ou a linha "Serviço:" */
    var list=[];
    if(r.service){list=r.service.split('¦').map(function(x){return x.trim()}).filter(Boolean)}
    else{
      var bl=[],re=/^[ \t]*[•·\-*▪◦]\s*([^\n]+)$/gm,bm;
      while((bm=re.exec(t)))bl.push(bm[1].replace(/\s*\([^)]*\)\s*$/,'').trim());
      if(bl.length&&/servi[cç]os/i.test(t))list=bl.filter(Boolean);
      if(!list.length){
        var nt2=norm(t),hits=[];
        (services||[]).forEach(function(n){var k=norm(n);if(k&&nt2.indexOf(k)>=0)hits.push(n)});
        hits=hits.filter(function(n){var k=norm(n);return !hits.some(function(o){var ko=norm(o);return ko.length>k.length&&ko.indexOf(k)>=0})});
        if(hits.length)list=hits.sort(function(a,b){return nt2.indexOf(norm(a))-nt2.indexOf(norm(b))});
      }
      if(!list.length){var lab=/servi[cç]o\s*:?\s*([^\n]+)/i.exec(t);if(lab){var one=lab[1].replace(/^[\s💄:\-]+/,'').replace(/\s*\(.*$/,'').trim();if(one)list=[one]}}
    }
    r.services=list; r.service=list.join(' + ');
    /* 5) nome */
    if(!r.name){
      m=/(?:👤\s*)?nome\s*:\s*([^\n]+)/i.exec(t)||/aqui\s+[ée]\s+(?:a\s+|o\s+)?([^\n!.💅,;]+?)(?:\s*(?:gostaria|quero|queria|preciso|vou|pode)|[!.💅,;\n]|$)/i.exec(t);
      if(m)r.name=m[1].replace(/\s+(?:servi[cç]o|dia|hor[aá]rio|pode|👤|💄|📅|🕒).*$/i,'').replace(/[^\p{L}\p{N}\s'.-]/gu,'').replace(/\s+/g,' ').trim();
    }
    r.found=(r.date?1:0)+(r.time?1:0)+(r.service?1:0)+(r.name?1:0);
    return r;
  }
  function waDigits(p){var d=String(p||'').replace(/\D/g,'').replace(/^0+/,'');if(d.length===10||d.length===11)d='55'+d;return d}
  var api={totals:totals,durTxt:durTxt,STEP:STEP,NOTICE:NOTICE,HORIZON:HORIZON,pack:pack,unpack:unpack,toBytes:toBytes,fromBytes:fromBytes,slots:slots,days:days,message:message,parseRequest:parseRequest,waDigits:waDigits,hhmm:hhmm,iso:iso,brl:brl,tmin:tmin,norm:norm,decReq:decReq,parseIso:parseIso,legacyEncode:function(o){return b64e(JSON.stringify(o))}};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.AG=api;
})(this);
