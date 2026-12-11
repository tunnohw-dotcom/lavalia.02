'use strict';
(function(){
var CFG=window.LAVALIA||{};
function WAnum(){return String((S&&S.cfg&&S.cfg.whatsapp)||CFG.WHATSAPP||'').replace(/\D/g,'');}
function BANKtxt(){return String((S&&S.cfg&&S.cfg.bank)||CFG.BANK||'');}
function CARDon(){return !!((S&&S.cfg&&S.cfg.cardEnabled)||CFG.CARD_PAYMENTS);}
var configured=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY)&&!/TU-PROYECTO|TU-CLAVE/.test(String(CFG.SUPABASE_URL)+String(CFG.SUPABASE_ANON_KEY));
var sb=null;
if(configured&&window.supabase){sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
/* Estado en memoria: solo lo que ESTA persona tiene permiso de ver (lo decide la base de datos). */
var S={cfg:{kilo:22,minKg:4,per:22,gain:2,goal:20},services:[],users:[],orders:[],vouchers:[],staff:[]};
var me=null,photoCache={},seen=null;
function CL(){return me;}
function isStaff(u){return !!u&&(u.role==='empleado'||u.role==='administrador');}
function userById(id){if(me&&me.id===id)return me;for(var i=0;i<S.users.length;i++)if(S.users[i].id===id)return S.users[i];return null;}
function resetData(){S.users=[];S.orders=[];S.vouchers=[];S.staff=[];seen=null;photoCache={};}

var $=function(s){return document.querySelector(s);};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function money(n){return '$'+Number(n||0).toLocaleString('es-MX',{maximumFractionDigits:2});}
function kgf(n){return Number(n).toFixed(1);}
function fdate(t){return new Date(t).toLocaleDateString('es-MX',{day:'numeric',month:'short'});}
function fbirth(s){var p=String(s).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s;}
var P={back:'<path d="M15 5l-7 7 7 7"/>',pin:'<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',card:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18"/>',swap:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>',cash:'<rect x="3" y="7" width="18" height="11" rx="3"/><circle cx="12" cy="12.5" r="2.5"/>',drop:'<circle cx="9" cy="14" r="5"/><circle cx="17" cy="8" r="3"/><circle cx="18" cy="17" r="2"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',leaf:'<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19l8-8"/>'};
function ic(n,s){s=s||20;return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>';}

var STAT=[['requested','Por recolectar'],['collected','Recolectada'],['washing','En lavado'],['ready','Lista'],['onway','En camino'],['delivered','Entregada']];
var CSTEP=[['Pedida','Pasamos por tu ropa'],['Recolectada','La pesamos y registramos al recogerla'],['En lavado','La estamos dejando impecable'],['Lista','Ya puedes ver tu total y pagar'],['En camino','Tu repartidor va hacia tu casa'],['Entregada','Limpia, doblada y con olor a fresco']];
function sIdx(k){for(var i=0;i<STAT.length;i++)if(STAT[i][0]===k)return i;return 0;}
function pill(k){return '<span class="pill s-'+k+'">'+STAT[sIdx(k)][1]+'</span>';}
var SLOTS=['9 – 11 am','11 am – 1 pm','3 – 5 pm','5 – 7 pm'];
var AROMAS=[['none','Ninguno'],['helado','Helado'],['coco','Coco vainilla'],['floral','Floral'],['probar','Quiero escoger']];
function aromaName(k){for(var i=0;i<AROMAS.length;i++)if(AROMAS[i][0]===k)return AROMAS[i][1];return 'Ninguno';}
var DN=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],DF=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function days(){var a=[];for(var i=0;i<5;i++){var d=new Date();d.setDate(d.getDate()+i);a.push({k:i===0?'Hoy':DN[d.getDay()],n:d.getDate(),full:(i===0?'hoy ':i===1?'mañana ':'el ')+DF[d.getDay()]+' '+d.getDate()+' de '+MN[d.getMonth()]});}return a;}
function fmt12(v){var p=String(v).split(':'),h=+p[0],m=p[1];return((h%12)||12)+':'+m+(h<12?' am':' pm');}
function find(id){for(var i=0;i<S.orders.length;i++)if(S.orders[i].id===id)return S.orders[i];return null;}
function myOrders(){var u=CL();return u?S.orders.filter(function(o){return o.uid===u.id;}):[];}

function ptsFor(t){var c=S.cfg;return c.per>0?Math.floor(t/c.per)*c.gain:0;}
function calc(kg,items){
  var c=S.cfg,billed=Math.max(kg,c.minKg),base=Math.round(billed*c.kilo*100)/100,ex=0,lines=[];
  S.services.forEach(function(sv){var q=items[sv.id]||0;if(q>0){ex+=q*sv.p;lines.push({l:sv.g+' · '+sv.l,q:q,p:sv.p});}});
  var total=base+ex;return{billed:billed,base:base,ex:ex,lines:lines,total:total,pts:ptsFor(total)};}

var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validBirth(b){if(!b)return false;var d=new Date(b);return !isNaN(d)&&d<=new Date()&&d.getFullYear()>=1900;}
function defC(){return{tab:'home',screen:null,oid:null,req:{day:0,slot:'asap',aroma:'none'},pm:'transfer'};}
var ui={pv:{},spProof:{},spRef:{},role:'cliente',auth:'welcome',c:defC(),e:{tab:'tareas',emp:null},a:{tab:'pedidos'},w:null,rmsg:null,boot:true,conn:'connecting'};
function roleFromHash(){return (location.hash||'')==='#personal'?'personal':'cliente';}
ui.role=roleFromHash();

var tt=null;
function say(m){var t=$('#toast');t.textContent=m;clearTimeout(tt);tt=setTimeout(function(){t.textContent='';},3600);}
function val(id){var e=$('#'+id);return e?String(e.value||'').trim():'';}
/* ---------- tiempos y seguimiento ---------- */
var ETA_MAX=45*60000;
function etaLeft(o){return Math.ceil((o.created+ETA_MAX-Date.now())/60000);}

function bootView(){return '<div class="phone dark"><div class="row"><span class="logo">'+ic('drop',22)+'</span><span style="font:600 28px var(--display)">lavalia</span></div><p style="margin-top:40px;font-weight:700">Conectando…</p></div>';}
function setupView(){return '<div class="phone"><div class="card stack"><span class="h3">Falta configurar la app</span><p class="small muted b">Abre el archivo <b>config.js</b> y pon la dirección (URL) y la clave pública de tu proyecto de Supabase. Los pasos están en el README.</p></div></div>';}
function authRecovery(){
  var st='style="background:#1E2E4F;border-color:#31487A;color:#fff"';
  return '<div class="phone dark"><div class="row"><span class="logo">'+ic('drop',22)+'</span><span style="font:600 28px var(--display)">lavalia</span></div>'+
   '<div class="stack-s" style="margin-top:6px"><h1 class="h1" style="color:#D9E1F1">Nueva contraseña</h1><p style="font-weight:600;opacity:.9">Escribe la contraseña que vas a usar de ahora en adelante.</p></div>'+
   '<form class="stack" id="npf" novalidate><div class="field"><label for="np1" style="color:#8FB3E2">Nueva contraseña (mínimo 8)</label><input id="np1" type="password" autocomplete="new-password" '+st+'></div>'+
   '<div class="field"><label for="np2" style="color:#8FB3E2">Repite la contraseña</label><input id="np2" type="password" autocomplete="new-password" '+st+'></div>'+
   '<button type="submit" class="btn light" data-act="newpass">Guardar contraseña</button></form></div>';}
function authCheck(){
  return '<div class="phone dark"><div class="row"><span class="logo">'+ic('drop',22)+'</span><span style="font:600 28px var(--display)">lavalia</span></div>'+
   '<div class="stack" style="margin-top:30px"><h1 class="h1" style="color:#D9E1F1">Revisa tu correo</h1><p style="font-weight:600;opacity:.9">Te enviamos un enlace a <b>'+esc(ui.checkEmail||'')+'</b> para confirmar tu cuenta. Después regresa aquí e inicia sesión.</p>'+
   '<button type="button" class="btn light" data-act="authmode" data-m="login">Ir a iniciar sesión</button></div></div>';}
function staffLoginView(){
  var st='style="background:#1E2E4F;border-color:#31487A;color:#fff"';
  var note=me&&!isStaff(me)?'<div class="warn">'+ic('warn',20)+'<span>Tienes una sesión de cliente abierta. Entra con tu cuenta del personal para continuar.</span></div>':'';
  return '<div class="phone dark"><div class="row"><span class="logo">'+ic('drop',22)+'</span><span style="font:600 26px var(--display)">lavalia</span></div>'+
   '<div class="stack" style="margin-top:30px"><h1 class="h1" style="color:#D9E1F1">Acceso del personal</h1><p style="font-weight:600;opacity:.9">Entra con tu correo y tu contraseña.</p>'+note+
   '<form class="stack" id="slf" novalidate><div class="field"><label for="sl-id" style="color:#8FB3E2">Correo</label><input id="sl-id" type="email" autocomplete="username" '+st+'></div>'+
   '<div class="field"><label for="sl-pass" style="color:#8FB3E2">Contraseña</label><input id="sl-pass" type="password" autocomplete="current-password" '+st+'></div>'+
   '<button type="submit" class="btn light" data-act="stafflogin">Entrar</button></form>'+
   '<button type="button" class="link" data-act="exit" style="align-self:flex-start">Volver a la app</button></div></div>';}
function staffOnClientView(){
  return '<div class="phone"><div class="card stack"><span class="h3">Esta cuenta es del personal</span><p class="small muted b">Para atender pedidos entra al panel del personal.</p><button type="button" class="btn" data-act="staff">Ir al panel del personal</button><button type="button" class="btn ghost" data-act="logout">Cerrar sesión</button></div></div>';}
function payExtra(o){
  if(!(o.total!=null&&!o.paid))return '';
  function B(m,l,cls){return '<button type="button" class="btn '+cls+' sm" data-act="collect" data-m="'+m+'" data-id="'+esc(o.id)+'">'+l+'</button>';}
  var h='<div class="stack-s" style="border-top:1px solid var(--line);padding-top:10px"><span class="cap">Cobro · '+money(o.total)+'</span>';
  if(o.pm==='transfer'){
    if(o.treported){
      h+='<div class="small b">El cliente reportó su transferencia'+(o.tref?' · clave de rastreo <span class="b" style="color:var(--primary)">'+esc(o.tref)+'</span>':'')+'. Revisa en tu banco que llegaron '+money(o.total)+'.</div>';
      if(o.tproof)h+=(ui.pv[o.id]?'<img class="photo" alt="Comprobante de transferencia" src="'+esc(ui.pv[o.id])+'">':'<div><button type="button" class="btn alt sm" data-act="viewproof" data-id="'+esc(o.id)+'">Ver comprobante</button></div>');
    }else{
      h+='<div class="small muted b">El cliente eligió transferencia y aún no envía su comprobante.'+(o.tnote?' (Último rechazo: '+esc(o.tnote)+')':'')+'</div>';
    }
  }
  if(BANKtxt())h+='<div class="small b muted">Datos para transferencia:<br><span style="white-space:pre-line;color:var(--text)">'+esc(BANKtxt())+'</span></div>';
  if(!o.treported){
    var spp=ui.spProof[o.id];
    h+='<div class="stack-s" style="background:var(--sky);border-radius:14px;padding:10px"><span class="small b">Si pagan por transferencia, registra su comprobante:</span>'+
      '<div class="field"><label for="sp-ref-'+esc(o.id)+'">Clave de rastreo (opcional)</label><input id="sp-ref-'+esc(o.id)+'" autocomplete="off" autocapitalize="characters" maxlength="40" value="'+esc(ui.spRef[o.id]||'')+'"></div>'+
      (spp?'<img class="photo" alt="Comprobante" src="'+spp+'">':'')+
      '<div class="row wrap gap"><label class="btn alt sm" for="sp-ph-'+esc(o.id)+'" style="cursor:pointer">'+ic('camera',18)+' '+(spp?'Cambiar foto':'Foto del comprobante')+'</label><input id="sp-ph-'+esc(o.id)+'" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">'+
      '<button type="button" class="btn alt sm" data-act="staffproof" data-id="'+esc(o.id)+'">Guardar comprobante</button></div></div>';
  }
  h+='<div class="row wrap gap">'+B('cash','Cobré en efectivo','alt')+B('card','Cobré con tarjeta','alt')+B('transfer','Ya llegó la transferencia','')+(o.treported?'<button type="button" class="btn ghost sm" data-act="rejecttransfer" data-id="'+esc(o.id)+'">No la veo</button>':'')+'</div></div>';
  return h;}
function syncChip(){
  var W=' background:var(--peach);color:var(--on-peach)';
  var m=ui.conn==='ok'?['En vivo con el equipo','']:ui.conn==='down'?['Reconectando…',W]:['Conectando…',''];
  return '<span class="pill" role="status" style="background:var(--soft);color:var(--text);'+m[1]+'">'+m[0]+'</span>';}

/* ---------- AUTENTICACIÓN ---------- */
function machine(w){return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 300 300" fill="none" role="img" aria-label="Lavadora sonriente rodeada de burbujas"><ellipse cx="150" cy="278" rx="88" ry="10" fill="#1E2E4F"/><rect x="62" y="52" width="176" height="212" rx="36" fill="#D9E1F1"/><circle cx="110" cy="50" r="10" fill="#D9E1F1"/><circle cx="132" cy="38" r="14" fill="#D9E1F1"/><circle cx="158" cy="47" r="9" fill="#D9E1F1"/><path d="M62 112H238" stroke="#8FB3E2" stroke-width="3"/><circle cx="95" cy="84" r="9" fill="#31487A"/><circle cx="123" cy="84" r="9" fill="#8FB3E2"/><rect x="174" y="78" width="46" height="12" rx="6" fill="#8FB3E2"/><circle cx="150" cy="192" r="58" fill="#31487A"/><circle cx="150" cy="192" r="46" fill="#8FB3E2"/><path d="M104.5 198c11-8 23 8 45.5 0s34 8 45.5 0a45.5 45.5 0 0 1-91 0z" fill="#D9E1F1" opacity=".75"/><circle cx="136" cy="184" r="4.5" fill="#192338"/><circle cx="164" cy="184" r="4.5" fill="#192338"/><path d="M138 200q12 11 24 0" stroke="#192338" stroke-width="3.5" stroke-linecap="round"/><circle cx="126" cy="196" r="6" fill="#F6C7A8" opacity=".9"/><circle cx="174" cy="196" r="6" fill="#F6C7A8" opacity=".9"/><circle cx="36" cy="98" r="16" stroke="#8FB3E2" stroke-width="3"/><circle cx="266" cy="84" r="22" stroke="#8FB3E2" stroke-width="3"/><circle cx="26" cy="170" r="8" fill="#31487A"/><circle cx="274" cy="160" r="11" fill="#31487A"/><path d="M62 22l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#F6C7A8"/></svg>';}

function authWelcome(){
  return '<div class="phone dark"><div class="row"><span class="logo">'+ic('drop',22)+'</span><span style="font:600 28px var(--display)">lavalia</span></div>'+
   '<div style="display:flex;justify-content:center">'+machine(250)+'</div>'+
   '<div class="stack" style="margin-top:auto"><span class="b" style="color:#8FB3E2">¡Hola! Bienvenido a Lavalia</span>'+
   '<h1 class="h1" style="color:#D9E1F1">Nosotros nos encargamos de tu ropa.</h1>'+
   '<p style="font-weight:600;opacity:.9">Pides que pasemos. Al recogerla pesamos y registramos tu ropa, la lavamos y te la llevamos. Tú no cuentas nada.</p>'+
   '<button type="button" class="btn light" data-act="authmode" data-m="register">Crear mi cuenta</button>'+
   '<button type="button" class="btn ghost" style="color:#D9E1F1;border-color:#8FB3E2" data-act="authmode" data-m="login">Ya tengo cuenta</button></div>'+teamLink()+'</div>';}

function authLogin(){
  return '<div class="phone dark"><div class="row"><button type="button" class="iconbtn" data-act="authmode" data-m="welcome" aria-label="Volver" style="background:#1E2E4F;color:#D9E1F1">'+ic('back')+'</button><span class="logo">'+ic('drop',22)+'</span></div>'+
   '<div class="stack-s" style="margin-top:6px"><h1 class="h1" style="color:#D9E1F1">Qué gusto verte de nuevo</h1><p style="font-weight:600;opacity:.9">Entra con tu correo y contraseña.</p></div>'+
   '<form class="stack" id="loginf" novalidate><div class="field"><label for="l-id" style="color:#8FB3E2">Correo</label><input id="l-id" autocomplete="username" inputmode="email" style="background:#1E2E4F;border-color:#31487A;color:#fff"></div>'+
   '<div class="field"><label for="l-pass" style="color:#8FB3E2">Contraseña</label><input id="l-pass" type="password" autocomplete="current-password" style="background:#1E2E4F;border-color:#31487A;color:#fff"></div>'+
   '<button type="submit" class="btn light" data-act="login">Entrar</button></form>'+
   '<div class="row between wrap"><button type="button" class="link" data-act="forgot">Olvidé mi contraseña</button><button type="button" class="link" data-act="authmode" data-m="register">Crear cuenta</button></div>'+teamLink()+'</div>';}

function authRegister(){
  return '<div class="phone"><div class="row"><button type="button" class="iconbtn" data-act="authmode" data-m="welcome" aria-label="Volver">'+ic('back')+'</button></div>'+
   '<div class="stack-s"><h1 class="h1">Crea tu cuenta</h1><p class="muted b small">Usamos estos datos para recoger y entregar tu ropa, y para guardar tus puntos.</p></div>'+
   '<form class="stack" id="regf" novalidate>'+
   '<div class="two"><div class="field"><label for="r-name">Nombre(s)</label><input id="r-name" autocomplete="given-name"></div><div class="field"><label for="r-last">Apellidos</label><input id="r-last" autocomplete="family-name"></div></div>'+
   birthFields('r','')+
   '<div class="field"><label for="r-phone">Celular (10 dígitos)</label><input id="r-phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="33 1234 5678"></div>'+
   '<div class="field"><label for="r-email">Correo electrónico</label><input id="r-email" type="email" autocomplete="email" placeholder="nombre@correo.com"></div>'+
   '<div class="field"><label for="r-addr">Calle y número</label><input id="r-addr" autocomplete="address-line1" placeholder="Ej. Calle Álamo 123"></div>'+
   '<div class="field"><label for="r-col">Colonia</label><input id="r-col" autocomplete="address-level3" placeholder="Ej. Col. Centro"></div>'+
   '<div class="field"><label for="r-ref">Referencias de la casa (opcional)</label><input id="r-ref" placeholder="Ej. Portón negro, junto a la farmacia"></div>'+
   '<div class="two"><div class="field"><label for="r-pass">Contraseña</label><input id="r-pass" type="password" autocomplete="new-password" placeholder="Mínimo 8"></div><div class="field"><label for="r-pass2">Repite la contraseña</label><input id="r-pass2" type="password" autocomplete="new-password"></div></div>'+
   '<label class="check" for="r-terms"><input id="r-terms" type="checkbox"><span>Acepto el <a href="privacidad.html" target="_blank" rel="noopener" style="color:var(--primary);font-weight:800">aviso de privacidad</a> y los términos del servicio de Lavalia.</span></label>'+
   '<button type="submit" class="btn" data-act="register">Crear cuenta</button></form>'+
   '<p class="small muted b" style="text-align:center">¿Ya tienes cuenta? <button type="button" class="link" data-act="authmode" data-m="login">Inicia sesión</button></p>'+teamLink()+'</div>';}

function birthFields(px,v){
  var p=String(v||'').split('-'),y=p[0]||'',m=p[1]?+p[1]:0,d=p[2]?+p[2]:'';
  return '<div class="field"><label for="'+px+'-bd">Fecha de nacimiento</label><div class="row gap"><input id="'+px+'-bd" inputmode="numeric" maxlength="2" placeholder="Día" aria-label="Día" value="'+d+'" style="flex:1"><select class="sel" id="'+px+'-bm" aria-label="Mes" style="flex:2;width:auto"><option value="">Mes</option>'+MN.map(function(n,i){return '<option value="'+(i+1)+'"'+(m===i+1?' selected':'')+'>'+n+'</option>';}).join('')+'</select><input id="'+px+'-by" inputmode="numeric" maxlength="4" placeholder="Año" aria-label="Año" value="'+y+'" style="flex:1.2"></div></div>';}
function getBirth(px){
  var d=+val(px+'-bd'),m=+val(px+'-bm'),y=+val(px+'-by');
  if(!d||!m||!y||y<1900||y>new Date().getFullYear())return '';
  var t=new Date(y,m-1,d);if(t.getFullYear()!==y||t.getMonth()!==m-1||t.getDate()!==d||t>new Date())return '';
  return y+'-'+('0'+m).slice(-2)+'-'+('0'+d).slice(-2);}
function teamLink(){return '<div style="text-align:center;margin-top:auto;padding-top:14px"><button type="button" class="link" data-act="staff" style="font-size:12px;font-weight:700;opacity:.65;text-decoration:none">Equipo Lavalia</button></div>';}
function authView(){return ui.auth==='login'?authLogin():ui.auth==='register'?authRegister():ui.auth==='check'?authCheck():authWelcome();}
/* ---------- CLIENTE ---------- */
function greet(){var h=new Date().getHours();return h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';}
function activeOrder(){var a=myOrders();for(var i=0;i<a.length;i++)if(a[i].status!=='delivered')return a[i];return null;}
function bar6(o){var i=sIdx(o.status),h='';for(var k=0;k<6;k++)h+='<i class="'+(k<i||i===5?'on':k===i?'cur':'')+'"></i>';return '<div class="bar6" aria-hidden="true">'+h+'</div>';}

function catalog(){
  var c=S.cfg,groups=[],map={};
  S.services.forEach(function(s){if(!map[s.g]){map[s.g]={g:s.g,rows:[]};groups.push(map[s.g]);}map[s.g].rows.push(s);});
  return '<section class="stack"><div class="stack-s"><h2 class="h2">Nuestros precios</h2><p class="muted small b">Así sabes siempre cuánto pagas.</p><span class="tag" style="align-self:flex-start">'+ic('star',16)+' Servicios base: aquí sumas puntos</span></div>'+
   '<div class="card row" style="background:var(--hero);color:#fff"><div class="grow stack-s"><span class="h3">Lavado por kilo</span><span class="small" style="color:#D9E1F1;font-weight:600">Pesamos y registramos tu ropa al recolectar. Servicio desde '+c.minKg+' kg ('+money(c.minKg*c.kilo)+').</span></div><div style="text-align:right"><div style="font:600 30px/1 var(--display)">'+money(c.kilo)+'</div><div class="small b" style="color:#D9E1F1">por kilo</div></div></div>'+
   groups.map(function(g){return '<div class="card stack-s"><span class="h3">'+esc(g.g)+'</span>'+g.rows.map(function(r){return '<div class="line"><span class="small muted b">'+esc(r.l)+'</span><b class="v">'+money(r.p)+'</b></div>';}).join('')+'</div>';}).join('')+
   '<div class="card row"><span class="logo">'+ic('leaf',22)+'</span><div class="grow"><span class="h3">Aromas</span><div class="small muted b">Helado, coco vainilla y floral. Los eliges al pedir tu recolección.</div></div></div></section>';}

function pointsCard(){
  var cl=CL(),c=S.cfg,p=cl.points,pct=Math.min(100,Math.round(p/c.goal*100)),left=Math.max(0,c.goal-p);
  return '<button type="button" class="card deep stack" data-act="tab" data-t="points" style="border:0;text-align:left;width:100%"><div class="row between"><div class="row"><span class="logo">'+ic('star',22)+'</span><div><div class="cap" style="color:#8FB3E2">Tus puntos</div><div style="font:600 26px/1.1 var(--display)">'+p+' <span style="font-size:16px;color:#D9E1F1">de '+c.goal+'</span></div></div></div>'+ic('arrow',20)+'</div>'+
   '<div class="prog" style="background:#31487A"><i style="width:'+pct+'%"></i></div><span class="small b" style="color:#D9E1F1">'+(left>0?'Te faltan '+left+' puntos para un lavado gratis. ':'¡Tienes un lavado gratis disponible! ')+'Cada '+money(c.per)+' = '+c.gain+' puntos.</span></button>';}

function homeScreen(){
  var cl=CL(),a=activeOrder();
  return '<header class="row between"><div><div class="muted b small">'+greet()+'</div><div class="h1">Hola, '+esc(cl.name)+'</div></div><div class="avatar" aria-hidden="true">'+esc((cl.name||'?').charAt(0).toUpperCase())+'</div></header>'+
   '<section class="hero"><span class="b1"></span><span class="b2"></span><h2>¿Pasamos por tu ropa?</h2><p>Solo dinos cuándo. Nosotros pesamos, registramos y lavamos tu ropa.</p><button type="button" class="btn light" data-act="req" style="margin-top:6px">Solicitar recolección '+ic('arrow',20)+'</button></section>'+
   (a?'<button type="button" class="card stack" data-act="open" data-id="'+a.id+'" style="border:0;text-align:left;width:100%"><div class="row between"><div><div class="cap">Tu pedido activo · '+a.id+'</div><div class="h3">'+CSTEP[sIdx(a.status)][0]+'</div></div>'+pill(a.status)+'</div>'+bar6(a)+'<span class="small muted b">'+(a.status==='requested'&&a.asap?(etaLeft(a)>0?'Tu repartidor llega en unos '+etaLeft(a)+' min.':'Tu repartidor está por llegar.'):CSTEP[sIdx(a.status)][1])+'</span></button>':'')+
   catalog()+pointsCard();}

function reqScreen(){
  var ds=days(),r=ui.c.req,cl=CL();
  var slotH='';
  if(r.day===0)slotH+='<button type="button" class="opt full" data-act="rslot" data-i="asap" aria-pressed="'+(r.slot==='asap')+'">Lo antes posible<small>El repartidor llega en unos 40 a 45 minutos</small></button>';
  SLOTS.forEach(function(s,i){slotH+='<button type="button" class="opt" data-act="rslot" data-i="'+i+'" aria-pressed="'+(r.slot===i)+'">'+s+'</button>';});
  slotH+='<button type="button" class="opt" data-act="rslot" data-i="custom" aria-pressed="'+(r.slot==='custom')+'">Otra hora</button>';
  return '<div class="row"><button type="button" class="iconbtn" data-act="back" aria-label="Volver">'+ic('back')+'</button></div>'+
   '<h1 class="h1">¿Cuándo pasamos?</h1>'+
   '<div class="two"><div class="field"><label for="addr">¿Dónde? Calle y número</label><input id="addr" value="'+esc(r.addr!==undefined?r.addr:cl.address)+'" autocomplete="address-line1"></div><div class="field"><label for="col">Colonia</label><input id="col" value="'+esc(r.col!==undefined?r.col:(cl.col||''))+'" autocomplete="address-level3"></div></div>'+
   '<div class="stack-s"><span class="cap">¿Qué día?</span><div class="days">'+ds.map(function(d,i){return '<button type="button" class="opt" data-act="rday" data-i="'+i+'" aria-pressed="'+(r.day===i)+'"><span class="small">'+d.k+'</span><b>'+d.n+'</b></button>';}).join('')+'</div></div>'+
   '<div class="stack-s"><span class="cap">¿A qué hora?</span><div class="slots">'+slotH+'</div>'+
   (r.slot==='custom'?'<div class="field" style="margin-top:6px"><label for="ctime">Elige la hora a la que quieres que pasemos</label><input id="ctime" type="time" value="'+esc(r.ctime||'')+'"></div>':'')+'</div>'+
   '<div class="stack-s"><span class="cap">Aroma para tu ropa</span><div class="slots">'+AROMAS.map(function(a,i){return '<button type="button" class="opt'+(i===4?' full':'')+'" data-act="raroma" data-k="'+a[0]+'" aria-pressed="'+(r.aroma===a[0])+'">'+a[1]+(a[0]==='probar'?'<small>Llevamos muestras y escoges al recolectar</small>':'')+'</button>';}).join('')+'</div></div>'+
   '<div class="field"><label for="note">Indicaciones para el repartidor (opcional)</label><textarea id="note" placeholder="Ej. Toca el timbre del 2B">'+esc(r.note||'')+'</textarea></div>'+
   payPicker(r.pm||'cash','rpm',CARDon())+
   (r.pm==='transfer'?bankCard('<span class="muted">El monto exacto lo sabrás cuando pesemos tu ropa. Entonces transfieres y subes tu comprobante o captura aquí mismo, en tu pedido.</span>'):'')+
   (r.pm==='card'?'<div class="card small b">'+(CARDon()?'Cuando pesemos tu ropa podrás pagar con tarjeta desde tu pedido.':'Pagas con tarjeta usando la terminal cuando te entreguen tu ropa.')+'</div>':'')+
   (!r.pm||r.pm==='cash'?'<div class="card small b">Pagas en efectivo cuando te entreguen tu ropa.</div>':'')+
   '<div class="okb">'+ic('star',20)+'<span>No pesas ni cuentas nada. Al recolectar, nosotros pesamos tu ropa, la registramos y te la llevamos limpia. Servicio desde '+S.cfg.minKg+' kg.</span></div>'+
   (ui.c.err?'<div class="warn" role="alert" style="margin-top:auto">'+ic('warn',20)+'<span>'+esc(ui.c.err)+'</span></div>':'')+'<button type="button" class="btn" data-act="send"'+(ui.c.err?'':' style="margin-top:auto"')+'>Solicitar recolección</button>';}

function orderScreen(){
  var o=find(ui.c.oid),cl=CL();if(!o||!cl||o.uid!==cl.id){ui.c.screen=null;return homeScreen();}
  var i=sIdx(o.status),c=S.cfg,h='';
  h+='<div class="row between"><button type="button" class="iconbtn" data-act="back" aria-label="Volver">'+ic('back')+'</button><span class="pill" style="background:var(--card);color:var(--primary)">Pedido '+o.id+'</span></div><h1 class="h1">Tu pedido</h1>';
  if(o.status==='requested'){
    if(o.asap)h+='<div class="notice" role="status">'+ic('bell',24)+'<div><b>Tu repartidor llegará en unos 40 a 45 minutos</b><span style="font-weight:600;color:#D9E1F1" class="small">'+(etaLeft(o)>0?'Faltan unos '+etaLeft(o)+' min. ':'Debe estar por llegar. ')+'Te avisamos aquí cuando esté en tu puerta.</span></div></div>';
    else h+='<div class="notice" role="status">'+ic('bell',24)+'<div><b>Pasamos '+esc(o.when)+'</b><span style="font-weight:600;color:#D9E1F1" class="small">'+esc(o.slot)+'. Cuando el repartidor salga, llegará en unos 40 a 45 minutos.</span></div></div>';
  }
  h+='<div class="card tl">'+CSTEP.map(function(s,k){var cls=(k<i||i===5)?'done':k===i?'cur':'';return '<div class="'+cls+'"><div class="dot"><span>'+((k<i||i===5)?ic('check',14):'')+'</span>'+(k<5?'<em></em>':'')+'</div><div class="txt"><b>'+s[0]+'</b>'+(k===i&&i<5?' <span class="pill s-'+o.status+'">Ahora</span>':'')+'<div class="small muted b">'+s[1]+'</div></div></div>';}).join('')+'</div>';
  h+='<div class="card stack-s"><div class="line"><span class="small muted b">Recolección</span><b class="small">'+esc(o.when)+' · '+esc(o.slot)+'</b></div><div class="line"><span class="small muted b">Dirección</span><b class="small" style="text-align:right">'+esc(o.address)+'</b></div><div class="line"><span class="small muted b">Aroma</span><b class="small">'+esc(aromaName(o.aroma))+'</b></div></div>';
  var WA=WAnum();if(o.status==='requested'&&WA)h+='<a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent('Hola Lavalia, pedí una recolección ('+o.id+') para '+o.when+', '+o.slot+'. Mi dirección: '+o.address)+'">Avisar también por WhatsApp</a>';
  if(o.status==='requested')h+='<button type="button" class="btn ghost" data-act="cancel" data-id="'+o.id+'">Cancelar pedido</button>';
  if(o.kg!=null){
    h+='<div class="card stack"><div class="row between"><span class="h3">Pesaje al recolectar</span>'+(o.emp?'<span class="small muted b">Registró '+esc(o.emp)+'</span>':'')+'</div>'+
      (o.photo?'<img class="photo" alt="Foto de tu ropa en la báscula" src="'+esc(o.photo)+'">':'')+
      '<div class="line"><span class="muted b small">Peso registrado</span><b class="v">'+kgf(o.kg)+' kg</b></div>'+
      (o.billed>o.kg?'<div class="warn">'+ic('warn',20)+'<span>El servicio es desde '+c.minKg+' kg, por eso se cobra como '+kgf(o.billed)+' kg.</span></div>':'')+
      '<div class="line"><span class="muted b small">Lavado '+kgf(o.billed)+' kg × '+money(o.rate)+'</span><b class="v">'+money(o.base)+'</b></div>'+
      o.lines.map(function(l){return '<div class="line"><span class="muted b small">'+esc(l.l)+' × '+l.q+'</span><b class="v">'+money(l.p*l.q)+'</b></div>';}).join('')+
      '<div class="sep"></div><div class="line"><span class="h3">Total</span><span class="total">'+money(o.total)+'</span></div></div>';
    if(o.paid){
      h+='<div class="okb">'+ic('check',20)+'<span>Pagado con '+({card:'tarjeta',transfer:'transferencia',cash:'efectivo'}[o.pm]||'—')+'. Sumaste '+o.pts+' puntos.</span></div>';
    }else{
      var pm=(ui.c.pmOid===o.id?ui.c.pm:(o.pm||'transfer')),pts=ptsFor(o.total),opts=[];
      opts.push(['card',CARDon()?'Tarjeta':'Tarjeta (terminal)','card']);
      opts.push(['transfer','Transferencia','swap']);opts.push(['cash','Efectivo al recibir','cash']);
      ui.c.pm=pm;ui.c.pmOid=o.id;
      h+='<div class="stack-s"><span class="cap">¿Cómo quieres pagar?</span><div class="methods">'+
        opts.map(function(m){return '<button type="button" class="opt" data-act="pm" data-m="'+m[0]+'" aria-pressed="'+(pm===m[0])+'">'+ic(m[2])+'<span>'+m[1]+'</span></button>';}).join('')+'</div></div>';
      if(pm==='transfer')h+='<div class="card small b">Transfiere '+money(o.total)+' con la referencia <span class="b" style="color:var(--primary)">'+esc(o.id)+'</span>.<br>'+(BANKtxt()?'<span style="white-space:pre-line">'+esc(BANKtxt())+'</span>':'Pide los datos bancarios a la lavandería.')+'<br>Cuando recibamos tu pago lo confirmamos aquí y sumas tus puntos.</div>'+(WAnum()?'<a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/'+WAnum()+'?text='+encodeURIComponent('Hola Lavalia, te envío el comprobante de mi transferencia del pedido '+o.id+' por '+money(o.total))+'">Enviar comprobante por WhatsApp</a>':'');
      if(pm==='transfer'){
        if(o.tnote)h+='<div class="card small b" style="border:2px solid var(--primary)">No pudimos confirmar tu pago: '+esc(o.tnote)+'. Revisa y envía tu comprobante de nuevo.</div>';
        if(o.treported&&o.pm==='transfer'){
          h+='<div class="okb">'+ic('check',20)+'<span>Comprobante enviado'+(o.tref?' (clave '+esc(o.tref)+')':'')+'. Estamos revisando tu pago; en cuanto llegue lo confirmamos aquí.</span></div>';
        }else{
          var pv=ui.c.proof;
          h+='<div class="card stack-s"><span class="cap">Cuando hayas transferido, envía tu comprobante</span>'+
            '<div class="field"><label for="tr-ref">Clave de rastreo (la da tu banco al transferir)</label><input id="tr-ref" type="text" autocomplete="off" autocapitalize="characters" maxlength="40" value="'+esc(ui.c.tref||'')+'"></div>'+
            (pv?'<img class="photo" alt="Tu comprobante" src="'+pv+'">':'')+
            '<label class="btn alt sm" for="tr-ph" style="cursor:pointer">'+ic('camera',18)+' '+(pv?'Cambiar foto':'Subir foto o captura del comprobante')+'</label><input id="tr-ph" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">'+
            '<p class="small muted b">Basta con la clave de rastreo o la foto, o ambas.</p></div>';
        }
      }
      h+='<div class="tag" style="align-self:flex-start">'+ic('star',16)+' Con este pago sumas '+pts+' puntos'+(pm==='cash'?' (al pagar en efectivo)':'')+'</div>';
      if(!(pm==='transfer'&&o.treported&&o.pm==='transfer'))h+='<button type="button" class="btn" data-act="'+(pm==='transfer'?'sendproof':'pay')+'" data-id="'+esc(o.id)+'">'+(pm==='cash'?'Pagaré en efectivo al recibir':pm==='transfer'?'Enviar comprobante':(CARDon()?'Pagar '+money(o.total)+' con tarjeta':'Pagaré con tarjeta al recibir'))+'</button>';
      if(o.pm==='cash')h+='<p class="small muted b" style="text-align:center">Listo: pagarás en efectivo cuando te entreguen tu ropa.</p>';
    }
  }
  return h;}

function paidScreen(){
  var o=find(ui.c.oid),c=S.cfg,cl=CL();if(!o||!cl)return homeScreen();
  var can=cl.points>=c.goal;
  return '<div class="stack" style="align-items:center;text-align:center;padding-top:10px"><span class="logo" style="width:96px;height:96px;border-radius:50%;background:var(--sky)">'+ic('check',48)+'</span><h1 class="h1">¡Pago recibido!</h1><p class="muted b">Gracias, '+esc(cl.name)+'. Pagaste '+money(o.total)+'.</p></div>'+
   '<div class="card deep stack"><div class="row between"><div><div class="cap" style="color:#8FB3E2">Puntos ganados</div><div class="big">+'+o.pts+'</div></div><div style="text-align:right"><div class="cap" style="color:#8FB3E2">Ahora tienes</div><div class="big">'+cl.points+'</div></div></div><div class="sep" style="border-color:#31487A"></div>'+
   (can?'<div class="row"><span class="logo">'+ic('star',22)+'</span><div><div class="h3">¡Tienes un lavado gratis!</div><div class="small" style="color:#D9E1F1;font-weight:600">Canjéalo en la lavandería con tu código.</div></div></div>':'<div class="small b" style="color:#D9E1F1">Tus puntos ya están en tu cuenta. Te faltan '+(c.goal-cl.points)+' para un lavado gratis.</div>')+'</div>'+
   '<p class="small b muted" style="text-align:center">Tus puntos se suman solos al pagar: '+money(c.per)+' = '+c.gain+' puntos.</p>'+
   '<div class="stack" style="margin-top:auto"><button type="button" class="btn" data-act="tab" data-t="points">Ver mis puntos</button><button type="button" class="btn alt" data-act="tab" data-t="home">Volver al inicio</button></div>';}

function ordersScreen(){
  var a=myOrders();
  return '<h1 class="h1">Mis pedidos</h1>'+(a.length?a.map(function(o){return '<button type="button" class="card stack-s" data-act="open" data-id="'+o.id+'" style="border:0;text-align:left;width:100%"><div class="row between"><b class="h3">'+o.id+'</b>'+pill(o.status)+'</div><span class="small muted b">'+fdate(o.created)+' · '+(o.total!=null?money(o.total)+(o.paid?' · pagado':' · por pagar'):'esperando recolección')+'</span></button>';}).join(''):'<div class="card stack"><p class="muted b">Todavía no tienes pedidos.</p><button type="button" class="btn" data-act="req">Solicitar recolección</button></div>');}

function activeVoucher(){var u=CL();for(var i=0;i<S.vouchers.length;i++)if(u&&S.vouchers[i].uid===u.id&&S.vouchers[i].status==='active')return S.vouchers[i];return null;}
function pointsScreen(){
  var cl=CL(),c=S.cfg,p=cl.points,pct=Math.min(100,Math.round(p/c.goal*100)),can=p>=c.goal,v=activeVoucher(),rem=p%c.goal;
  return '<h1 class="h1">Mis puntos</h1>'+
   '<div class="card deep stack"><div class="cap" style="color:#8FB3E2">Tienes</div><div class="row" style="align-items:baseline;gap:8px"><span class="big">'+p+'</span><span class="h3">puntos</span></div>'+
   (can?'<span class="tag" style="align-self:flex-start">'+ic('star',16)+' Lavado gratis disponible</span>':'')+
   '<div class="prog" style="background:#31487A"><i style="width:'+pct+'%"></i></div><span class="small b" style="color:#D9E1F1">'+(can?'Llevas '+rem+' de '+c.goal+' para el siguiente':'Te faltan '+(c.goal-p)+' puntos para tu lavado gratis')+'</span></div>'+
   '<div class="card stack"><span class="h3">Canjéalo en la lavandería</span>'+
   (v?'<div class="code" aria-label="Tu código de canje">'+v.code+'</div><p class="small muted b">Muestra este código en caja. Al validarlo, se descuentan '+c.goal+' puntos de tu cuenta.</p>':
     can?'<p class="small muted b">Genera tu código y muéstralo en la lavandería.</p><button type="button" class="btn" data-act="genv">Generar código de canje</button>':
     '<p class="small muted b">Junta '+c.goal+' puntos para canjear un lavado gratis.</p>')+'</div>'+
   '<div class="card stack-s"><span class="h3">Cómo funciona</span><p class="small b">1. Cada '+money(c.per)+' que gastas = '+c.gain+' puntos.</p><p class="small b">2. Al pagar, tus puntos se suman solos.</p><p class="small b">3. Con '+c.goal+' puntos, un lavado gratis.</p></div>'+
   '<div class="card stack-s"><span class="h3">Movimientos</span>'+(cl.history.length?cl.history.slice(0,8).map(function(h){return '<div class="line"><span class="small b muted">'+fdate(h.d)+' · '+esc(h.t)+'</span><b class="v">'+(h.p>0?'+':'')+h.p+'</b></div>';}).join(''):'<p class="small muted b">Aún no tienes movimientos.</p>')+'</div>';}

function profileScreen(){
  var cl=CL();
  return '<h1 class="h1">Mi cuenta</h1><div class="card stack"><form class="stack" id="proff" novalidate>'+
   '<div class="two"><div class="field"><label for="pn">Nombre(s)</label><input id="pn" value="'+esc(cl.name)+'" autocomplete="given-name"></div><div class="field"><label for="pl">Apellidos</label><input id="pl" value="'+esc(cl.last)+'" autocomplete="family-name"></div></div>'+
   birthFields('p',cl.birth)+
   '<div class="field"><label for="pp">Celular</label><input id="pp" type="tel" value="'+esc(cl.phone)+'" autocomplete="tel-national"></div>'+
   '<div class="field"><label for="pe">Correo (no se puede cambiar aquí)</label><input id="pe" type="email" value="'+esc(cl.email)+'" readonly aria-readonly="true" style="opacity:.75"></div>'+
   '<div class="field"><label for="pa">Calle y número</label><input id="pa" value="'+esc(cl.address)+'" autocomplete="address-line1"></div>'+
   '<div class="field"><label for="pc">Colonia</label><input id="pc" value="'+esc(cl.col||'')+'" autocomplete="address-level3"></div>'+
   '<div class="field"><label for="pr">Referencias de la casa</label><input id="pr" value="'+esc(cl.ref||'')+'"></div>'+
   '<button type="submit" class="btn" data-act="saveprof">Guardar cambios</button></form></div>'+
   '<button type="button" class="btn ghost" data-act="logout">Cerrar sesión</button>';}

function navBar(){
  var t=ui.c.tab,s=ui.c.screen,N=[['home','Inicio','home'],['orders','Pedidos','receipt'],['points','Puntos','star'],['profile','Cuenta','user']];
  return '<nav class="nav" aria-label="Navegación del cliente">'+N.map(function(n){var cur=!s&&t===n[0]||(s==='order'&&n[0]==='orders');return '<button type="button" data-act="tab" data-t="'+n[0]+'"'+(cur?' aria-current="page"':'')+'>'+ic(n[2],22)+n[1]+'</button>';}).join('')+'</nav>';}

function clientView(){
  if(ui.boot)return bootView();
  if(ui.auth==='recovery')return authRecovery();
  if(!CL())return authView();
  if(isStaff(CL()))return staffOnClientView();
  var c=ui.c,b;
  if(c.screen==='request')b=reqScreen();
  else if(c.screen==='order')b=orderScreen();
  else if(c.screen==='paid')b=paidScreen();
  else b=c.tab==='orders'?ordersScreen():c.tab==='points'?pointsScreen():c.tab==='profile'?profileScreen():homeScreen();
  return '<div class="phone">'+b+((c.screen==='request'||c.screen==='paid')?'':navBar())+'</div>';}
/* ---------- PERSONAL (acceso con correo y contraseña) ---------- */

function payDeliver(o,b){
      if(o.paid)return b('Entregar','adv');
      return '<div class="row wrap gap"><label for="m-'+o.id+'" style="position:absolute;left:-9999px">Forma de cobro</label><select class="sel" id="m-'+o.id+'"><option value="cash"'+(o.pm==='cash'||!o.pm?' selected':'')+'>Efectivo</option><option value="card"'+(o.pm==='card'?' selected':'')+'>Tarjeta</option><option value="transfer"'+(o.pm==='transfer'?' selected':'')+'>Transferencia</option></select>'+b('Cobrar '+money(o.total)+' y entregar','adv')+'</div>';}
function actionBtn(o){
  function b(label,act){return '<button type="button" class="btn sm" data-act="'+act+'" data-id="'+o.id+'">'+label+'</button>';}
  switch(o.status){
    case 'requested':return b(ic('camera',18)+' Pesar y registrar','weigh');
    case 'collected':return b('Iniciar lavado','adv');
    case 'washing':return b('Marcar lista','adv');
    case 'ready':return o.walkin?payDeliver(o,b):b('Salir a entregar','adv');
    case 'onway':return payDeliver(o,b);
  }return '';}

function taskCard(o){
  return '<div class="card stack"><div class="row between"><b class="h3">'+esc(o.name)+' · '+o.id+'</b>'+pill(o.status)+'</div>'+
   '<div class="row small b muted" style="align-items:flex-start;gap:8px"><span style="flex:none">'+ic('pin',18)+'</span><span>'+esc(o.address)+'<br>'+esc(o.when)+' · '+esc(o.slot)+(o.phone?'<br>Cel. '+esc(o.phone):'')+(o.note?'<br>“'+esc(o.note)+'”':'')+'</span></div>'+
   '<div class="row gap wrap">'+(o.walkin?'<span class="tag" style="background:var(--sky);color:var(--on-sky)">En mostrador</span>':'')+'<span class="tag">'+ic('leaf',16)+' '+esc(aromaName(o.aroma))+'</span>'+(o.aroma==='probar'?'<span class="small b muted">Llevar muestras de aroma</span>':'')+(o.asap&&o.status==='requested'?'<span class="tag" style="background:var(--peach);color:var(--on-peach)">'+ic('clock',16)+' Lo antes posible</span>':'')+'</div>'+
   (o.kg!=null?'<div class="line"><span class="small b muted">'+kgf(o.kg)+' kg'+(o.billed>o.kg?' (cobra '+kgf(o.billed)+' kg)':'')+(o.paid?' · pagado':'')+'</span><b class="v">'+money(o.total)+'</b></div>':'')+
   actionBtn(o)+(o.walkin&&o.status==='requested'?' <button type="button" class="btn ghost sm" data-act="cancel" data-id="'+esc(o.id)+'">Cancelar</button>':'')+payExtra(o)+'</div>';}

function bankCard(extra){
  return '<div class="card small b stack-s"><span class="h3">Datos para tu transferencia</span><span style="white-space:pre-line">'+(BANKtxt()?esc(BANKtxt()):'Pide los datos bancarios a la lavandería.')+'</span>'+(extra||'')+'</div>';}
function payPicker(cur,act,withCardOnline){
  var opts=[['transfer','Transferencia','swap'],['cash','Efectivo','cash'],['card',withCardOnline?'Tarjeta':'Tarjeta (terminal)','card']];
  return '<div class="stack-s"><span class="cap">¿Cómo vas a pagar?</span><div class="methods">'+opts.map(function(m){return '<button type="button" class="opt" data-act="'+act+'" data-m="'+m[0]+'" aria-pressed="'+(cur===m[0])+'">'+ic(m[2])+'<span>'+m[1]+'</span></button>';}).join('')+'</div></div>';}
function weighScreen(){
  var w=ui.w,o=find(w.id);if(!o){ui.w=null;return '';}
  var c=S.cfg,r=calc(w.kg,w.items),below=w.kg<c.minKg;
  return '<div class="phone">'+
   '<div class="row"><button type="button" class="iconbtn" data-act="cancelw" aria-label="Volver">'+ic('back')+'</button><h1 class="h2">Pesar y registrar</h1></div>'+
   '<div class="card row between"><div><b class="h3">'+esc(o.name)+'</b><div class="small muted b">'+esc(o.address)+'</div></div><span class="pill s-requested">'+o.id+'</span></div>'+
   '<div class="card deep stack" style="align-items:center"><span class="cap" style="color:#8FB3E2">Peso de la ropa</span>'+
   '<div class="row between" style="width:100%"><button type="button" class="iconbtn" data-act="kg" data-d="-0.5" aria-label="Restar medio kilo" style="background:#1E2E4F;color:#fff">'+ic('minus',24)+'</button>'+
   '<div class="row" style="align-items:baseline;gap:6px"><input id="kgIn" type="number" inputmode="decimal" min="0.5" step="0.1" value="'+kgf(w.kg)+'" aria-label="Kilos" style="width:120px;border:0;background:transparent;font:600 54px/1 var(--display);color:#fff;text-align:center;padding:0"><span class="h3">kg</span></div>'+
   '<button type="button" class="iconbtn" data-act="kg" data-d="0.5" aria-label="Sumar medio kilo" style="background:#D9E1F1;color:#192338">'+ic('plus',24)+'</button></div>'+
   (below?'<div class="warn" style="width:100%">'+ic('warn',20)+'<span>El servicio es desde '+c.minKg+' kg. Se cobra como mínimo '+c.minKg+' kg ('+money(c.minKg*c.kilo)+').</span></div>':'<div class="okb" style="width:100%">'+ic('check',20)+'<span>Cumple el mínimo de '+c.minKg+' kg</span></div>')+'</div>'+
   '<div class="card stack-s"><span class="cap">Aroma de esta ropa</span><div class="small b muted">El cliente eligió: <b style="color:var(--text)">'+esc(aromaName(o.aroma))+'</b>'+(o.aroma==='probar'?'. Que escoja entre las muestras y elige aquí lo que decida.':'')+'</div><div class="slots">'+AROMAS.filter(function(a){return a[0]!=='probar';}).map(function(a){return '<button type="button" class="opt'+(a[0]==='none'?' full':'')+'" data-act="waroma" data-k="'+a[0]+'" aria-pressed="'+(w.aroma===a[0])+'">'+(a[0]==='none'?'Ninguno (sin aroma)':a[1])+'</button>';}).join('')+'</div></div>'+
   '<div class="card stack-s"><span class="cap">Foto de la bolsa en la báscula (opcional)</span>'+(w.photo?'<img class="photo" alt="Foto tomada" src="'+w.photo+'">':'')+
   '<label class="btn alt sm" for="ph" style="cursor:pointer">'+ic('camera',18)+' '+(w.photo?'Cambiar foto':'Tomar o elegir foto')+'</label><input id="ph" type="file" accept="image/*" capture="environment" style="position:absolute;opacity:0;width:1px;height:1px"></div>'+
   '<div class="card stack-s"><span class="cap">Servicios adicionales</span>'+S.services.map(function(s){var q=w.items[s.id]||0;return '<div class="row between"><div class="grow"><div class="small b">'+esc(s.g)+'</div><div class="small muted b">'+esc(s.l)+' · '+money(s.p)+'</div></div><div class="row gap"><button type="button" class="iconbtn" style="width:40px;height:40px" data-act="ex" data-id="'+s.id+'" data-d="-1" aria-label="Quitar '+esc(s.g+' '+s.l)+'">'+ic('minus',18)+'</button><b style="min-width:20px;text-align:center">'+q+'</b><button type="button" class="iconbtn" style="width:40px;height:40px" data-act="ex" data-id="'+s.id+'" data-d="1" aria-label="Agregar '+esc(s.g+' '+s.l)+'">'+ic('plus',18)+'</button></div></div>';}).join('')+'</div>'+
   '<div class="card stack-s"><div class="line"><span class="small b muted">Kilos a cobrar</span><b class="v">'+kgf(r.billed)+' kg</b></div><div class="line"><span class="small b muted">Tarifa por kilo</span><b class="v">'+money(c.kilo)+'</b></div>'+(r.ex?'<div class="line"><span class="small b muted">Servicios adicionales</span><b class="v">'+money(r.ex)+'</b></div>':'')+'<div class="sep"></div><div class="line"><span class="h3">Total</span><span class="total">'+money(r.total)+'</span></div><div class="line"><span class="small b muted">Puntos para el cliente</span><b class="v">+'+r.pts+'</b></div></div>'+
   '<p class="small b muted" style="text-align:center;margin-top:auto">'+(o.walkin?'Dile al cliente el total y cómo puede pagar.':'El cliente verá el peso, la foto y el total en su app.')+'</p>'+
   '<button type="button" class="btn" data-act="confirmw">'+(o.walkin?'Registrar pedido':'Registrar y llevarme la ropa')+'</button></div>';}

function redeemPanel(){
  var m=ui.rmsg;
  return '<div class="card stack"><span class="h3">Canjear lavado gratis</span><p class="small muted b">Pide al cliente su código de canje y valídalo aquí. Se descuentan '+S.cfg.goal+' puntos.</p>'+
   '<form class="stack" id="redf" novalidate><div class="field"><label for="code">Código del cliente</label><input id="code" placeholder="LV-XXXX-XXXX" autocomplete="off" style="text-transform:uppercase"></div>'+
   '<button type="submit" class="btn" data-act="redeem">Validar y canjear</button></form>'+
   (m?'<div class="'+(m.ok?'okb':'warn')+'">'+ic(m.ok?'check':'warn',20)+'<span>'+esc(m.t)+'</span></div>':'')+'</div>';}

function walkinForm(){
  return '<form class="card stack" id="wkf" novalidate><span class="h3">Cliente en mostrador</span>'+
   '<div class="field"><label for="wk-name">Nombre del cliente</label><input id="wk-name" autocomplete="off" maxlength="80"></div>'+
   '<div class="field"><label for="wk-phone">Celular (opcional)</label><input id="wk-phone" type="tel" inputmode="numeric" maxlength="15"></div>'+
   '<div class="field"><label for="wk-mail">Correo de su cuenta en la app (opcional, para que sume puntos)</label><input id="wk-mail" type="email" autocomplete="off"></div>'+
   '<button type="submit" class="btn" data-act="walkinsave">Seguir a pesar</button>'+
   '<button type="button" class="btn ghost" data-act="walkincancel">Cancelar</button></form>';}
function employeeView(){
  if(ui.w)return weighScreen();
  var e=ui.e,mine=S.orders.filter(function(o){return o.status!=='delivered'&&(!e.emp||!o.emp||o.emp===e.emp);});
  var g1=mine.filter(function(o){return o.status==='requested';}),g2=mine.filter(function(o){return o.status==='collected'||o.status==='washing'||o.status==='ready';}),g3=mine.filter(function(o){return o.status==='onway';});
  function sec(t,a){return a.length?'<div class="stack"><span class="cap">'+t+' ('+a.length+')</span>'+a.map(taskCard).join('')+'</div>':'';}
  var wk=e.wk?walkinForm():'<button type="button" class="btn" data-act="walkinform">+ Nuevo pedido en mostrador</button>';
  var body=e.tab==='canje'?redeemPanel():wk+(mine.length?sec('Por recolectar',g1)+sec('En proceso',g2)+sec('Por entregar',g3):'<div class="card stack-s"><span class="h3">Sin tareas por ahora</span><p class="small muted b">Cuando un cliente pida una recolección, aparecerá aquí.</p></div>');
  return '<div class="phone"><div class="card deep stack"><div class="row between"><span class="tag">'+ic('user',16)+' Panel de empleado</span>'+syncChip()+'<button type="button" class="link" data-act="exit" style="color:#8FB3E2">Salir</button></div><h1 class="h1" style="color:#D9E1F1">Recolectar, pesar y cobrar</h1></div>'+
   '<div class="seg" style="align-self:stretch"><button type="button" style="flex:1" data-act="etab" data-t="tareas" aria-pressed="'+(e.tab==='tareas')+'">Tareas</button><button type="button" style="flex:1" data-act="etab" data-t="canje" aria-pressed="'+(e.tab==='canje')+'">Canjear puntos</button></div>'+body+'</div>';}

/* ---------- ADMINISTRADOR ---------- */
function adminView(){
  if(ui.w)return weighScreen();
  var a=ui.a,T=[['pedidos','Pedidos'],['clientes','Clientes'],['precios','Precios y puntos'],['canjes','Canjes']];
  var titles={pedidos:'Pedidos',clientes:'Clientes',precios:'Precios y puntos',canjes:'Canjes'};
  var h='<div class="admin"><div class="row between wrap"><div><span class="tag">'+ic('user',16)+' Administrador</span> '+syncChip()+'<h1 class="h1" style="margin-top:8px">'+titles[a.tab]+'</h1></div><button type="button" class="btn alt sm" data-act="exit">Salir</button></div><div class="tabs" role="group" aria-label="Secciones">'+T.map(function(t){return '<button type="button" data-act="atab" data-t="'+t[0]+'" aria-pressed="'+(a.tab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>';
  if(a.tab==='pedidos')h+=adminOrders();
  else if(a.tab==='clientes')h+=adminClients();
  else if(a.tab==='precios')h+=adminPrices();
  else if(a.tab==='canjes')h+='<div class="cols">'+redeemPanel()+'<div class="card stack-s"><span class="h3">Códigos generados</span>'+(S.vouchers.length?S.vouchers.map(function(v){var u=userById(v.uid);return '<div class="line"><b>'+v.code+' <span class="small muted">'+esc(u?u.name:'')+'</span></b><span class="pill '+(v.status==='active'?'s-washing':'s-delivered')+'">'+(v.status==='active'?'Activo':'Canjeado')+'</span></div>';}).join(''):'<p class="small muted b">Todavía no hay códigos.</p>')+'</div></div>';
  ;
  return h+'</div>';}

function adminOrders(){
  var c=S.cfg,n=S.orders.length,kg=0,v=0,p=0;
  S.orders.forEach(function(o){if(o.billed)kg+=o.billed;if(o.paid){v+=o.total;p+=o.pts;}});
  var K=[['Pedidos',n],['Kilos recibidos',kgf(kg)+' kg'],['Ventas cobradas',money(v)],['Puntos entregados',p]];
  return '<div class="kpis">'+K.map(function(k,i){return '<div class="card" style="'+(i===0?'background:var(--hero);color:#fff':'')+'"><div class="cap" style="'+(i===0?'color:#8FB3E2':'')+'">'+k[0]+'</div><div class="big">'+k[1]+'</div></div>';}).join('')+'</div>'+
   '<div class="row wrap gap card" style="background:var(--sky);color:var(--on-sky)"><b>Reglas activas:</b><span class="pill" style="background:var(--card);color:var(--text)">'+money(c.kilo)+' por kilo</span><span class="pill" style="background:var(--card);color:var(--text)">Mínimo '+c.minKg+' kg</span><span class="pill" style="background:var(--card);color:var(--text)">'+money(c.per)+' = '+c.gain+' puntos</span><span class="pill" style="background:var(--card);color:var(--text)">'+c.goal+' puntos = lavado gratis</span></div>'+
   (n?'<div class="tw"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Aroma</th><th>Kilos</th><th>Total</th><th>Pago</th><th>Empleado</th><th>Acción</th></tr></thead><tbody>'+S.orders.map(function(o){
     return '<tr><td>'+o.id+'<div class="small muted b">'+esc(o.when)+' · '+esc(o.slot)+'</div></td><td>'+esc(o.name)+'</td><td>'+pill(o.status)+'</td><td>'+esc(aromaName(o.aroma))+'</td><td>'+(o.kg!=null?kgf(o.kg)+(o.billed>o.kg?' → '+kgf(o.billed):''):'—')+'</td><td>'+(o.total!=null?money(o.total):'—')+'</td><td>'+(o.paid?'Pagado':o.total!=null?'Pendiente':'—')+'</td>'+
     '<td><label for="as-'+o.id+'" style="position:absolute;left:-9999px">Empleado de '+o.id+'</label><select class="sel" id="as-'+o.id+'"><option value="">Sin asignar</option>'+S.staff.map(function(e){return '<option value="'+esc(e.id)+'"'+(o.empId===e.id?' selected':'')+'>'+esc(e.name||e.email)+'</option>';}).join('')+'</select></td><td><span class="small muted b">'+(o.paid?'Cobrado':o.total!=null?'Por cobrar':'')+'</span></td></tr>';}).join('')+'</tbody></table></div>':
     '<div class="card stack-s"><span class="h3">Aún no hay pedidos</span><p class="small muted b">Crea una cuenta de cliente y solicita una recolección para ver el flujo completo.</p></div>');}

function adminClients(){
  if(!S.users.length)return '<div class="card stack-s"><span class="h3">Aún no hay clientes</span><p class="small muted b">Aquí aparecerán las cuentas que se creen en la app.</p></div>';
  return '<div class="tw"><table><thead><tr><th>Cliente</th><th>Nacimiento</th><th>Celular</th><th>Correo</th><th>Dirección</th><th>Pedidos</th><th>Puntos</th><th>Cuenta</th></tr></thead><tbody>'+S.users.map(function(u){
    var n=S.orders.filter(function(o){return o.uid===u.id;}).length;
    return '<tr><td>'+esc(u.name+' '+u.last)+'</td><td>'+esc(fbirth(u.birth))+'</td><td>'+esc(u.phone)+'</td><td>'+esc(u.email)+'</td><td>'+esc(u.address+(u.col?', '+u.col:''))+'</td><td>'+n+'</td><td>'+u.points+'</td><td><div class="row wrap gap"><button type="button" class="btn alt sm" data-act="adjpts" data-id="'+esc(u.id)+'">Ajustar puntos</button><button type="button" class="btn alt sm" data-act="resetpw" data-id="'+esc(u.id)+'">Enviar enlace de contraseña</button></div></td></tr>';}).join('')+'</tbody></table></div><p class="small muted b">"Enviar enlace" manda un correo al cliente para que elija una contraseña nueva. Nadie, ni tú, puede ver contraseñas.</p>';}

function adminPrices(){
  var c=S.cfg;
  function f(id,l,v,t){return '<div class="field"><label for="'+id+'">'+l+'</label><input id="'+id+'" type="'+(t||'number')+'"'+(t?'':' min="0" step="any"')+' value="'+v+'"></div>';}
  return '<div class="cols"><div class="card stack"><span class="h3">Lavado por kilo</span>'+f('c-kilo','Precio por kilo ($)',c.kilo)+f('c-min','Kilos mínimos por servicio',c.minKg)+'<p class="small muted b">Si el empleado pesa menos del mínimo, se cobra el mínimo ('+kgf(c.minKg)+' kg = '+money(c.minKg*c.kilo)+').</p></div>'+
   '<div class="card deep stack"><span class="h3">Sistema de puntos</span>'+f('c-per','Por cada ($) de consumo',c.per)+f('c-gain','Se suman (puntos)',c.gain)+f('c-goal','Puntos para un lavado gratis',c.goal)+'<p class="small" style="color:#D9E1F1;font-weight:600">Los puntos se suman solos cuando el cliente paga y se canjean en la lavandería.</p></div>'+
   '<div class="card stack"><span class="h3">Cobros</span><div class="field"><label for="c-bank">Datos para transferencias (banco, CLABE, titular)</label><textarea id="c-bank" rows="4" maxlength="500">'+esc(c.bank||'')+'</textarea></div><div class="field"><label for="c-wa">WhatsApp de la lavandería (con lada, solo números, ej. 521999XXXXXXX)</label><input id="c-wa" type="tel" inputmode="numeric" maxlength="15" value="'+esc(c.whatsapp||'')+'"></div><label class="row gap" style="font-weight:700"><input id="c-card" type="checkbox"'+(c.cardEnabled?' checked':'')+'> Aceptar pago con tarjeta (activar solo cuando Mercado Pago ya esté configurado)</label><p class="small muted b">El efectivo siempre está disponible.</p></div>'+
   '<div class="card stack"><span class="h3">Acceso del personal</span><p class="small muted b">El personal entra con su correo y contraseña desde la dirección de la app agregando #personal. Para dar de alta a alguien: que cree su cuenta en la app y cambia su rol (ver README).</p></div></div>'+
   '<div class="card stack"><div class="row gap wrap"><span class="h3">Servicios base</span><span class="tag">Suman puntos</span></div><div class="fgrid">'+S.services.map(function(s){return f('sp-'+s.id,esc(s.g)+', '+esc(s.l.toLowerCase())+' ($)',s.p);}).join('')+'</div></div>'+
   '<div><button type="button" class="btn sm" data-act="saveprices">Guardar cambios</button></div>';}


/* ---------- conexión con el servidor ---------- */
function failMsg(e){
  var m=String((e&&e.message)||e||'');
  if(/Failed to fetch|NetworkError|Load failed/i.test(m))return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  if(/Invalid login credentials/i.test(m))return 'Correo o contraseña incorrectos.';
  if(/Email not confirmed/i.test(m))return 'Primero confirma tu correo: te enviamos un enlace.';
  if(/already registered|already been registered/i.test(m))return 'Ya existe una cuenta con ese correo. Inicia sesión.';
  if(/Database error saving new user|profiles_phone_key|duplicate key/i.test(m)||(e&&e.code==='23505'))return 'No pudimos guardar esos datos. Revisa que el celular no esté registrado en otra cuenta.';
  if(/rate limit|too many/i.test(m))return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
  if(/JWT/i.test(m))return 'Tu sesión venció. Inicia sesión de nuevo.';
  if(e&&e.code&&/^[0-9A-Z]{5}$/.test(String(e.code))&&e.code!=='P0001')return 'Algo salió mal. Intenta de nuevo.';
  return m||'Algo salió mal. Intenta de nuevo.';}
function guard(p){return Promise.resolve(p).catch(function(e){console.error(e);say(failMsg(e));return false;});}
function rpc(name,args){return sb.rpc(name,args||{}).then(function(r){if(r.error)throw r.error;return r.data;});}
function fetchAll(make){
  var out=[],from=0,step=1000;
  function next(){return make().range(from,from+step-1).then(function(r){if(r.error)throw r.error;var d=r.data||[];out=out.concat(d);if(d.length===step){from+=step;return next();}return out;});}
  return next();}
function mapProfile(p,hist){return{id:p.id,role:p.role,name:p.name||'',last:p.last||'',birth:p.birth||'',phone:p.phone||'',email:p.email||'',address:p.address||'',col:p.col||'',ref:p.ref||'',points:p.points||0,history:hist||[],created:Date.parse(p.created_at)||0};}
function num(x){return x==null?null:+x;}
function mapOrder(o){return{id:o.id,uid:o.uid,name:o.name,phone:o.phone,address:o.address,when:o.when_label,slot:o.slot,asap:!!o.asap,aroma:o.aroma,note:o.note||'',status:o.status,emp:o.emp_name,empId:o.emp,created:Date.parse(o.created_at),onwayAt:o.onway_at?Date.parse(o.onway_at):null,kg:num(o.kg),billed:num(o.billed),rate:num(o.rate),base:+o.base||0,lines:o.lines||[],total:num(o.total),photoPath:o.photo_path,photo:null,paid:!!o.paid,pm:o.pm,pts:o.pts||0,tref:o.transfer_ref||'',tproof:o.transfer_proof||null,treported:o.transfer_reported_at?Date.parse(o.transfer_reported_at):null,tnote:o.transfer_note||'',walkin:!!o.walkin};}
var refreshing=null,refreshAgain=false;
function refresh(){
  if(!sb)return Promise.resolve();
  if(refreshing){refreshAgain=true;return refreshing;}
  refreshing=sb.auth.getSession().then(function(r){
    var s=r.data&&r.data.session;
    if(!s){me=null;resetData();return;}
    var uid=s.user.id;
    return Promise.all([
      sb.from('profiles').select('*').eq('id',uid),
      sb.from('config').select('*').eq('id',1),
      sb.from('services').select('*').eq('active',true).order('sort',{ascending:true}),
      sb.from('points_ledger').select('delta,reason,created_at').eq('uid',uid).order('created_at',{ascending:false}).limit(8),
      fetchAll(function(){return sb.from('orders').select('*').is('cancelled_at',null).order('created_at',{ascending:false});}),
      fetchAll(function(){return sb.from('vouchers').select('*').order('created_at',{ascending:false});})
    ]).then(function(x){
      [x[0],x[1],x[2],x[3]].forEach(function(q){if(q.error)throw q.error;});
      var p=(x[0].data||[])[0];if(!p)throw new Error('No encontramos tu perfil.');
      var hist=(x[3].data||[]).map(function(h){return{t:h.reason,p:h.delta,d:Date.parse(h.created_at)};});
      me=mapProfile(p,hist);
      var c=(x[1].data||[])[0];if(c)S.cfg={kilo:+c.kilo,minKg:+c.min_kg,per:+c.per,gain:+c.gain,goal:+c.goal,bank:c.bank_info||'',whatsapp:c.whatsapp||'',cardEnabled:!!c.card_enabled};
      S.services=(x[2].data||[]).map(function(v){return{id:v.id,g:v.grp,l:v.label,p:+v.price};});
      S.orders=x[4].map(mapOrder);
      S.vouchers=x[5].map(function(v){return{code:v.code,uid:v.uid,status:v.status,created:Date.parse(v.created_at)};});
      if(me.role==='administrador'){
        return fetchAll(function(){return sb.from('profiles').select('*').order('created_at',{ascending:true});}).then(function(all){
          S.users=all.filter(function(q){return q.role==='cliente';}).map(function(q){return mapProfile(q,[]);});
          S.staff=all.filter(function(q){return q.role!=='cliente';}).map(function(q){return mapProfile(q,[]);});});
      }
      S.users=[];S.staff=[];
    }).then(notifyChanges).then(signPhotos);
  }).catch(function(e){console.error(e);ui.conn='down';}).then(function(){refreshing=null;if(refreshAgain){refreshAgain=false;return refresh();}});
  return refreshing;}
function notifyChanges(){
  var ids={};S.orders.forEach(function(o){ids[o.id]=o.status;});
  if(seen){
    if(isStaff(me)){
      var fresh=S.orders.filter(function(o){return !(o.id in seen)&&o.status==='requested';});
      if(fresh.length){say('Nuevo pedido de '+fresh[0].name+' ('+fresh[0].id+')'+(fresh.length>1?' y '+(fresh.length-1)+' más':''));try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}}
    }else{
      for(var i=0;i<S.orders.length;i++){var o=S.orders[i];if(o.id in seen&&seen[o.id]!==o.status){say('Tu pedido '+o.id+': '+STAT[sIdx(o.status)][1]+'.');break;}}
    }
  }
  seen=ids;
  if(ui.c.waitPay){var wo=find(ui.c.waitPay);if(wo&&wo.paid){ui.c.oid=wo.id;ui.c.screen='paid';ui.c.waitPay=null;}}}
function applyPhoto(o){var c=o.photoPath&&photoCache[o.photoPath];o.photo=c?c.url:null;}
function signPhotos(){
  if(isStaff(me)||!sb)return;
  var now=Date.now(),need=[];
  S.orders.forEach(function(o){if(o.photoPath){var c=photoCache[o.photoPath];if(!c||c.exp<now+300000)need.push(o.photoPath);}});
  if(!need.length){S.orders.forEach(applyPhoto);return;}
  return sb.storage.from('weigh-photos').createSignedUrls(need,3600).then(function(r){
    (r.data||[]).forEach(function(x){if(x.signedUrl)photoCache[x.path]={url:x.signedUrl,exp:now+3600000};});
    S.orders.forEach(applyPhoto);}).catch(function(){});}
var chan=null,tRef=null;
function onChange(){clearTimeout(tRef);tRef=setTimeout(function(){refresh().then(softRender);},400);}
function subscribe(){
  if(chan||!sb)return;
  chan=sb.channel('lavalia-live');
  ['orders','vouchers','profiles'].forEach(function(t){chan.on('postgres_changes',{event:'*',schema:'public',table:t},onChange);});
  chan.subscribe(function(st){ui.conn=st==='SUBSCRIBED'?'ok':(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED')?'down':ui.conn;softRender();});}
function unsubscribe(){if(chan&&sb){try{sb.removeChannel(chan);}catch(e){}}chan=null;}
function loadAll(){return refresh().then(function(){ui.boot=false;if(me)subscribe();else unsubscribe();});}
function signOutAll(){return sb.auth.signOut().then(function(){me=null;resetData();unsubscribe();ui.auth='welcome';ui.c=defC();ui.w=null;return true;});}
function dataUrlToBlob(u){var p=u.split(','),m=/:(.*?);/.exec(p[0])[1],b=atob(p[1]),n=b.length,a=new Uint8Array(n);while(n--)a[n]=b.charCodeAt(n);return new Blob([a],{type:m});}
function handleReturn(){
  var q=new URLSearchParams(location.search),st=q.get('pago'),id=q.get('pedido');
  if(!st)return;
  try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}
  if(!me||isStaff(me)||!/^LV-[0-9]+$/.test(id||''))return;
  if(find(id)){ui.c.screen='order';ui.c.oid=id;ui.c.tab='orders';}
  if(st==='ok'){
    var o0=find(id);if(o0&&o0.paid){ui.c.screen='paid';ui.c.oid=id;return;}
    ui.c.waitPay=id;say('Estamos confirmando tu pago…');
    var n=0,t=setInterval(function(){n++;refresh().then(softRender);var o=find(id);if(n>=8||(o&&o.paid))clearInterval(t);},4000);
  }else if(st==='pendiente')say('Tu pago está pendiente de confirmación.');
  else say('El pago no se completó. Puedes intentar de nuevo.');}

var A={
  authmode:function(d){ui.auth=d.m;window.scrollTo(0,0);},
  tab:function(d){ui.c.tab=d.t;ui.c.screen=null;window.scrollTo(0,0);},
  back:function(){ui.c.screen=null;window.scrollTo(0,0);},
  req:function(){ui.c.err='';ui.c.screen='request';ui.c.req={day:0,slot:'asap',aroma:'none',pm:'cash'};window.scrollTo(0,0);},
  rpm:function(d){ui.c.req.pm=d.m;},
  rday:function(d){var r=ui.c.req;r.day=+d.i;if(r.day!==0&&r.slot==='asap')r.slot=0;},
  rslot:function(d){ui.c.req.slot=(d.i==='asap'||d.i==='custom')?d.i:+d.i;},
  raroma:function(d){ui.c.req.aroma=d.k;},
  open:function(d){ui.c.screen='order';ui.c.oid=d.id;ui.c.tab='orders';window.scrollTo(0,0);},
  pm:function(d){ui.c.pm=d.m;ui.c.pmOid=ui.c.oid;},
  walkinform:function(){ui.e.wk=true;},
  walkincancel:function(){ui.e.wk=false;},
  walkinsave:function(){
    var nm=(($('#wk-name')||{}).value||'').trim(),ph=(($('#wk-phone')||{}).value||'').trim(),em=(($('#wk-mail')||{}).value||'').trim();
    if(nm.length<2&&!em){say('Escribe el nombre del cliente.');return false;}
    return guard(rpc('create_walkin_order',{p_name:nm,p_phone:ph,p_email:em||null}).then(function(o){
      return refresh().then(function(){ui.e.wk=false;ui.w={id:o.id,kg:5,items:{},photo:null,aroma:'none',by:null};window.scrollTo(0,0);});}));},
  etab:function(d){ui.e.tab=d.t;ui.rmsg=null;},
  atab:function(d){ui.a.tab=d.t;ui.a.confirm=false;ui.rmsg=null;},
  weigh:function(d){var o=find(d.id);ui.w={id:d.id,kg:5,items:{},photo:null,aroma:o&&o.aroma!=='probar'?o.aroma:'none',by:null};window.scrollTo(0,0);},
  waroma:function(d){ui.w.aroma=d.k;},
  cancelw:function(){ui.w=null;},
  kg:function(d){ui.w.kg=Math.max(0.5,Math.round((ui.w.kg+parseFloat(d.d))*10)/10);},
  ex:function(d){var q=(ui.w.items[d.id]||0)+parseInt(d.d,10);ui.w.items[d.id]=Math.max(0,q);},

  register:function(){
    var name=val('r-name'),last=val('r-last'),birth=getBirth('r'),col=val('r-col'),phone=val('r-phone').replace(/\D/g,''),email=val('r-email').toLowerCase(),addr=val('r-addr'),pass=$('#r-pass').value,pass2=$('#r-pass2').value;
    var err=!name?'Escribe tu nombre.':!last?'Escribe tus apellidos.':!validBirth(birth)?'Revisa tu fecha de nacimiento (día, mes y año).':phone.length!==10?'El celular debe tener 10 dígitos.':!EMAIL.test(email)?'Escribe un correo válido.':!addr?'Escribe tu calle y número.':!col?'Escribe tu colonia.':pass.length<8?'La contraseña debe tener al menos 8 caracteres.':pass!==pass2?'Las contraseñas no coinciden.':!$('#r-terms').checked?'Acepta el aviso de privacidad para continuar.':'';
    if(err){say(err);return false;}
    return guard(sb.auth.signUp({email:email,password:pass,options:{emailRedirectTo:location.origin+location.pathname,data:{name:name,last:last,birth:birth,phone:phone,address:addr,col:col,ref:val('r-ref'),terms:'true'}}}).then(function(r){
      if(r.error)throw r.error;
      if(r.data&&r.data.session){return loadAll().then(function(){ui.c=defC();window.scrollTo(0,0);say('Cuenta creada. ¡Bienvenido, '+name+'!');});}
      ui.auth='check';ui.checkEmail=email;window.scrollTo(0,0);}));},
  login:function(){
    var id=val('l-id').toLowerCase(),pass=$('#l-pass').value;
    if(!id||!pass){say('Escribe tu correo y tu contraseña.');return false;}
    return guard(sb.auth.signInWithPassword({email:id,password:pass}).then(function(r){
      if(r.error)throw r.error;
      return loadAll().then(function(){ui.c=defC();window.scrollTo(0,0);say('Hola de nuevo'+(me&&me.name?', '+me.name:'')+'.');});}));},
  forgot:function(){
    var em=val('l-id').toLowerCase();
    if(!EMAIL.test(em)){say('Escribe tu correo arriba y vuelve a tocar "Olvidé mi contraseña".');return false;}
    return guard(sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname}).then(function(r){
      if(r.error)throw r.error;say('Si ese correo tiene cuenta, te enviamos un enlace para cambiar tu contraseña.');return false;}));},
  newpass:function(){
    var p1=$('#np1').value,p2=$('#np2').value;
    if(p1.length<8){say('La contraseña debe tener al menos 8 caracteres.');return false;}
    if(p1!==p2){say('Las contraseñas no coinciden.');return false;}
    return guard(sb.auth.updateUser({password:p1}).then(function(r){
      if(r.error)throw r.error;ui.auth='welcome';say('Contraseña actualizada.');return loadAll();}));},
  logout:function(){return guard(signOutAll());},
  send:function(){
    var r=ui.c.req,a=val('addr'),col=val('col'),note=val('note');
    ui.c.err='';
    function bad(m){ui.c.err=m;say(m);}
    if(!a||!col){bad(!a?'Escribe tu calle y número para que lleguemos.':'Escribe tu colonia para que lleguemos.');return;}
    var label;
    if(r.slot==='asap')label='Lo antes posible';
    else if(r.slot==='custom'){
      var t=val('ctime');if(!t){bad('Elige la hora a la que quieres que pasemos.');return;}
      if(r.day===0){var n=new Date(),p=t.split(':');if(+p[0]*60+ +p[1]<n.getHours()*60+n.getMinutes()){bad('Esa hora ya pasó. Elige una más tarde o cambia el día.');return;}}
      r.ctime=t;label='a las '+fmt12(t);
    }else label=SLOTS[r.slot];
    var ds=days();
    return rpc('create_order',{p_address:a,p_col:col,p_when:ds[r.day].full,p_slot:label,p_asap:r.slot==='asap',p_aroma:r.aroma,p_note:note}).then(function(o){
      return rpc('set_preferred_payment',{p_id:o.id,p_pm:r.pm||'cash'}).catch(function(e){console.error(e);}).then(function(){return o;});
    }).then(function(o){
      return refresh().then(function(){ui.c.screen='order';ui.c.oid=o.id;window.scrollTo(0,0);
        say(o.asap?'¡Listo! Tu repartidor llegará en unos 40 a 45 minutos.':'¡Listo! Tu recolección quedó pedida.');});
    }).catch(function(e){console.error(e);bad(failMsg(e));return true;});},
  pay:function(d){
    var o=find(d.id);if(!o||o.paid)return false;var m=ui.c.pm;
    if(m==='card'&&CARDon()){
      return guard(sb.functions.invoke('create-payment',{body:{order_id:o.id}}).then(function(r){
        if(r.error)throw r.error;
        var url=r.data&&r.data.url;
        if(!/^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.[a-z]{2})?\//i.test(url||''))throw new Error('No se pudo abrir el pago con tarjeta.');
        ui.c.waitPay=o.id;window.location.href=url;return false;}));}
    return guard(rpc('choose_payment',{p_id:o.id,p_pm:m}).then(function(){
      say(m==='cash'?'Anotado. Pagarás en efectivo al recibir tu ropa.':m==='card'?'Anotado. Pagarás con tarjeta (terminal) al recibir tu ropa.':'Anotado. Te confirmamos cuando recibamos tu transferencia.');return refresh();}));},
  sendproof:function(d){
    var o=find(d.id);if(!o||o.paid)return false;
    var ref=(($('#tr-ref')||{}).value||'').trim(),photo=ui.c.proof;
    if(!ref&&!photo){say('Escribe la clave de rastreo o sube la foto del comprobante.');return false;}
    var path=null,up=Promise.resolve();
    if(photo){up=Promise.resolve().then(function(){
      path=me.id+'/'+o.id+'-'+Date.now()+'.jpg';
      return sb.storage.from('payment-proofs').upload(path,dataUrlToBlob(photo),{contentType:'image/jpeg',upsert:false});
    }).then(function(r){if(r.error)throw r.error;});}
    return guard(up.then(function(){return rpc('submit_transfer_proof',{p_id:o.id,p_ref:ref,p_proof:path});}).then(function(){
      ui.c.proof=null;ui.c.tref='';say('Listo. Recibimos tu comprobante y vamos a revisar tu pago.');return refresh();}));},
  staffproof:function(d){
    var o=find(d.id);if(!o||o.paid)return false;
    var ref=(($('#sp-ref-'+o.id)||{}).value||'').trim(),photo=ui.spProof[o.id];
    if(!ref&&!photo){say('Escribe la clave de rastreo o sube la foto del comprobante.');return false;}
    var path=null,up=Promise.resolve();
    if(photo){up=Promise.resolve().then(function(){
      path=me.id+'/'+o.id+'-'+Date.now()+'.jpg';
      return sb.storage.from('payment-proofs').upload(path,dataUrlToBlob(photo),{contentType:'image/jpeg',upsert:false});
    }).then(function(r){if(r.error)throw r.error;});}
    return guard(up.then(function(){return rpc('staff_submit_transfer_proof',{p_id:o.id,p_ref:ref,p_proof:path});}).then(function(){
      delete ui.spProof[o.id];delete ui.spRef[o.id];delete ui.pv[o.id];say('Comprobante guardado. Cuando veas el dinero en tu banco, confirma el cobro.');return refresh();}));},
  viewproof:function(d){
    var o=find(d.id);if(!o||!o.tproof)return false;
    return guard(sb.storage.from('payment-proofs').createSignedUrl(o.tproof,600).then(function(r){
      if(r.error||!r.data)throw (r.error||new Error('No se pudo abrir el comprobante.'));
      ui.pv[o.id]=r.data.signedUrl;}));},
  rejecttransfer:function(d){
    var why=window.prompt('¿Qué pasó? (el cliente lo verá):','No encontramos tu transferencia en el banco.');if(why===null)return false;
    return guard(rpc('reject_transfer',{p_id:d.id,p_reason:why}).then(function(){delete ui.pv[d.id];say('Listo. Le avisamos al cliente que vuelva a enviar su comprobante.');return refresh();}));},
  cancel:function(d){
    return guard(rpc('cancel_order',{p_id:d.id}).then(function(){ui.c.screen=null;ui.c.tab='home';say('Pedido cancelado.');return refresh();}));},
  genv:function(){
    return guard(rpc('generate_voucher').then(function(){say('Código generado. Muéstralo en la lavandería.');return refresh();}));},
  saveprof:function(){
    var cl=CL(),name=val('pn'),last=val('pl'),birth=getBirth('p'),col=val('pc'),phone=val('pp').replace(/\D/g,''),addr=val('pa');
    var err=!name?'Escribe tu nombre.':!last?'Escribe tus apellidos.':!validBirth(birth)?'Revisa tu fecha de nacimiento (día, mes y año).':phone.length!==10?'El celular debe tener 10 dígitos.':!addr?'Escribe tu calle y número.':!col?'Escribe tu colonia.':'';
    if(err){say(err);return false;}
    return guard(sb.from('profiles').update({name:name,last:last,birth:birth,phone:phone,address:addr,col:col,ref:val('pr')}).eq('id',cl.id).then(function(r){
      if(r.error)throw r.error;say('Cambios guardados.');return refresh();}));},
  stafflogin:function(){
    var em=val('sl-id').toLowerCase(),pass=$('#sl-pass').value;
    if(!em||!pass){say('Escribe tu correo y tu contraseña.');return false;}
    return guard(sb.auth.signInWithPassword({email:em,password:pass}).then(function(r){
      if(r.error)throw r.error;
      return loadAll().then(function(){
        if(!isStaff(me)){return signOutAll().then(function(){say('Esa cuenta no es del personal.');});}
        window.scrollTo(0,0);});}));},
  staff:function(){ui.role='personal';location.hash='personal';window.scrollTo(0,0);},
  exit:function(){
    ui.role='cliente';ui.w=null;location.hash='';window.scrollTo(0,0);
    if(isStaff(me))return guard(signOutAll());},
  confirmw:function(){
    var v=parseFloat(($('#kgIn')||{}).value);if(v>0)ui.w.kg=v;
    if(!(ui.w.kg>0)){say('Escribe el peso de la ropa.');return false;}
    var w=ui.w,o=find(w.id);if(!o)return false;
    var path=null,up=Promise.resolve();
    if(w.photo){up=Promise.resolve().then(function(){
      path=o.id+'-'+Date.now()+'.jpg';
      return sb.storage.from('weigh-photos').upload(path,dataUrlToBlob(w.photo),{contentType:'image/jpeg',upsert:false});
    }).then(function(r){if(r.error)throw r.error;});}
    return guard(up.then(function(){return rpc('weigh_order',{p_id:o.id,p_kg:w.kg,p_items:w.items,p_aroma:w.aroma,p_photo:path});}).then(function(res){
      ui.w=null;window.scrollTo(0,0);
      say('Registrado: '+kgf(res.kg)+' kg · total '+money(res.total)+'. '+(o.walkin?'':'El cliente ya lo ve en su app.'));return refresh();}));},
  adv:function(d){
    var o=find(d.id);if(!o)return false;
    var sel=$('#m-'+o.id),pm=sel?sel.value:null;
    return guard(rpc('advance_order',{p_id:o.id,p_pm:pm}).then(function(r){
      say(r.status==='delivered'?'Entregado y cobrado. El cliente suma '+r.pts+' puntos.':'Pedido '+r.id+': '+STAT[sIdx(r.status)][1]+'.');return refresh();}));},
  collect:function(d){
    var o=find(d.id),m=d.m;if(!o||o.paid||o.total==null)return false;
    var L={cash:'en efectivo',card:'con tarjeta',transfer:'por transferencia'}[m];if(!L)return false;
    if(!window.confirm('¿Confirmas que ya recibiste '+money(o.total)+' '+L+' del pedido '+o.id+'?'))return false;
    return guard(rpc('staff_mark_paid',{p_id:o.id,p_pm:m}).then(function(r){say('Cobro registrado ('+L+'). El cliente suma '+r.pts+' puntos.');return refresh();}));},
  paytransfer:function(d){
    return guard(rpc('staff_mark_paid',{p_id:d.id,p_pm:'transfer'}).then(function(r){say('Transferencia confirmada. El cliente suma '+r.pts+' puntos.');return refresh();}));},
  assign:function(d){
    return guard(rpc('assign_order',{p_id:d.id,p_emp:d.emp||null}).then(function(r){say('Pedido '+r.id+(r.emp_name?' asignado a '+r.emp_name:' sin asignar')+'.');return refresh();}));},
  redeem:function(){
    var code=val('code').toUpperCase();
    if(!code){ui.rmsg={ok:false,t:'Escribe el código del cliente.'};return true;}
    return rpc('redeem_voucher',{p_code:code}).then(function(r){
      ui.rmsg={ok:true,t:'Canje listo. Entrega 1 lavado gratis a '+r.name+'. Puntos restantes: '+r.points+'.'};return refresh().then(function(){return true;});
    }).catch(function(e){ui.rmsg={ok:false,t:failMsg(e)};return true;});},
  resetpw:function(d){
    var u=userById(d.id);if(!u||!u.email)return false;
    return guard(sb.auth.resetPasswordForEmail(u.email,{redirectTo:location.origin+location.pathname}).then(function(r){
      if(r.error)throw r.error;say('Enviamos el enlace para cambiar la contraseña a '+u.email+'.');return false;}));},
  adjpts:function(d){
    var u=userById(d.id);if(!u)return false;
    var s=window.prompt('Puntos a sumar a '+u.name+' (usa un número negativo para restar):','0');
    if(s===null)return false;
    var n=parseInt(s,10);if(!isFinite(n)||n===0){say('Escribe un número distinto de cero.');return false;}
    var why=window.prompt('Motivo del ajuste:','Cortesía');if(why===null)return false;
    return guard(rpc('admin_adjust_points',{p_uid:u.id,p_delta:n,p_reason:why}).then(function(t){say(u.name+' ahora tiene '+t+' puntos.');return refresh();}));},
  saveprices:function(){
    function n(id){var v=parseFloat($('#'+id).value);return isFinite(v)&&v>=0?v:null;}
    var k=n('c-kilo'),m=n('c-min'),pe=n('c-per'),g=n('c-gain'),go=n('c-goal');
    if([k,m,pe,g,go].some(function(x){return x===null;})||pe<=0||go<=0){say('Revisa los números: no pueden estar vacíos y por cada ($) debe ser mayor a 0.');return false;}
    var bank=($('#c-bank').value||'').trim().slice(0,500),wa=($('#c-wa').value||'').replace(/\D/g,''),card=$('#c-card').checked;
    if(wa.length>15){say('El WhatsApp debe tener máximo 15 números.');return false;}
    var ups=[],ok=true;
    S.services.forEach(function(s){var v=n('sp-'+s.id);if(v===null)ok=false;else ups.push({id:s.id,p:v});});
    if(!ok){say('Revisa los precios de los servicios.');return false;}
    var reqs=[sb.from('config').update({kilo:k,min_kg:m,per:pe,gain:Math.round(g),goal:Math.round(go),bank_info:bank,whatsapp:wa,card_enabled:card}).eq('id',1).select('id')].concat(
      ups.map(function(u){return sb.from('services').update({price:u.p}).eq('id',u.id).select('id');}));
    return guard(Promise.all(reqs).then(function(rs){
      rs.forEach(function(r){if(r.error)throw r.error;if(!r.data||!r.data.length)throw new Error('No tienes permiso para cambiar los precios.');});
      say('Guardado. La app del cliente ya muestra los nuevos precios.');return refresh();}));}

};

/* ---------- pantalla, eventos y arranque ---------- */
var busy=false,dirty=false,pendingRender=false;
function softRender(){var ae=document.activeElement;if(dirty||(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&$('#app').contains(ae))){pendingRender=true;return;}render();}
function render(){
  if(busy)return;busy=true;pendingRender=false;dirty=false;
  var v;
  if(!sb)v=setupView();
  else if(ui.role==='personal')v=ui.boot?bootView():!isStaff(me)?staffLoginView():me.role==='administrador'?adminView():employeeView();
  else v=clientView();
  try{var ae=document.activeElement;if(ae&&ae!==document.body&&$('#app').contains(ae))ae.blur();}catch(e){}
  busy=false;busy=true;
  try{$('#app').innerHTML=v;}finally{busy=false;}}

function run(el){
  var f=A[el.getAttribute('data-act')];if(!f)return;
  if(ui.role==='cliente'&&ui.c.screen==='request'){var r0=ui.c.req;['addr','col','note','ctime'].forEach(function(k){var e=$('#'+k);if(e)r0[k]=e.value;});}
  var d={};for(var i=0;i<el.attributes.length;i++){var a=el.attributes[i];if(a.name.indexOf('data-')===0)d[a.name.slice(5)]=a.value;}
  var r=f(d);
  if(r===false)return;
  if(r&&r.then){r.then(function(x){if(x!==false)render();});return;}
  render();}
document.addEventListener('click',function(ev){
  var el=ev.target.closest('[data-act]');if(!el||el.disabled)return;
  if(el.type==='submit')return;
  run(el);});
document.addEventListener('submit',function(ev){
  ev.preventDefault();var b=ev.target.querySelector('[type=submit][data-act]');if(b)run(b);});
document.addEventListener('input',function(ev){
  var t=ev.target;if(!t||!t.closest||!t.closest('#app'))return;dirty=true;
  if(ui.role==='cliente'&&ui.c.screen==='request'&&(t.id==='addr'||t.id==='col'||t.id==='note'||t.id==='ctime'))ui.c.req[t.id==='ctime'?'ctime':t.id]=t.value;
  if(t.id==='tr-ref')ui.c.tref=t.value;
  if(t.id&&t.id.indexOf('sp-ref-')===0)ui.spRef[t.id.slice(7)]=t.value;});
document.addEventListener('change',function(ev){
  var t=ev.target,id=t.id||'';
  if(id==='emp'){ui.e.emp=t.value;render();}
  else if(id.indexOf('as-')===0){A.assign({id:id.slice(3),emp:t.value});}
  else if(id==='kgIn'&&ui.w){var v=parseFloat(t.value);if(v>0){ui.w.kg=Math.round(v*10)/10;render();}}
  else if(id==='wa'&&ui.w){ui.w.aroma=t.value;}
  else if(id==='ctime'){ui.c.req.ctime=t.value;}
  else if(id.indexOf('sp-ph-')===0&&t.files&&t.files[0]){
    var oid=id.slice(6),fr3=new FileReader();fr3.onload=function(){var im3=new Image();im3.onload=function(){var s3=Math.min(1,1200/im3.width),cv3=document.createElement('canvas');cv3.width=Math.round(im3.width*s3);cv3.height=Math.round(im3.height*s3);cv3.getContext('2d').drawImage(im3,0,0,cv3.width,cv3.height);ui.spProof[oid]=cv3.toDataURL('image/jpeg',0.75);render();};im3.src=fr3.result;};fr3.readAsDataURL(t.files[0]);}
  else if(id==='tr-ph'&&t.files&&t.files[0]){
    var fr2=new FileReader();fr2.onload=function(){var im2=new Image();im2.onload=function(){var s2=Math.min(1,1200/im2.width),cv2=document.createElement('canvas');cv2.width=Math.round(im2.width*s2);cv2.height=Math.round(im2.height*s2);cv2.getContext('2d').drawImage(im2,0,0,cv2.width,cv2.height);ui.c.proof=cv2.toDataURL('image/jpeg',0.75);render();};im2.src=fr2.result;};fr2.readAsDataURL(t.files[0]);}
  else if(id==='ph'&&ui.w&&t.files&&t.files[0]){
    var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,900/im.width),cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ui.w.photo=cv.toDataURL('image/jpeg',0.7);render();};im.src=fr.result;};fr.readAsDataURL(t.files[0]);}});
setInterval(function(){if(pendingRender&&!dirty){var ae=document.activeElement;if(!(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&$('#app').contains(ae))){pendingRender=false;render();}}},4000);
window.addEventListener('hashchange',function(){var r=roleFromHash();if(r===ui.role)return;ui.role=r;render();});
setInterval(function(){
  if(ui.role!=='cliente'||ui.c.screen!=='order'||!CL())return;
  var o=find(ui.c.oid);if(!o||!(o.status==='requested'&&o.asap))return;
  var ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  render();},30000);
/* Respaldo por si el tiempo real se cae: revisa cada 30 segundos */
setInterval(function(){if(me&&!document.hidden)refresh().then(softRender);},30000);
window.addEventListener('error',function(ev){console.error(ev.error||ev.message);say('Algo salió mal. Intenta de nuevo.');});
window.addEventListener('unhandledrejection',function(ev){console.error(ev.reason);say('Algo salió mal. Intenta de nuevo.');});

function start(){
  if(!sb){ui.boot=false;render();return;}
  sb.auth.onAuthStateChange(function(ev,session){
    if(ev==='PASSWORD_RECOVERY'){ui.auth='recovery';setTimeout(render,0);return;}
    if(ev==='SIGNED_OUT'){setTimeout(function(){me=null;resetData();unsubscribe();softRender();},0);return;}
    if(ev==='SIGNED_IN'&&session&&(!me||me.id!==session.user.id)){setTimeout(function(){loadAll().then(function(){handleReturn();render();});},0);}
  });
  sb.auth.getSession().then(function(r){
    if(r.data&&r.data.session)return loadAll().then(handleReturn);
    ui.boot=false;
  }).catch(function(){ui.boot=false;}).then(render);}
render();
start();
})();
