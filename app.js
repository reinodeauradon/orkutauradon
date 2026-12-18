(function(){
"use strict";
var $=function(s){return document.querySelector(s)};
var COLS=["profiles","posts","trends","follows","notifs","replies","communities","community_members","depoimentos"];

/* ---------- utilidades ---------- */
function h(tag,props){
  var e=document.createElement(tag);
  if(props) for(var k in props){
    var v=props[k];
    if(k==="class") e.className=v;
    else if(k==="on"){for(var ev in v) e.addEventListener(ev,v[ev]);}
    else if(k==="text") e.textContent=v;
    else if(v===true) e.setAttribute(k,"");
    else if(v!==false&&v!=null) e.setAttribute(k,v);
  }
  for(var i=2;i<arguments.length;i++){
    var kids=[].concat(arguments[i]);
    for(var j=0;j<kids.length;j++){var c=kids[j]; if(c==null||c===false) continue; e.append(c.nodeType?c:document.createTextNode(c));}
  }
  return e;
}
var ICONS={
  home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.8"/><path d="M17 14.2c2.7 0 4.5 1.8 4.5 5"/>',
  pencil:'<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  video:'<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5L21.5 7v10l-6-3.5"/>',
  heart:'<path d="M12 20s-7.5-4.6-9.2-9.4A4.8 4.8 0 0112 7.6a4.8 4.8 0 019.2 3C19.5 15.4 12 20 12 20z"/>',
  game:'<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5"/><path d="M15.5 11.5h.01M18 13.5h.01"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  hash:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  star:'<path d="M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z"/>',
  bell:'<path d="M6 9a6 6 0 0112 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 004 0"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  reply:'<path d="M9 7L4 12l5 5"/><path d="M4 12h9a7 7 0 017 7"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  community:'<circle cx="12" cy="7" r="3"/><circle cx="5.5" cy="10" r="2.3"/><circle cx="18.5" cy="10" r="2.3"/><path d="M7 20c0-3 2.2-5 5-5s5 2 5 5z"/><path d="M1.5 18c0-2.2 1.6-3.6 3.6-3.6M22.5 18c0-2.2-1.6-3.6-3.6-3.6"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  repost:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/>',
  down:'<path d="M10 15v4a3 3 0 003 3l4-9V2H5.7a2 2 0 00-2 1.7l-1.4 9a2 2 0 002 2.3zM17 2h2.7A2.3 2.3 0 0122 4v7a2.3 2.3 0 01-2.3 2H17"/>'
};
function ico(n,size){
  var t=document.createElement("template");
  t.innerHTML='<svg viewBox="0 0 24 24" width="'+(size||22)+'" height="'+(size||22)+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';
  return t.content.firstChild;
}
function tagKey(s){return String(s).replace(/^#/,"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
/* ---------- texto: letras estilizadas e cores por palavra ---------- */
/* Letras estilizadas copiadas de outros sites (𝓯𝓪𝓷𝓬𝔶, 𝕗𝕠𝕟𝕥𝕤…) ocupam 2 posições por letra:
   cortar o texto no meio de uma delas gera caractere quebrado e o banco pode recusar. Por isso cortamos por letra inteira. */
function cut(s,n){var a=Array.from(String(s));return a.length>n?a.slice(0,n).join(""):String(s)}
var TAG_RE=/\[(#[0-9a-fA-F]{6}|glitter=(?:rosa|ouro|prata|arcoiris|azul|roxo|verde))\]|\[\/(glitter)?\]/gi;
/* tira as marcas de cor e de brilho (usado em prévias, contagem e hashtags) */
function stripTags(s){return String(s).replace(TAG_RE,"")}
function visLen(s){return Array.from(stripTags(s)).length}
/* corta pelo texto visível e fecha as marcas que ficaram abertas */
function clipRich(t,n){
  var parts=String(t).split(/(\[(?:#[0-9a-fA-F]{6}|glitter=[a-z]+)\]|\[\/(?:glitter)?\])/i),out="",left=n,stack=[];
  parts.forEach(function(p,i){
    if(i%2===1){
      if(p.charAt(1)==="/") stack.pop(); else stack.push(/glitter/i.test(p)?"[/glitter]":"[/]");
      out+=p;
    }else if(left>0){var arr=Array.from(p);out+=arr.slice(0,left).join("");left-=Math.min(arr.length,left)}
  });
  while(stack.length) out+=stack.pop();
  return out;
}
function tagsOf(t){return stripTags(t).match(/#[\p{L}\p{N}_]+/gu)||[]}
function validImg(s){return typeof s==="string"&&(s.indexOf("data:image/")===0||s.indexOf("https://")===0)}
function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function ago(ts){
  var d=Date.now()-ts; if(d<45e3) return "agora";
  var m=Math.round(d/6e4); if(m<60) return m+" min";
  var hr=Math.round(m/60); if(hr<24) return hr+" h";
  return new Date(ts).toLocaleDateString("pt-BR",{day:"numeric",month:"short"});
}
var toastT;
function toast(msg){var t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){t.hidden=true},3600)}
function writeMsg(e){
  var c=String((e&&e.code)||""),m=String((e&&e.message)||"");
  if(c==="42501"||/row-level security|permission/i.test(m)) return "Sua conta não tem permissão para fazer isso.";
  if(c==="23505") return "Esse @ já existe. Escolha outro.";
  if(/rename_handle/i.test(m)) return "O banco ainda não sabe trocar o @. Rode o arquivo schema.sql no Supabase.";
  if(/buddy/i.test(m)) return "O banco ainda não guarda o BuddyPoke dos personagens. Rode o arquivo schema.sql no Supabase.";
  if(/theme|wallpaper|relationship/i.test(m)) return "O banco ainda não tem as colunas novas do perfil. Rode o arquivo schema.sql no Supabase.";
  if(/depoimentos/i.test(m)) return "O banco ainda não tem os depoimentos. Rode o arquivo schema.sql no Supabase.";
  if(/images|video|edited_at/i.test(m)) return "O banco ainda não tem a atualização 3. Rode o arquivo schema.sql no Supabase.";
  if(/schema cache|mood|community_id|communit/i.test(m)||c==="PGRST204"||c==="PGRST205"||c==="42703") return "O banco ainda não tem a atualização 2. Rode o arquivo schema.sql no Supabase.";
  if(/JWT|expired/i.test(m)) return "Sua sessão expirou. Entre de novo.";
  return "Não deu para salvar agora. Tente de novo.";
}
function writeError(e){toast(writeMsg(e))}
function needAccount(){openAuth(S.session?"create":"signin")}


/* ---------- visual (cores + papel de parede) de cada personagem ---------- */
var THEMES=[["Azul clássico","#c9d6f2","#7a9bd1","#eaf0fb"],["Rosa chiclete","#f8cfe4","#e0679f","#fdeaf3"],["Lilás","#ddd2f5","#8f74d1","#f0eafb"],["Menta","#cdeadb","#5aa882","#e8f6ee"],["Pêssego","#fbdcc4","#e0935a","#fdeee1"],["Noite","#1b2142","#3d4c97","#262e57"]];
function hexRgb(c){c=String(c).replace("#","");return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]}
function mix(a,b,t){var x=hexRgb(a),y=hexRgb(b);return "#"+x.map(function(v,i){var n=Math.round(v*(1-t)+y[i]*t);return (n<16?"0":"")+n.toString(16)}).join("")}
function lum(c){var r=hexRgb(c);return (r[0]*.299+r[1]*.587+r[2]*.114)/255}
function hexOk(c){return typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c)}
function cleanTheme(t){
  if(typeof t==="string"){try{t=JSON.parse(t)}catch(e){t=null}}
  return t&&hexOk(t.bg)&&hexOk(t.bar)&&hexOk(t.panel)?{bg:t.bg,bar:t.bar,panel:t.panel}:null;
}
/* cores guardadas só neste aparelho (usadas quando não há personagem, ou o personagem ainda não escolheu) */
function loadTheme(){
  var t=null;try{t=cleanTheme(JSON.parse(localStorage.getItem("orkutauradon-theme")))}catch(e){}
  return t||{bg:THEMES[0][1],bar:THEMES[0][2],panel:THEMES[0][3]};
}
function saveLocalTheme(t){try{localStorage.setItem("orkutauradon-theme",JSON.stringify({bg:t.bg,bar:t.bar,panel:t.panel}))}catch(e){}}
function defaultLook(){return {bg:THEMES[0][1],bar:THEMES[0][2],panel:THEMES[0][3],wall:""}}
function lookOf(p){
  var t=p?(cleanTheme(p.theme)||defaultLook()):loadTheme();
  return {bg:t.bg,bar:t.bar,panel:t.panel,wall:p&&validImg(p.wallpaper)?p.wallpaper:""};
}
function cssUrl(u){return String(u).replace(/["'()\\\s]/g,function(c){return "%"+("0"+c.charCodeAt(0).toString(16).toUpperCase()).slice(-2)})}
function applyLook(t){
  var st=document.documentElement.style,dark=lum(t.panel)<.4;
  st.setProperty("--bg",t.bg);st.setProperty("--bar",t.bar);st.setProperty("--panel",t.panel);
  st.setProperty("--ink",dark?"#e8ecff":"#1d2b4a");
  st.setProperty("--link",dark?mix(t.bar,"#ffffff",.6):mix(t.bar,"#102a6a",.55));
  st.setProperty("--line",mix(t.bar,t.panel,.5));
  st.setProperty("--soft",dark?mix(t.panel,t.bar,.25):mix(t.panel,t.bg,.55));
  st.setProperty("--btn1",mix(t.panel,"#ffffff",dark?.08:.65));
  st.setProperty("--btn2",mix(t.panel,t.bar,.3));
  st.setProperty("--wall",validImg(t.wall)?'url("'+cssUrl(t.wall)+'")':"none");
  st.colorScheme=dark?"dark":"light";
  document.documentElement.classList.toggle("has-wall",validImg(t.wall));
}
/* guarda o último visual do personagem para não piscar a cor errada ao abrir o site */
var lastCache="";
function cacheLook(handle,l){
  var s=JSON.stringify({handle:handle,look:{bg:l.bg,bar:l.bar,panel:l.panel,wall:String(l.wall||"").indexOf("https://")===0?l.wall:""}});
  if(s===lastCache) return;
  lastCache=s;try{localStorage.setItem("orkutauradon-look",s)}catch(e){}
}
function readCache(){
  try{
    var c=JSON.parse(localStorage.getItem("orkutauradon-look")),t=c&&cleanTheme(c.look);
    if(c&&c.handle&&t) return {handle:c.handle,look:{bg:t.bg,bar:t.bar,panel:t.panel,wall:validImg(c.look.wall)?c.look.wall:""}};
  }catch(e){}
  return null;
}
var previewLook=null;
/* visual do personagem em que você está logada */
function ownLook(){
  var m=me();
  if(m){var l=lookOf(m);cacheLook(m.id,l);return l}
  var c=readCache();
  if(S.me&&!S.loaded.profiles&&c&&c.handle===S.me) return c.look;
  return lookOf(null);
}
/* visual mostrado na tela: na página de perfil de alguém, vale o visual dessa pessoa (se ela escolheu um) */
function activeLook(){
  if(previewLook) return previewLook;
  var base=ownLook();
  if(S.view==="profile"&&S.loaded.profiles){
    var p=S.profiles[S.viewHandle];
    if(p){
      var t=cleanTheme(p.theme),w=validImg(p.wallpaper)?p.wallpaper:"";
      if(t||w){var c=t||base;return {bg:c.bg,bar:c.bar,panel:c.panel,wall:w}}
    }
  }
  return base;
}
(function(){
  var h0=null;try{h0=localStorage.getItem("orkutauradon-me")}catch(e){}
  var c=readCache();
  applyLook(c&&h0&&c.handle===h0?c.look:lookOf(null));
})();

/* papel de parede: mantém a proporção, no máximo 1920 px */
function readWall(file){
  return new Promise(function(res,rej){
    var fr=new FileReader();
    fr.onerror=function(){rej(new Error("read"))};
    fr.onload=function(){
      var img=new Image();
      img.onerror=function(){rej(new Error("img"))};
      img.onload=function(){
        var s=Math.min(1,1920/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*s)),hh=Math.max(1,Math.round(img.height*s));
        var c=document.createElement("canvas");c.width=w;c.height=hh;
        var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,hh);x.drawImage(img,0,0,w,hh);
        res(c.toDataURL("image/jpeg",0.8));
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
/* editor de visual: presets, 3 cores e papel de parede. Mostra ao vivo na página. */
function lookEditor(start,opts){
  opts=opts||{};
  var l={bg:start.bg,bar:start.bar,panel:start.panel,wall:start.wall||""},touched=false,inputs={},presetBtns=[];
  var wallMsg=h("p",{class:"hint"});
  function changed(){
    touched=true;
    previewLook={bg:l.bg,bar:l.bar,panel:l.panel,wall:l.wall};
    applyLook(previewLook);sync();
  }
  function sync(){
    THEMES.forEach(function(p,i){
      var on=p[1].toLowerCase()===l.bg.toLowerCase()&&p[2].toLowerCase()===l.bar.toLowerCase()&&p[3].toLowerCase()===l.panel.toLowerCase();
      presetBtns[i].setAttribute("aria-pressed",on?"true":"false");
    });
    ["bg","bar","panel"].forEach(function(k){inputs[k].value=l[k]});
    wallMsg.textContent=l.wall?"Papel de parede escolhido. Ele aparece atrás de todo o site.":"Sem papel de parede.";
    if(rm) rm.hidden=!l.wall;
  }
  var node=h("div",{class:"look"});
  var grid=h("div",{class:"presets"});
  THEMES.forEach(function(p,i){
    var sw=h("i");sw.style.background="linear-gradient(90deg,"+p[2]+" 0 33%,"+p[1]+" 33% 66%,"+p[3]+" 66%)";
    var b=h("button",{class:"preset",type:"button","aria-pressed":"false",on:{click:function(){l.bg=p[1];l.bar=p[2];l.panel=p[3];changed()}}},sw,h("span",{text:p[0]}));
    presetBtns.push(b);grid.append(b);
  });
  node.append(grid);
  [["bg","Fundo da página"],["bar","Barra de cima"],["panel","Caixas (onde ficam os recados)"]].forEach(function(f){
    var inp=h("input",{type:"color",value:l[f[0]],"aria-label":f[1]});
    inp.addEventListener("input",function(){l[f[0]]=inp.value;changed()});
    inputs[f[0]]=inp;
    node.append(h("label",{class:"cpick"},h("span",{text:f[1]}),inp));
  });
  var rm=null;
  if(opts.wall!==false){
    var file=h("input",{type:"file",id:"look-wall",accept:"image/*"});
    rm=h("button",{class:"btn ghost small",type:"button",on:{click:function(){l.wall="";changed()}}},"Tirar papel de parede");
    file.addEventListener("change",function(){
      var f=file.files&&file.files[0];file.value="";if(!f) return;
      readWall(f).then(function(d){l.wall=d;changed()}).catch(function(){toast("Não consegui abrir essa imagem. Tente outra.")});
    });
    node.append(h("div",{class:"field wallf"},h("label",{for:"look-wall",text:"Papel de parede"}),file,wallMsg,rm,
      h("p",{class:"hint",text:"Use uma imagem grande (de preferência 1600 × 900 px ou mais). Ela fica fixa atrás das caixas."})));
  }
  sync();
  return {
    node:node,
    touched:function(){return touched},
    get:function(){return {bg:l.bg,bar:l.bar,panel:l.panel,wall:l.wall}}
  };
}
function openSettings(){
  var m=me(),ed=lookEditor(ownLook(),{wall:!!m});
  var err=h("p",{class:"err",role:"alert",hidden:true});
  var save=h("button",{class:"btn",type:"button"},m?"Salvar em @"+m.id:"Salvar neste aparelho");
  save.addEventListener("click",function(){
    var l=ed.get();err.hidden=true;
    if(!m){saveLocalTheme(l);closeModal();toast("Cores salvas neste aparelho.");return}
    save.disabled=true;
    store.update("profiles",m.id,{theme:{bg:l.bg,bar:l.bar,panel:l.panel},wallpaper:l.wall})
      .then(function(){closeModal();toast("Visual salvo em @"+m.id+".")})
      .catch(function(x){err.textContent=writeMsg(x);err.hidden=false})
      .then(function(){save.disabled=false});
  });
  var nodes=[h("p",{class:"hint",text:m?"As cores e o papel de parede ficam salvos no personagem @"+m.id+" e aparecem sempre que você entrar com ele. Cada personagem pode ter o seu.":"Escolha as cores do site. Sem personagem, a escolha fica salva só neste aparelho."}),ed.node,err,h("div",{class:"row"},save)];
  if(m) nodes.push(h("div",{class:"row",style:"margin-top:12px"},
    h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("edit")}}},"Editar perfil"),
    h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("pick")}}},"Trocar de personagem")));
  openModal("Cores e papel de parede",nodes);
}

/* ---------- armazenamento (Supabase) ---------- */
var BUCKET="media";
var MAP={
  profiles:{owner:"owner",name:"name",bio:"bio",avatar:"avatar",cover:"cover",verified:"verified",ring:"ring",theme:"theme",wallpaper:"wallpaper",relationship:"relationship",buddy:"buddy",ts:"ts"},
  posts:{handle:"handle",text:"text",image:"image",images:"images",video:"video",color:"color",mood:"mood",community:"community_id",repostOf:"repost_of",ts:"ts",editedAt:"edited_at",likes:"likes",dislikes:"dislikes"},
  communities:{creator:"creator",name:"name",about:"about",avatar:"avatar",cover:"cover",ts:"ts"},
  community_members:{community:"community_id",handle:"handle",ts:"ts"},
  depoimentos:{from:"from_handle",to:"to_handle",text:"text",approved:"approved",ts:"ts"},
  replies:{postId:"post_id",handle:"handle",toHandle:"to_handle",text:"text",image:"image",ts:"ts"},
  follows:{from:"from_handle",to:"to_handle",ts:"ts"},
  notifs:{to:"to_handle",from:"from_handle",type:"type",postId:"post_id",replyId:"reply_id",text:"text",ts:"ts"},
  trends:{tag:"tag",note:"note",ts:"ts"}
};
var ORDER={notifs:300};
var IMGF=["avatar","cover","image","wallpaper"];
function toRow(c,obj){
  var r={},m=MAP[c];
  for(var k in obj){if(m[k]!==undefined) r[m[k]]=obj[k]}
  if(obj._videoFile) r._videoFile=obj._videoFile;
  return r;
}
function fromRow(c,row){var o={id:row.id},m=MAP[c];for(var k in m){var v=row[m[k]];if(v!==null&&v!==undefined) o[k]=v}return o}
function dataToBlob(d){
  var p=d.split(","),mime=(p[0].match(/data:(.*?);/)||[])[1]||"image/jpeg",bin=atob(p[1]),n=bin.length,u=new Uint8Array(n);
  while(n--) u[n]=bin.charCodeAt(n);
  return new Blob([u],{type:mime});
}
function uploadImages(row){
  var jobs=[];
  IMGF.forEach(function(f){
    var v=row[f];
    if(typeof v==="string"&&v.indexOf("data:image/")===0){
      var isGif=v.indexOf("data:image/gif")===0;
      var path=S.session.user.id+"/"+newId()+(isGif?".gif":".jpg");
      jobs.push(sb.storage.from(BUCKET).upload(path,dataToBlob(v),{contentType:isGif?"image/gif":"image/jpeg",cacheControl:"31536000"}).then(function(r){
        if(r.error) throw r.error;
        row[f]=sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }));
    }
  });
  if(Array.isArray(row.images)){
    row.images=row.images.slice();
    row.images.forEach(function(v,idx){
      if(typeof v==="string"&&v.indexOf("data:image/")===0){
        var isGif=v.indexOf("data:image/gif")===0;
        var path=S.session.user.id+"/"+newId()+(isGif?".gif":".jpg");
        jobs.push(sb.storage.from(BUCKET).upload(path,dataToBlob(v),{contentType:isGif?"image/gif":"image/jpeg",cacheControl:"31536000"}).then(function(r){
          if(r.error) throw r.error;
          row.images[idx]=sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        }));
      }
    });
  }
  if(row._videoFile){
    var vf=row._videoFile;
    delete row._videoFile;
    var ext=(vf.name&&vf.name.split(".").pop()||"mp4").toLowerCase().replace(/[^a-z0-9]/g,"")||"mp4";
    var vpath=S.session.user.id+"/"+newId()+"."+ext;
    jobs.push(sb.storage.from(BUCKET).upload(vpath,vf,{contentType:vf.type||"video/mp4",cacheControl:"31536000"}).then(function(r){
      if(r.error) throw r.error;
      row.video=sb.storage.from(BUCKET).getPublicUrl(vpath).data.publicUrl;
    }));
  }
  return Promise.all(jobs).then(function(){
    if(Array.isArray(row.images)&&row.images.length&&!row.image) row.image=row.images[0];
    return row;
  });
}
function makeSbStore(){
  var cache={},subs={},chans=[];
  Object.keys(MAP).forEach(function(c){cache[c]={}});
  function emit(c){if(subs[c]) subs[c](Object.keys(cache[c]).map(function(id){return cache[c][id]}))}
  function put(c,row){cache[c][row.id]=fromRow(c,row);emit(c)}
  return {
    start:function(cb,onErr){
      Object.keys(MAP).forEach(function(c){
        subs[c]=function(arr){cb(c,arr)};
        function loadPage(from){
          var q=sb.from(c).select("*");
          if(ORDER[c]) q=q.order("ts",{ascending:false}).limit(ORDER[c]);
          else q=q.order("id",{ascending:true}).range(from,from+999);
          q.then(function(r){
            if(r.error){onErr(r.error,c);return}
            r.data.forEach(function(row){cache[c][row.id]=fromRow(c,row)});
            if(!ORDER[c]&&r.data.length===1000){loadPage(from+1000);return}
            emit(c);
          },function(e){onErr(e,c)});
        }
        loadPage(0);
        chans.push(sb.channel("rt-"+c).on("postgres_changes",{event:"*",schema:"public",table:c},function(p){
          if(p.eventType==="DELETE"){delete cache[c][p.old.id];emit(c)}
          else{
            if(p.old&&p.old.id&&p.old.id!==p.new.id) delete cache[c][p.old.id];
            put(c,p.new);
          }
        }).subscribe());
      });
    },
    stop:function(){
      chans.forEach(function(ch){sb.removeChannel(ch)});chans=[];subs={};
      Object.keys(MAP).forEach(function(c){cache[c]={}});
    },
    get:function(c,id){
      return sb.from(c).select("*").eq("id",id).maybeSingle().then(function(r){
        if(r.error) throw r.error;
        return r.data?fromRow(c,r.data):null;
      });
    },
    set:function(c,id,v){
      var row=toRow(c,v);row.id=id;
      return uploadImages(row).then(function(row){
        return sb.from(c).insert(row).then(function(r){
          if(r.error){
            if(String(r.error.code)==="23505"&&c!=="profiles"&&c!=="posts"){put(c,row);return;}
            throw r.error;
          }
          put(c,row);
        });
      });
    },
    update:function(c,id,v){
      var row=toRow(c,v);
      return uploadImages(row).then(function(row){
        return sb.from(c).update(row).eq("id",id).select();
      }).then(function(r){
        if(r.error) throw r.error;
        if(!r.data||!r.data.length) throw {code:"42501"};
        put(c,r.data[0]);
      });
    },
    del:function(c,id){
      return sb.from(c).delete().eq("id",id).then(function(r){
        if(r.error) throw r.error;
        delete cache[c][id];emit(c);
      });
    },
    react:function(postId,handle,kind,adding){
      return sb.rpc("react_post",{p_post:postId,p_handle:handle,p_kind:kind,p_add:adding}).then(function(r){
        if(r.error) throw r.error;
        var p=cache.posts[postId];
        if(p){
          var l=(p.likes||[]).slice(),d=(p.dislikes||[]).slice();
          var rm=function(a){var i=a.indexOf(handle);if(i>=0)a.splice(i,1)};
          if(adding){rm(l);rm(d);(kind==="like"?l:d).push(handle)} else rm(kind==="like"?l:d);
          p.likes=l;p.dislikes=d;emit("posts");
        }
      });
    }
  };
}

/* ---------- estado ---------- */
var store=null,sb=null;
var S={profiles:{},posts:[],trends:[],follows:[],notifs:[],replies:[],following:{},followerCount:{},followingCount:{},repliesBy:{},
  loaded:{},error:false,slow:false,me:null,view:"home",viewHandle:null,postId:null,replyTo:null,
  feedTab:"all",profileTab:"perfil",filter:null,filterLabel:"",editTrends:false,session:null,authReady:false,misconfig:false,started:false,askedCreate:false,viewSeen:0,peopleQ:"",composeColor:"",composeImgBorder:"",composeGlitter:"",emoTab:"msn",
  composeMood:"",commQ:"",commMissing:false,communities:[],communitiesById:{},membersOf:{},postsIn:{},deposTo:{},deposFrom:{},depoTab:"recv",depMissing:false};
try{S.me=localStorage.getItem("orkutauradon-me")}catch(e){}
function me(){return S.loaded.profiles&&S.me?S.profiles[S.me]||null:null}
function isFollowing(hd){return !!(S.me&&S.following[S.me]&&S.following[S.me][hd])}
function seenKey(){return "orkutauradon-seen-"+S.me}
function getSeen(){
  try{var v=localStorage.getItem(seenKey());if(v===null){localStorage.setItem(seenKey(),String(Date.now()));return Date.now()}return +v||0}catch(e){return 0}
}
function setSeen(t){try{localStorage.setItem(seenKey(),String(t))}catch(e){}}
function myNotifs(){return S.notifs.filter(function(n){return n.to===S.me&&n.from!==S.me})}
function unread(){var m=me();if(!m||S.view==="notifs")return 0;var s=getSeen();return myNotifs().filter(function(n){return n.ts>s}).length}

var raf=0;
function scheduleRender(){if(!raf)raf=requestAnimationFrame(function(){raf=0;render()})}

/* ---------- cores e selo ---------- */
var PALETTE=[["#0A1A63","Azul-marinho"],["#1E40E0","Azul"],["#7C3AED","Roxo"],["#DB2777","Rosa"],["#DC2626","Vermelho"],["#EA580C","Laranja"],["#CA8A04","Dourado"],["#15803D","Verde"],["#0E7490","Turquesa"],["#111827","Preto"]];
function parseColors(raw){
  var parts=String(raw||"").split("|");
  return {
    text:/^#[0-9a-fA-F]{6}$/.test(parts[0])?parts[0]:"",
    border:/^#[0-9a-fA-F]{6}$/.test(parts[1])?parts[1]:""
  };
}
function okColor(c){return parseColors(c).text}

var MSN_EMOS=[
  [":)","😊","#FFD93D","smile"],[":D","😃","#FFD93D","grin"],[":O","😮","#FFD93D","wow"],[":P","😛","#FFD93D","tongue"],
  [";)","😉","#FFD93D","wink"],[":(","😞","#FFD93D","sad"],[":S","😖","#FFD93D","confused"],[":|","😐","#FFD93D","blank"],
  [":'(","😭","#FFD93D","cry"],[":$","😳","#FFD93D","blush"],["(H)","😎","#FFD93D","cool"],[":@","😡","#FF4D4D","angry"],
  ["(A)","😇","#FFD93D","angel"],["(6)","😈","#E63946","devil"],[":#","🤐","#FFD93D","zip"],["8o|","😬","#FFD93D","teeth"],
  ["8-|","🤓","#FFD93D","nerd"],["^o)","🙄","#FFD93D","sarcastic"],[":-*","😘","#FFD93D","whisper"],["+o(","🤢","#A3E635","sick"],
  ["<:o)","🥳","#FFD93D","party"],["|-)","😴","#FFD93D","sleepy"],["(Y)","👍","#FBBF24","yes"],["(N)","👎","#FBBF24","no"],
  ["(L)","❤️","#EF4444","heart"],["(U)","💔","#EF4444","broken"],["(F)","🌹","#DC2626","rose"],["(W)","🥀","#991B1B","wilted"],
  ["(*)","⭐","#FACC15","star"],["(S)","🌙","#C4B5FD","moon"],["(#)","☀️","#F59E0B","sun"],["(R)","🌈","#38BDF8","rainbow"],
  ["(K)","💋","#F43F5E","kiss"],["(G)","🎁","#EC4899","gift"],["(^)","🎂","#F472B6","cake"],["(C)","☕","#92400E","coffee"],
  ["(B)","🍺","#F59E0B","beer"],["(D)","🍸","#38BDF8","drink"],["(pi)","🍕","#EA580C","pizza"],["(8)","🎵","#3B82F6","music"],
  ["(E)","✉️","#94A3B8","mail"],["(T)","☎️","#EAB308","phone"],["(P)","📷","#64748B","camera"],["(I)","💡","#FDE047","idea"]
];

var KAOMOJIS=[
  "(n_n)","(._.)","(-_-)","(;_;)","(@_@)",
  "(o_o)","(*^*)","(>_<)","(^_^)","*(^o^)*",
  "(^o^)","(x.x)","(=_=)","(*-*)","(!_!)",
  "(o_O)","(*O*)","(O_o)","(;o;)","(.o.')",
  "(-_-;)","('_')","(u_u)","(xOx)","(>o<)",
  "(-_o)","8(>_<)8","(9_9)","(>>)","(~o~)"
];

function msnSvg(emo){
  var t=document.createElement("template");
  var bg=emo[2],em=emo[1];
  t.innerHTML='<span class="msn-ico" title="'+emo[0]+'" aria-label="'+emo[0]+'"><svg viewBox="0 0 24 24" width="20" height="20"><defs><radialGradient id="g_'+emo[3]+'" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff" stop-opacity=".85"/><stop offset="45%" stop-color="'+bg+'"/><stop offset="100%" stop-color="#b45309" stop-opacity=".45"/></radialGradient></defs><circle cx="12" cy="12" r="10.5" fill="url(#g_'+emo[3]+')" stroke="#854d0e" stroke-width="1.2"/><text x="12" y="16.2" text-anchor="middle" font-size="13">'+em+'</text></svg></span>';
  return t.content.firstChild;
}
var VB=(function(){var pts=[],N=96;for(var i=0;i<N;i++){var t=i/N*2*Math.PI,r=10.2+1.3*Math.cos(12*t);pts.push((12+r*Math.cos(t)).toFixed(2)+" "+(12+r*Math.sin(t)).toFixed(2))}return "M"+pts.join("L")+"Z"})();
function vbadge(size){
  var t=document.createElement("template"),s=size||16;
  t.innerHTML='<svg class="vbadge" viewBox="0 0 24 24" width="'+s+'" height="'+s+'" role="img" aria-label="Perfil verificado"><title>Perfil verificado</title><path d="'+VB+'" fill="#1D9BF0"/><path d="M7.2 12.4l3.1 3.1 6.2-6.7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return t.content.firstChild;
}
function badgeIf(a,size){return a&&a.verified?vbadge(size):null}
function colorPicker(initial,onPick,idPrefix){
  var cur=okColor(initial),btns=[];
  var wrap=h("div",{class:"sw",role:"group"});
  var def=h("button",{class:"swd",type:"button"},"Padrão");
  var custom=h("input",{type:"color",id:idPrefix+"-custom","aria-label":"Escolher outra cor",value:cur||"#1E40E0"});
  function sync(){
    def.setAttribute("aria-pressed",cur?"false":"true");
    btns.forEach(function(b){b.el.setAttribute("aria-pressed",cur&&cur.toLowerCase()===b.c.toLowerCase()?"true":"false")});
    custom.classList.toggle("on",!!cur&&!btns.some(function(b){return b.c.toLowerCase()===cur.toLowerCase()}));
  }
  function set(c){cur=c;onPick(c);sync()}
  def.addEventListener("click",function(){set("")});
  wrap.append(def);
  PALETTE.forEach(function(p){
    var b=h("button",{class:"sw1",type:"button","aria-label":p[1],title:p[1]});
    b.style.background=p[0];
    b.addEventListener("click",function(){custom.value=p[0];set(p[0])});
    btns.push({el:b,c:p[0]});wrap.append(b);
  });
  custom.addEventListener("input",function(){set(custom.value)});
  wrap.append(custom);sync();
  return wrap;
}

/* ---------- avatar, capa e fotos ---------- */
var PAL=[["#1E40E0","#FFFFFF"],["#FFD21F","#0A1A63"],["#0B1F8F","#FFD21F"],["#EEF3FF","#1E40E0"]];
function avatarEl(p,size){
  var seed=0,hd=(p&&p.handle)||(p&&p.id)||"?";for(var i=0;i<hd.length;i++)seed+=hd.charCodeAt(i);
  var c=PAL[seed%PAL.length];
  var el=h("div",{class:"avatar","aria-hidden":"true"});
  el.style.setProperty("--c1",c[0]);el.style.setProperty("--c2",c[1]);
  if(size) el.style.setProperty("--s",size+"px");
  var rc=okColor(p&&p.ring);if(rc) el.style.setProperty("--ring",rc);
  if(p&&validImg(p.avatar)) el.append(h("img",{src:p.avatar,alt:""}));
  else el.textContent=((p&&p.name)||hd).trim().charAt(0).toUpperCase();
  return el;
}
function coverEl(src){var el=h("div",{class:"cover"});if(validImg(src))el.append(h("img",{src:src,alt:""}));return el}
function readImage(file,w,hh){
  return new Promise(function(res,rej){
    var fr=new FileReader();
    fr.onerror=function(){rej(new Error("read"))};
    fr.onload=function(){
      var img=new Image();
      img.onerror=function(){rej(new Error("img"))};
      img.onload=function(){
        var c=document.createElement("canvas");c.width=w;c.height=hh;
        var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,hh);
        var s=Math.max(w/img.width,hh/img.height),dw=img.width*s,dh=img.height*s;
        x.drawImage(img,(w-dw)/2,(hh-dh)/2,dw,dh);
        res(c.toDataURL("image/jpeg",0.82));
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
/* foto de post: mantém a proporção e reduz até caber em ~170 mil caracteres */
function readFit(file){
  return new Promise(function(res,rej){
    var fr=new FileReader();
    fr.onerror=function(){rej(new Error("read"))};
    fr.onload=function(){
      if(file.type==="image/gif"){
        if(file.size>8*1024*1024){rej(new Error("gif_big"));return}
        res(fr.result);
        return;
      }
      var img=new Image();
      img.onerror=function(){rej(new Error("img"))};
      img.onload=function(){
        var sizes=[860,700,560,440],out="";
        for(var i=0;i<sizes.length;i++){
          var s=Math.min(1,sizes[i]/Math.max(img.width,img.height));
          var w=Math.max(1,Math.round(img.width*s)),hh=Math.max(1,Math.round(img.height*s));
          var c=document.createElement("canvas");c.width=w;c.height=hh;
          var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,hh);x.drawImage(img,0,0,w,hh);
          out=c.toDataURL("image/jpeg",0.76);
          if(out.length<170000) break;
        }
        res(out);
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
function makeAttach(btn,file,prev,onChange){
  var data=null;
  function draw(){
    prev.replaceChildren();prev.hidden=!data;
    if(!data) return;
    prev.append(h("img",{src:data,alt:"Prévia da foto anexada"}),
      h("button",{class:"x",type:"button","aria-label":"Remover foto",on:{click:function(){data=null;draw();onChange()}}},"×"));
  }
  btn.addEventListener("click",function(){file.click()});
  file.addEventListener("change",function(){
    var f=file.files&&file.files[0];file.value="";
    if(!f) return;
    readFit(f).then(function(d){data=d;draw();onChange()}).catch(function(){toast("Não consegui abrir essa imagem. Tente outra.")});
  });
  return {get:function(){return data},clear:function(){data=null;draw()}};
}
function makeMultiAttach(btn,file,prev,onChange,initial){
  var imgs=(initial&&initial.images)?initial.images.slice():[];
  var vidUrl=(initial&&initial.video)||"";
  var vidFile=null,vidObjUrl="";
  function revoke(){if(vidObjUrl){URL.revokeObjectURL(vidObjUrl);vidObjUrl=""}}
  function hasAny(){return imgs.length>0||!!vidFile||!!vidUrl}
  function draw(){
    prev.replaceChildren();
    prev.hidden=!hasAny();
    if(vidFile||vidUrl){
      var box=h("div",{class:"aprev-vid"},
        h("video",{src:vidObjUrl||vidUrl,controls:true,playsinline:true}),
        h("button",{class:"x",type:"button","aria-label":"Remover vídeo",on:{click:function(){revoke();vidFile=null;vidUrl="";draw();onChange()}}},"×")
      );
      prev.append(box);
      return;
    }
    if(imgs.length){
      var grid=h("div",{class:"aprev-grid"});
      imgs.forEach(function(src,i){
        grid.append(h("div",{class:"aprev-item"},
          h("img",{src:src,alt:"Prévia da foto "+(i+1)}),
          h("button",{class:"x",type:"button","aria-label":"Remover foto",on:{click:function(){imgs.splice(i,1);draw();onChange()}}},"×")
        ));
      });
      prev.append(grid);
    }
  }
  draw();
  btn.addEventListener("click",function(){file.click()});
  file.addEventListener("change",function(){
    var files=Array.prototype.slice.call(file.files||[]);
    file.value="";
    if(!files.length) return;
    var vid=files.filter(function(f){return f.type&&f.type.indexOf("video/")===0})[0];
    if(vid){
      if(vid.size>25*1024*1024){toast("O vídeo precisa ter no máximo 25 MB.");return}
      revoke();
      imgs=[];vidUrl="";vidFile=vid;vidObjUrl=URL.createObjectURL(vid);
      draw();onChange();
      return;
    }
    var imgFiles=files.filter(function(f){return f.type&&f.type.indexOf("image/")===0});
    if(!imgFiles.length){toast("Escolha uma foto ou um vídeo.");return}
    if(vidFile||vidUrl){revoke();vidFile=null;vidUrl="";}
    var slots=4-imgs.length;
    if(slots<=0){toast("Você já adicionou o limite de 4 fotos.");return}
    if(imgFiles.length>slots) toast("Só cabem até 4 fotos por post.");
    Promise.all(imgFiles.slice(0,slots).map(readFit)).then(function(list){
      imgs=imgs.concat(list);
      draw();onChange();
    }).catch(function(){toast("Não consegui abrir uma das imagens.")});
  });
  return {
    has:hasAny,
    getImages:function(){return imgs.slice()},
    getVideoFile:function(){return vidFile},
    getVideoUrl:function(){return vidUrl},
    clear:function(){revoke();imgs=[];vidFile=null;vidUrl="";draw()}
  };
}
function attachMentions(ta){
  if(!ta||ta._hasMentions) return;
  ta._hasMentions=true;
  var wrap=h("div",{class:"mwrap"});
  ta.parentNode.insertBefore(wrap,ta);
  wrap.append(ta);
  var box=h("div",{class:"mention-box",hidden:true}),items=[],idx=0,start=-1;
  wrap.append(box);
  function close(){box.hidden=true;box.replaceChildren();items=[];start=-1}
  function pick(hd){
    if(start<0) return;
    var val=ta.value,end=ta.selectionStart||val.length;
    var before=val.slice(0,start)+"@"+hd+" ";
    ta.value=before+val.slice(end);
    close();
    ta.focus();
    ta.setSelectionRange(before.length,before.length);
    ta.dispatchEvent(new Event("input"));
  }
  function draw(){
    box.replaceChildren();
    if(!items.length){box.hidden=true;return}
    items.forEach(function(p,i){
      var btn=h("button",{
        class:"mention-item"+(i===idx?" on":""),
        type:"button",
        on:{
          mousedown:function(e){e.preventDefault();pick(p.id)},
          touchstart:function(e){e.preventDefault();pick(p.id)}
        }
      },avatarEl(p,32),h("div",{class:"minfo"},h("b",null,p.name,badgeIf(p,13)),h("span",{text:"@"+p.id})));
      box.append(btn);
    });
    box.hidden=false;
  }
  ta.addEventListener("input",function(){
    var pos=ta.selectionStart||0,sub=ta.value.slice(0,pos);
    var m=sub.match(/(?:^|[\s(])@([a-z0-9_]{0,15})$/i);
    if(!m){close();return}
    var q=m[1].toLowerCase();
    start=pos-m[1].length-1;
    items=Object.keys(S.profiles).map(function(k){return S.profiles[k]}).filter(function(p){
      if(!q) return true;
      var n=norm(p.name);
      return p.id.indexOf(q)===0||n.indexOf(q)>=0||p.id.indexOf(q)>=0;
    }).sort(function(a,b){
      var a0=a.id.indexOf(q)===0?0:1,b0=b.id.indexOf(q)===0?0:1;
      return a0-b0||a.name.localeCompare(b.name,"pt-BR");
    }).slice(0,6);
    idx=0;
    draw();
  });
  ta.addEventListener("keydown",function(e){
    if(box.hidden||!items.length) return;
    if(e.key==="ArrowDown"){e.preventDefault();idx=(idx+1)%items.length;draw()}
    else if(e.key==="ArrowUp"){e.preventDefault();idx=(idx-1+items.length)%items.length;draw()}
    else if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();e.stopImmediatePropagation();pick(items[idx].id)}
    else if(e.key==="Escape"){e.preventDefault();close()}
  });
  ta.addEventListener("blur",function(){setTimeout(close,150)});
}

var attachC,attachR;

/* ---------- navegação ---------- */
var BUDDY_URL=(window.TWI_CONFIG&&window.TWI_CONFIG.BUDDY_URL)||"buddy/"; /* o jogo está na pasta buddy/ deste mesmo site */
var NAV=[
  {id:"home",label:"Início",icon:"home",top:1,tab:1},
  {id:"profile",label:"Perfil",icon:"user",top:1,side:1,tab:1},
  {id:"notifs",label:"Página de Recados",tabLabel:"Recados",icon:"pencil",top:1,side:1,tab:1,badge:1},
  {id:"people",label:"Amigos",icon:"users",top:1,side:1,tab:1},
  {id:"communities",label:"Comunidades",icon:"community",top:1,side:1,tab:1,tabLabel:"Comunid."},
  {id:"depo",label:"Depoimentos",icon:"star",side:1,dbadge:1},
  {id:"buddy",label:"BuddyPoke",icon:"game",side:1,tab:1,sep:"Apps"},
  {id:"trends",label:"Assuntos",icon:"hash",tab:1}
];
function buildNav(){
  var side=$("#side"),tab=$("#tabbar"),top=$("#topnav");
  NAV.forEach(function(n){
    var mk=function(kind){
      var bd=n.badge?h("span",{class:"badge","data-nbadge":"1",hidden:true}):(n.dbadge?h("span",{class:"badge","data-dbadge":"1",hidden:true}):null);
      var lbl=kind==="tab"&&n.tabLabel?n.tabLabel:n.label;
      if(kind==="top") return h("button",{class:"navbtn",type:"button","data-nav":n.id,on:{click:function(){goNav(n.id)}}},h("span",{text:n.label}),bd);
      return h("button",{class:"navbtn",type:"button","data-nav":n.id,on:{click:function(){goNav(n.id)}}},ico(n.icon,kind==="tab"?20:18),h("span",{text:lbl}),bd);
    };
    if(n.top) top.append(mk("top"));
    if(n.side){if(n.sep) side.append(h("div",{class:"sep",text:n.sep}));side.append(mk("side"))}
    if(n.tab) tab.append(mk("tab"));
  });
  side.append(h("div",{class:"sep",text:"Ajustes"}),h("button",{class:"navbtn",type:"button",on:{click:openSettings}},ico("gear",18),h("span",{text:"configurações"})));
}
function goNav(id){
  if(!S.session&&id!=="home"){openAuth("signin");return}
  if(id==="depo"){var dm=me();if(!dm){needAccount();return}S.viewHandle=dm.id;S.profileTab="depo";S.depoTab="recv";setView("profile",dm.id);return}
  if(id==="profile"){var m=me();if(!m){needAccount();return}S.profileTab="perfil";setView("profile",m.id);return}
  if(id==="notifs"){if(!me()){needAccount();return}openNotifs();return}
  if(id==="home") S.filter=null;
  setView(id);
}
function openNotifs(){S.viewSeen=getSeen();setSeen(Date.now());setView("notifs")}
function setView(v,handle){
  if(v==="profile"&&S.viewHandle!==handle){S.profileTab="perfil";S.depoTab="recv"}
  S.view=v;S.viewHandle=handle||null;window.scrollTo(0,0);render();
}
function openPost(id){
  if(S.postId!==id){S.replyTo=null;$("#rtext").value="";attachR.clear();updateReplyUi()}
  S.postId=id;setView("post");
}
function setFilter(tag){S.filter=tagKey(tag);S.filterLabel="#"+String(tag).replace(/^#/,"");S.feedTab="all";setView("home")}
function renderNav(){
  var n=unread();
  document.querySelectorAll("[data-nav]").forEach(function(b){
    var id=b.getAttribute("data-nav"),cur=false,m=me();
    if(id==="home") cur=S.view==="home"||S.view==="post";
    else if(id==="profile") cur=S.view==="profile"&&m&&S.viewHandle===m.id&&S.profileTab!=="depo";
    else if(id==="depo") cur=S.view==="profile"&&m&&S.viewHandle===m.id&&S.profileTab==="depo";
    else if(id==="communities") cur=S.view==="communities"||S.view==="community";
    else cur=S.view===id;
    if(cur) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  var dn=pendingDepos();
  document.querySelectorAll("[data-dbadge]").forEach(function(b){b.hidden=!dn;b.textContent=dn>9?"9+":String(dn)});
  document.querySelectorAll("[data-nbadge]").forEach(function(b){b.hidden=!n;b.textContent=n>9?"9+":String(n)});
}

/* ---------- conta ---------- */
function login(handle,msg){
  S.me=handle;try{localStorage.setItem("orkutauradon-me",handle)}catch(e){}
  closeModal();toast(msg||("Você entrou como @"+handle));setView("home");
}
function logout(){
  try{localStorage.removeItem("orkutauradon-me")}catch(e){}
  S.me=null;
  sb.auth.signOut().then(function(){toast("Você saiu da conta.");setView("home")});
}
function renderHeader(){
  var a=$("#acct"),m=me();
  a.replaceChildren();
  if(!S.authReady) return;
  if(!S.session){
    a.append(
      h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("signin")}}},"Entrar"),
      h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("signup")}}},"Criar conta")
    );
    return;
  }
  if(!S.loaded.profiles) return;
  if(m){
    a.append(
      h("div",{class:"who"},avatarEl(m,28),h("div",{class:"meta"},h("b",null,m.name,badgeIf(m,14)))),
      h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("pick")}}},"Trocar"),
      h("button",{class:"btn small",type:"button",on:{click:logout}},"Sair")
    );
  }else{
    a.append(
      h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("create")}}},"Criar personagem"),
      h("button",{class:"btn small",type:"button",on:{click:logout}},"Sair")
    );
  }
}

/* ---------- janela ---------- */
function openModal(title,nodes){
  if(previewLook){previewLook=null;applyLook(activeLook())}
  $("#mtitle").textContent=title;$("#mbody").replaceChildren.apply($("#mbody"),nodes);
  $("#modal").hidden=false;document.body.classList.add("noscroll");
  var f=$("#mbody").querySelector("input:not([type=file]),textarea,button");if(f)f.focus();
}
function closeModal(){
  $("#modal").hidden=true;document.body.classList.remove("noscroll");
  previewLook=null;applyLook(activeLook());
}
function field(label,id,control,hint){return h("div",{class:"field"},h("label",{for:id,text:label}),control,hint?h("p",{class:"hint",text:hint}):null)}

function authMsg(x){
  var m=String((x&&x.message)||"");
  if(/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
  if(/not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos.";
  if(/already registered/i.test(m)) return "Esse e-mail já tem conta. Use Entrar.";
  if(/at least/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
  if(/rate limit|too many/i.test(m)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  if(/valid email|invalid email/i.test(m)) return "Esse e-mail não parece válido.";
  return "Não deu certo. Confira os dados e tente de novo.";
}
function emailForm(mode){
  var up=mode==="signup";
  var err=h("p",{class:"err",role:"alert",hidden:true}),ok=h("p",{class:"okmsg",role:"status",hidden:true});
  var em=h("input",{type:"email",id:"f-email",required:true,autocomplete:"email",autocapitalize:"none",placeholder:"voce@email.com"});
  var pw=h("input",{type:"password",id:"f-pass",required:true,minlength:6,autocomplete:up?"new-password":"current-password",placeholder:"Mínimo de 6 caracteres"});
  var sub=h("button",{class:"btn",type:"submit"},up?"Criar conta":"Entrar");
  function show(el,t){err.hidden=true;ok.hidden=true;el.textContent=t;el.hidden=false}
  function forgot(){
    var email=em.value.trim();
    if(!email){show(err,"Escreva seu e-mail no campo acima.");return}
    sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}).then(function(r){
      if(r.error) show(err,authMsg(r.error)); else show(ok,"Enviamos um link para criar uma nova senha. Olhe seu e-mail.");
    });
  }
  var form=h("form",null,
    h("p",{class:"hint",text:up?"Use seu e-mail e uma senha. Depois você cria o seu personagem.":"Entre com o e-mail e a senha da sua conta."}),
    field("E-mail","f-email",em),
    field("Senha","f-pass",pw),
    err,ok,
    h("div",{class:"row"},sub,h("button",{class:"btn ghost",type:"button",on:{click:function(){openAuth(up?"signin":"signup")}}},up?"Já tenho conta":"Criar conta")),
    up?null:h("p",{class:"hint"},h("button",{class:"act",type:"button",on:{click:forgot}},"Esqueci minha senha"))
  );
  form.addEventListener("submit",function(e){
    e.preventDefault();err.hidden=true;ok.hidden=true;sub.disabled=true;
    var email=em.value.trim(),pass=pw.value;
    var job=up?sb.auth.signUp({email:email,password:pass}):sb.auth.signInWithPassword({email:email,password:pass});
    job.then(function(r){
      if(r.error) throw r.error;
      if(up){
        var u=r.data&&r.data.user;
        if(u&&u.identities&&u.identities.length===0) throw {message:"already registered"};
        if(!r.data.session) show(ok,"Quase lá! Enviamos um e-mail para confirmar. Clique no link e depois volte aqui para entrar.");
      }
    }).catch(function(x){show(err,authMsg(x))}).then(function(){sub.disabled=false});
  });
  return form;
}
function openNewPassword(){
  var err=h("p",{class:"err",role:"alert",hidden:true});
  var pw=h("input",{type:"password",id:"f-newpass",required:true,minlength:6,autocomplete:"new-password",placeholder:"Mínimo de 6 caracteres"});
  var sub=h("button",{class:"btn",type:"submit"},"Salvar nova senha");
  var form=h("form",null,field("Nova senha","f-newpass",pw),err,h("div",{class:"row"},sub));
  form.addEventListener("submit",function(e){
    e.preventDefault();err.hidden=true;sub.disabled=true;
    sb.auth.updateUser({password:pw.value}).then(function(r){
      if(r.error) throw r.error;
      closeModal();toast("Senha alterada.");
    }).catch(function(x){err.textContent=authMsg(x);err.hidden=false}).then(function(){sub.disabled=false});
  });
  openModal("Nova senha",[form]);
}
function myChars(){
  var uid=S.session&&S.session.user.id;
  return Object.keys(S.profiles).map(function(k){return S.profiles[k]})
    .filter(function(p){return p.owner&&p.owner===uid})
    .sort(function(a,b){return a.name.localeCompare(b.name,"pt-BR")});
}
function ensureChar(){
  if(!S.session||!S.loaded.profiles) return;
  var uid=S.session.user.id,mine=myChars();
  if(S.me&&!(S.profiles[S.me]&&S.profiles[S.me].owner===uid)) S.me=null;
  if(!S.me&&mine.length){
    var last=null;try{last=localStorage.getItem("orkutauradon-me")}catch(e){}
    var pick=mine.filter(function(p){return p.id===last})[0]||mine[0];
    S.me=pick.id;
    try{localStorage.setItem("orkutauradon-me",S.me)}catch(e){}
  }
  if(!S.me&&!mine.length&&!S.askedCreate){S.askedCreate=true;setTimeout(function(){openAuth("create")},0)}
}

function openAuth(mode){
  if(!store) return;
  if(mode==="signin"||mode==="signup"){
    if(S.session){openAuth("pick");return}
    openModal(mode==="signup"?"Criar conta":"Entrar",[emailForm(mode)]);return;
  }
  if(!S.session){openAuth("signin");return}
  if(mode==="pick"){
    var list=myChars();
    var nodes=[h("p",{class:"hint",text:"Escolha qual personagem vai postar agora."})];
    list.forEach(function(p){
      nodes.push(h("button",{class:"acc",type:"button",on:{click:function(){login(p.id)}}},avatarEl(p,44),h("div",null,h("b",null,p.name,badgeIf(p,14)),h("span",{text:"@"+p.id}))));
    });
    if(!list.length) nodes.push(h("p",{class:"empty",text:"Você ainda não tem nenhum personagem."}));
    nodes.push(h("button",{class:"btn",type:"button",on:{click:function(){openAuth("create")}}},"Criar novo personagem"));
    openModal("Trocar de personagem",nodes);
  }else{
    openModal(mode==="edit"?"Editar perfil":"Criar personagem",[profileForm(mode==="edit")]);
    if(mode!=="edit"){previewLook=defaultLook();applyLook(previewLook)} /* personagem novo começa limpo, sem herdar o visual do anterior */
  }
}

/* troca de @: o banco move recados, amigos, depoimentos etc. de uma vez (função rename_handle) */
function renameHandle(oldH,newH){
  return store.get("profiles",newH).then(function(ex){
    if(ex) throw {code:"23505"};
    return sb.rpc("rename_handle",{p_old:oldH,p_new:newH});
  }).then(function(r){
    if(r&&r.error){
      if(/rename_handle|schema cache|function/i.test(String(r.error.message||""))&&String(r.error.code)!=="23505"&&String(r.error.code)!=="42501") throw {message:"rename_handle"};
      throw r.error;
    }
  });
}
function finishRename(oldH,newH){
  try{
    var sk="orkutauradon-seen-",v=localStorage.getItem(sk+oldH);
    if(v!==null) localStorage.setItem(sk+newH,v);
    localStorage.setItem("orkutauradon-me",newH);
  }catch(e){}
  S.me=newH;
  if(S.view==="profile"&&S.viewHandle===oldH) S.viewHandle=newH;
  /* recarrega tudo: os dados antigos ainda estavam com o @ velho */
  store.stop();S.started=false;
  COLS.forEach(function(c){raw[c]=[];S.loaded[c]=false});
  derive();startData();scheduleRender();
}
var RELS=["Solteiro(a)","Namorando","Casado(a)","Enrolado(a)","Relacionamento aberto","Divorciado(a)","Viúvo(a)"];
function profileForm(edit){
  var cur=edit?me():null,avatarData=null;
  var pv=h("div",{class:"pvbig"});
  var err=h("p",{class:"err",role:"alert",hidden:true});
  var nameI=h("input",{type:"text",id:"f-name",maxlength:30,required:true,autocomplete:"off",value:cur?cur.name:"",placeholder:"Nome do personagem"});
  var handleI=h("input",{type:"text",id:"f-handle",maxlength:15,required:true,autocomplete:"off",autocapitalize:"none",value:cur?cur.id:"",placeholder:"usuario"});
  var bioI=h("textarea",{id:"f-bio",rows:3,maxlength:160,placeholder:"Conte quem é seu personagem",text:cur?cur.bio||"":""});
  var avI=h("input",{type:"file",id:"f-avatar",accept:"image/*"});
  var relI=h("select",{id:"f-rel"},h("option",{value:""},"Não informar"),RELS.map(function(r){return h("option",{value:r},r)}));
  relI.value=cur&&cur.relationship||"";
  var sub=h("button",{class:"btn",type:"submit"},edit?"Salvar":"Criar personagem");
  var ring=cur&&okColor(cur.ring)||"";
  var vI=h("input",{type:"checkbox",id:"f-verified"});vI.checked=!!(cur&&cur.verified);
  var ringPick=colorPicker(ring,function(c){ring=c;drawPreview()},"f-ring");
  /* cada personagem começa com o visual padrão; ao editar, parte do que já tem */
  var ed=lookEditor(edit?lookOf(cur):defaultLook());

  function drawPreview(){
    var p={name:nameI.value||"?",handle:handleI.value||(cur&&cur.id)||"?",avatar:avatarData||(cur&&cur.avatar)||"",ring:ring};
    var a=avatarEl(p);a.classList.add("pbig");a.style.width="150px";
    pv.replaceChildren(a);
  }
  drawPreview();
  nameI.addEventListener("input",drawPreview);
  handleI.addEventListener("input",function(){handleI.value=handleI.value.toLowerCase().replace(/[^a-z0-9_]/g,"");drawPreview()});
  avI.addEventListener("change",function(){
    var f=avI.files&&avI.files[0];if(!f) return;
    readImage(f,600,750).then(function(d){avatarData=d;drawPreview()}).catch(function(){showErr("Não consegui abrir essa imagem. Tente outra.")});
  });
  function showErr(t){err.textContent=t;err.hidden=false}

  var form=h("form",null,
    pv,
    field("Nome do personagem","f-name",nameI),
    field("Usuário","f-handle",h("div",{class:"at"},h("span",{text:"@"}),handleI),edit?"Você pode trocar o @ quando quiser. Recados, amigos e depoimentos continuam com você. Quem marcou o @ antigo no texto fica com o nome velho escrito.":"De 3 a 15 letras minúsculas, números ou _. Dá para trocar depois."),
    field("Bio","f-bio",bioI),
    field("Relacionamento","f-rel",relI),
    field("Foto de perfil","f-avatar",avI,"Ela aparece grande no perfil. Tamanho recomendado: 600 × 750 px (retrato, proporção 4:5)."),
    field("Cor da borda da foto","f-ring-custom",ringPick,"A moldura que fica em volta da foto."),
    h("div",{class:"field"},h("label",{class:"ck",for:"f-verified"},vI,h("span",null,"Perfil verificado ",vbadge(16))),h("p",{class:"hint",text:"Mostra o selo azul ao lado do nome do personagem."})),
    h("div",{class:"field"},h("label",{text:"Cores e papel de parede deste personagem"}),h("p",{class:"hint",text:"Quando você entrar com este personagem, o site inteiro fica com estas cores. Dá para ver ao vivo."}),ed.node),
    err,
    h("div",{class:"row"},sub)
  );
  form.addEventListener("submit",function(e){
    e.preventDefault();err.hidden=true;
    var name=nameI.value.trim(),bio=bioI.value.trim();
    if(name.length<2){showErr("Escreva o nome do personagem.");return}
    var handle=handleI.value;
    if(!/^[a-z0-9_]{3,15}$/.test(handle)){showErr("O @ precisa ter de 3 a 15 letras minúsculas, números ou _.");return}
    var look=ed.get();
    sub.disabled=true;
    var job;
    if(edit){
      var patch={name:name,bio:bio,verified:vI.checked,ring:ring};if(avatarData)patch.avatar=avatarData;
      if(ed.touched()){patch.theme={bg:look.bg,bar:look.bar,panel:look.panel};patch.wallpaper=look.wall}
      if(relI.value!==(cur.relationship||"")) patch.relationship=relI.value;
      var renamed=handle!==cur.id;
      job=(renamed?renameHandle(cur.id,handle):Promise.resolve())
        .then(function(){return store.update("profiles",handle,patch)})
        .then(function(){if(renamed) finishRename(cur.id,handle);closeModal();toast(renamed?"Pronto! Seu @ agora é @"+handle+".":"Perfil atualizado.")});
    }else{
      job=store.get("profiles",handle).then(function(ex){
        if(ex){showErr("Esse @ já existe. Escolha outro.");return}
        var row={owner:S.session.user.id,name:name,bio:bio,avatar:avatarData||"",verified:vI.checked,ring:ring,ts:Date.now()};
        if(relI.value) row.relationship=relI.value;
        row.theme={bg:look.bg,bar:look.bar,panel:look.panel};if(look.wall) row.wallpaper=look.wall;
        return store.set("profiles",handle,row).then(function(){login(handle,"Personagem criado! Já pode postar.")});
      });
    }
    job.catch(function(ex){showErr(writeMsg(ex))}).then(function(){sub.disabled=false});
  });
  return form;
}

/* ---------- seguir ---------- */
var busy={};
function toggleFollow(handle){
  if(!me()){needAccount();return}
  if(handle===S.me) return;
  var id=S.me+"~"+handle;
  if(busy[id]) return;
  busy[id]=1;
  var on=isFollowing(handle),job;
  if(on) job=store.del("follows",id).then(function(){return store.del("notifs","f~"+id)});
  else job=store.set("follows",id,{from:S.me,to:handle,ts:Date.now()}).then(function(){return store.set("notifs","f~"+id,{to:handle,from:S.me,type:"follow",ts:Date.now()})});
  job.catch(writeError).then(function(){delete busy[id]});
}
function followBtn(handle,small){
  var on=isFollowing(handle);
  var b=h("button",{class:"btn "+(on?"ghost ":"")+(small?"small":""),type:"button","aria-pressed":on?"true":"false",on:{click:function(){toggleFollow(handle)}}},on?"Amigo ✓":[ico("plus",16),"Adicionar amigo"]);
  return b;
}

/* ---------- posts ---------- */
var GLITTER_RE=/(\[glitter=(?:rosa|ouro|prata|arcoiris|azul|roxo|verde)\][\s\S]*?\[\/glitter\])/gi;
var EMO_MAP=(function(){var m={};MSN_EMOS.forEach(function(e){m[e[0]]=e});return m})();
var EMO_RE=new RegExp("("+MSN_EMOS.map(function(e){return e[0].replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join("|")+")","g");
var TOK=/(#[\p{L}\p{N}_]+|@[a-z0-9_]{3,15})/giu;

function richInline(str){
  var out=[];
  String(str).split(TOK).forEach(function(part,i){
    if(!part) return;
    if(i%2===1){
      if(part.charAt(0)==="#") out.push(h("button",{class:"tag",type:"button",on:{click:function(){setFilter(part)}}},part));
      else{var k=part.slice(1).toLowerCase();
        if(S.profiles[k]) out.push(h("button",{class:"tag",type:"button",on:{click:function(){setView("profile",k)}}},part)); else out.push(part);}
    }else{
      part.split(EMO_RE).forEach(function(seg,j){
        if(!seg) return;
        if(j%2===1&&EMO_MAP[seg]) out.push(msnSvg(EMO_MAP[seg]));
        else out.push(seg);
      });
    }
  });
  return out;
}

/* lê [#rrggbb]palavra[/] (cor) e [glitter=x]texto[/glitter] (brilho), um dentro do outro; marca sem par vira texto normal */
function parseRich(str){
  var root=[],stack=[{kids:root}],last=0,m,re=new RegExp(TAG_RE.source,"gi");
  function text(v){
    if(!v) return;
    var k=stack[stack.length-1].kids,l=k[k.length-1];
    if(l&&l.t==="text") l.v+=v; else k.push({t:"text",v:v});
  }
  while((m=re.exec(str))){
    text(str.slice(last,m.index));last=re.lastIndex;
    if(m[1]){
      var n=m[1].charAt(0)==="#"?{t:"color",c:m[1].toLowerCase(),kids:[],raw:m[0]}:{t:"glitter",g:m[1].slice(8).toLowerCase(),kids:[],raw:m[0]};
      stack[stack.length-1].kids.push(n);stack.push(n);
    }else{
      var want=m[2]?"glitter":"color",top=stack[stack.length-1];
      if(stack.length>1&&top.t===want){top.closed=true;stack.pop()}else text(m[0]);
    }
  }
  text(str.slice(last));
  return settle(root);
}
function settle(kids){
  var out=[];
  kids.forEach(function(n){
    if(n.t==="text") out.push(n);
    else if(n.closed){n.kids=settle(n.kids);out.push(n)}
    else{out.push({t:"text",v:n.raw});out=out.concat(settle(n.kids))}
  });
  return out;
}
function richNodes(nodes){
  var out=[];
  nodes.forEach(function(n){
    if(n.t==="text") out=out.concat(richInline(n.v));
    else if(n.t==="color"){var s=h("span",{class:"wc"},richNodes(n.kids));s.style.color=n.c;out.push(s)}
    else out.push(h("span",{class:"glitter-txt glitter-"+n.g},richNodes(n.kids)));
  });
  return out;
}
function rich(text){return richNodes(parseRich(String(text)))}

/* ---- colorir só as palavras escolhidas ---- */
/* modelo letra por letra: cada letra visível guarda a sua cor; "vis" leva a posição no texto bruto para a posição visível */
function colorModel(v){
  var chars=[],cols=[],vis=new Array(v.length+1),stack=[],re=/\[(#[0-9a-fA-F]{6})\]|\[\/\]/g,last=0,m;
  function add(from,to){for(var i=from;i<to;i++){vis[i]=chars.length;chars.push(v.charAt(i));cols.push(stack.length?stack[stack.length-1]:"")}}
  while((m=re.exec(v))){
    if(!m[1]&&!stack.length) continue; /* "[/]" solto é texto comum */
    add(last,m.index);
    for(var i=m.index;i<re.lastIndex;i++) vis[i]=chars.length;
    if(m[1]) stack.push(m[1].toLowerCase()); else stack.pop();
    last=re.lastIndex;
  }
  add(last,v.length);vis[v.length]=chars.length;
  return {chars:chars,cols:cols,vis:vis};
}
function colorWrite(chars,cols){
  var out="",pos=[],i=0;
  while(i<chars.length){
    var c=cols[i],j=i;
    while(j<chars.length&&cols[j]===c) j++;
    if(c) out+="["+c+"]";
    for(var k=i;k<j;k++){pos[k]=out.length;out+=chars[k]}
    if(c) out+="[/]";
    i=j;
  }
  return {value:out,pos:pos};
}
function glitterBalanced(s){
  var d=0,re=/\[glitter=[a-z]+\]|\[\/glitter\]/gi,m;
  while((m=re.exec(s))){d+=m[0].charAt(1)==="/"?-1:1;if(d<0) return false}
  return d===0;
}
/* pinta (ou, com color "", despinta) só a seleção; sem seleção, usa a palavra onde está o cursor */
function applyWordColor(ta,color){
  var v=ta.value,s=ta.selectionStart||0,e=ta.selectionEnd||0,md=colorModel(v),vs=md.vis[s],ve=md.vis[e];
  if(s===e){
    while(vs>0&&!/\s/.test(md.chars[vs-1])) vs--;
    while(ve<md.chars.length&&!/\s/.test(md.chars[ve])) ve++;
  }
  while(vs<ve&&/\s/.test(md.chars[vs])) vs++;
  while(ve>vs&&/\s/.test(md.chars[ve-1])) ve--;
  if(vs>=ve){toast("Selecione uma palavra no texto e escolha a cor.");return}
  if(!glitterBalanced(md.chars.slice(vs,ve).join(""))){toast("A seleção corta um trecho brilhante no meio. Selecione a palavra inteira.");return}
  for(var i=vs;i<ve;i++) md.cols[i]=color||"";
  var w=colorWrite(md.chars,md.cols);
  ta.value=w.value;
  ta.setSelectionRange(w.pos[vs],w.pos[ve-1]+1);
  ta.dispatchEvent(new Event("input",{bubbles:true}));
}
function wordColorBar(ta){
  var wrap=h("div",{class:"wcbar"});
  var sw=h("div",{class:"sw",role:"group","aria-label":"Colorir só a palavra selecionada"});
  var keep=function(e){e.preventDefault()}; /* não tira a seleção do texto ao clicar */
  var clear=h("button",{class:"swd",type:"button",title:"Tirar a cor da palavra selecionada"},"Sem cor");
  clear.addEventListener("mousedown",keep);
  clear.addEventListener("click",function(){applyWordColor(ta,"")});
  sw.append(clear);
  PALETTE.forEach(function(p){
    var b=h("button",{class:"sw1",type:"button","aria-label":"Colorir de "+p[1],title:p[1]});
    b.style.background=p[0];
    b.addEventListener("mousedown",keep);
    b.addEventListener("click",function(){applyWordColor(ta,p[0])});
    sw.append(b);
  });
  var custom=h("input",{type:"color","aria-label":"Escolher outra cor para a palavra selecionada",value:"#DB2777"});
  custom.addEventListener("input",function(){applyWordColor(ta,custom.value)});
  sw.append(custom);
  var prev=h("div",{class:"wcprev",hidden:true});
  function update(){
    var on=/\[#[0-9a-fA-F]{6}\][\s\S]*?\[\/\]/.test(ta.value);
    prev.hidden=!on;
    if(on) prev.replaceChildren.apply(prev,[h("span",{class:"swl"},"Prévia: ")].concat(rich(ta.value)));
  }
  ta.addEventListener("input",update);
  wrap.append(h("p",{class:"hint wchint"},"Selecione uma palavra no texto e escolha a cor: só ela fica colorida."),sw,prev);
  wrap._update=update;
  return wrap;
}
function refreshWC(id){var c=document.getElementById(id),b=c&&c.firstChild;if(b&&b._update) b._update()}
var liking={};
function react(p,kind){
  if(!me()){needAccount();return}
  if(liking[p.id]) return;
  var list=(kind==="like"?p.likes:p.dislikes)||[],adding=list.indexOf(S.me)<0;
  liking[p.id]=true;
  var nid="l~"+p.id+"~"+S.me;
  store.react(p.id,S.me,kind,adding).then(function(){
    if(p.handle===S.me) return;
    if(kind==="like"&&adding) return store.set("notifs",nid,{to:p.handle,from:S.me,type:"like",postId:p.id,ts:Date.now()});
    if((kind==="like"&&!adding)||(kind==="dislike"&&adding)) return store.del("notifs",nid);
  }).catch(writeError).then(function(){delete liking[p.id]});
}
function sendRepost(p,comment,img){
  var id=newId(),ts=Date.now(),t=clipRich(String(comment||"").trim(),280);
  var data={handle:S.me,text:t,ts:ts,likes:[],dislikes:[],repostOf:p.id};
  if(img) data.image=img;
  return store.set("posts",id,data).then(function(){
    if(p.handle===S.me) return;
    var preview=t?cut(stripTags(t),80):(img?"📷 Foto":"");
    return store.set("notifs","rp~"+id,{to:p.handle,from:S.me,type:"repost",postId:p.id,text:preview,ts:ts});
  });
}
function openQuote(p){
  var ta=h("textarea",{id:"q-text",rows:3,maxlength:280,placeholder:"Adicione um comentário"});
  var prev=h("div",{class:"aprev",hidden:true});
  var file=h("input",{type:"file",accept:"image/*",class:"sr",tabindex:"-1","aria-hidden":"true"});
  var pbtn=h("button",{class:"btn ghost small",type:"button"},ico("image",18),"Foto");
  var cnt=h("span",{class:"count"},"280"),sub=h("button",{class:"btn",type:"submit",disabled:true},"Publicar");
  var err=h("p",{class:"err",role:"alert",hidden:true});
  function sync(){
    var l=280-ta.value.length;
    cnt.textContent=String(l);cnt.classList.toggle("low",l<20);
    sub.disabled=!(ta.value.trim()||attachQ.get());
  }
  var attachQ=makeAttach(pbtn,file,prev,sync);
  ta.addEventListener("input",sync);
  var form=h("form",null,
    ta,prev,quoteEl(p,true),err,
    h("div",{class:"composer-foot"},pbtn,h("div",{class:"right"},cnt,sub)),
    file
  );
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var img=attachQ.get();
    if(!ta.value.trim()&&!img) return;
    sub.disabled=true;
    sendRepost(p,ta.value,img).then(function(){closeModal();toast("Post publicado.")})
      .catch(function(x){sub.disabled=false;err.textContent=writeMsg(x);err.hidden=false});
  });
  openModal("Citar publicação",[form]);
  attachMentions(ta);
}
function openRepost(p,myRp){
  if(!me()){needAccount();return}
  var key="rp~"+p.id;
  if(myRp){
    if(liking[key]) return;
    liking[key]=true;
    store.del("posts",myRp.id).then(function(){return store.del("notifs","rp~"+myRp.id)})
      .then(function(){toast("Republicação desfeita.")}).catch(writeError).then(function(){delete liking[key]});
    return;
  }
  var quick=h("button",{class:"btn",type:"button"},ico("repost",18)," Republicar");
  var quote=h("button",{class:"btn ghost",type:"button"},"Citar com comentário");
  quick.addEventListener("click",function(){
    quick.disabled=true;
    sendRepost(p,"").then(function(){closeModal();toast("Post republicado.")}).catch(function(e){quick.disabled=false;writeError(e)});
  });
  quote.addEventListener("click",function(){openQuote(p)});
  openModal("Republicar",[quoteEl(p,true),h("div",{class:"row"},quick,quote)]);
}
function delBtn(onConfirm){
  var armed=false,b=h("button",{class:"act",type:"button"},"Excluir");
  b.addEventListener("click",function(){
    if(!armed){armed=true;b.textContent="Confirmar exclusão";b.classList.add("danger");
      setTimeout(function(){armed=false;b.textContent="Excluir";b.classList.remove("danger")},3500);return}
    onConfirm();
  });
  return b;
}
function deletePost(p){
  store.del("posts",p.id).catch(writeError);
  if(S.view==="post"&&S.postId===p.id) setView("home");
}
function authorOf(hd){return S.profiles[hd]||{id:hd,name:hd,handle:hd}}
function avBtn(a,size){
  return h("button",{class:"avbtn",type:"button","aria-label":"Ver perfil de "+a.name,on:{click:function(){setView("profile",a.id||a.handle)}}},avatarEl(a,size));
}
var lbEl=null,lbImgs=[],lbIdx=0;
function openLightbox(list,idx){
  if(!list||!list.length) return;
  lbImgs=list;lbIdx=idx||0;
  if(!lbEl){
    var img=h("img",{alt:"Imagem ampliada"});
    var cnt=h("span",{class:"lb-cnt"});
    var prev=h("button",{class:"lb-nav lb-prev",type:"button","aria-label":"Foto anterior",on:{click:function(e){e.stopPropagation();step(-1)}}},"‹");
    var next=h("button",{class:"lb-nav lb-next",type:"button","aria-label":"Próxima foto",on:{click:function(e){e.stopPropagation();step(1)}}},"›");
    var close=h("button",{class:"lb-x",type:"button","aria-label":"Fechar imagem",on:{click:closeLb}},"×");
    lbEl=h("div",{class:"lb",role:"dialog","aria-modal":"true","aria-label":"Visualizar imagem",on:{click:function(e){if(e.target===lbEl)closeLb()}}},img,prev,next,cnt,close);
    lbEl._sync=function(){
      img.src=lbImgs[lbIdx];
      var multi=lbImgs.length>1;
      prev.hidden=!multi;next.hidden=!multi;cnt.hidden=!multi;
      if(multi) cnt.textContent=(lbIdx+1)+" / "+lbImgs.length;
    };
    document.body.append(lbEl);
    document.addEventListener("keydown",function(e){
      if(!lbEl||lbEl.hidden) return;
      if(e.key==="Escape"){e.stopImmediatePropagation();closeLb()}
      else if(e.key==="ArrowLeft"&&lbImgs.length>1) step(-1);
      else if(e.key==="ArrowRight"&&lbImgs.length>1) step(1);
    },true);
  }
  function step(d){lbIdx=(lbIdx+d+lbImgs.length)%lbImgs.length;lbEl._sync()}
  function closeLb(){lbEl.hidden=true;document.body.classList.remove("noscroll")}
  lbEl._sync();
  lbEl.hidden=false;
  document.body.classList.add("noscroll");
}
function postPhotos(o){
  if(Array.isArray(o.images)&&o.images.length) return o.images.filter(validImg);
  return validImg(o.image)?[o.image]:[];
}
function mediaEl(o,authorName){
  var bcol=parseColors(o.color).border;
  if(typeof o.video==="string"&&o.video.indexOf("https://")===0){
    return h("video",{class:"pvid",src:o.video,controls:true,playsinline:true,preload:"metadata",on:{click:function(e){e.stopPropagation()}}});
  }
  var list=postPhotos(o);
  if(!list.length) return null;
  if(list.length===1){
    var img=h("img",{class:"pimg"+(bcol?" has-border":""),src:list[0],alt:"Foto publicada por "+authorName,on:{click:function(e){e.stopPropagation();openLightbox(list,0)}}});
    if(bcol) img.style.setProperty("--img-border",bcol);
    return img;
  }
  var grid=h("div",{class:"pimgs n"+list.length+(bcol?" has-border":"")},list.map(function(src,i){
    return h("img",{src:src,alt:"Foto "+(i+1)+" publicada por "+authorName,on:{click:function(e){e.stopPropagation();openLightbox(list,i)}}});
  }));
  if(bcol) grid.style.setProperty("--img-border",bcol);
  return grid;
}
function openEditPost(p){
  var ta=h("textarea",{id:"ep-text",rows:4,placeholder:"Escreva o texto do post"},p.text||"");
  var col=okColor(p.color)||"";
  var moodVal=p.mood||"";
  var prev=h("div",{class:"aprev",hidden:true});
  var file=h("input",{type:"file",accept:"image/*,video/*",multiple:true,class:"sr",tabindex:"-1","aria-hidden":"true"});
  var mbtn=h("button",{class:"btn ghost small",type:"button"},ico("image",18),"Mídia (até 4 fotos ou vídeo)");
  var cnt=h("span",{class:"count"},String(280-visLen(p.text||"")));
  var sub=h("button",{class:"btn",type:"submit"},"Salvar alterações");
  var err=h("p",{class:"err",role:"alert",hidden:true});
  var moodInput=h("input",{type:"text",maxlength:30,placeholder:"Humor (ex: 😊 Feliz)",value:moodVal});
  moodInput.addEventListener("input",function(){moodVal=cut(moodInput.value.trim(),30)});
  function sync(){
    ta.style.color=col||"";
    var l=280-visLen(ta.value);
    cnt.textContent=String(l);cnt.classList.toggle("low",l<20);
    sub.disabled=l<0||!(ta.value.trim()||attachE.has());
  }
  var attachE=makeMultiAttach(mbtn,file,prev,sync,{images:postPhotos(p),video:p.video||""});
  ta.addEventListener("input",sync);
  var form=h("form",null,
    ta,
    wordColorBar(ta),
    prev,
    field("Cor do texto","ep-color-custom",colorPicker(col,function(c){col=c;sync()},"ep-color")),
    field("Humor","ep-mood",moodInput),
    err,
    h("div",{class:"composer-foot"},mbtn,h("div",{class:"right"},cnt,sub)),
    file
  );
  form.addEventListener("submit",function(e){
    e.preventDefault();err.hidden=true;
    var t=clipRich(ta.value.trim(),280);
    var imgs=attachE.getImages(),vf=attachE.getVideoFile(),vurl=attachE.getVideoUrl();
    if(!t&&!imgs.length&&!vf&&!vurl) return;
    sub.disabled=true;
    var patch={
      text:t,
      color:col,
      mood:moodVal,
      images:imgs,
      image:imgs[0]||"",
      video:vf?"":vurl,
      editedAt:Date.now()
    };
    if(vf) patch._videoFile=vf;
    store.update("posts",p.id,patch).then(function(){
      closeModal();toast("Postagem atualizada.");
    }).catch(function(x){
      sub.disabled=false;err.textContent=writeMsg(x);err.hidden=false;
    });
  });
  openModal("Editar publicação",[form]);
  attachMentions(ta);
  sync();
}
function quoteEl(o,isStatic){
  var a=authorOf(o.handle);
  var props={class:"qt"+(isStatic?" static":"")};
  if(!isStatic){
    props.role="link";props.tabindex="0";props["aria-label"]="Abrir a publicação de "+a.name;
    props.on={click:function(){openPost(o.id)},keydown:function(e){if(e.key==="Enter") openPost(o.id)}};
  }
  var tx=o.text?h("p",{class:"text"},rich(o.text)):null;
  var col=okColor(o.color);if(tx&&col) tx.style.color=col;
  return h("div",props,
    h("div",{class:"qh"},avatarEl(a,24),h("b",null,a.name,badgeIf(a,13)),h("span",{class:"handle"},"@"+o.handle),h("span",{class:"time"},"· "+ago(o.ts))),
    tx,
    mediaEl(o,a.name));
}
function postEl(p,full,rep){
  var hasMedia=postPhotos(p).length>0||(typeof p.video==="string"&&p.video.indexOf("https://")===0);
  var isPlain=p.repostOf&&!p.text&&!hasMedia;
  if(isPlain&&!rep){
    var o=S.postsById[p.repostOf],by=authorOf(p.handle);
    if(o) return postEl(o,full,{by:by});
    return h("article",{class:"card post"},avBtn(by,46),h("div",{class:"body"},
      h("div",{class:"rpby"},ico("repost",16),h("span",null,by.name+" republicou")),
      h("p",{class:"text"},"A publicação original não está mais disponível."),
      me()&&p.handle===S.me?delBtn(function(){store.del("posts",p.id).catch(writeError)}):null));
  }
  var a=authorOf(p.handle),likes=p.likes||[],dis=p.dislikes||[];
  var liked=S.me&&likes.indexOf(S.me)>=0,disliked=S.me&&dis.indexOf(S.me)>=0,mine=me()&&p.handle===S.me;
  var nrep=(S.repliesBy[p.id]||[]).length,rps=S.repostsOf[p.id]||[];
  var myRp=S.me?rps.filter(function(r){return r.handle===S.me&&!r.text&&!validImg(r.image)&&!(r.images&&r.images.length)&&!r.video})[0]:null;
  var q=p.repostOf?S.postsById[p.repostOf]:null;
  var cm=p.community&&S.view!=="community"?S.communitiesById[p.community]:null;
  var tx=p.text?h("p",{class:"text"},rich(p.text)):null;
  var col=okColor(p.color);if(tx&&col) tx.style.color=col;
  return h("article",{class:"card post"},
    avBtn(a,46),
    h("div",{class:"body"},
      rep?h("div",{class:"rpby"},ico("repost",16),h("span",null,rep.by.name+" republicou")):null,
      cm?h("button",{class:"cin",type:"button","aria-label":"Abrir a comunidade "+cm.name,on:{click:function(){setView("community",cm.id)}}},ico("community",15),"Em "+cm.name):null,
      h("header",null,
        h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",p.handle)}}},a.name,badgeIf(a,15)),
        h("span",{class:"handle"},"@"+p.handle),
        h("span",{class:"time"},"· "+ago(p.ts)),
        p.editedAt?h("span",{class:"edited"},"(editado)"):null
      ),
      p.mood?h("div",{class:"mood"},"Humor: ",h("b",null,p.mood)):null,
      tx,
      p.repostOf?(q?quoteEl(q):h("div",{class:"qt gone"},"A publicação original não está mais disponível.")):null,
      mediaEl(p,a.name),
      h("div",{class:"actions"},
        h("button",{class:"act",type:"button","aria-pressed":liked?"true":"false","aria-label":"Curtir",on:{click:function(){react(p,"like")}}},ico("star",18),h("span",null,String(likes.length))),
        h("button",{class:"act dis",type:"button","aria-pressed":disliked?"true":"false","aria-label":"Descurtir, "+dis.length,on:{click:function(){react(p,"dislike")}}},ico("down",18),h("span",null,String(dis.length))),
        p.community?null:h("button",{class:"act rp",type:"button","aria-pressed":myRp?"true":"false","aria-label":myRp?"Desfazer republicação":"Republicar, "+rps.length,on:{click:function(){openRepost(p,myRp)}}},ico("repost",18),h("span",null,rps.length?String(rps.length):"Republicar")),
        full?null:h("button",{class:"act",type:"button","aria-label":"Responder, "+nrep+" respostas",on:{click:function(){openPost(p.id)}}},ico("reply",18),h("span",null,nrep?String(nrep):"Responder")),
        mine?h("button",{class:"act",type:"button",on:{click:function(){openEditPost(p)}}},"Editar"):null,
        mine?delBtn(function(){deletePost(p)}):null)
    )
  );
}
function replyEl(r){
  var a=authorOf(r.handle),mine=me()&&r.handle===S.me;
  return h("div",{class:"reply"},
    avBtn(a,38),
    h("div",{class:"body"},
      h("header",null,h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",r.handle)}}},a.name,badgeIf(a,15)),h("span",{class:"handle"},"@"+r.handle),h("span",{class:"time"},"· "+ago(r.ts))),
      r.toHandle?h("div",{class:"to"},"Respondendo a @"+r.toHandle):null,
      h("p",{class:"text"},rich(r.text||"")),
      validImg(r.image)?h("img",{class:"pimg",src:r.image,alt:"Foto publicada por "+a.name,on:{click:function(){openLightbox([r.image],0)}}}):null,
      h("div",{class:"actions"},
        me()?h("button",{class:"act",type:"button",on:{click:function(){startReply(r.handle)}}},ico("reply",18),"Responder"):null,
        mine?delBtn(function(){store.del("replies",r.id).catch(writeError)}):null)
    )
  );
}
function feedMessage(t){return h("div",{class:"card empty",text:t})}
function fillFeed(el,list,emptyText){
  var nodes;
  if(!S.session) nodes=[feedMessage("Entre na sua conta para ver o feed.")];
  else if(S.error) nodes=[feedMessage("Não consegui carregar os dados. Confira a internet e recarregue a página.")];
  else if(!S.loaded.posts||!S.loaded.profiles) nodes=[feedMessage(S.slow?"Ainda não consegui conectar. Pode ser a sua internet.":"Carregando o feed…")];
  else if(!list.length) nodes=[feedMessage(emptyText)];
  else nodes=list.map(function(p){return postEl(p)});
  el.replaceChildren.apply(el,nodes);
}
function showSec(el,on){el.style.display=on?(el.id==="home"?"contents":"flex"):"none"}

function renderHome(){
  var home=$("#home"),m=me(),ready=S.loaded.profiles;
  showSec(home,S.view==="home");
  if(S.view!=="home") return;
  $("#welcome").hidden=!(S.authReady&&!m&&(!S.session||ready));
  $("#welcome-text").textContent=S.session?"Crie o personagem que vai postar, com foto e cores, e comece a brincar.":"Entre com seu e-mail e senha, ou crie uma conta, para ver o feed e postar com seu personagem.";
  $("#w-create").textContent=S.session?"Criar personagem":"Criar conta";
  $("#w-login").hidden=!!S.session;
  var fol=m&&S.feedTab==="following";
  $("#feedtabs").hidden=!m;
  $("#tab-all").classList.toggle("ghost",!!fol);$("#tab-all").setAttribute("aria-pressed",fol?"false":"true");
  $("#tab-fol").classList.toggle("ghost",!fol);$("#tab-fol").setAttribute("aria-pressed",fol?"true":"false");
  $("#filterbar").hidden=!S.filter;
  $("#filter-label").textContent=S.filter?"Posts com "+S.filterLabel:"";
  var list=S.posts.filter(function(p){return !p.community});
  if(fol) list=list.filter(function(p){return p.handle===S.me||isFollowing(p.handle)});
  if(S.filter) list=list.filter(function(p){return tagsOf(p.text||"").some(function(t){return tagKey(t)===S.filter})});
  var empty=S.filter?"Nenhum post com "+S.filterLabel+" ainda.":(fol?"Nenhum amigo seu postou ainda. Veja a página Amigos para adicionar alguém.":"Nenhum recado por aqui ainda. O primeiro pode ser o seu.");
  fillFeed($("#feed"),list,empty);
}

/* ---------- post com respostas ---------- */
function startReply(handle){
  S.replyTo=handle;
  var t=$("#rtext");if(!t.value.trim()) t.value="@"+handle+" ";
  updateReplyUi();t.focus();t.setSelectionRange(t.value.length,t.value.length);
}
function updateReplyUi(){
  var t=$("#rtext"),c=$("#rcount");
  c.textContent=t.value.length?visLen(t.value)+" carac.":"∞";
  refreshWC("r-wordcolors");
  $("#reply-btn").disabled=!(t.value.trim()||attachR&&attachR.get());
  $("#rchip").hidden=!S.replyTo;
  $("#rchip-t").textContent=S.replyTo?"Respondendo a @"+S.replyTo:"";
}
function doReply(){
  var m=me(),p=S.posts.filter(function(x){return x.id===S.postId})[0];
  if(!m||!p) return;
  var t=$("#rtext").value.trim(),img=attachR.get();
  if(!t&&!img) return;
  var b=$("#reply-btn");b.disabled=true;
  var id=newId(),target=S.replyTo,ts=Date.now();
  var data={postId:p.id,handle:S.me,text:t,ts:ts};
  if(target) data.toHandle=target;
  if(img) data.image=img;
  store.set("replies",id,data).then(function(){
    var tos={};tos[p.handle]=1;if(target)tos[target]=1;delete tos[S.me];
    return Promise.all(Object.keys(tos).map(function(to){
      return store.set("notifs","r~"+id+"~"+to,{to:to,from:S.me,type:"reply",postId:p.id,replyId:id,text:cut(stripTags(t),80),ts:ts});
    }));
  }).then(function(){
    $("#rtext").value="";S.replyTo=null;attachR.clear();updateReplyUi();
  }).catch(function(e){writeError(e);updateReplyUi()});
}
function renderPostView(){
  var box=$("#postview");
  showSec(box,S.view==="post");
  if(S.view!=="post") return;
  var m=me(),pv=$("#pvpost"),rl=$("#rlist");
  var p=S.posts.filter(function(x){return x.id===S.postId})[0];
  if(!S.loaded.posts||!S.loaded.profiles){pv.replaceChildren(feedMessage("Carregando…"));$("#rcomposer").hidden=true;rl.replaceChildren();return}
  if(!p){pv.replaceChildren(feedMessage("Esse post não existe mais."));$("#rcomposer").hidden=true;rl.replaceChildren();return}
  pv.replaceChildren(postEl(p,true));
  $("#rcomposer").hidden=!m;
  if(m){$("#r-avatar").replaceChildren(avatarEl(m,44));updateReplyUi()}
  var rs=S.repliesBy[p.id]||[];
  rl.replaceChildren(rs.length?h("div",{class:"card rcard"},rs.map(replyEl)):feedMessage("Ainda sem respostas. Seja a primeira pessoa a responder."));
}

/* ---------- depoimentos ---------- */
function deposOf(hd){return S.deposTo[hd]||[]}
function pendingDepos(){var m=me();return m?deposOf(m.id).filter(function(d){return !d.approved}).length:0}
/* depoimento recebido (quem escreveu aparece em cima) */
function depoEl(d,isRecipient){
  var a=authorOf(d.from),mineAuthor=S.me&&d.from===S.me,acts=[];
  if(isRecipient&&!d.approved){
    acts.push(h("button",{class:"btn small",type:"button",on:{click:function(){store.update("depoimentos",d.id,{approved:true}).then(function(){toast("Depoimento aprovado.")}).catch(writeError)}}},"aceitar"),
      h("button",{class:"btn small",type:"button",on:{click:function(){store.del("depoimentos",d.id).then(function(){toast("Depoimento recusado.")}).catch(writeError)}}},"recusar"));
  }else if(isRecipient||mineAuthor){
    acts.push(delBtn(function(){store.del("depoimentos",d.id).catch(writeError)}));
  }
  return h("div",{class:"depo"},avBtn(a,48),h("div",{class:"body"},
    h("header",null,h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",d.from)}}},a.name,badgeIf(a,15)),h("span",{class:"time"},"· "+ago(d.ts))),
    h("p",{class:"text"},rich(d.text)),
    acts.length?h("div",{class:"actions"},acts):null));
}
/* depoimento escrito (quem recebeu aparece em cima) */
function depoSentEl(d){
  var to=authorOf(d.to),mineAuthor=S.me&&d.from===S.me;
  return h("div",{class:"depo"},avBtn(to,48),h("div",{class:"body"},
    h("header",null,h("span",{class:"time"},"para"),h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",d.to)}}},to.name,badgeIf(to,15)),h("span",{class:"time"},"· "+ago(d.ts)),
      d.approved?null:h("span",{class:"pending"},"aguardando aprovação")),
    h("p",{class:"text"},rich(d.text)),
    mineAuthor?h("div",{class:"actions"},delBtn(function(){store.del("depoimentos",d.id).catch(writeError)})):null));
}
var depoForms={};
function depoForm(p){
  if(depoForms[p.id]) return depoForms[p.id];
  var ta=h("textarea",{rows:4,"aria-label":"Escreva o depoimento",placeholder:"Escreva algo especial sobre "+p.name+"…"});
  var cnt=h("span",{class:"count"},"∞"),sub=h("button",{class:"btn small",type:"button",disabled:true},"enviar depoimento");
  var wc=wordColorBar(ta);
  ta.addEventListener("input",function(){cnt.textContent=ta.value.length?visLen(ta.value)+" carac.":"∞";sub.disabled=!ta.value.trim()});
  sub.addEventListener("click",function(){
    var t=ta.value.trim();if(!t||!me()) return;
    sub.disabled=true;
    store.set("depoimentos",newId(),{from:S.me,to:p.id,text:t,approved:false,ts:Date.now()}).then(function(){
      ta.value="";cnt.textContent="∞";wc._update();toast("Depoimento enviado! Ele só aparece depois que "+p.name+" aceitar.");
    }).catch(function(e){writeError(e);sub.disabled=!ta.value.trim()});
  });
  depoForms[p.id]=h("div",null,h("div",{class:"mwrap"},ta),wc,h("div",{class:"composer-foot"},sub,cnt));
  return depoForms[p.id];
}
/* aba de depoimentos: "Meus depoimentos" e "Depoimentos que escrevi" */
function renderDepos(el,p,mine){
  if(S.depMissing){el.replaceChildren(feedMessage("Os depoimentos ainda não estão ativados. Rode o arquivo schema.sql no SQL Editor do Supabase e recarregue a página."));return}
  if(!S.loaded.depoimentos){el.replaceChildren(feedMessage("Carregando…"));return}
  var sent=S.depoTab==="sent",first=p.name.split(" ")[0];
  function tabBtn(key,label){
    var on=(key==="sent")===sent;
    return h("button",{class:"btn small"+(on?"":" ghost"),type:"button","aria-pressed":on?"true":"false",on:{click:function(){S.depoTab=key;render()}}},label);
  }
  var head=h("div",{class:"card"},
    h("h2",null,"Depoimentos de "+p.name),
    h("div",{class:"seg dtabs",role:"group","aria-label":"Tipo de depoimentos"},
      tabBtn("recv",mine?"Meus depoimentos":"Depoimentos recebidos"),
      tabBtn("sent",mine?"Depoimentos que escrevi":"Depoimentos que "+first+" escreveu")));
  var nodes=[head];
  if(!sent){
    var all=deposOf(p.id),ok=all.filter(function(d){return d.approved}),pend=all.filter(function(d){return !d.approved});
    if(!mine&&me()){
      var wait=pend.filter(function(d){return d.from===S.me}).length;
      nodes.push(h("div",{class:"card"},h("h2",null,"Escrever depoimento para "+p.name),
        h("p",{class:"hint",text:"O depoimento só aparece no perfil depois que "+p.name+" aceitar."+(wait?" Você tem "+wait+" aguardando aprovação.":"")}),depoForm(p)));
    }
    if(mine&&pend.length) nodes.push(h("div",{class:"card"},h("h2",null,"Aguardando a sua aprovação ("+pend.length+")"),pend.map(function(d){return depoEl(d,true)})));
    nodes.push(h("div",{class:"card"},h("h2",null,(mine?"Meus depoimentos":"Depoimentos recebidos")+" ("+ok.length+")"),
      ok.length?ok.map(function(d){return depoEl(d,mine)}):h("p",{class:"empty",text:mine?"Você ainda não recebeu depoimentos. Peça para uma amiga escrever um!":"Ainda não tem depoimentos aqui. Escreva o primeiro!"})));
  }else{
    var list=(S.deposFrom[p.id]||[]).filter(function(d){return d.approved||(S.me&&d.from===S.me)});
    nodes.push(h("div",{class:"card"},h("h2",null,(mine?"Depoimentos que escrevi":"Depoimentos que "+first+" escreveu")+" ("+list.length+")"),
      list.length?list.map(depoSentEl):h("p",{class:"empty",text:mine?"Você ainda não escreveu nenhum depoimento. Abra o perfil de uma amiga, vá em Depoimentos e escreva o primeiro!":first+" ainda não escreveu depoimentos."})));
  }
  el.replaceChildren.apply(el,nodes);
}

/* ---------- perfil (estilo Orkut: foto grande + menu à esquerda) ---------- */
var PTABS=[["perfil","Perfil","user"],["posts","Recados","pencil"],["fotos","Fotos","image"],["videos","Vídeos","video"],["depo","Depoimentos","star"],["likes","Curtidas","heart"]];
function hasVideo(p){return typeof p.video==="string"&&p.video.indexOf("https://")===0}
function boxGrid(list,go){
  return h("div",{class:"ogrid"},list.map(function(x){return fitem(x.node,x.label,function(){go(x)})}));
}
function renderProfile(){
  var box=$("#pview");
  showSec(box,S.view==="profile");
  if(S.view!=="profile") return;
  var side=$("#pside"),main=$("#pmain");
  if(!S.loaded.profiles){side.replaceChildren();main.replaceChildren(h("div",{class:"card"},h("p",{class:"empty",text:"Carregando…"})));return}
  var p=S.profiles[S.viewHandle];
  if(!p){side.replaceChildren();main.replaceChildren(h("div",{class:"card"},h("p",{class:"empty",text:"Essa conta não existe."})));return}
  var mine=!!(me()&&me().id===p.id),tab=S.profileTab,first=p.name.split(" ")[0];
  var posts=S.posts.filter(function(x){return x.handle===p.id&&!x.community});
  var photos=[];posts.forEach(function(x){postPhotos(x).forEach(function(src){photos.push(src)})});
  var vids=posts.filter(hasVideo);
  var likedPosts=S.posts.filter(function(x){
    return (x.likes||[]).indexOf(p.id)>=0&&(!x.community||isMember(x.community,S.me));
  });

  /* coluna da esquerda: foto grande + menu */
  var big=avatarEl(p);big.classList.add("pbig");
  var photoNode=validImg(p.avatar)?h("button",{class:"avbtn",type:"button","aria-label":"Ampliar a foto de "+p.name,on:{click:function(){openLightbox([p.avatar],0)}}},big):big;
  var menu=h("nav",{class:"card side pmenu","aria-label":"Menu do perfil"},PTABS.map(function(t){
    return h("button",{class:"navbtn",type:"button","data-ptab":t[0],"aria-current":tab===t[0]?"page":null,on:{click:function(){S.profileTab=t[0];render()}}},ico(t[2],18),h("span",{text:t[1]}));
  }));
  side.replaceChildren(
    h("div",{class:"card pphoto"},
      photoNode,
      h("div",{class:"pname"},p.name,badgeIf(p,15)),
      h("div",{class:"handle"},"@"+p.id),
      h("div",{class:"pact"},mine?h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("edit")}}},"Editar perfil"):followBtn(p.id,true))),
    menu);

  /* cabeçalho: nome + números */
  var head=h("div",{class:"card ohead"},
    h("h1",null,p.name,badgeIf(p,20)),
    h("div",{class:"hstats"},
      statEl("✏️","recados",posts.length),statEl("📷","fotos",photos.length),statEl("🎬","vídeos",vids.length),
      statEl("⭐","fãs",S.followerCount[p.id]||0)));
  var nodes=[head];

  if(tab==="perfil"){
    var rows=[["Usuário","@"+p.id]];
    if(p.relationship) rows.push(["Relacionamento",p.relationship]);
    rows.push(["Quem sou eu",p.bio?rich(p.bio):"—"]);
    head.append(h("div",{class:"otab"},"perfil"),
      h("div",{class:"otable"},rows.map(function(r){return h("div",{class:"orow"},h("span",{class:"ol"},r[0]+": "),h("span",{class:"ov"},r[1]))})));

    var fr=Object.keys(S.following[p.id]||{}).map(function(k){return S.profiles[k]}).filter(Boolean);
    nodes.push(h("section",{class:"card obox","aria-label":"Amigos"},
      h("h2",null,mine?"Meus amigos":"Amigos de "+first,h("span",{class:"n",text:" ("+fr.length+")"})),
      fr.length?boxGrid(fr.slice(0,8).map(function(x){return {node:avatarEl(x),label:x.name,id:x.id}}),function(x){setView("profile",x.id)}):h("p",{class:"hint ctr",text:mine?"Você ainda não adicionou ninguém. Veja a página Amigos.":first+" ainda não adicionou amigos."}),
      mine?h("div",{class:"flinks ctr"},h("button",{type:"button",on:{click:function(){setView("people")}}},"ver todos"),h("button",{type:"button",on:{click:function(){setView("people")}}},"encontrar mais amigos »")):null));

    var cms=S.communities.filter(function(c){return isMember(c.id,p.id)});
    nodes.push(h("section",{class:"card obox","aria-label":"Comunidades"},
      h("h2",null,mine?"Minhas comunidades":"Comunidades de "+first,h("span",{class:"n",text:" ("+cms.length+")"})),
      cms.length?boxGrid(cms.slice(0,8).map(function(c){return {node:cavEl(c),label:c.name,id:c.id}}),function(x){setView("community",x.id)}):h("p",{class:"hint ctr",text:mine?"Você ainda não participa de nenhuma comunidade.":first+" ainda não participa de comunidades."}),
      mine?h("div",{class:"flinks ctr"},h("button",{type:"button",on:{click:function(){setView("communities")}}},"ver todas")):null));

    /* depoimentos: os 3 mais recentes já aceitos, logo abaixo das comunidades */
    var dOk=deposOf(p.id).filter(function(d){return d.approved});
    function goDepoTab(){S.profileTab="depo";S.depoTab="recv";render()}
    var dKids=[h("h2",null,mine?"Meus depoimentos":"Depoimentos de "+first,h("span",{class:"n",text:" ("+dOk.length+")"}))];
    if(S.depMissing){
      dKids.push(h("p",{class:"hint ctr",text:"Os depoimentos ainda não estão ativados."}));
    }else if(!S.loaded.depoimentos){
      dKids.push(h("p",{class:"hint ctr",text:"Carregando…"}));
    }else{
      if(dOk.length) dKids.push(h("div",null,dOk.slice(0,3).map(function(d){return depoEl(d,false)})));
      else dKids.push(h("p",{class:"hint ctr",text:mine?"Você ainda não recebeu depoimentos.":first+" ainda não recebeu depoimentos. Escreva o primeiro!"}));
      dKids.push(h("div",{class:"flinks ctr"},h("button",{type:"button",on:{click:goDepoTab}},dOk.length>3?"ver todos":(mine?"ver meus depoimentos":"escrever depoimento"))));
    }
    nodes.push(h.apply(null,["section",{class:"card obox","aria-label":"Depoimentos"}].concat(dKids)));
  }else if(tab==="fotos"){
    nodes.push(h("section",{class:"card"},h("h2",null,"Fotos ("+photos.length+")"),
      photos.length?h("div",{class:"pgal"},photos.map(function(src,i){
        return h("button",{class:"pgal-i",type:"button","aria-label":"Ampliar foto "+(i+1),on:{click:function(){openLightbox(photos,i)}}},h("img",{src:src,alt:"",loading:"lazy"}));
      })):h("p",{class:"empty",text:mine?"Você ainda não postou fotos.":first+" ainda não postou fotos."})));
  }else if(tab==="videos"){
    nodes.push(h("section",{class:"card"},h("h2",null,"Vídeos ("+vids.length+")"),
      vids.length?h("div",{class:"vgal"},vids.map(function(x){return h("video",{class:"pvid",src:x.video,controls:true,playsinline:true,preload:"metadata"})})):h("p",{class:"empty",text:mine?"Você ainda não postou vídeos.":first+" ainda não postou vídeos."})));
  }else if(tab==="depo"){
    var dbox=h("div",{class:"stack"});renderDepos(dbox,p,mine);nodes.push(dbox);
  }else if(tab==="likes"){
    var lf=h("div",{class:"feed"});fillFeed(lf,likedPosts,mine?"Você ainda não curtiu nenhuma publicação.":"Esse personagem ainda não curtiu nenhuma publicação.");nodes.push(lf);
  }else{
    var pf=h("div",{class:"feed"});fillFeed(pf,posts,mine?"Você ainda não postou nada.":"Esse personagem ainda não postou.");nodes.push(pf);
  }
  main.replaceChildren.apply(main,nodes);
}

/* ---------- pessoas ---------- */
function renderPeople(){
  var box=$("#peopleview");
  showSec(box,S.view==="people");
  if(S.view!=="people") return;
  var el=$("#plist");
  if(!S.loaded.profiles){el.replaceChildren(h("p",{class:"empty",text:"Carregando…"}));return}
  var q=S.peopleQ.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^@/,"");
  var list=Object.keys(S.profiles).map(function(k){return S.profiles[k]}).filter(function(p){
    if(!q) return true;
    var n=p.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    return n.indexOf(q)>=0||p.id.indexOf(q)>=0;
  }).sort(function(a,b){return a.name.localeCompare(b.name,"pt-BR")});
  if(!list.length){el.replaceChildren(h("p",{class:"empty",text:q?"Ninguém encontrado com esse nome.":"Ainda não tem ninguém por aqui."}));return}
  el.replaceChildren.apply(el,list.map(function(p){
    var mine=S.me===p.id;
    return h("div",{class:"person"},
      avBtn(p,48),
      h("div",{class:"info"},
        h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",p.id)}}},p.name,badgeIf(p,15)),
        h("div",{class:"handle"},"@"+p.id+" · "+(S.followerCount[p.id]||0)+" fãs"),
        p.bio?h("div",{class:"bio"},p.bio):null),
      mine?h("span",{class:"handle"},"Você"):followBtn(p.id,true));
  }));
}

/* ---------- notificações ---------- */
function renderNotifs(){
  var box=$("#nview");
  showSec(box,S.view==="notifs");
  if(S.view!=="notifs") return;
  setSeen(Date.now());
  var el=$("#nlist"),list=myNotifs();
  if(!S.loaded.notifs){el.replaceChildren(h("p",{class:"empty",text:"Carregando…"}));return}
  if(!list.length){el.replaceChildren(h("p",{class:"empty",text:"Nada de novo por aqui. Quando alguém te adicionar, curtir, republicar ou responder, aparece nesta lista."}));return}
  el.replaceChildren.apply(el,list.slice(0,80).map(function(n){
    var a=authorOf(n.from),what,icon,go;
    var nm=h("b",null,a.name,badgeIf(a,13));
    if(n.type==="follow"){icon="users";what=[nm," adicionou você como amigo"];go=function(){setView("profile",n.from)}}
    else if(n.type==="like"){icon="star";what=[nm," curtiu o seu post"];go=function(){openPost(n.postId)}}
    else if(n.type==="repost"){icon="repost";what=[nm," republicou o seu post"+(n.text?":":"")];go=function(){openPost(n.postId)}}
    else{icon="reply";what=[nm," respondeu"+(n.text?":":" com uma foto")];go=function(){openPost(n.postId)}}
    return h("button",{class:"notif"+(n.ts>S.viewSeen?" new":""),type:"button",on:{click:go}},
      avatarEl(a,42),
      h("div",{class:"nbody"},
        h("div",{class:"what"},ico(icon,18),h("span",null,what),h("span",{class:"time"},"· "+ago(n.ts))),
        (n.type==="reply"||n.type==="repost")&&n.text?h("div",{class:"ex"},stripTags(n.text)):null));
  }));
}

/* ---------- assuntos ---------- */
function slug(s){return tagKey(s).replace(/[^a-z0-9_]/g,"")}
function renderTrends(){
  var counts={};
  S.posts.forEach(function(p){if(p.community)return;var seen={};tagsOf(p.text||"").forEach(function(t){var k=tagKey(t);if(!seen[k]){seen[k]=1;counts[k]=(counts[k]||0)+1}})});
  var list=S.trends.slice().map(function(t){return Object.assign({n:counts[tagKey(t.tag)]||0},t)})
    .sort(function(a,b){return b.n-a.n||(b.ts||0)-(a.ts||0)});
  var ul=$("#trend-list");
  $("#tr-edit").textContent=S.editTrends?"Concluir":"Personalizar";
  $("#tr-edit").setAttribute("aria-pressed",S.editTrends?"true":"false");
  $("#tr-form").hidden=!S.editTrends;
  if(!S.session){ul.replaceChildren(h("li",{class:"empty",text:"Entre para ver os assuntos."}));return}
  if(!S.loaded.trends){ul.replaceChildren(h("li",{class:"empty",text:"Carregando…"}));return}
  if(!list.length){ul.replaceChildren(h("li",{class:"empty",text:"Nenhum assunto ainda. Toque em Personalizar para adicionar."}));return}
  ul.replaceChildren.apply(ul,list.map(function(t){
    return h("li",{class:"trend"},
      h("button",{class:"trend-main",type:"button",on:{click:function(){setFilter(t.tag)}}},
        h("span",{class:"t-note",text:t.note||"Em alta"}),h("span",{class:"t-tag",text:t.tag}),h("span",{class:"t-count",text:t.n===1?"1 post":t.n+" posts"})),
      S.editTrends?h("button",{class:"x",type:"button","aria-label":"Remover "+t.tag,on:{click:function(){store.del("trends",t.id).catch(writeError)}}},"×"):null);
  }));
}
function addTrend(e){
  e.preventDefault();
  if(!me()){needAccount();return}
  var raw=$("#tr-tag").value.trim().replace(/^#+/,"").replace(/\s+/g,"").replace(/[^\p{L}\p{N}_]/gu,"");
  if(raw.length<2){toast("Escreva o assunto com pelo menos 2 letras.");return}
  var id=slug(raw)||("t"+Date.now().toString(36));
  if(S.trends.some(function(t){return t.id===id})){toast("Esse assunto já está na lista.");return}
  var btn=$("#tr-form button[type=submit]");btn.disabled=true;
  store.set("trends",id,{tag:"#"+raw,note:$("#tr-note").value.trim(),ts:Date.now()})
    .then(function(){$("#tr-tag").value="";$("#tr-note").value="";$("#tr-tag").focus()})
    .catch(writeError).then(function(){btn.disabled=false});
}

/* ---------- publicar ---------- */
function updateCompose(){
  var ta=$("#compose"),c=$("#count");
  ta.style.color=S.composeColor||"";
  c.textContent=ta.value.length?visLen(ta.value)+" carac.":"∞";
  refreshWC("c-wordcolors");
  var hasImg=!!(attachC&&attachC.has());
  var bWrap=$("#c-img-border-wrap"),prev=$("#c-prev");
  if(bWrap) bWrap.hidden=!hasImg;
  if(prev){
    prev.classList.toggle("has-border",hasImg&&!!S.composeImgBorder);
    if(S.composeImgBorder) prev.style.setProperty("--img-border",S.composeImgBorder);
    else prev.style.removeProperty("--img-border");
  }
  $("#post-btn").disabled=!(ta.value.trim()||hasImg);
}
function doPost(){
  var ta=$("#compose"),t=ta.value.trim();
  var imgs=attachC.getImages(),vf=attachC.getVideoFile();
  if((!t&&!imgs.length&&!vf)||!me()) return;
  var cid=S.view==="community"?S.viewHandle:null;
  if(cid&&!(S.communitiesById[cid]&&isMember(cid,S.me))) return;
  var b=$("#post-btn");b.disabled=true;
  var data={handle:S.me,text:t,ts:Date.now(),likes:[],dislikes:[]};
  if(imgs.length){data.images=imgs;data.image=imgs[0]}
  if(vf) data._videoFile=vf;
  var colVal=S.composeColor||"";
  if(imgs.length&&S.composeImgBorder) colVal=colVal+"|"+S.composeImgBorder;
  if(colVal) data.color=colVal;
  if(S.composeMood) data.mood=S.composeMood;
  if(cid) data.community=cid;
  store.set("posts",newId(),data)
    .then(function(){
      ta.value="";attachC.clear();setMood("");S.composeImgBorder="";updateCompose();
      $("#c-mood-panel").hidden=true;$("#c-mood-btn").setAttribute("aria-expanded","false");
      $("#c-emo-panel").hidden=true;$("#c-emo-btn").setAttribute("aria-expanded","false");
    })
    .catch(function(e){writeError(e);updateCompose()});
}

/* ---------- humor ---------- */
var MOODS=[["😊","Feliz"],["😍","Com amor"],["🤩","Com energia"],["😌","Em paz"],["🥺","Com saudade"],["😢","Triste"],["😡","Com raiva"],["😴","Com sono"],["🤔","Pensando"],["😎","Confiante"],["😱","Em choque"],["🥳","Em festa"]];
function setMood(v){S.composeMood=v||"";renderMood()}
function renderMood(){
  var sel=$("#c-mood-sel"),v=S.composeMood;
  sel.replaceChildren();sel.hidden=!v;
  if(v) sel.append(h("span",null,"Humor: ",h("b",null,v)),h("button",{class:"x",type:"button","aria-label":"Remover humor",on:{click:function(){setMood("")}}},"×"));
  document.querySelectorAll("#c-mood-grid .mchip").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-v")===v?"true":"false")});
  var ci=$("#c-mood-text");
  if(document.activeElement!==ci) ci.value=MOODS.some(function(m){return m[0]+" "+m[1]===v})?"":v;
}
function initMood(){
  var g=$("#c-mood-grid");
  MOODS.forEach(function(m){
    var v=m[0]+" "+m[1];
    g.append(h("button",{class:"mchip",type:"button","data-v":v,"aria-pressed":"false",on:{click:function(){setMood(S.composeMood===v?"":v)}}},v));
  });
  $("#c-mood-text").addEventListener("input",function(){setMood(cut(this.value.trim(),30))});
  $("#c-mood-btn").addEventListener("click",function(){
    var p=$("#c-mood-panel");p.hidden=!p.hidden;this.setAttribute("aria-expanded",p.hidden?"false":"true");
  });
}

/* ---------- comunidades ---------- */
function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function isMember(cid,hd){return !!(hd&&S.membersOf[cid]&&S.membersOf[cid][hd])}
function memberCount(cid){return Object.keys(S.membersOf[cid]||{}).length}
function toggleJoin(cid){
  if(!me()){needAccount();return}
  var id=cid+"~"+S.me;
  if(busy[id]) return;
  busy[id]=1;
  var on=isMember(cid,S.me);
  var job=on?store.del("community_members",id):store.set("community_members",id,{community:cid,handle:S.me,ts:Date.now()});
  job.then(function(){toast(on?"Você saiu da comunidade.":"Você entrou na comunidade.")}).catch(writeError).then(function(){delete busy[id]});
}
function joinBtn(c,small){
  var on=isMember(c.id,S.me);
  return h("button",{class:"btn "+(on?"ghost ":"")+(small?"small":""),type:"button","aria-pressed":on?"true":"false",on:{click:function(e){e.stopPropagation();toggleJoin(c.id)}}},on?"Participando":[ico("plus",16),"Entrar"]);
}
function cavEl(c,size){var el=avatarEl(c,size);el.classList.add("sq");return el}
function cavBtn(c,size){
  return h("button",{class:"avbtn",type:"button","aria-label":"Abrir a comunidade "+c.name,on:{click:function(){setView("community",c.id)}}},cavEl(c,size));
}
function openCommunityForm(edit,c){openModal(edit?"Editar comunidade":"Criar comunidade",[communityForm(edit,c)])}
function communityForm(edit,c){
  var iconData=null,coverData=null;
  var pv=h("div",{class:"pv"});
  var err=h("p",{class:"err",role:"alert",hidden:true});
  var nameI=h("input",{type:"text",id:"cf-name",maxlength:40,required:true,autocomplete:"off",value:c?c.name:"",placeholder:"Nome da comunidade"});
  var aboutI=h("textarea",{id:"cf-about",rows:3,maxlength:200,placeholder:"Sobre o que é essa comunidade?",text:c?c.about||"":""});
  var icI=h("input",{type:"file",id:"cf-icon",accept:"image/*"});
  var cvI=h("input",{type:"file",id:"cf-cover",accept:"image/*"});
  var sub=h("button",{class:"btn",type:"submit"},edit?"Salvar":"Criar comunidade");
  function showErr(t){err.textContent=t;err.hidden=false}
  function drawPreview(){
    var p={id:(c&&c.id)||"nova",name:nameI.value||"?",avatar:iconData||(c&&c.avatar)||""};
    pv.replaceChildren(h("div",{class:"phead"},coverEl(coverData||(c&&c.cover)||""),cavEl(p,52)),h("div",{class:"gap"}));
  }
  drawPreview();
  nameI.addEventListener("input",drawPreview);
  function pick(input,w,hh,set){
    input.addEventListener("change",function(){
      var f=input.files&&input.files[0];if(!f) return;
      readImage(f,w,hh).then(function(d){set(d);drawPreview()}).catch(function(){showErr("Não consegui abrir essa imagem. Tente outra.")});
    });
  }
  pick(icI,400,400,function(d){iconData=d});
  pick(cvI,1500,500,function(d){coverData=d});
  var form=h("form",null,
    pv,
    field("Nome da comunidade","cf-name",nameI),
    field("Sobre","cf-about",aboutI,"Até 200 letras."),
    field("Imagem da comunidade","cf-icon",icI,"Tamanho recomendado: 400 × 400 px (quadrada)."),
    field("Capa (banner)","cf-cover",cvI,"Tamanho recomendado: 1500 × 500 px (proporção 3:1)."),
    err,
    h("div",{class:"row"},sub)
  );
  form.addEventListener("submit",function(e){
    e.preventDefault();err.hidden=true;
    var name=cut(nameI.value.trim(),40),about=cut(aboutI.value.trim(),200);
    if(name.length<2){showErr("Escreva o nome da comunidade.");return}
    if(!me()){showErr("Crie ou escolha um personagem antes.");return}
    sub.disabled=true;
    var job;
    if(edit){
      var patch={name:name,about:about};if(iconData)patch.avatar=iconData;if(coverData)patch.cover=coverData;
      job=store.update("communities",c.id,patch).then(function(){closeModal();toast("Comunidade atualizada.")});
    }else{
      var id=newId();
      job=store.set("communities",id,{creator:S.me,name:name,about:about,avatar:iconData||"",cover:coverData||"",ts:Date.now()})
        .then(function(){return store.set("community_members",id+"~"+S.me,{community:id,handle:S.me,ts:Date.now()})})
        .then(function(){closeModal();toast("Comunidade criada!");setView("community",id)});
    }
    job.catch(function(ex){showErr(writeMsg(ex))}).then(function(){sub.disabled=false});
  });
  return form;
}
function renderComposer(){
  var m=me(),c=$("#composer"),slot=$("#cslot"),home=$("#home"),inCom=S.view==="community";
  if(inCom){if(c.parentNode!==slot) slot.appendChild(c)}
  else if(c.parentNode!==home) home.insertBefore(c,$("#feedtabs"));
  var ok=!!m;
  if(inCom){var cm=S.communitiesById[S.viewHandle];ok=!!(m&&cm&&isMember(cm.id,S.me))}
  c.hidden=!ok;slot.hidden=!(inCom&&ok);
  if(ok){
    $("#c-avatar").replaceChildren(avatarEl(m,48));
    $("#compose").placeholder=inCom?"Compartilhe algo com a comunidade":"Clique para deixar um recado para seus amigos, para postar uma foto, vídeo e mais.";
  }
}
function renderCommunities(){
  var box=$("#comview");
  showSec(box,S.view==="communities");
  if(S.view!=="communities") return;
  var el=$("#clist");
  $("#com-new").hidden=!S.session||S.commMissing;
  if(S.commMissing){el.replaceChildren(h("p",{class:"empty",text:"As comunidades ainda não estão ativadas neste projeto. Rode o arquivo schema.sql no SQL Editor do Supabase e recarregue a página."}));return}
  if(!S.loaded.communities||!S.loaded.community_members||!S.loaded.profiles){el.replaceChildren(h("p",{class:"empty",text:"Carregando…"}));return}
  var q=norm(S.commQ).trim();
  var list=S.communities.filter(function(c){return !q||norm(c.name).indexOf(q)>=0||norm(c.about||"").indexOf(q)>=0})
    .sort(function(a,b){return memberCount(b.id)-memberCount(a.id)||b.ts-a.ts});
  if(!list.length){el.replaceChildren(h("p",{class:"empty",text:q?"Nenhuma comunidade com esse nome.":"Ainda não existe nenhuma comunidade. Crie a primeira!"}));return}
  el.replaceChildren.apply(el,list.map(function(c){
    var n=memberCount(c.id),np=(S.postsIn[c.id]||[]).length;
    return h("div",{class:"person"},
      cavBtn(c,52),
      h("div",{class:"info"},
        h("button",{class:"namebtn",type:"button",on:{click:function(){setView("community",c.id)}}},c.name),
        h("div",{class:"cmeta"},n+(n===1?" membro":" membros")+" · "+np+(np===1?" post":" posts")),
        c.about?h("div",{class:"cabout"},c.about):null),
      joinBtn(c,true));
  }));
}
function renderCommunity(){
  var box=$("#cview");
  showSec(box,S.view==="community");
  if(S.view!=="community") return;
  var card=$("#ccard"),feed=$("#cfeed");
  if(!S.loaded.communities||!S.loaded.community_members||!S.loaded.profiles||!S.loaded.posts){card.replaceChildren(h("p",{class:"empty",text:"Carregando…"}));feed.replaceChildren();return}
  var c=S.communitiesById[S.viewHandle];
  if(!c){card.replaceChildren(h("p",{class:"empty",text:"Essa comunidade não existe mais."}));feed.replaceChildren();return}
  var n=memberCount(c.id),posts=S.postsIn[c.id]||[],m=me();
  var mine=!!(m&&m.id===c.creator),member=!!(m&&isMember(c.id,S.me));
  card.replaceChildren(
    h("div",{class:"phead"},coverEl(c.cover),cavEl(c,68)),
    h("div",{class:"pbar"},
      mine?[h("button",{class:"btn blue small",type:"button",on:{click:function(){openCommunityForm(true,c)}}},"Editar"),
            delBtn(function(){store.del("communities",c.id).then(function(){toast("Comunidade excluída.");setView("communities")}).catch(writeError)})]:null,
      joinBtn(c,true)),
    h("div",{class:"pinfo"},
      h("h2",null,c.name),
      h("div",{class:"handle"},"Criada por "+authorOf(c.creator).name),
      c.about?h("p",{class:"bio"},c.about):null,
      h("div",{class:"stats"},
        h("span",null,h("b",null,String(n)),n===1?" membro":" membros"),
        h("span",null,h("b",null,String(posts.length)),posts.length===1?" post":" posts")),
      m&&!member?h("p",{class:"hint",text:"Entre na comunidade para postar."}):null)
  );
  fillFeed(feed,posts,member?"Ainda não tem nenhum post aqui. Escreva o primeiro!":"Ainda não tem nenhum post aqui. Entre na comunidade para escrever o primeiro.");
}

/* ---------- orkutauradon: perfil lateral, caixas e BuddyPoke ---------- */
function statEl(icon,label,n){return h("div",null,h("small",{text:icon+" "+label}),h("b",{text:String(n)}))}
function renderHero(){
  var el=$("#hero"),m=me();
  var show=S.view==="home"&&m&&S.loaded.posts;
  el.hidden=!show;if(!show) return;
  var mine=S.posts.filter(function(p){return p.handle===m.id&&!p.community});
  var fotos=mine.filter(function(p){return postPhotos(p).length||p.video}).length;
  el.replaceChildren(
    h("h1",null,"Bem-vindo, "+m.name,badgeIf(m,22)),
    h("div",{class:"hstats"},statEl("✏️","recados",mine.length),statEl("📷","fotos",fotos),statEl("⭐","fãs",S.followerCount[m.id]||0),statEl("✉️","mensagens",myNotifs().length),statEl("💬","depoimentos",deposOf(m.id).filter(function(d){return d.approved}).length)),
    h("div",{class:"rd"},"Recado do dia:"),
    h("p",null,mine.length&&mine[0].text?rich(mine[0].text):"Escreva um recado logo abaixo."));
}
function renderSide(){
  var el=$("#sideprof"),m=me();
  if(!S.authReady){el.replaceChildren();return}
  if(m){
    el.replaceChildren(avBtn(m),h("b",null,m.name,badgeIf(m,14)),h("div",{class:"handle"},"@"+m.id));
  }else if(!S.session){
    el.replaceChildren(h("p",{class:"hint",text:"Entre para ver o seu perfil."}),h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("signin")}}},"Entrar"));
  }else if(S.loaded.profiles){
    el.replaceChildren(h("p",{class:"hint",text:"Você ainda não tem personagem."}),h("button",{class:"btn small",type:"button",on:{click:function(){openAuth("create")}}},"Criar personagem"));
  }
}
function fitem(node,label,go){return h("button",{class:"fitem",type:"button",on:{click:go}},node,h("span",{text:label}))}
function renderBoxes(){
  var fb=$("#friendsbox"),cb=$("#commbox"),m=me();renderDepoBox();
  if(!m||!S.loaded.profiles){
    fb.replaceChildren(h("h2",null,"meus amigos"),h("p",{class:"hint",text:S.session?"Carregando…":"Entre para ver seus amigos."}));
    cb.replaceChildren(h("h2",null,"minhas comunidades"),h("p",{class:"hint",text:S.session?"Carregando…":"Entre para ver suas comunidades."}));
    return;
  }
  var ids=Object.keys(S.following[S.me]||{}).map(function(k){return S.profiles[k]}).filter(Boolean);
  fb.replaceChildren(
    h("h2",null,"meus amigos ("+ids.length+")"),
    ids.length?h("div",{class:"fgrid"},ids.slice(0,9).map(function(p){return fitem(avatarEl(p),p.name.split(" ")[0],function(){setView("profile",p.id)})})):h("p",{class:"hint",text:"Você ainda não adicionou ninguém. Veja a página Amigos."}),
    h("div",{class:"flinks"},h("button",{type:"button",on:{click:function(){setView("people")}}},"ver todos"),h("button",{type:"button",on:{click:function(){setView("people")}}},"encontrar mais amigos »")));
  var mine=S.communities.filter(function(c){return isMember(c.id,S.me)});
  cb.replaceChildren(
    h("h2",null,"minhas comunidades ("+mine.length+")"),
    mine.length?h("div",{class:"fgrid c2"},mine.slice(0,6).map(function(c){return fitem(cavEl(c),c.name,function(){setView("community",c.id)})})):h("p",{class:"hint",text:"Você ainda não participa de nenhuma comunidade."}),
    h("div",{class:"flinks"},h("button",{type:"button",on:{click:function(){setView("communities")}}},"ver todas")));
}
/* caixa "depoimentos" da coluna da direita: os 3 mais recentes já aceitos + aviso de pendentes */
function renderDepoBox(){
  var db=$("#depobox"),m=me();
  if(!db) return;
  if(!m||!S.loaded.profiles){
    db.replaceChildren(h("h2",null,"depoimentos"),h("p",{class:"hint",text:S.session?"Carregando…":"Entre para ver seus depoimentos."}));
    return;
  }
  if(S.depMissing){db.replaceChildren(h("h2",null,"depoimentos"),h("p",{class:"hint",text:"Os depoimentos ainda não estão ativados."}));return}
  if(!S.loaded.depoimentos){db.replaceChildren(h("h2",null,"depoimentos"),h("p",{class:"hint",text:"Carregando…"}));return}
  var all=deposOf(m.id),ok=all.filter(function(d){return d.approved}),pend=all.length-ok.length;
  function goDepo(){S.profileTab="depo";S.depoTab="recv";setView("profile",m.id);S.profileTab="depo";render()}
  var kids=[h("h2",null,"depoimentos ("+ok.length+")")];
  if(pend) kids.push(h("p",{class:"hint"},h("button",{class:"linkbtn",type:"button",on:{click:goDepo}},"Você tem "+pend+(pend>1?" depoimentos aguardando aprovação":" depoimento aguardando aprovação"))));
  if(ok.length){
    kids.push(h("div",{class:"dmini"},ok.slice(0,3).map(function(d){
      var a=authorOf(d.from);
      return h("div",{class:"dm"},
        h("button",{class:"namebtn",type:"button",on:{click:function(){setView("profile",d.from)}}},a.name),
        h("span",{class:"time"}," · "+ago(d.ts)),
        h("p",{class:"text"},(function(pt){return Array.from(pt).length>110?cut(pt,110)+"…":pt})(stripTags(d.text))));
    })));
  }else kids.push(h("p",{class:"hint",text:"Você ainda não recebeu depoimentos."}));
  kids.push(h("div",{class:"flinks"},h("button",{type:"button",on:{click:goDepo}},"ver todos")));
  db.replaceChildren.apply(db,kids);
}
/* ---- BuddyPoke: o visual de cada personagem fica no perfil (coluna "buddy") e o amigo é escolhido pelo @ ---- */
var buddyState={ready:false,first:true,myCode:null,sentMe:null,friend:null,sentFriend:null,warned:false,timer:null};
function buddyOrigin(){try{return new URL(BUDDY_URL,location.href).origin}catch(e){return "*"}}
function buddySend(msg){
  var f=$("#buddyframe"),w=f&&f.contentWindow;
  if(!w) return;
  msg.source="orkutauradon";
  w.postMessage(msg,buddyOrigin());
}
function buddyStatus(text){var el=$("#buddystatus");if(el) el.textContent=text}
function buddySaveMine(handle,code){
  var m=me();
  if(!m||m.id!==handle||m.buddy===code) return;
  store.update("profiles",handle,{buddy:code}).catch(function(e){
    if(buddyState.warned) return;
    buddyState.warned=true;writeError(e);
  });
}
/* manda o visual do personagem ativo para o jogo (ou guarda o que o jogo já tinha, na primeira vez) */
function buddyPushMe(){
  var m=me();
  if(!buddyState.ready||!m||buddyState.sentMe===m.id) return;
  buddyState.sentMe=m.id;
  if(m.buddy){
    buddySend({type:"set",who:"me",code:m.buddy,name:m.name});
  }else if(buddyState.first&&buddyState.myCode){
    buddySaveMine(m.id,buddyState.myCode); /* o visual que já existia no jogo passa a ser deste personagem */
    buddySend({type:"set",who:"me",code:buddyState.myCode,name:m.name});
  }else{
    buddySend({type:"set",who:"me",code:null,name:m.name}); /* personagem novo começa com o boneco padrão */
  }
  buddyState.first=false;
}
function buddyPushFriend(){
  var p=buddyState.friend&&S.profiles[buddyState.friend];
  if(!buddyState.ready||!p||p.id===S.me){return}
  var key=p.id+"|"+(p.buddy||"")+"|"+p.name;
  if(buddyState.sentFriend===key) return;
  buddyState.sentFriend=key;
  buddySend({type:"set",who:"friend",code:p.buddy||null,name:p.name});
}
function pickFriendProfile(q){
  q=String(q||"").trim().replace(/^@/,"").toLowerCase();
  if(!q) return null;
  if(S.profiles[q]) return S.profiles[q];
  var list=Object.keys(S.profiles).map(function(k){return S.profiles[k]});
  return list.filter(function(p){return String(p.name||"").toLowerCase()===q})[0]||null;
}
function buddyPick(q){
  if(!me()){needAccount();return}
  var p=pickFriendProfile(q);
  if(!p){buddyStatus("Não achei esse @. Confira se o personagem existe.");return}
  if(p.id===S.me){buddyStatus("Escolha o @ de outro personagem, não o seu.");return}
  buddyState.friend=p.id;buddyState.sentFriend=null;
  buddyPushFriend();
  buddySend({type:"tab",name:"poke"});
  buddyStatus("Pokeando com "+p.name+" (@"+p.id+")."+(p.buddy?"":" Esse personagem ainda não montou o BuddyPoke dele, então aparece com a roupa padrão."));
}
function buddyOnMessage(e){
  var f=$("#buddyframe");
  if(!f||e.source!==f.contentWindow) return;
  var d=e.data;
  if(!d||d.source!=="buddyrevival") return;
  if(d.type==="ready"){
    buddyState.ready=true;buddyState.sentMe=null;buddyState.sentFriend=null;
    buddyState.myCode=typeof d.me==="string"?d.me:null;
    buddyPushMe();buddyPushFriend();
  }else if(d.type==="me"&&typeof d.code==="string"&&d.code.length<=4000){
    buddyState.myCode=d.code;
    var m=me(),handle=m&&m.id;
    if(!handle||buddyState.sentMe!==handle) return;
    clearTimeout(buddyState.timer);
    buddyState.timer=setTimeout(function(){buddySaveMine(handle,d.code)},800);
  }
}
window.addEventListener("message",buddyOnMessage);
function renderBuddy(){
  var box=$("#buddyview");
  showSec(box,S.view==="buddy");
  if(S.view!=="buddy") return;
  var f=$("#buddyframe");
  if(!f.getAttribute("src")) f.setAttribute("src",BUDDY_URL);
  var dl=$("#buddyfriends");
  if(S.loaded.profiles){
    var opts=Object.keys(S.profiles).map(function(k){return S.profiles[k]}).filter(function(p){return p.id!==S.me})
      .sort(function(x,y){return String(x.name).localeCompare(String(y.name),"pt-BR")})
      .map(function(p){return h("option",{value:"@"+p.id,label:p.name})});
    dl.replaceChildren.apply(dl,opts);
  }
  buddyPushMe();buddyPushFriend();
}
(function(){
  var form=$("#buddypick");
  if(form) form.addEventListener("submit",function(e){e.preventDefault();buddyPick($("#buddyfriend").value)});
})();

/* ---------- renderização ---------- */
function render(){
  applyLook(activeLook());
  document.body.setAttribute("data-view",S.view);
  renderHeader();renderNav();renderSide();renderBoxes();renderHero();renderBuddy();renderComposer();renderHome();renderPostView();renderProfile();renderPeople();renderCommunities();renderCommunity();renderNotifs();renderTrends();
  $("#notice").hidden=!S.misconfig;
}

/* ---------- início ---------- */
var raw={};
COLS.forEach(function(c){raw[c]=[]});
function derive(){
  var map={};raw.profiles.forEach(function(p){map[p.id]=p});S.profiles=map;
  S.posts=raw.posts.slice().sort(function(a,b){return b.ts-a.ts});
  S.trends=raw.trends;
  S.follows=raw.follows;S.following={};S.followerCount={};S.followingCount={};
  raw.follows.forEach(function(f){
    (S.following[f.from]=S.following[f.from]||{})[f.to]=1;
    S.followerCount[f.to]=(S.followerCount[f.to]||0)+1;
    S.followingCount[f.from]=(S.followingCount[f.from]||0)+1;
  });
  S.postsById={};S.repostsOf={};
  S.posts.forEach(function(p){S.postsById[p.id]=p;if(p.repostOf)(S.repostsOf[p.repostOf]=S.repostsOf[p.repostOf]||[]).push(p)});
  S.communities=raw.communities.slice().sort(function(a,b){return b.ts-a.ts});
  S.communitiesById={};S.communities.forEach(function(c){S.communitiesById[c.id]=c});
  S.membersOf={};
  raw.community_members.forEach(function(m){if(S.communitiesById[m.community]) (S.membersOf[m.community]=S.membersOf[m.community]||{})[m.handle]=1});
  S.postsIn={};
  S.posts.forEach(function(p){if(p.community&&S.communitiesById[p.community]) (S.postsIn[p.community]=S.postsIn[p.community]||[]).push(p)});
  S.deposTo={};S.deposFrom={};
  raw.depoimentos.slice().sort(function(a,b){return b.ts-a.ts}).forEach(function(d){
    (S.deposTo[d.to]=S.deposTo[d.to]||[]).push(d);
    (S.deposFrom[d.from]=S.deposFrom[d.from]||[]).push(d);
  });
  S.notifs=raw.notifs.slice().sort(function(a,b){return b.ts-a.ts});
  S.repliesBy={};
  raw.replies.slice().sort(function(a,b){return a.ts-b.ts}).forEach(function(r){(S.repliesBy[r.postId]=S.repliesBy[r.postId]||[]).push(r)});
  ensureChar();
}
function startData(){
  if(S.started) return;
  S.started=true;S.slow=false;S.error=false;
  store.start(function(c,arr){raw[c]=arr;S.loaded[c]=true;derive();scheduleRender()},function(err,c){
    var msg=String((err&&err.message)||"")+" "+String((err&&err.code)||"");
    if(c==="depoimentos"){S.depMissing=true;raw[c]=[];S.loaded[c]=true;derive();scheduleRender();return}
    if(c==="communities"||c==="community_members"){
      if(window.console) console.warn("orkutauradon: não consegui ler "+c+":",err);
      S.commMissing=true;raw[c]=[];S.loaded[c]=true;derive();scheduleRender();return;
    }
    S.error=true;scheduleRender();
  });
  setTimeout(function(){if(S.started&&!S.loaded.posts){S.slow=true;scheduleRender()}},10000);
}
function setSession(session){
  var prev=S.session&&S.session.user.id,next=session&&session.user.id;
  S.session=session||null;S.authReady=true;
  if(prev!==next){
    if(S.started){
      store.stop();S.started=false;S.commMissing=false;S.depMissing=false;
      COLS.forEach(function(c){raw[c]=[];S.loaded[c]=false});
      derive();
    }
    S.me=null;S.askedCreate=false;
    closeModal();
    if(next) startData();
  }
  scheduleRender();
}
function insertAtCursor(ta,str){
  var s=ta.selectionStart||0,e=ta.selectionEnd||0,v=ta.value;
  ta.value=v.slice(0,s)+str+v.slice(e);
  ta.focus();
  ta.setSelectionRange(s+str.length,s+str.length);
  updateCompose();
}

function initGlitterAndEmos(){
  var glitWrap=$("#c-glitters");
  var styles=[["rosa","Rosa"],["ouro","Ouro"],["prata","Prata"],["arcoiris","Arco-íris"],["azul","Azul"],["roxo","Roxo"],["verde","Verde"]];
  styles.forEach(function(st){
    var b=h("button",{class:"glitter-pill",type:"button"},h("span",{class:"glitter-txt glitter-"+st[0]},st[1]));
    b.addEventListener("click",function(){
      var ta=$("#compose"),s=ta.selectionStart||0,e=ta.selectionEnd||0,v=ta.value;
      var sel=v.slice(s,e)||"seu texto";
      var tag="[glitter="+st[0]+"]"+sel+"[/glitter]";
      ta.value=v.slice(0,s)+tag+v.slice(e);
      ta.focus();
      var startInner=s+("[glitter="+st[0]+"]").length;
      ta.setSelectionRange(startInner,startInner+sel.length);
      updateCompose();
    });
    glitWrap.append(b);
  });

  var grid=$("#c-emo-grid");
  function renderEmoGrid(){
    grid.replaceChildren();
    if(S.emoTab==="msn"){
      MSN_EMOS.forEach(function(e){
        grid.append(h("button",{class:"emo-btn",type:"button",title:e[0],on:{click:function(){insertAtCursor($("#compose")," "+e[0]+" ")}}},msnSvg(e)));
      });
    }else{
      KAOMOJIS.forEach(function(k){
        grid.append(h("button",{class:"emo-btn",type:"button",on:{click:function(){insertAtCursor($("#compose")," "+k+" ")}}},k));
      });
    }
  }
  renderEmoGrid();
  $("#emo-tab-msn").addEventListener("click",function(){
    S.emoTab="msn";
    this.classList.remove("ghost");this.setAttribute("aria-pressed","true");
    $("#emo-tab-kao").classList.add("ghost");$("#emo-tab-kao").setAttribute("aria-pressed","false");
    renderEmoGrid();
  });
  $("#emo-tab-kao").addEventListener("click",function(){
    S.emoTab="kao";
    this.classList.remove("ghost");this.setAttribute("aria-pressed","true");
    $("#emo-tab-msn").classList.add("ghost");$("#emo-tab-msn").setAttribute("aria-pressed","false");
    renderEmoGrid();
  });
  $("#c-emo-btn").addEventListener("click",function(){
    var p=$("#c-emo-panel");p.hidden=!p.hidden;this.setAttribute("aria-expanded",p.hidden?"false":"true");
  });
}

function init(){
  buildNav();
  $("#c-photo-ico").replaceWith(ico("image",18));
  $("#r-photo-ico").replaceWith(ico("image",18));
  $("#back-ico").replaceWith(ico("back",18));
  $("#cback-ico").replaceWith(ico("back",18));
  $("#c-mood-ico").replaceWith(ico("smile",18));
  initMood();
  $("#c-file").accept="image/*,video/*";
  $("#c-file").multiple=true;
  attachC=makeMultiAttach($("#c-photo"),$("#c-file"),$("#c-prev"),updateCompose);
  $("#c-colors").append(colorPicker("",function(c){S.composeColor=c;updateCompose()},"c-color"));
  $("#c-img-borders").append(colorPicker("",function(c){S.composeImgBorder=c;updateCompose()},"c-img-border"));
  initGlitterAndEmos();
  $("#c-wordcolors").append(wordColorBar($("#compose")));
  $("#r-wordcolors").append(wordColorBar($("#rtext")));
  attachR=makeAttach($("#r-photo"),$("#r-file"),$("#r-prev"),updateReplyUi);
  attachMentions($("#compose"));
  attachMentions($("#rtext"));
  $("#logo").addEventListener("click",function(){goNav("home")});
  $("#theme-btn").addEventListener("click",openSettings);
  $("#hsearch").addEventListener("submit",function(e){
    e.preventDefault();
    if(!S.session){openAuth("signin");return}
    S.peopleQ=$("#hq").value;$("#psearch").value=S.peopleQ;setView("people");
  });
  $("#c-cancel").addEventListener("click",function(){
    $("#compose").value="";attachC.clear();setMood("");S.composeImgBorder="";updateCompose();
    $("#c-mood-panel").hidden=true;$("#c-mood-btn").setAttribute("aria-expanded","false");
    $("#c-emo-panel").hidden=true;$("#c-emo-btn").setAttribute("aria-expanded","false");
  });
  $("#w-create").addEventListener("click",function(){openAuth(S.session?"create":"signup")});
  $("#w-login").addEventListener("click",function(){openAuth("signin")});
  $("#filter-clear").addEventListener("click",function(){S.filter=null;render()});
  $("#tab-all").addEventListener("click",function(){S.feedTab="all";render()});
  $("#tab-fol").addEventListener("click",function(){S.feedTab="following";render()});
  $("#compose").addEventListener("input",updateCompose);
  $("#compose").addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();doPost()}});
  $("#post-btn").addEventListener("click",doPost);
  $("#rtext").addEventListener("input",updateReplyUi);
  $("#rtext").addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();doReply()}});
  $("#reply-btn").addEventListener("click",doReply);
  $("#rchip-x").addEventListener("click",function(){S.replyTo=null;updateReplyUi()});
  $("#back-btn").addEventListener("click",function(){
    var p=S.postsById&&S.postsById[S.postId];
    if(p&&p.community&&S.communitiesById[p.community]) setView("community",p.community); else setView("home");
  });
  $("#cback-btn").addEventListener("click",function(){setView("communities")});
  $("#csearch").addEventListener("input",function(){S.commQ=this.value;renderCommunities()});
  $("#com-new").addEventListener("click",function(){
    if(!me()){needAccount();return}
    if(S.commMissing){toast("Rode o schema.sql no Supabase para ativar as comunidades.");return}
    openCommunityForm(false);
  });
  $("#psearch").addEventListener("input",function(){S.peopleQ=this.value;renderPeople()});
  $("#tr-edit").addEventListener("click",function(){
    if(!me()){needAccount();return}
    S.editTrends=!S.editTrends;render();if(S.editTrends)$("#tr-tag").focus();
  });
  $("#tr-form").addEventListener("submit",addTrend);
  $("#m-close").addEventListener("click",closeModal);
  $("#modal").addEventListener("click",function(e){if(e.target===$("#modal"))closeModal()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("#modal").hidden)closeModal()});
  render();

  var cfg=window.TWI_CONFIG||{};
  if(!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||/COLE_/.test(cfg.SUPABASE_URL+cfg.SUPABASE_ANON_KEY)){
    S.misconfig=true;S.authReady=true;render();return;
  }
  sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  store=makeSbStore();
  sb.auth.onAuthStateChange(function(ev,session){
    setTimeout(function(){setSession(session);if(ev==="PASSWORD_RECOVERY") openNewPassword()},0);
  });
  sb.auth.getSession().then(function(r){setSession(r.data.session)});
  setInterval(function(){scheduleRender()},60000);
}

init();
})();
