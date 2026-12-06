/* Lógica da página pública de agendamento (sem servidor). Também usada nos testes. */
(function(root){
  var STEP=30, NOTICE=120, HORIZON=30;
  function pad(n){return String(n).padStart(2,'0')}
  function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function tmin(t){var p=(t||'').split(':');return p.length<2||p[0]===''?null:(+p[0])*60+(+p[1])}
  function hhmm(m){return pad(Math.floor(m/60))+':'+pad(m%60)}
  function b64e(s){var u=unescape(encodeURIComponent(s));var b=(typeof btoa==='function'?btoa(u):Buffer.from(u,'binary').toString('base64'));return b.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var u=(typeof atob==='function'?atob(s):Buffer.from(s,'base64').toString('binary'));return decodeURIComponent(escape(u))}
  function encode(o){return b64e(JSON.stringify(o))}
  function decode(s){try{var o=JSON.parse(b64d(s));return o&&o.v===1&&Array.isArray(o.sv)&&o.sv.length?o:null}catch(e){return null}}
  /* horários de início livres para um serviço de `dur` minutos em `date` (AAAA-MM-DD) */
  function slots(data,date,dur,now){
    now=now||new Date();
    var p=date.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);
    if((data.wd||[]).indexOf(d.getDay())<0)return [];
    var ws=tmin(data.ws),we=tmin(data.we); if(ws==null||we==null||we<=ws)return [];
    var busy=(data.b&&data.b[date])||[], out=[], lim=null;
    if(date===iso(now))lim=now.getHours()*60+now.getMinutes()+NOTICE;
    for(var t=ws;t+dur<=we;t+=STEP){
      if(lim!=null&&t<lim)continue;
      var ok=true; for(var i=0;i<busy.length;i++){if(t<busy[i][1]&&busy[i][0]<t+dur){ok=false;break}}
      if(ok)out.push(t);
    }
    return out;
  }
  function days(data,dur,now){
    now=now||new Date(); var out=[];
    for(var i=0;i<(data.days||HORIZON);i++){var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i),k=iso(d);out.push({date:k,d:d,free:slots(data,k,dur,now)})}
    return out;
  }
  function clean(s){return String(s||'').replace(/[|\n\r\s]+/g,' ').trim()}
  function brl(n){return 'R$ '+(+n||0).toFixed(2).replace('.',',')}
  function message(data,sv,date,t,nome,dayLabel){
    var p=date.split('-');
    return 'Oi! Aqui é '+clean(nome)+' 💅 Gostaria de agendar:\n'+
      '💄 '+sv[0]+' ('+sv[2]+' min · '+brl(sv[1])+')\n'+
      '📅 '+dayLabel+'\n🕒 '+hhmm(t)+'\n'+
      'Pode confirmar? 💖\n\n🔖 ag:'+date+'T'+hhmm(t)+'|'+clean(sv[0])+'|'+clean(nome);
  }
  function parseRequest(text){
    var m=/ag:(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})\|([^|\n]*)\|([^\n]*)/.exec(text||'');
    return m?{date:m[1],time:m[2],service:m[3].trim(),name:m[4].trim()}:null;
  }
  function waDigits(p){var d=String(p||'').replace(/\D/g,'').replace(/^0+/,'');if(d.length===10||d.length===11)d='55'+d;return d}
  var api={STEP:STEP,NOTICE:NOTICE,HORIZON:HORIZON,encode:encode,decode:decode,slots:slots,days:days,message:message,parseRequest:parseRequest,waDigits:waDigits,hhmm:hhmm,iso:iso,brl:brl,tmin:tmin};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.AG=api;
})(this);
