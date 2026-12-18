/* Cockpit · le Village : un village douillet, façon Animal Crossing, où chaque adresse est une maisonnette.
   Dépend de THREE (lib/three.min.js, r128). Expose window.CockpitWorld.create(opts). */
(function(){
'use strict';
if(!window.THREE){window.CockpitWorld=null;return;}
var T=THREE;

var CAT={
  'Restaurant':{c:0xe0533d,e:'🍽️',w:7,d:6,wall:0xfff0cf,roof:0xe0533d,door:0x8f2f2a},
  'Café':{c:0xe8923a,e:'☕',w:5.8,d:5.6,wall:0xfff3dc,roof:0xe8923a,door:0x5b8f7a},
  'Bar':{c:0x2f8f6b,e:'🍸',w:5.6,d:6.2,wall:0xece6d0,roof:0x2f6b57,door:0xc9694a},
  'Boutique':{c:0x9b7fd1,e:'🛍️',w:6.4,d:5.6,wall:0xfdf0f4,roof:0x9b7fd1,door:0xe58fb4},
  'Balade':{c:0x58b85a,e:'🌳',w:8,d:8},
  'Culture':{c:0x4a79b8,e:'🏛️',w:7.4,d:6.4,wall:0xf3f0e6,roof:0x4a79b8,door:0xf0c35a},
  'Écosse':{c:0x1f78c8,e:'🏰',w:6.4,d:6,wall:0xe6e0d0,roof:0x2a4f8a,door:0x1f4f8f},
  'Autre':{c:0x8a98b6,e:'✨',w:5.6,d:5.6,wall:0xf2ead6,roof:0x7a8fa6,door:0xd9b36a}
};
var DOGS={
  miles:{name:'Miles',body:0x3b3c44,belly:0xcfa66c,head:0x302e36,face:0xd8b27a,cheeks:0xd8b27a,bridge:0x26242a,brows:0xe0b878,ear:0x2b2a31,earInner:0x4a4850,paw:0xdcb67e,tail:0x34353d,eyeL:0x1d1a1c,eyeR:0x1d1a1c,scale:.8,curl:false},
  magnum:{name:'Magnum',body:0x7a7f88,belly:0xffffff,saddle:0x3f434b,head:0xffffff,mask:0x3f434b,face:0xffffff,ear:0x3f434b,earInner:0xffffff,paw:0xffffff,tail:0xdfe2e8,eyeL:0x9a5f2c,eyeR:0x62b8f2,scale:.92,curl:true},
  nimbus:{name:'Nimbus',cat:true,white:0xfffaf0,orange:0xe8923a,stripe:0xc2661f,pink:0xf0a6a0,eye:0xb3b84a,scale:.85},
  philae:{name:'Philae',moth:true,scale:.6},
  snow:{name:'Snow',body:0xf3e8d2,belly:0xfffaf0,head:0xfbf4e4,patches:0xb7bcc8,face:0xfffcf4,ear:0xbfb5a5,paw:0xffffff,tail:0xf6ecd8,eyeL:0x62b8f2,eyeR:0x8a5a2b,scale:.88,curl:true}
};
var MODES={
  day:{top:'#4fb0f0',mid:'#9cd8f7',bot:'#eaf8ff',fog:0xdaf0fa,amb:[0xffffff,.38],sun:[0xfff1d0,.55],hemi:[0xcfeaff,0x86c466,.28],win:0,clouds:1,stars:0,lamp:0},
  dusk:{top:'#6d2a78',mid:'#e8567a',bot:'#ffb36b',fog:0xf0a58c,amb:[0xffd6c4,.46],sun:[0xff9d58,.5],hemi:[0xffb99a,0x6a6a7e,.28],win:.9,clouds:.85,stars:.35,lamp:.7},
  night:{top:'#060a24',mid:'#161d52',bot:'#2f3a82',fog:0x161c46,amb:[0x93a4e8,.42],sun:[0xa4b8ff,.4],hemi:[0x6577c8,0x1f2b45,.3],win:1,clouds:.12,stars:1,lamp:1}
};

function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
function mkrng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function disposeTree(o){
  o.traverse(function(n){
    if(n.geometry&&!n.isSprite) n.geometry.dispose();
    if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(function(m){
      if(m.userData&&m.userData.shared)return;
      if(m.map)m.map.dispose();m.dispose();});}
  });
}
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function fit(g,txt,maxW){if(g.measureText(txt).width<=maxW)return txt;while(txt.length>1&&g.measureText(txt+'…').width>maxW)txt=txt.slice(0,-1);return txt+'…';}

/* matériaux partagés */
var matCache={};
function lam(c,em){
  var k=c+'_'+(em||0);
  if(!matCache[k]){var col=new T.Color(c);matCache[k]=new T.MeshLambertMaterial({color:col,emissive:em?col.clone().multiplyScalar(em):0x000000});matCache[k].userData.shared=true;}
  return matCache[k];
}
function bas(c,o){
  var k='b'+c+'_'+(o==null?1:o);
  if(!matCache[k]){matCache[k]=new T.MeshBasicMaterial({color:c,transparent:o!=null&&o<1,opacity:o==null?1:o});matCache[k].userData.shared=true;}
  return matCache[k];
}

/* texture d'herbe */
var grassTex=null;
function grass(){
  if(grassTex)return grassTex;
  var cv=document.createElement('canvas');cv.width=cv.height=128;var g=cv.getContext('2d'),r=mkrng(7),i;
  g.fillStyle='#86cc5d';g.fillRect(0,0,128,128);
  for(i=0;i<46;i++){g.fillStyle=r()<.5?'rgba(160,226,106,.55)':'rgba(96,170,70,.35)';g.beginPath();g.ellipse(r()*128,r()*128,6+r()*10,4+r()*7,r()*3,0,6.283);g.fill();}
  for(i=0;i<26;i++){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(r()*128,r()*128,2,2);}
  grassTex=new T.CanvasTexture(cv);grassTex.wrapS=grassTex.wrapT=T.RepeatWrapping;grassTex.repeat.set(70,70);grassTex.anisotropy=2;
  return grassTex;
}
var snowTex=null;
function snowTexture(){
  if(snowTex)return snowTex;
  var cv=document.createElement('canvas');cv.width=cv.height=128;var g=cv.getContext('2d'),r=mkrng(11),i;
  g.fillStyle='#f4f9ff';g.fillRect(0,0,128,128);
  for(i=0;i<40;i++){g.fillStyle=r()<.5?'rgba(214,230,246,.6)':'rgba(255,255,255,.7)';g.beginPath();g.ellipse(r()*128,r()*128,6+r()*10,4+r()*7,r()*3,0,6.283);g.fill();}
  for(i=0;i<30;i++){g.fillStyle='rgba(180,205,235,.45)';g.fillRect(r()*128,r()*128,2,2);}
  snowTex=new T.CanvasTexture(cv);snowTex.wrapS=snowTex.wrapT=T.RepeatWrapping;snowTex.repeat.set(70,70);snowTex.anisotropy=2;
  return snowTex;
}
function zSprite(){
  var cv=document.createElement('canvas');cv.width=cv.height=96;var g=cv.getContext('2d');
  g.font='700 72px "Chakra Petch",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=10;g.strokeStyle='#4a6fa5';g.strokeText('Z',48,52);g.fillStyle='#ffffff';g.fillText('Z',48,52);
  var t=new T.CanvasTexture(cv);var sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));sp.renderOrder=30;sp.visible=false;return sp;
}
/* étiquettes façon panneaux en bois */
function labelSprite(txt,emoji,color,sub,big){
  var W=big?640:512,H=big?128:96,cv=document.createElement('canvas');cv.width=W;cv.height=H;var g=cv.getContext('2d');
  if(big){g.fillStyle='#c98f55';roundRect(g,3,3,W-6,H-6,22);g.fill();g.lineWidth=7;g.strokeStyle='#8a5a2c';roundRect(g,3,3,W-6,H-6,22);g.stroke();}
  else{g.fillStyle='rgba(255,246,220,.96)';roundRect(g,3,3,W-6,H-6,24);g.fill();g.lineWidth=6;g.strokeStyle=hex(color);roundRect(g,3,3,W-6,H-6,24);g.stroke();}
  g.textBaseline='middle';
  g.font=(big?'56px':'40px')+' system-ui,sans-serif';g.fillStyle='#000';g.fillText(emoji||'',big?26:20,H/2+3);
  var x=big?106:76,right=sub?(big?150:150):26;
  g.font='700 '+(big?'50px':'35px')+' "Chakra Petch",system-ui,sans-serif';g.fillStyle=big?'#fff6dc':'#5a4030';
  g.fillText(fit(g,txt,W-x-right),x,H/2+3);
  if(sub){g.font='700 '+(big?'40px':'30px')+' "IBM Plex Mono",monospace';g.fillStyle='#c4572b';g.textAlign='right';g.fillText(sub,W-24,H/2+3);}
  var t=new T.CanvasTexture(cv);t.minFilter=T.LinearFilter;
  var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));
  s.renderOrder=20;s.scale.set(big?20:9.2,(big?20:9.2)*H/W,1);return s;
}

/* ---- le chien joueur : peluche ronde façon Animal Crossing New Horizons ---- */
function makeDog(sp){
  var g=new T.Group();
  function L(c,e){var col=new T.Color(c);return new T.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(e==null?.34:e)});}
  var BLK=new T.MeshLambertMaterial({color:0x1d1a1c,emissive:0x0d0b0c});
  function sph(r,mat,x,y,z,p,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(r,16,12),mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);(p||g).add(m);return m;}
  var inner=new T.Group();g.add(inner);var eyes=[];
  /* corps boudin tout doux */
  sph(.86,L(sp.body),0,.98,0,inner,1,.9,1.28);
  sph(.62,L(sp.belly),0,.62,.42,inner,1.05,.7,1);
  if(sp.saddle) sph(.7,L(sp.saddle),0,1.4,-.15,inner,1.02,.45,1.2);
  var col=new T.Mesh(new T.TorusGeometry(.8,.075,7,20),new T.MeshLambertMaterial({color:0xff8a2a,emissive:0x7a3a0c}));
  col.position.set(0,1.0,.55);col.scale.y=.92;inner.add(col);
  /* grosse tête ronde posée sur le corps */
  var hd=new T.Group();hd.position.set(0,1.72,1.02);hd.scale.setScalar(.9);inner.add(hd);
  sph(.98,L(sp.head),0,0,0,hd,1.14,1,1);
  if(sp.cap){var cap=new T.Mesh(new T.SphereGeometry(1.0,18,12,0,6.2832,0,sp.capLen||1.05),L(sp.cap));cap.scale.set(1.14,1,1);cap.rotation.x=-.3;hd.add(cap);}
  if(sp.patches){[-1,1].forEach(function(s){sph(.4,L(sp.patches),s*.82,.42,.05,hd,.7,1.1,.9);});}
  /* petit museau clair + truffe */
  if(sp.mask){[-1,1].forEach(function(s){sph(.72,L(sp.mask),s*.5,.5,.02,hd,.7,.8,1.0);});}
  sph(.44,L(sp.face),0,-.3,.8,hd,1.15,.8,.95);
  if(sp.cheeks){[-1,1].forEach(function(s){sph(.32,L(sp.cheeks),s*.56,-.26,.6,hd,.85,.85,.95);});}
  if(sp.bridge) sph(.21,L(sp.bridge),0,-.1,.98,hd,.8,.95,1);
  sph(.13,BLK,0,-.1,1.17,hd,1.35,.85,.9);
  [-1,1].forEach(function(s){
    var eyeC=s<0?sp.eyeL:sp.eyeR,dark=(eyeC<0x333333);
    if(!dark) eyes.push(sph(.14,new T.MeshLambertMaterial({color:eyeC,emissive:new T.Color(eyeC).multiplyScalar(.5)}),s*.44,.12,.88,hd,.95,1.25,.45));
    eyes.push(sph(dark?.105:.075,BLK,s*.44,.12,dark?.9:.95,hd,.85,1.3,.45));
    /* oreilles rondes et douces */
    var ear=sph(.45,L(sp.ear),s*.7,.88,-.08,hd,.5,1,.42);ear.rotation.z=-s*.32;
    if(sp.earInner){var ei=sph(.28,L(sp.earInner,.3),s*.68,.84,.06,hd,.45,.9,.3);ei.rotation.z=-s*.32;}
  });
  if(sp.brows){[-1,1].forEach(function(s){sph(.11,L(sp.brows),s*.44,.4,.84,hd,1,.75,.45);});}
  if(sp.bow){var bc=L(0xff6f93,.4);sph(.11,bc,0,.98,.5,hd);[-1,1].forEach(function(s){var c=sph(.2,bc,s*.2,.98,.5,hd,1,.7,.5);c.rotation.z=s*.4;});}
  /* pattes courtaudes */
  var legs=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(p){
    var lg=new T.Group();lg.position.set(p[0]*.46,.44,p[1]*.66);g.add(lg);
    var cyl=new T.Mesh(new T.CylinderGeometry(.22,.24,.32,10),L(sp.body));cyl.position.y=-.14;lg.add(cyl);
    sph(.27,L(sp.paw),0,-.3,.07,lg,1.02,.68,1.18);legs.push(lg);
  });
  /* queue pompon */
  var tail=new T.Group();tail.position.set(0,1.2,-1.05);inner.add(tail);
  sph(sp.curl?.44:.3,L(sp.tail),0,sp.curl?.3:.08,-.2,tail,.9,.9,1.1);
  tail.rotation.x=sp.curl?-.7:-.3;
  var sh=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.26,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.1;sh.scale.set(1.5,1.9,1);g.add(sh);
  var lamp=new T.PointLight(0xfff0c8,0,14);lamp.position.set(0,3.5,0);g.add(lamp);
  g.scale.setScalar(sp.scale);
  eyes.forEach(function(e){e.userData.sy=e.scale.y;});
  return {group:g,legs:legs,tail:tail,head:hd,inner:inner,lamp:lamp,eyes:eyes};
}

/* ---- habitants du village : silhouettes façon Animal Crossing, habillées selon la saison ---- */
var VPAL=[
  /* Pauline : cheveux blond foncé ondulés mi-longs, demi-queue, gros pull crème, jean, sourire XXL */
  {nm:'Pauline',tc:0xe0709a,skin:0xf6d3b8,hair:0xa87c48,style:'pauline',dress:false,knit:true,bottle:true,walk:'',acc:0xf3ead2,coat:0xe8dcc0,autumn:0xf3ead2,spring:0xf3ead2,summer:0xf3ead2,pants:0x86a6cc,
   say:['Je remène du pop-corn','Burn the patriarchy !!!','Je suis misandre','Fucking men','On va manger des ramen ?'],
   to:{Juliette:['That\u2019s my girl','That\u2019s my racist girl','Je t\u2019aime'],Manon:['Elle est pas trop belle Juliette ?','Tu as écouté cet album ?']}},
  /* Juliette : longs cheveux bruns ondulés, haut noir pailleté, jean */
  {nm:'Juliette',broom:true,tc:0x6a8fd0,skin:0xf2cdb0,hair:0x2b1d1b,style:'juliette',dress:false,walk:'Pauline',acc:0xc9b8d8,coat:0x3a3a4a,autumn:0x2a2a33,spring:0x2a2a33,summer:0x2a2a33,pants:0x7f9fc8,sparkle:true,
   say:['Où est-ce qu\u2019on est ?','Je suis perdue !','Voici le bulletin météo du jour...'],
   to:{Pauline:['Je t\u2019aime','Pauline est la trad wife du couple']}},
  /* Alexis : cheveux courts bruns, barbe, lunettes rondes, blazer de lin beige, chemise en dentelle */
  {nm:'Alexis',tc:0xc4a46a,skin:0xf0cba8,hair:0x5a3b26,style:'alexis',dress:false,blazer:true,walk:'',surprise:{who:'Manon',line:'Kestufou ?!'},acc:0xf4ecd8,coat:0xb89c78,autumn:0xd9c9a8,spring:0xd9c9a8,summer:0xd9c9a8,pants:0xcdbf9f,glasses:true,beard:0x7a4a2a,
   say:[],
   to:{Juliette:['Chacun chez soi ?'],Pauline:['Chacun chez soi ?'],Manon:['Coucou ma femme de Pacs','Coucou ma chérie']}},
  /* Manon : cheveux foncés en deux tresses, t-shirt noir au lotus, collier, bracelets */
  {nm:'Manon',tc:0x7a5ac4,skin:0xe3b48e,hair:0x3a2a26,style:'manon',dress:false,walk:'Alexis',acc:0xf4ecd8,coat:0x2f3a3a,autumn:0x23232a,spring:0x23232a,summer:0x23232a,pants:0x3a3a46,lotus:true,
   say:[],
   to:{Alexis:['Coucou doudou !','Tu as des fesses à croquer','Je peux te manger ?','T\u2019en as pensé quoi de ce film ?','On va à ce concert ? C\u2019est du death métal ambient un peu prog tu sais...'],Pauline:['Tu as écouté cet album ?','Quel verre as-tu volé cette fois-ci ?','On va à ce concert ?']}},
  {skin:0xd9a47e,hair:0xd9663a,style:'pigtails',dress:true,acc:0xfff0c0,coat:0x8a6bc4,autumn:0xc4533c,spring:0xffb08a,summer:0xff7a6a,pants:0x4a4a6a}
];

/* ---- habitants personnalisables : document (base de données) -> palette ---- */
var STYLES=['short','bob','bun','pigtails','ribbon','pauline','juliette','manon','alexis'];
function hx(v,def){var m=/^#?([0-9a-f]{6})$/i.exec(String(v||''));return m?parseInt(m[1],16):def;}
function cleanLines(a,max){return (Array.isArray(a)?a:[]).map(function(x){return String(x||'').trim().slice(0,140);}).filter(Boolean).slice(0,max||12);}
function personFromDoc(d){
  var top=hx(d.top,0x6ab7f0),to={};
  (Array.isArray(d.to)?d.to:[]).slice(0,10).forEach(function(r){var w=String((r&&r.who)||'').trim().toLowerCase(),l=cleanLines(r&&r.lines);if(w&&l.length)to[w]=l;});
  var fx=d.fx||{},sr=d.surprise&&d.surprise.who&&d.surprise.line?{who:String(d.surprise.who).trim().toLowerCase(),line:String(d.surprise.line).trim().slice(0,140)}:null;
  return {nm:String(d.name||'Habitant').trim().slice(0,24)||'Habitant',tc:hx(d.accent,0x3de0ff),skin:hx(d.skin,0xf2cdb0),hair:hx(d.hair,0x5a3b26),
    style:STYLES.indexOf(d.style)>=0?d.style:'bob',dress:!!d.dress,acc:hx(d.accent,0xf4ecd8),coat:hx(d.coat,top),autumn:top,spring:top,summer:top,pants:hx(d.pants,0x5a6a8a),
    glasses:!!d.glasses,beard:d.beard?hx(d.beard,0x7a4a2a):null,say:cleanLines(d.say),toL:to,walk:String(d.walk||'').trim(),surprise:sr,
    lava:!!fx.lava,broom:(fx.broom!=null?!!fx.broom:String(d.name||'').trim().toLowerCase()==='juliette'),bottle:!!fx.bottle,knit:!!fx.knit,blazer:!!fx.blazer,sparkle:!!fx.sparkle,lotus:!!fx.lotus};
}
/* bulles de dialogue */
var bubCache={};
function bubbleTex(name,color,txt){
  var key=name+'|'+txt;if(bubCache[key])return bubCache[key];
  var W=560,cv=document.createElement('canvas');cv.width=W;var g=cv.getContext('2d');
  g.font='700 31px "Chakra Petch",system-ui,sans-serif';
  var words=txt.split(' '),lines=[],cur='';
  words.forEach(function(w){var t2=cur?cur+' '+w:w;if(g.measureText(t2).width>W-64&&cur){lines.push(cur);cur=w;}else cur=t2;});
  if(cur)lines.push(cur);
  var H=70+lines.length*40+26;cv.height=H;g=cv.getContext('2d');
  g.fillStyle='rgba(255,250,236,.97)';roundRect(g,4,4,W-8,H-30,26);g.fill();g.lineWidth=6;g.strokeStyle=hex(color);roundRect(g,4,4,W-8,H-30,26);g.stroke();
  g.fillStyle='rgba(255,250,236,.97)';g.beginPath();g.moveTo(W/2-18,H-27);g.lineTo(W/2,H-4);g.lineTo(W/2+18,H-27);g.closePath();g.fill();
  g.strokeStyle=hex(color);g.lineWidth=6;g.beginPath();g.moveTo(W/2-18,H-27);g.lineTo(W/2,H-4);g.lineTo(W/2+18,H-27);g.stroke();
  g.fillStyle='rgba(255,250,236,1)';g.fillRect(W/2-14,H-34,28,10);
  g.textBaseline='middle';g.font='700 28px "IBM Plex Mono",monospace';g.fillStyle=hex(color);g.fillText(name,30,38);
  g.font='700 31px "Chakra Petch",system-ui,sans-serif';g.fillStyle='#4a3626';
  lines.forEach(function(l,i){g.fillText(l,30,82+i*40);});
  var t=new T.CanvasTexture(cv);t.minFilter=T.LinearFilter;t.userData={w:W,h:H};bubCache[key]=t;return t;
}
function makeVillager(pal,idx,season){
  var g=new T.Group();
  function L(c,e){var col=new T.Color(c);return new T.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(e==null?.3:e)});}
  function sph(r,mat,x,y,z,p,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(r,14,10),mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);(p||g).add(m);return m;}
  var BL=new T.MeshLambertMaterial({color:0x2a1f1c,emissive:0x120c0a}),NM=!!pal.nm;
  var top=pal[season==='winter'?'coat':season]||pal.spring;
  var body=new T.Group();g.add(body);
  /* corps : tout petit, rond */
  sph(season==='winter'?.62:.54,L(top),0,1.02,0,body,1,1.05,.92);
  if(pal.dress||season==='summer'&&idx%2===0){var sk=new T.Mesh(new T.ConeGeometry(.78,.7,14),L(top));sk.position.set(0,.62,0);body.add(sk);}
  else sph(.4,L(pal.pants),0,.6,0,body,1.25,.8,.95);
  if(season==='winter'){sph(.64,L(top,.15),0,.78,0,body,1,.55,.95);}
  /* tête énorme */
  var head=new T.Group();head.position.set(0,2.12,0);body.add(head);
  sph(.86,L(pal.skin),0,0,0,head,1.1,.98,1);
  /* visage : grands yeux ovales, joues roses, petit sourire */
  [-1,1].forEach(function(s){
    sph(.085,BL,s*.32,-.03,.84,head,.85,1.5,.4);
    sph(.17,new T.MeshBasicMaterial({color:0xff9aa8,transparent:true,opacity:.6}),s*.52,-.26,.72,head,1,.75,.35);
  });
  var sm=new T.Mesh(new T.TorusGeometry(.12,.026,6,14,Math.PI),BL);sm.position.set(0,-.2,.84);sm.rotation.z=Math.PI;head.add(sm);
  /* cheveux */
  var hc=L(pal.hair),hr=new T.Mesh(new T.SphereGeometry(.93,16,12,0,6.2832,0,1.55),hc);hr.scale.set(1.1,1,1.02);hr.rotation.x=-.32;head.add(hr);
  sph(.56,hc,0,.5,.62,head,1.35,.5,.5);                       /* frange */
  [-1,1].forEach(function(s){sph(.3,hc,s*.88,-.05,-.05,head,.55,1,.9);});  /* mèches */
  if(pal.style==='bun'){sph(.3,hc,0,1.0,-.1,head);}
  if(pal.style==='pauline'){
    [-1,1].forEach(function(sd){sph(.36,hc,sd*.84,-.62,.0,head,.85,1.2,.9);sph(.3,hc,sd*.74,-.98,.06,head,.9,.9,.9);});
    sph(.5,hc,0,-.3,-.62,head,1.25,1.1,.6);sph(.27,hc,0,1.0,-.15,head,1.1,.9,1);sph(.1,L(0xf3ead2,.4),0,.82,-.05,head);
    sph(.045,L(0xd8c8a0,.6),.0,1.5,.0,body,1,1,.6);
  }
  if(pal.style==='juliette'){
    [-1,1].forEach(function(sd){sph(.38,hc,sd*.8,-.62,-.02,head,.8,1.4,.9);sph(.32,hc,sd*.78,-1.05,.05,head,.9,1,.9);sph(.24,hc,sd*.62,-1.3,.12,head,.9,1,.9);});
    sph(.62,hc,0,-.45,-.6,head,1.3,1.4,.6);
  }
  if(pal.style==='manon'){
    [-1,1].forEach(function(sd){sph(.3,hc,sd*.82,-.5,.12,head,.8,1,.9);
      for(var q=0;q<4;q++)sph(.2-q*.018,hc,sd*(.8-q*.01),-.92-q*.3,.34,head,1,1.15,1);
      sph(.1,L(0xe0506a,.5),sd*.78,-2.0,.36,head);});
    sph(.55,hc,0,-.3,-.55,head,1.25,1,.6);
  }
  if(pal.style==='alexis'){
    [-1,0,1].forEach(function(sd){var c=sph(.24,hc,sd*.36,.88,.14,head,.8,1.1,.8);c.rotation.z=-sd*.35;});
    sph(.3,hc,0,.9,-.2,head,1.5,.8,1);
  }
  if(pal.beard){var bm=L(pal.beard,.2);sph(.5,bm,0,-.58,.52,head,1.28,.78,.62);sph(.4,bm,0,-.8,.42,head,1.1,.7,.7);[-1,1].forEach(function(sd){sph(.24,bm,sd*.62,-.38,.42,head,.7,1.1,.7);});sph(.07,L(0xc87a70,.5),0,-.28,.9,head,1.8,.5,.4);}
  if(pal.glasses){var gm=L(0xc9ccd4,.5);[-1,1].forEach(function(sd){var rg=new T.Mesh(new T.TorusGeometry(.25,.032,6,20),gm);rg.position.set(sd*.32,-.03,.88);head.add(rg);});var bg=new T.Mesh(new T.BoxGeometry(.16,.03,.03),gm);bg.position.set(0,.02,.9);head.add(bg);}
  if(pal.style==='pigtails'){[-1,1].forEach(function(s){sph(.3,hc,s*1.0,-.1,-.15,head);sph(.1,L(0xff6f93,.4),s*.92,.22,-.12,head);});}
  if(pal.style==='ribbon'){var rb=L(0xffffff,.5);sph(.12,rb,.45,.88,.2,head);[-1,1].forEach(function(s){var c=sph(.22,rb,.45+s*.22,.88,.2,head,1,.7,.5);c.rotation.z=s*.4;});}
  if(pal.style==='short'){[-1,1,0].forEach(function(s){var c=sph(.22,hc,s*.35,.9,.05,head,.7,1.3,.7);c.rotation.z=-s*.5;});}
  /* tenues de saison */
  var acc=L(pal.acc),wool=L(top,.2);
  if(NM){
    if(season==='winter'){var scN=new T.Mesh(new T.TorusGeometry(.5,.17,8,18),L(pal.tc,.3));scN.position.set(0,1.62,.05);scN.rotation.x=Math.PI/2;body.add(scN);sph(.13,L(pal.tc,.3),.3,1.38,.45,body,1,1.8,.8);}
    if(pal.knit&&season!=='winter'){for(var rr=0;rr<5;rr++)sph(.5,L(0xf3ead2,.3),0,.74+rr*.22,0,body,1.04-rr*.01,.1,.93);}
    if(pal.blazer){
      sph(.3,L(0xf4ecd8,.35),0,1.18,.4,body,.85,1.5,.35);
      var lc=new T.Mesh(new T.TorusGeometry(.44,.07,6,16),L(0xf4ecd8,.4));lc.position.set(0,1.58,.12);lc.rotation.x=Math.PI/2;body.add(lc);
      sph(.07,L(0xf2d0b8,.5),.28,1.3,.5,body);sph(.035,L(0xb07a8a,.5),.28,1.2,.52,body);
      [.78,.98].forEach(function(yy){sph(.04,L(0x9a8a6a,.4),-.14,yy,.5,body);});
    }
    if(pal.sparkle){var spk=new T.MeshBasicMaterial({color:0xfff3b0});for(var q2=0;q2<16;q2++){var qa=-1.1+q2*.14+(q2%3)*.05,qy=.75+((q2*37)%9)/9*.85;sph(.032,spk,Math.sin(qa)*.5,qy,Math.cos(qa)*.48,body);}}
    if(pal.lotus){
      var lt=L(0xf4ecd8,.5);sph(.12,lt,0,1.06,.5,body,.8,1.5,.22);[-1,1].forEach(function(sd){var pt=sph(.1,lt,sd*.14,1.0,.49,body,.6,1.3,.2);pt.rotation.z=sd*.7;});
      var nk=new T.Mesh(new T.TorusGeometry(.3,.012,6,20),L(0xd8dde6,.6));nk.position.set(0,1.28,.2);nk.rotation.x=Math.PI/2-.45;nk.scale.set(1,1.4,1);body.add(nk);
    }
  }else if(season==='winter'){
    var scarf=new T.Mesh(new T.TorusGeometry(.5,.17,8,18),acc);scarf.position.set(0,1.62,.05);scarf.rotation.x=Math.PI/2;body.add(scarf);
    sph(.13,acc,.3,1.38,.45,body,1,1.8,.8);
    var hat=new T.Mesh(new T.SphereGeometry(.97,16,10,0,6.2832,0,1.25),L(idx%2?0xe8604c:0x4a7fd0));hat.scale.set(1.1,1,1.02);hat.position.y=.02;hat.rotation.x=-.18;head.add(hat);
    var br=new T.Mesh(new T.TorusGeometry(.92,.12,8,22),L(0xffffff,.4));br.position.set(0,.32,.02);br.rotation.x=Math.PI/2-.12;br.scale.set(1.1,1.02,1);head.add(br);
    sph(.22,L(0xffffff,.5),0,1.0,-.12,head);
  }else if(season==='autumn'){
    if(idx%2===0){var sc2=new T.Mesh(new T.TorusGeometry(.46,.1,8,16),acc);sc2.position.set(0,1.6,.05);sc2.rotation.x=Math.PI/2;body.add(sc2);}
    if(idx===1||idx===4){var be=sph(.8,L(idx===1?0x8a4a2a:0xb0443a,.25),-.08,.66,.02,head,1.05,.38,1.05);be.rotation.z=.18;sph(.07,L(0x4a2a1a),-.0,.9,.0,head);}
    sph(.2,L(0xe8a23a,.4),-.35,1.35,.55,body,1,.7,.2);
  }else if(season==='spring'){
    if(idx===0||idx===3||idx===4){
      var fc=[0xff9fb8,0xffffff,0xfff07a,0xb9a2ea];
      for(var k=0;k<9;k++){var a2=k/9*6.2832,fl=sph(.13,L(fc[k%4],.4),Math.cos(a2)*.85,.45,Math.sin(a2)*.85+.02,head);sph(.08,L(0x6ac45a),Math.cos(a2)*.9,.38,Math.sin(a2)*.9+.02,head);}
    }
  }else{ /* été */
    if(idx===1||idx===2){
      var cb=new T.Mesh(new T.CylinderGeometry(1.3,1.3,.07,22),L(0xf2d98a));cb.position.set(0,.62,.05);head.add(cb);
      var cr=new T.Mesh(new T.CylinderGeometry(.62,.7,.42,16),L(0xf2d98a));cr.position.set(0,.84,0);head.add(cr);
      var rbn=new T.Mesh(new T.CylinderGeometry(.71,.71,.12,16),L(idx===1?0xe8604c:0x4a7fd0));rbn.position.set(0,.7,0);head.add(rbn);
    }
    if(idx===4){var gl=L(0x2a2a3a,.2);[-1,1].forEach(function(s){sph(.2,gl,s*.32,.0,.84,head,1.1,.85,.3);});sph(.03,gl,0,0,.86,head,8,1,1);}
    if(idx===3){sph(.18,L(0xff6f93,.4),.55,.72,.35,head);}
  }
  /* bras et mains (manches / moufles selon la saison) */
  var armL=new T.Group(),armR=new T.Group();armL.position.set(-.62,1.5,0);armR.position.set(.62,1.5,0);body.add(armL);body.add(armR);
  var sleeve=(season==='summer')?L(pal.skin):L(top),hand=(season==='winter')?L(pal.acc):L(pal.skin);
  [armL,armR].forEach(function(a){sph(.19,sleeve,0,-.22,0,a,1,1.5,1);sph(.15,hand,0,-.52,0,a);});
  var bottle=null;
  if(pal.lotus){[armL,armR].forEach(function(a){var bk=new T.Mesh(new T.TorusGeometry(.14,.03,6,12),L(0xd8dde6,.6));bk.position.set(0,-.42,0);bk.rotation.x=Math.PI/2;a.add(bk);});}
  if(pal.bottle){
    bottle=new T.Group();bottle.position.set(1.0,.28,.32);bottle.rotation.z=Math.PI-.12;bottle.scale.setScalar(1.25);body.add(bottle);
    var bt=L(0x1d2a22,.2);var bb=new T.Mesh(new T.CylinderGeometry(.13,.13,.55,10),bt);bb.position.y=-.3;bottle.add(bb);
    var bn=new T.Mesh(new T.CylinderGeometry(.05,.11,.3,10),bt);bn.position.y=-.7;bottle.add(bn);
    var bc=new T.Mesh(new T.CylinderGeometry(.065,.065,.14,8),L(0xe0a84a,.5));bc.position.y=-.9;bottle.add(bc);
    var bl=new T.Mesh(new T.CylinderGeometry(.135,.135,.22,10),L(0xf4ecd8,.5));bl.position.y=-.3;bottle.add(bl);
    bottle.visible=false;
  }
  /* chaussures */
  var boots=[];
  var shoe=L(season==='winter'?0x6a4a34:season==='summer'?0xe0b878:0x7a4a2b);
  var footL=sph(.27,shoe,-.3,.15,.08,g,1,.62,1.45),footR=sph(.27,shoe,.3,.15,.08,g,1,.62,1.45);
  if(season==='winter'||season==='autumn'){var lg=new T.CylinderGeometry(.2,.22,.28,8);[-1,1].forEach(function(s){var b=new T.Mesh(lg,shoe);b.position.set(s*.3,.36,0);g.add(b);boots.push(b);});}
  /* Nimbus 2000 : manche acajou poli, trois bagues en laiton, brindilles brun-roux effilées */
  var lift=[],broom=null;
  if(pal.broom){
    broom=new T.Group();g.add(broom);
    var wood=L(0x7d2f22,.3),brass=L(0xd9b95c,.5),twig=L(0x5e2216,.25),twig2=L(0x3f160e,.22);
    var h1=new T.Mesh(new T.CylinderGeometry(.075,.1,1.7,8),wood);h1.rotation.x=Math.PI/2;h1.position.set(0,0,.45);broom.add(h1);
    var h2=new T.Mesh(new T.CylinderGeometry(.055,.075,1.5,8),wood);h2.rotation.x=Math.PI/2-.14;h2.position.set(0,.1,1.75);broom.add(h2);
    sph(.062,wood,0,.17,2.45,broom);
    [-.6,-.46,-.32].forEach(function(z,i){var b=new T.Mesh(new T.CylinderGeometry(.14,.14,.1,12),brass);b.rotation.x=Math.PI/2;b.position.set(0,0,z);broom.add(b);});
    var cord=new T.Mesh(new T.TorusGeometry(.14,.012,5,14),L(0xefe2b0,.4));cord.position.set(0,0,-.72);broom.add(cord);
    /* faisceau de brindilles : bombé puis effilé */
    var prof=[[.001,0],[.16,.0],[.3,-.35],[.4,-.75],[.41,-1.15],[.34,-1.55],[.2,-1.95],[.07,-2.25],[.001,-2.4]].map(function(q){return new T.Vector2(q[0],q[1]);});
    var lg2=new T.LatheGeometry(prof,12);lg2.rotateX(Math.PI/2);   /* axe -> -z */
    var bu=new T.Mesh(lg2,twig);bu.scale.set(1,.9,1);bu.position.z=-.64;broom.add(bu);
    for(var q=0;q<14;q++){var an=q/14*6.283,rr=.33,st=new T.Mesh(new T.CylinderGeometry(.012,.01,1.7,3),(q%2)?twig2:twig);st.rotation.x=Math.PI/2+.08*Math.cos(an);st.rotation.y=0;st.position.set(Math.cos(an)*rr,Math.sin(an)*rr*.9,-1.7);broom.add(st);}
    broom.position.set(0,.7,-.15);broom.rotation.x=-.16;
    lift=[footL,footR];
  }
  var sh=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.22,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.1;sh.scale.set(1,1.1,1);g.add(sh);
  g.scale.setScalar(.95);
  return {g:g,body:body,head:head,armL:armL,armR:armR,footL:footL,footR:footR,bottle:bottle,broom:broom,boots:boots,sh:sh};
}

var snowTex=null;
function snowTexture(){
  if(snowTex)return snowTex;
  var cv=document.createElement('canvas');cv.width=cv.height=128;var g=cv.getContext('2d'),r=mkrng(11),i;
  g.fillStyle='#f4f9ff';g.fillRect(0,0,128,128);
  for(i=0;i<40;i++){g.fillStyle=r()<.5?'rgba(214,230,246,.6)':'rgba(255,255,255,.7)';g.beginPath();g.ellipse(r()*128,r()*128,6+r()*10,4+r()*7,r()*3,0,6.283);g.fill();}
  for(i=0;i<30;i++){g.fillStyle='rgba(180,205,235,.45)';g.fillRect(r()*128,r()*128,2,2);}
  snowTex=new T.CanvasTexture(cv);snowTex.wrapS=snowTex.wrapT=T.RepeatWrapping;snowTex.repeat.set(70,70);snowTex.anisotropy=2;
  return snowTex;
}
function zSprite(){
  var cv=document.createElement('canvas');cv.width=cv.height=96;var g=cv.getContext('2d');
  g.font='700 72px "Chakra Petch",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=10;g.strokeStyle='#4a6fa5';g.strokeText('Z',48,52);g.fillStyle='#ffffff';g.fillText('Z',48,52);
  var t=new T.CanvasTexture(cv);var sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));sp.renderOrder=30;sp.visible=false;return sp;
}
/* étiquettes façon panneaux en bois */
function labelSprite(txt,emoji,color,sub,big){
  var W=big?640:512,H=big?128:96,cv=document.createElement('canvas');cv.width=W;cv.height=H;var g=cv.getContext('2d');
  if(big){g.fillStyle='#c98f55';roundRect(g,3,3,W-6,H-6,22);g.fill();g.lineWidth=7;g.strokeStyle='#8a5a2c';roundRect(g,3,3,W-6,H-6,22);g.stroke();}
  else{g.fillStyle='rgba(255,246,220,.96)';roundRect(g,3,3,W-6,H-6,24);g.fill();g.lineWidth=6;g.strokeStyle=hex(color);roundRect(g,3,3,W-6,H-6,24);g.stroke();}
  g.textBaseline='middle';
  g.font=(big?'56px':'40px')+' system-ui,sans-serif';g.fillStyle='#000';g.fillText(emoji||'',big?26:20,H/2+3);
  var x=big?106:76,right=sub?(big?150:150):26;
  g.font='700 '+(big?'50px':'35px')+' "Chakra Petch",system-ui,sans-serif';g.fillStyle=big?'#fff6dc':'#5a4030';
  g.fillText(fit(g,txt,W-x-right),x,H/2+3);
  if(sub){g.font='700 '+(big?'40px':'30px')+' "IBM Plex Mono",monospace';g.fillStyle='#c4572b';g.textAlign='right';g.fillText(sub,W-24,H/2+3);}
  var t=new T.CanvasTexture(cv);t.minFilter=T.LinearFilter;
  var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));
  s.renderOrder=20;s.scale.set(big?20:9.2,(big?20:9.2)*H/W,1);return s;
}

/* ---- le chien joueur : peluche ronde façon Animal Crossing New Horizons ---- */
/* ---- Nimbus : chat roux et blanc, bien rond, tigré sur le dos ---- */
function makeCat(sp){
  var g=new T.Group();
  function L(c,e){var col=new T.Color(c);return new T.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(e==null?.34:e)});}
  var BLK=new T.MeshLambertMaterial({color:0x1d1a1c,emissive:0x0d0b0c}),W=L(sp.white),O=L(sp.orange),S=L(sp.stripe,.3),PK=L(sp.pink,.4);
  function sph(r,mat,x,y,z,p,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(r,16,12),mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);(p||g).add(m);return m;}
  var inner=new T.Group();g.add(inner);var eyes=[];
  /* corps : gros boudin blanc, selle rousse sur le dos, taches sur les flancs */
  sph(.9,W,0,1.0,0,inner,1.08,.98,1.32);
  sph(.93,O,0,1.2,-.2,inner,1.02,.72,1.12);
  sph(.34,O,-.8,.98,-.45,inner,.6,.95,1.5);          /* grande tache gauche */
  sph(.22,O,.84,.9,-.05,inner,.5,.9,1.2);            /* petite tache droite */
  sph(.2,O,-.55,.78,.5,inner,.7,.8,1);
  /* rayures de tigré : arceaux plus foncés qui enjambent le dos */
  [-.8,-.58,-.36,-.14,.08,.3].forEach(function(z,i){
    var f=Math.sqrt(Math.max(.05,1-Math.pow((z+.2)/1.2,2))),R=.9*f;
    var tr=new T.Mesh(new T.TorusGeometry(R,.05-(i%2)*.012,6,18,1.9-(i%3)*.12),S);
    tr.position.set(0,1.2,z);tr.scale.y=.72/.95;tr.rotation.z=Math.PI/2-.95+(i%2?.08:-.06);inner.add(tr);
  });
  /* poitrine / col blanc */
  sph(.66,W,0,1.18,.8,inner,1.2,.95,.8);
  /* grosse tête ronde */
  var hd=new T.Group();hd.position.set(0,1.68,1.08);hd.scale.setScalar(.92);inner.add(hd);
  sph(.98,O,0,0,0,hd,1.14,.98,1);
  sph(.6,W,0,-.4,.52,hd,1.25,.78,.9);                 /* museau blanc */
  [-1,1].forEach(function(s){sph(.4,W,s*.6,-.44,.38,hd,.9,.8,.9);});   /* joues blanches */
  sph(.2,W,0,.22,.88,hd,.5,1.9,.35);                   /* liseré blanc entre les yeux */
  [-.2,0,.2].forEach(function(x,i){sph(.07,S,x,.7+(i===1?.06:0),.72,hd,.6,2.1,.4);});   /* rayures du front */
  [-1,1].forEach(function(s){sph(.06,S,s*.78,.28,.5,hd,.5,1.9,.5);sph(.06,S,s*.82,.12,.46,hd,.5,1.7,.5);});
  /* nez rose, museau */
  sph(.11,PK,0,-.12,1.02,hd,1.3,.85,.8);
  sph(.05,L(0x3a2a2a,.2),0,-.3,.96,hd,2.4,.5,.5);
  /* yeux vert-jaune */
  [-1,1].forEach(function(s){
    eyes.push(sph(.17,new T.MeshLambertMaterial({color:sp.eye,emissive:new T.Color(sp.eye).multiplyScalar(.5)}),s*.46,.14,.86,hd,.95,1.15,.5));
    eyes.push(sph(.085,BLK,s*.46,.14,.95,hd,.55,1.35,.45));
    /* oreilles pointues, creux rose */
    var ear=new T.Mesh(new T.ConeGeometry(.42,.78,5),O);ear.position.set(s*.62,.92,-.05);ear.rotation.z=-s*.3;ear.rotation.x=-.12;ear.scale.z=.6;hd.add(ear);
    var ei=new T.Mesh(new T.ConeGeometry(.27,.55,5),PK);ei.position.set(s*.6,.86,.06);ei.rotation.z=-s*.3;ei.rotation.x=-.12;ei.scale.z=.4;hd.add(ei);
    /* moustaches */
    for(var w=0;w<3;w++){var wh=new T.Mesh(new T.CylinderGeometry(.012,.012,.8,4),new T.MeshBasicMaterial({color:0xffffff}));wh.rotation.z=Math.PI/2+s*(-.18+w*.18);wh.position.set(s*.9,-.28+w*.06,.78);hd.add(wh);}
  });
  /* pattes courtaudes toutes blanches */
  var legs=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(p){
    var lg=new T.Group();lg.position.set(p[0]*.48,.46,p[1]*.7);g.add(lg);
    var cyl=new T.Mesh(new T.CylinderGeometry(.24,.27,.36,10),W);cyl.position.y=-.14;lg.add(cyl);
    sph(.29,W,0,-.32,.08,lg,1.02,.66,1.2);sph(.07,PK,0,-.4,.3,lg,1.2,.6,.6);legs.push(lg);
  });
  /* queue : longue, rousse, annelée, dressée en S */
  var tail=new T.Group();tail.position.set(0,1.3,-1.18);inner.add(tail);
  [[0,.05,-.2,.25],[0,.25,-.5,.24],[0,.52,-.68,.23],[0,.84,-.72,.22],[0,1.14,-.62,.2],[0,1.4,-.5,.19]].forEach(function(q,i){sph(q[3],i%2?S:O,q[0],q[1],q[2],tail);});
  sph(.17,L(0xf6dcb8),0,1.62,-.42,tail);
  var sh=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.26,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.1;sh.scale.set(1.5,1.9,1);g.add(sh);
  var lamp=new T.PointLight(0xfff0c8,0,14);lamp.position.set(0,3.5,0);g.add(lamp);
  g.scale.setScalar(sp.scale);
  eyes.forEach(function(e){e.userData.sy=e.scale.y;});
  return {group:g,legs:legs,tail:tail,head:hd,inner:inner,lamp:lamp,eyes:eyes};
}
/* ---- Philae : noctuelle brun foncé, taches argentées, qui vole et butine ---- */
function makeMoth(sp){
  var g=new T.Group();
  function M(c,e,two){var col=new T.Color(c);return new T.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(e==null?.3:e),side:two?T.DoubleSide:T.FrontSide});}
  function sph(r,mat,x,y,z,p,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(r,14,10),mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);(p||g).add(m);return m;}
  var BR=M(0x42342a),BRd=M(0x2f251d),FUR=M(0x6e5740,.3),BLK=new T.MeshLambertMaterial({color:0x151110,emissive:0x0a0807});
  var inner=new T.Group();g.add(inner);
  /* corps duveteux */
  sph(.52,BR,0,0,.1,inner,1,.95,1.15);
  sph(.34,FUR,0,.3,.42,inner,1.1,.7,.9);              /* collerette claire */
  sph(.22,FUR,0,.36,.2,inner,.9,.6,1);                /* crête du thorax */
  var abd=new T.Group();abd.position.set(0,-.04,-.5);inner.add(abd);
  sph(.4,M(0x483a2e),0,0,-.28,abd,.92,.85,1.75);
  sph(.22,FUR,0,-.02,-.98,abd,1,.9,1.2);              /* houppe du bout */
  var hd=new T.Group();hd.position.set(0,.03,.78);inner.add(hd);
  sph(.31,BR,0,0,0,hd,1.05,1,1);
  sph(.17,FUR,0,.16,.12,hd,1.4,.8,1);                 /* houppette front */
  [-1,1].forEach(function(s){
    sph(.15,BLK,s*.2,.07,.19,hd,.9,1.1,.75);
    sph(.05,M(0xffffff,1),s*.23,.12,.3,hd);          /* reflet dans l'oeil */
    sph(.09,FUR,s*.12,-.14,.24,hd,.8,1,1.2);          /* palpes */
  });
  /* antennes fines et un peu mobiles */
  var ants=[];
  [-1,1].forEach(function(s){
    var ag=new T.Group();ag.position.set(s*.12,.18,.2);hd.add(ag);
    var c=new T.Mesh(new T.CylinderGeometry(.022,.032,1.1,5),M(0x6a5036,.2));c.position.y=.55;ag.add(c);
    sph(.03,M(0x6a5036,.2),0,1.1,0,ag);
    ag.userData.s=s;ants.push(ag);
  });
  /* trompe qui se déroule pour butiner */
  var prob=new T.Group();prob.position.set(0,-.14,.28);hd.add(prob);
  var pc=new T.Mesh(new T.CylinderGeometry(.018,.026,1,5),M(0x3c2f25,.2));pc.position.y=-.5;prob.add(pc);
  prob.scale.y=.001;
  /* pattes rayées */
  var legs=[];
  [[.28,.12],[.32,.02],[.3,-.12]].forEach(function(q,i){
    [-1,1].forEach(function(s){
      var lg=new T.Group();lg.position.set(s*q[0]*.8,-.38,q[1]+.1);inner.add(lg);
      var a=new T.Mesh(new T.CylinderGeometry(.03,.025,.5,5),M(0x4a392b,.2));a.position.y=-.25;lg.add(a);
      sph(.04,M(0xd8c6a6,.3),0,-.12,0,lg);
      var b=new T.Mesh(new T.CylinderGeometry(.022,.018,.34,5),M(0x4a392b,.2));b.position.set(0,-.5,.08);b.rotation.x=-.5;lg.add(b);
      lg.userData.s=s;lg.userData.i=i;legs.push(lg);
    });
  });
  /* ailes : avant brun-gris avec base cuivrée, taches argentées ; arrière plus sombres */
  function wingShape(pts){var sh=new T.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();var gm=new T.ShapeGeometry(sh,2);gm.rotateX(Math.PI/2);return gm;}
  function flat(geo,mat,y){var m=new T.Mesh(geo,mat);m.position.y=y;return m;}
  function ell(rx,rz){var gm=new T.CircleGeometry(1,12);gm.rotateX(Math.PI/2);gm.scale(rx,1,rz);return gm;}
  var FWg=wingShape([[0,.3],[.55,.42],[1.2,.45],[1.7,.28],[1.84,.1],[1.76,-.08],[1.64,-.12],[1.62,-.3],[1.5,-.38],[1.44,-.52],[1.1,-.6],[.5,-.52],[0,-.36]]);
  var HWg=wingShape([[0,.18],[.8,.25],[1.3,.1],[1.42,-.28],[1.18,-.62],[.62,-.78],[.1,-.42]]);
  var wings=[];
  [-1,1].forEach(function(s){
    var outer=new T.Group();outer.position.set(s*.26,.3,.1);inner.add(outer);
    var wi=new T.Group();wi.scale.x=s;outer.add(wi);
    wi.add(flat(HWg,M(0x33281f,.28,true),-.02));
    var fw=new T.Group();wi.add(fw);
    fw.add(flat(FWg,M(0x4b3b2e,.3,true),0));
    fw.add(flat(wingShape([[0,.3],[.5,.38],[.7,0],[.45,-.3],[0,-.34]]),M(0x7b5c3e,.3,true),.008));          /* base cuivrée */
    fw.add(flat(wingShape([[.8,.4],[1.3,.4],[1.35,.02],[1.0,-.1],[.78,.1]]),M(0x2a2019,.2,true),.014));      /* tache sombre */
    fw.add(flat(wingShape([[1.35,-.02],[1.62,.1],[1.5,-.25],[1.3,-.45],[1.2,-.2]]),M(0x5a4838,.28,true),.014));
    var SIL=M(0xfbf4de,.9,true);
    var s1=flat(ell(.11,.19),SIL,.026);s1.position.set(.78,0,-.04);s1.rotation.y=.3;fw.add(s1);          /* taches argentées */
    var s2=flat(ell(.085,.13),SIL,.026);s2.position.set(.62,0,-.24);s2.rotation.y=-.2;fw.add(s2);
    var s3=flat(ell(.07,.11),SIL,.026);s3.position.set(1.06,0,-.33);fw.add(s3);
    var gm=new T.Mesh(new T.PlaneGeometry(.2,.04),SIL);gm.rotation.x=Math.PI/2;gm.position.set(.92,.03,.14);gm.rotation.y=.5;fw.add(gm);   /* petit gamma */
    wings.push({outer:outer,wi:wi,fw:fw,s:s});
  });
  var sh=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.26,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.1;sh.scale.set(1.3,1.5,1);g.add(sh);
  var lamp=new T.PointLight(0xfff0c8,0,14);lamp.position.set(0,3.5,0);g.add(lamp);
  g.scale.setScalar(sp.scale);
  return {moth:true,group:g,legs:legs,tail:abd,head:hd,inner:inner,lamp:lamp,eyes:[],wings:wings,ants:ants,prob:prob,abd:abd,sh:sh,scl:sp.scale,y:0};
}
function makeDog(sp){
  if(sp.moth)return makeMoth(sp);
  if(sp.cat)return makeCat(sp);
  var g=new T.Group();
  function L(c,e){var col=new T.Color(c);return new T.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(e==null?.34:e)});}
  var BLK=new T.MeshLambertMaterial({color:0x1d1a1c,emissive:0x0d0b0c});
  function sph(r,mat,x,y,z,p,sx,sy,sz){var m=new T.Mesh(new T.SphereGeometry(r,16,12),mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);(p||g).add(m);return m;}
  var inner=new T.Group();g.add(inner);var eyes=[];
  /* corps boudin tout doux */
  sph(.86,L(sp.body),0,.98,0,inner,1,.9,1.28);
  sph(.62,L(sp.belly),0,.62,.42,inner,1.05,.7,1);
  if(sp.saddle) sph(.7,L(sp.saddle),0,1.4,-.15,inner,1.02,.45,1.2);
  var col=new T.Mesh(new T.TorusGeometry(.8,.075,7,20),new T.MeshLambertMaterial({color:0xff8a2a,emissive:0x7a3a0c}));
  col.position.set(0,1.0,.55);col.scale.y=.92;inner.add(col);
  /* grosse tête ronde posée sur le corps */
  var hd=new T.Group();hd.position.set(0,1.72,1.02);hd.scale.setScalar(.9);inner.add(hd);
  sph(.98,L(sp.head),0,0,0,hd,1.14,1,1);
  if(sp.cap){var cap=new T.Mesh(new T.SphereGeometry(1.0,18,12,0,6.2832,0,sp.capLen||1.05),L(sp.cap));cap.scale.set(1.14,1,1);cap.rotation.x=-.3;hd.add(cap);}
  if(sp.patches){[-1,1].forEach(function(s){sph(.4,L(sp.patches),s*.82,.42,.05,hd,.7,1.1,.9);});}
  /* petit museau clair + truffe */
  if(sp.mask){[-1,1].forEach(function(s){sph(.72,L(sp.mask),s*.5,.5,.02,hd,.7,.8,1.0);});}
  sph(.44,L(sp.face),0,-.3,.8,hd,1.15,.8,.95);
  if(sp.cheeks){[-1,1].forEach(function(s){sph(.32,L(sp.cheeks),s*.56,-.26,.6,hd,.85,.85,.95);});}
  if(sp.bridge) sph(.21,L(sp.bridge),0,-.1,.98,hd,.8,.95,1);
  sph(.13,BLK,0,-.1,1.17,hd,1.35,.85,.9);
  [-1,1].forEach(function(s){
    var eyeC=s<0?sp.eyeL:sp.eyeR,dark=(eyeC<0x333333);
    if(!dark) eyes.push(sph(.14,new T.MeshLambertMaterial({color:eyeC,emissive:new T.Color(eyeC).multiplyScalar(.5)}),s*.44,.12,.88,hd,.95,1.25,.45));
    eyes.push(sph(dark?.105:.075,BLK,s*.44,.12,dark?.9:.95,hd,.85,1.3,.45));
    /* oreilles rondes et douces */
    var ear=sph(.45,L(sp.ear),s*.7,.88,-.08,hd,.5,1,.42);ear.rotation.z=-s*.32;
    if(sp.earInner){var ei=sph(.28,L(sp.earInner,.3),s*.68,.84,.06,hd,.45,.9,.3);ei.rotation.z=-s*.32;}
  });
  if(sp.brows){[-1,1].forEach(function(s){sph(.11,L(sp.brows),s*.44,.4,.84,hd,1,.75,.45);});}
  if(sp.bow){var bc=L(0xff6f93,.4);sph(.11,bc,0,.98,.5,hd);[-1,1].forEach(function(s){var c=sph(.2,bc,s*.2,.98,.5,hd,1,.7,.5);c.rotation.z=s*.4;});}
  /* pattes courtaudes */
  var legs=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(p){
    var lg=new T.Group();lg.position.set(p[0]*.46,.44,p[1]*.66);g.add(lg);
    var cyl=new T.Mesh(new T.CylinderGeometry(.22,.24,.32,10),L(sp.body));cyl.position.y=-.14;lg.add(cyl);
    sph(.27,L(sp.paw),0,-.3,.07,lg,1.02,.68,1.18);legs.push(lg);
  });
  /* queue pompon */
  var tail=new T.Group();tail.position.set(0,1.2,-1.05);inner.add(tail);
  sph(sp.curl?.44:.3,L(sp.tail),0,sp.curl?.3:.08,-.2,tail,.9,.9,1.1);
  tail.rotation.x=sp.curl?-.7:-.3;
  var sh=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.26,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.1;sh.scale.set(1.5,1.9,1);g.add(sh);
  var lamp=new T.PointLight(0xfff0c8,0,14);lamp.position.set(0,3.5,0);g.add(lamp);
  g.scale.setScalar(sp.scale);
  eyes.forEach(function(e){e.userData.sy=e.scale.y;});
  return {group:g,legs:legs,tail:tail,head:hd,inner:inner,lamp:lamp,eyes:eyes};
}


/* ---- API ---- */
function create(opts){
  var host=opts.host,renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){return null;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  var cv=renderer.domElement;cv.className='world-cv';cv.setAttribute('aria-hidden','true');
  host.appendChild(cv);

  var scene=new T.Scene();scene.fog=new T.FogExp2(0xdaf0fa,.0035);
  var camera=new T.PerspectiveCamera(46,1,.5,700);
  var amb=new T.AmbientLight(0xffffff,.8);scene.add(amb);
  var sun=new T.DirectionalLight(0xfff1d0,.8);sun.position.set(-40,70,30);scene.add(sun);
  var hemi=new T.HemisphereLight(0xcfeaff,0x86c466,.5);scene.add(hemi);

  var ground=new T.Mesh(new T.PlaneGeometry(1000,1000),new T.MeshLambertMaterial({map:grass()}));
  ground.rotation.x=-Math.PI/2;scene.add(ground);

  /* étoiles + nuages */
  var sp=new Float32Array(600),i;
  for(i=0;i<200;i++){var a=Math.random()*6.283,b=.2+Math.random()*1.1,r=420;sp[i*3]=Math.cos(a)*Math.cos(b)*r;sp[i*3+1]=Math.sin(b)*r*.8+30;sp[i*3+2]=Math.sin(a)*Math.cos(b)*r;}
  var sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));
  var starMat=new T.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false,transparent:true,opacity:0});
  scene.add(new T.Points(sg,starMat));
  var cloudMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,fog:false,depthWrite:false});
  var clouds=new T.Group();scene.add(clouds);
  (function(){var r=mkrng(99);for(var c=0;c<12;c++){var cg=new T.Group();
    for(var k=0;k<4;k++){var s=new T.Mesh(new T.SphereGeometry(6+r()*5,10,8),cloudMat);s.position.set(k*7-10,r()*2,r()*4);s.scale.y=.55;cg.add(s);}
    var ang=r()*6.283,dist=140+r()*120;cg.position.set(Math.cos(ang)*dist,70+r()*30,Math.sin(ang)*dist);clouds.add(cg);}})();

  /* ciel */
  var skyTex=null;
  function paintSky(m){
    var c=document.createElement('canvas');c.width=4;c.height=256;var g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,m.top);gr.addColorStop(.55,m.mid||m.top);gr.addColorStop(1,m.bot);g.fillStyle=gr;g.fillRect(0,0,4,256);
    if(skyTex)skyTex.dispose();skyTex=new T.CanvasTexture(c);scene.background=skyTex;
  }

  /* ===== fleurs réalistes : géométries fusionnées, couleurs par sommet ===== */
  var fMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});fMat.userData.shared=true;
  var FPR=null,_fv=new T.Vector3(),_fn=new T.Matrix3(),_fm=new T.Matrix4(),_fq=new T.Quaternion(),_fe=new T.Euler(),_fp=new T.Vector3(),_fs=new T.Vector3();
  function nonIdx(geo){var g=geo.index?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();return g;}
  function flowerProtos(){
    if(FPR)return FPR;
    var V=function(a,b){return new T.Vector2(a,b);};
    FPR={
      stem:nonIdx(new T.CylinderGeometry(.014,.02,1,4,1,true).translate(0,.5,0)),
      leaf:nonIdx(new T.CircleGeometry(1,5).translate(0,1,0)),
      petal:nonIdx(new T.CircleGeometry(1,4).translate(0,1,0)),
      tulip:nonIdx(new T.LatheGeometry([V(0,0),V(.05,.02),V(.085,.1),V(.075,.19),V(.05,.255),V(.022,.2),V(0,.19)],6)),
      ball:nonIdx(new T.SphereGeometry(1,5,4)),
      tuft:nonIdx(new T.ConeGeometry(1,1,3).translate(0,.5,0))
    };
    return FPR;
  }
  function FAcc(){this.p=[];this.n=[];this.c=[];}
  FAcc.prototype.put=function(pg,px,py,pz,rx,ry,rz,sx,sy,sz,col){
    _fe.set(rx,ry,rz,'YXZ');_fq.setFromEuler(_fe);_fp.set(px,py,pz);_fs.set(sx,sy,sz);_fm.compose(_fp,_fq,_fs);_fn.getNormalMatrix(_fm);
    var pa=pg.attributes.position.array,na=pg.attributes.normal.array,i,cc=new T.Color(col);
    for(i=0;i<pa.length;i+=3){
      _fv.set(pa[i],pa[i+1],pa[i+2]).applyMatrix4(_fm);this.p.push(_fv.x,_fv.y,_fv.z);
      _fv.set(na[i],na[i+1],na[i+2]).applyMatrix3(_fn).normalize();this.n.push(_fv.x,_fv.y,_fv.z);
      this.c.push(cc.r,cc.g,cc.b);
    }
  };
  FAcc.prototype.mesh=function(){
    var g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    return new T.Mesh(g,fMat);
  };
  function shade(c,f){var q=new T.Color(c);q.multiplyScalar(f);return q.getHex();}
  function oneFlower(acc,x,yb,z,cols,k,rnd){
    var P=flowerProtos(),r=rnd(),type=r<.14?'lav':(r<.46?'tulip':(r<.76?'daisy':'poppy'));
    var col=cols[Math.floor(rnd()*cols.length)],h=(type==='lav'?.5:.36+rnd()*.2)*k,lx=(rnd()-.5)*.28,lz=(rnd()-.5)*.28,az=rnd()*6.283;
    var tx=x-h*Math.sin(lz),ty=yb+h*Math.cos(lz)*Math.cos(lx),tz=z+h*Math.cos(lz)*Math.sin(lx);
    var gA=rnd()<.5?0x3f9a45:0x4aa84f,gB=rnd()<.5?0x58b85a:0x358a3e,i;
    acc.put(P.stem,x,yb,z,lx,0,lz,1,h,1,gA);
    var nl=type==='lav'?2:2+(rnd()*2|0);
    for(i=0;i<nl;i++){var la=az+i*6.283/nl+(rnd()-.5)*.7;acc.put(P.leaf,x,yb+h*(.04+rnd()*.22),z,.5+rnd()*.4,la,0,(type==='tulip'?.05:.034)*k,(type==='tulip'?.15:.1)*k,1,gB);}
    if(rnd()<.55){var ta=rnd()*6.283;acc.put(P.tuft,x+Math.cos(ta)*.12*k,yb,z+Math.sin(ta)*.12*k,(rnd()-.5)*.5,0,(rnd()-.5)*.5,.04*k,.2*k,.04*k,gA);}
    if(type==='tulip'){
      acc.put(P.tulip,tx,ty,tz,lx,az,lz,k*.95,k*.95,k*.95,col);
      acc.put(P.tulip,tx,ty+.03*k,tz,lx,az+.52,lz,k*.55,k*.62,k*.55,shade(col,1.18));
    }else if(type==='daisy'){
      var white=(col===0xffffff||col===0xffd45a),pc=white?0xffffff:col,cc=(col===0xffd45a)?0x8a5a2b:0xffc93a,np=9;
      if(col===0xffd45a)pc=0xffd45a;
      for(i=0;i<np;i++)acc.put(P.petal,tx,ty,tz,1.28+(i%2)*.14,az+i*6.283/np,0,.03*k,.1*k,1,i%2?shade(pc,.94):pc);
      acc.put(P.ball,tx,ty+.012*k,tz,0,0,0,.055*k,.035*k,.055*k,cc);
    }else if(type==='poppy'){
      for(i=0;i<5;i++)acc.put(P.petal,tx,ty,tz,.8,az+i*6.283/5,0,.085*k,.09*k,1,i%2?shade(col,.92):col);
      acc.put(P.ball,tx,ty+.015*k,tz,0,0,0,.04*k,.03*k,.04*k,0x3a2c34);
    }else{
      var pu=[0x9b7be0,0xb48cff,0x8a6ad0];
      for(i=0;i<9;i++){var yy=.26+i*.027,ang=i*2.4;acc.put(P.ball,tx+Math.cos(ang)*.028*k*(1-i/12),ty-.2*k+yy*k,tz+Math.sin(ang)*.028*k*(1-i/12),0,0,0,.032*k,.04*k,.032*k,pu[i%3]);}
    }
  }
  var perches=[];
  function flowers(g,x,z,n,rnd,cols){
    var acc=new FAcc(),i;perches.push({g:g,x:x,y:1.0,z:z,k:'f'});
    for(i=0;i<n;i++)oneFlower(acc,x+(rnd()-.5)*2.6,0,z+(rnd()-.5)*1.6,cols,1.7*(.85+rnd()*.35),rnd);
    g.add(acc.mesh());
  }
  function flowerBed(g,x,z,R,rnd,cols,n){
    var bg=new T.Group();bg.position.set(x,0,z);g.add(bg);perches.push({g:bg,x:0,y:1.05,z:0,k:'f'});
    add(bg,new T.CylinderGeometry(R,R,.3,24),lam(0x6e4b30),0,.15,0);
    var rg=add(bg,new T.TorusGeometry(R,.17,6,28),lam(0xcfc7b6),0,.3,0);rg.rotation.x=Math.PI/2;
    add(bg,new T.SphereGeometry(.85,8,6),lam(0x58b85a,.1),0,.5,0).scale.y=.7;
    var acc=new FAcc(),i;
    for(i=0;i<n;i++){var a=rnd()*6.283,d=Math.sqrt(rnd())*(R-.3);oneFlower(acc,Math.cos(a)*d,.28,Math.sin(a)*d,cols,1.5*(.85+rnd()*.35),rnd);}
    bg.add(acc.mesh());
  }

  /* place centrale */
  var plaza=new T.Group();scene.add(plaza);
  function add(g,geo,mat,x,y,z){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;}
  add(plaza,new T.CylinderGeometry(15,15,.14,48),lam(0xe6c88f),0,.07,0);
  add(plaza,new T.RingGeometry(12.4,13.2,64).rotateX(-Math.PI/2),lam(0xcfa96d),0,.16,0);
  add(plaza,new T.RingGeometry(14.2,15,64).rotateX(-Math.PI/2),lam(0xbfa077),0,.16,0);
  /* ===== fontaine à deux vasques, jets et rideaux d'eau ===== */
  var G=9.5,fountain=new T.Group();plaza.add(fountain);
  var stone=new T.MeshLambertMaterial({color:0xd9d3c6,side:T.DoubleSide}),stoneD=new T.MeshLambertMaterial({color:0xbab3a3,side:T.DoubleSide});
  stone.userData.shared=stoneD.userData.shared=true;
  function lathe(pts,mat){return add(fountain,new T.LatheGeometry(pts.map(function(q){return new T.Vector2(q[0],q[1]);}),36),mat,0,0,0);}
  lathe([[0,.05],[3.0,.05],[3.2,.2],[3.2,.86],[3.5,.9],[3.5,1.1],[3.05,1.1],[3.05,.4],[0,.4]],stone);
  lathe([[0,.4],[.9,.4],[.9,.62],[.55,.88],[.45,1.02],[.38,1.5],[.56,1.62],[.56,1.72],[0,1.72]],stone);
  lathe([[0,1.7],[.45,1.72],[.75,1.92],[1.5,2.2],[1.78,2.45],[1.78,2.58],[1.6,2.58],[1.58,2.45],[1.3,2.33],[0,2.28]],stone);
  lathe([[0,2.28],[.3,2.28],[.22,2.5],[.2,3.0],[.34,3.12],[.3,3.22],[0,3.22]],stone);
  lathe([[0,3.2],[.25,3.22],[.4,3.35],[.85,3.55],[1.0,3.75],[1.0,3.86],[.88,3.86],[.85,3.75],[.6,3.65],[0,3.62]],stone);
  var band=add(fountain,new T.TorusGeometry(3.21,.07,6,48),stoneD,0,.55,0);band.rotation.x=Math.PI/2;
  var band2=add(fountain,new T.TorusGeometry(1.2,.05,6,36),stoneD,0,1.97,0);band2.rotation.x=Math.PI/2;
  for(i=0;i<10;i++){var fa=i/10*6.283;add(fountain,new T.SphereGeometry(.2,8,6),stone,Math.cos(fa)*3.32,1.22,Math.sin(fa)*3.32);add(fountain,new T.CylinderGeometry(.14,.18,.16,8),stoneD,Math.cos(fa)*3.32,1.14,Math.sin(fa)*3.32);}
  add(fountain,new T.CylinderGeometry(.06,.1,.3,8),lam(0xa9a395),0,3.75,0);
  var bed=add(fountain,new T.CircleGeometry(3.0,40).rotateX(-Math.PI/2),lam(0x8db8c8),0,.42,0);
  for(i=0;i<46;i++){var pr=mkrng(31+i),pa=pr()*6.283,pd=Math.sqrt(pr())*2.8;add(fountain,new T.SphereGeometry(.09+pr()*.1,5,4),lam([0xd8d0c0,0xb8b2a6,0xa39d92][i%3]),Math.cos(pa)*pd,.44,Math.sin(pa)*pd).scale.y=.55;}
  var wcv=null;
  function waterTex(rep){
    if(!wcv){wcv=document.createElement('canvas');wcv.width=wcv.height=256;var g=wcv.getContext('2d'),r=mkrng(5),k;
      g.fillStyle='#62bdea';g.fillRect(0,0,256,256);
      for(k=0;k<26;k++){g.strokeStyle=r()<.5?'rgba(190,236,255,.55)':'rgba(255,255,255,.4)';g.lineWidth=1.5+r()*2;g.beginPath();var x0=r()*256,y0=r()*256;g.moveTo(x0,y0);g.bezierCurveTo(x0+30,y0-20+r()*40,x0+60,y0+20-r()*40,x0+90+r()*30,y0+r()*20-10);g.stroke();}
      for(k=0;k<30;k++){g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(r()*256,r()*256,1+r()*2,0,6.283);g.fill();}
    }
    var tx=new T.CanvasTexture(wcv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(rep,rep);return tx;
  }
  function waterDisc(r,y,rep,op){var m=new T.MeshLambertMaterial({color:0xffffff,map:waterTex(rep),emissive:0x0d3a55,transparent:true,opacity:op});var d=add(fountain,new T.CircleGeometry(r,40).rotateX(-Math.PI/2),m,0,y,0);return m;}
  var wM=[waterDisc(3.04,.86,3,.86),waterDisc(1.56,2.42,1.6,.88),waterDisc(.8,3.73,1,.9)];
  function curtainTex(N){
    var c=document.createElement('canvas');c.width=128;c.height=256;var g=c.getContext('2d'),r=mkrng(N*7),i,y;
    for(i=0;i<N;i++){var cx=(i+.5)/N*128,w=3+r()*2.5;y=0;
      while(y<256){var len=18+r()*40,al=.45+r()*.5;g.fillStyle='rgba(225,246,255,'+al.toFixed(2)+')';g.fillRect(cx-w/2,y,w,len);g.fillStyle='rgba(255,255,255,'+(al*.6).toFixed(2)+')';g.fillRect(cx-w/4,y,w/2,len);y+=len+4+r()*14;}}
    var tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;return tx;
  }
  function curtain(rt,rb,h,y,N,op){
    var tx=curtainTex(N),m=new T.MeshLambertMaterial({color:0xdaf2ff,map:tx,emissive:0x23506b,transparent:true,opacity:op,side:T.DoubleSide,depthWrite:false});
    add(fountain,new T.CylinderGeometry(rt,rb,h,40,1,true),m,0,y,0);return tx;
  }
  var cT1=curtain(1.02,1.34,1.4,3.12,9,.85),cT2=curtain(1.8,2.15,1.7,1.71,16,.85);
  var jetM=new T.MeshLambertMaterial({color:0xdaf2ff,emissive:0x23506b,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false});
  var jet=add(fountain,new T.CylinderGeometry(.04,.1,1,8,1,true),jetM,0,4.4,0);
  var foam=add(fountain,new T.RingGeometry(1.85,2.3,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.4,depthWrite:false}),0,.87,0);
  var rip=[];
  [[.5,2.9,.87,3.4,0],[.5,2.9,.87,3.4,.5],[1.9,2.7,.875,1.7,.25],[.2,1.45,2.43,2.4,0],[.2,1.45,2.43,2.4,.5],[.08,.7,3.74,1.4,0],[.08,.7,3.74,1.4,.5]].forEach(function(q){
    var m=new T.Mesh(new T.RingGeometry(.93,1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));
    m.position.y=q[2];fountain.add(m);rip.push({m:m,r0:q[0],r1:q[1],per:q[3],ph:q[4]});
  });
  var DN=130,dPos=new Float32Array(DN*3),dPar=[],dGeo=new T.BufferGeometry();
  (function(){var r=mkrng(99),n,ty,a,o;for(n=0;n<DN;n++){ty=n<54?0:(n<100?1:2);a=r()*6.283;
    if(ty===0)o={a:a,r0:.03,y0:3.78,v0:4.2+r()*1.5,vh:r()*.5};
    else if(ty===1)o={a:a,r0:2.05+r()*.25,y0:.9,v0:1.5+r()*1.7,vh:(r()-.5)*.9};
    else o={a:a,r0:1.1+r()*.2,y0:2.46,v0:1.1+r()*1.3,vh:(r()-.5)*.8};
    o.T=2*o.v0/G;o.ph=r();dPar.push(o);}})();
  dGeo.setAttribute('position',new T.BufferAttribute(dPos,3));
  var dPts=new T.Points(dGeo,new T.PointsMaterial({color:0xeaf8ff,size:3.4,sizeAttenuation:false,transparent:true,opacity:.92,depthWrite:false}));dPts.frustumCulled=false;fountain.add(dPts);
  var fSnow=new T.Group();fountain.add(fSnow);fSnow.visible=false;
  [[3.05,3.5,1.115],[1.6,1.78,2.595],[.86,1.0,3.865]].forEach(function(q){add(fSnow,new T.RingGeometry(q[0],q[1],40).rotateX(-Math.PI/2),lam(0xffffff,.5),0,q[2],0);});
  for(i=0;i<10;i++){var sa=i/10*6.283;add(fSnow,new T.SphereGeometry(.2,8,4,0,6.2832,0,1.2),lam(0xffffff,.5),Math.cos(sa)*3.32,1.26,Math.sin(sa)*3.32);}
  function fountainTick(t){
    var n,o,tt,rr;
    for(n=0;n<DN;n++){o=dPar[n];tt=(t+o.ph*o.T)%o.T;rr=o.r0+o.vh*tt;dPos[n*3]=Math.cos(o.a)*rr;dPos[n*3+2]=Math.sin(o.a)*rr;dPos[n*3+1]=o.y0+o.v0*tt-.5*G*tt*tt;}
    dGeo.attributes.position.needsUpdate=true;
    cT1.offset.y=-(t*1.1)%1;cT2.offset.y=-(t*.9)%1;
    wM[0].map.offset.set((t*.012)%1,(t*.02)%1);wM[1].map.offset.set((-t*.02)%1,(t*.015)%1);wM[2].map.offset.set((t*.03)%1,(-t*.02)%1);
    var jh=1.25+Math.sin(t*3)*.12;jet.scale.y=jh;jet.position.y=3.76+jh/2;
    foam.material.opacity=.32+Math.sin(t*2.3)*.1;
    rip.forEach(function(q){var p=((t/q.per)+q.ph)%1,s=q.r0+(q.r1-q.r0)*p;q.m.scale.set(s,1,s);q.m.material.opacity=.55*(1-p)*(p<.1?p/.1:1);});
  }
  /* parterres autour de la fontaine */
  (function(){var br=mkrng(77),bc=[[0xff8fb4,0xffffff],[0xffd45a,0xff9a3c],[0xff5a5a,0xffffff],[0xb48cff,0xffffff],[0xff8fb4,0xffd45a],[0xffffff,0xffd45a]],b;
    for(b=0;b<6;b++){var ba=b/6*6.283;flowerBed(plaza,Math.cos(ba)*6.6,Math.sin(ba)*6.6,1.55,br,bc[b],26);}})();
  var ps=labelSprite(opts.title||'Cockpit · ton village','🏡',0xc4572b,'',false);ps.position.set(0,7.2,0);ps.scale.multiplyScalar(1.1);plaza.add(ps);

  var RR=26,RW=5,roadDirs=[];
  var river=new T.Mesh(new T.RingGeometry(RR-RW/2,RR+RW/2,80),new T.MeshLambertMaterial({color:0x5ab8f0,emissive:0x1a5f8e,transparent:true,opacity:.95}));
  river.rotation.x=-Math.PI/2;river.position.y=.08;scene.add(river);
  var riverGlint=new T.Mesh(new T.RingGeometry(RR-.9,RR+.9,80),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}));
  riverGlint.rotation.x=-Math.PI/2;riverGlint.position.y=.1;scene.add(riverGlint);
  [-1,1].forEach(function(s){var bank=new T.Mesh(new T.RingGeometry(RR+s*RW/2-.35,RR+s*RW/2+.35,80),lam(0xb98c5a));bank.rotation.x=-Math.PI/2;bank.position.y=.09;scene.add(bank);});
  function riverBlocked(x,z,m){
    var r=Math.hypot(x,z);
    if(Math.abs(r-RR)<RW/2+m){
      for(var k=0;k<roadDirs.length;k++){var d=roadDirs[k];if(x*d[0]+z*d[1]>0&&Math.abs(x*d[1]-z*d[0])<2.9)return false;}
      return true;
    }
    return false;
  }

  var city=new T.Group();scene.add(city);
  var colliders=[],buildings=[],pickables=[],anims=[],signs=[],winMats=[],haloMats=[],bound=90,minimapInfo=[];

  /* ----- météo (neige l'hiver) ----- */
  var wxSel=opts.weather||'auto',seasonSel=opts.season||'auto';
  function seasonName(){
    if(seasonSel!=='auto')return seasonSel;
    var mo=(typeof opts.month==='number')?opts.month:new Date().getMonth();
    return(mo===11||mo<=1)?'winter':mo<=4?'spring':mo<=7?'summer':'autumn';
  }
  function snowOn(){if(wxSel==='snow')return true;if(wxSel==='clear')return false;return seasonName()==='winter';}
  var SEAS={spring:{leaf:[0x86d46e,0x93dc7a,0x78cc64],blossom:true,tint:0xffffff,lawn:0xa8e27c,bush:0x58b858},summer:{leaf:[0x3f9f45,0x48ab4b,0x3a9540],tint:0xeaffc4,lawn:0x8fd45a,bush:0x3f9a45},autumn:{leaf:[0xe0883a,0xd9622f,0xe8b43c,0xc94a2c],tint:0xffe6ae,lawn:0xd8c46c,bush:0x9a8a3a},winter:{leaf:[0x3f8f4f,0x479a57,0x3a8549],tint:0xffffff,lawn:0xa6d878,bush:0x3f8a4a}};
  var SS=SEAS.winter;
  var SN=false;

  /* ----- décors ----- */
  function blob(g,x,z,rx,rz){var m=add(g,new T.CircleGeometry(1,18),bas(0x1b3a14,.2),x,.12,z);m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);return m;}
  function tree(g,x,z,s,fruit,rnd,coll){
    var t=new T.Group();t.position.set(x,0,z);t.scale.setScalar(s);g.add(t);
    add(t,new T.CylinderGeometry(.3,.45,1.6,7),lam(0x8a5a33),0,.8,0);
    var lf=SS.leaf,gc=lf[Math.floor(rnd()*lf.length)];
    add(t,new T.SphereGeometry(1.7,10,8),lam(gc,.1),0,2.9,0);
    add(t,new T.SphereGeometry(1.2,9,7),lam(gc,.1),.6,3.9,.2);
    if(SS.blossom){for(var bk=0;bk<9;bk++){var ba=rnd()*6.283,by2=2.2+rnd()*1.9;add(t,new T.SphereGeometry(.22,6,5),lam(rnd()<.5?0xffc2d4:0xffffff,.4),Math.cos(ba)*1.6*(1-(by2-2.9)*.08),by2,Math.sin(ba)*1.6*(1-(by2-2.9)*.08));}}
    else if(fruit&&SS===SEAS.summer){var fc=[0xff4a3d,0xffa24a,0xff8fa0][Math.floor(rnd()*3)];for(var k=0;k<6;k++){var fa=rnd()*6.283,fy=2.3+rnd()*1.6;add(t,new T.SphereGeometry(.2,6,5),lam(fc,.35),Math.cos(fa)*1.55*(1-(fy-2.9)*.08),fy,Math.sin(fa)*1.55*(1-(fy-2.9)*.08));}}
    if(SN){add(t,new T.SphereGeometry(1.78,10,6,0,6.2832,0,.95),lam(0xffffff,.5),0,2.9,0);add(t,new T.SphereGeometry(1.24,9,6,0,6.2832,0,.95),lam(0xffffff,.5),.6,3.9,.2);}
    blob(g,x+.3,z+.3,1.8*s,1.5*s);
    if(coll)colliders.push({minx:x-.6*s,maxx:x+.6*s,minz:z-.6*s,maxz:z+.6*s});
    return t;
  }
  function bush(g,x,z,s,col){perches.push({g:g,x:x,y:1.4*s,z:z,k:'b'});add(g,new T.SphereGeometry(.9*s,9,7),lam(col||SS.bush,.1),x,.7*s,z).scale.y=.85;}
  function bulbMat(){return bas(0xfff0b8);}
  function lampPost(g,x,z){
    add(g,new T.CylinderGeometry(.1,.14,4,6),lam(0x2f3a3a),x,2,z);
    add(g,new T.BoxGeometry(.55,.7,.55),lam(0x2f3a3a),x,4.3,z);
    add(g,new T.SphereGeometry(.26,8,6),bulbMat(),x,4.3,z);
    var hm=new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:0,fog:false,depthWrite:false,blending:T.AdditiveBlending});
    add(g,new T.SphereGeometry(.95,10,8),hm,x,4.3,z);haloMats.push(hm);
  }
  function fenceLine(g,x1,z1,x2,z2){
    var L=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.round(L/2.4)),ang=Math.atan2(x2-x1,z2-z1);
    for(var k=0;k<=n;k++){var px=x1+(x2-x1)*k/n,pz=z1+(z2-z1)*k/n;add(g,new T.BoxGeometry(.32,1.1,.32),lam(0xb9824a),px,.55,pz);}
    for(var r=0;r<2;r++){var rl=add(g,new T.BoxGeometry(.16,.18,L),lam(0xc99562),(x1+x2)/2,.4+r*.42,(z1+z2)/2);rl.rotation.y=ang;}
  }
  function windowAt(g,x,y,z,w,h){
    add(g,new T.BoxGeometry(w+.3,h+.3,.1),lam(0xfff8ea),x,y,z-.02);
    var m=new T.MeshLambertMaterial({color:0xcfe9f5,emissive:0xffc861,emissiveIntensity:0});winMats.push(m);
    add(g,new T.BoxGeometry(w,h,.12),m,x,y,z);
    add(g,new T.BoxGeometry(.08,h,.13),lam(0xfff8ea),x,y,z+.01);
    add(g,new T.BoxGeometry(w,.08,.13),lam(0xfff8ea),x,y,z+.01);
  }


  /* ----- Écosse : drapeau de saint André (croix blanche sur fond bleu) ----- */
  var scotTexC=null;
  function scotTex(){
    if(scotTexC)return scotTexC;
    var cv=document.createElement('canvas');cv.width=300;cv.height=200;var g2=cv.getContext('2d');
    g2.fillStyle='#1a6fc0';g2.fillRect(0,0,300,200);
    g2.strokeStyle='#f6f4ee';g2.lineWidth=34;g2.lineCap='butt';
    g2.beginPath();g2.moveTo(-10,-8);g2.lineTo(310,208);g2.moveTo(310,-8);g2.lineTo(-10,208);g2.stroke();
    scotTexC=new T.CanvasTexture(cv);scotTexC.anisotropy=4;return scotTexC;
  }
  function scotFlag(g,x,z,faceAng,H){
    var gr=new T.Group();gr.position.set(x,0,z);gr.rotation.y=faceAng;g.add(gr);
    add(gr,new T.CylinderGeometry(.5,.62,.5,10),lam(0xb9b2a0),0,.25,0);
    add(gr,new T.CylinderGeometry(.11,.15,H,8),lam(0xe8e6e0),0,H/2,0);
    add(gr,new T.SphereGeometry(.26,10,8),lam(0xe8c34a,.4),0,H+.18,0);
    var FW=6,FH=4,geo=new T.PlaneGeometry(FW,FH,30,18);geo.translate(FW/2+.14,0,0);
    var base=geo.attributes.position.array.slice();
    var fm=new T.Mesh(geo,new T.MeshLambertMaterial({map:scotTex(),side:T.DoubleSide,emissive:0x0a2a4a,emissiveIntensity:.25}));
    fm.position.set(0,H-FH/2-.1,0);gr.add(fm);
    anims.push({t:'flag',m:fm,base:base,FW:FW,ph:Math.random()*6});
    colliders.push({minx:x-.8,maxx:x+.8,minz:z-.8,maxz:z+.8});
    return gr;
  }

  /* ----- construction d'une maisonnette ----- */
  function build(it,cx,cz,rnd,vix){
    var cat=CAT[it.category]||CAT.Autre,col=cat.c,w=cat.w,d=cat.d,todo=it.status==='todo',sc=it.score;
    var g=new T.Group();g.position.set(cx,0,cz);city.add(g);
    var h=todo?0:(it.category==='Balade'?0:2.8+(sc!=null?sc:3)*.28),roofH=2.1;
    var b={id:it.id,item:it,group:g,cx:cx,cz:cz,w:w,d:d,h:h,col:col,door:new T.Vector3(cx,0,cz+d/2+2.6),ring:null,label:null,star:null};
    function pick(m){m.userData.b=b;pickables.push(m);}
    var top;
    if(it.category==='Balade'&&!todo){
      var disc=add(g,new T.CylinderGeometry(w/2,w/2,.16,28),lam(0x9bdc6a),0,.08,0);pick(disc);
      var pond=add(g,new T.CylinderGeometry(1.9,1.9,.18,20),new T.MeshLambertMaterial({color:0x6cc3f2,emissive:0x1b5a82}),1.2,.12,1.0);pick(pond);
      for(var k=0;k<6;k++){var ta=k/6*6.283+.5,tr=w*.34;pick(tree(g,Math.cos(ta)*tr,Math.sin(ta)*tr,.8+rnd()*.3,rnd()<.4,rnd,false).children[0]);}
      add(g,new T.BoxGeometry(1.8,.2,.6),lam(0xb9824a),-1.6,.7,-1.2);add(g,new T.BoxGeometry(1.8,.55,.15),lam(0xb9824a),-1.6,1.0,-1.5);
      flowers(g,-.6,2.2,10,rnd,[0xff8fb4,0xffd45a,0xffffff]);
      colliders.push({minx:cx-.8,maxx:cx+.8,minz:cz-.8,maxz:cz+.8});
      b.h=h=0;top=6.5;
    }else if(todo){
      /* chantier : terrain, piquets et petite tente */
      var dirt=add(g,new T.BoxGeometry(w,.14,d),lam(0xd9b27c),0,.07,0);pick(dirt);
      var tent=new T.ConeGeometry(1.9,2.4,4);tent.rotateY(Math.PI/4);
      var tm=add(g,tent,lam(col,.12),0,1.35,-.4);tm.scale.set(1.1,1,1);pick(tm);
      add(g,new T.BoxGeometry(.9,1.2,.08),lam(0x6b4a2b),0,.7,.7);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){add(g,new T.CylinderGeometry(.09,.09,1.1,5),lam(0xb9824a),s[0]*(w/2-.4),.55,s[1]*(d/2-.4));});
      flowers(g,0,d/2-.9,5,rnd,[0xffffff,0xffd45a]);
      top=4.4;
    }else{
      /* ----- variantes : forme, murs, toit, porte, jardin (selon le rang dans la catégorie) ----- */
      var shape=['pyr','gable','dome','gableX'][((vix||0)+Math.floor(rnd()*2))%4];
      var round=shape==='dome';
      roofH=shape==='dome'?2.7:(shape==='pyr'?2.1:2.4);
      var WALLS=[cat.wall,0xf6dfc8,0xe6f0dc,0xf4e4ee,0xdde9f5,0xf7efc8,0xeadcc8];
      var ROOFS=[cat.roof,0xd9742e,0x4d7f5b,0x4a6fa5,0x8a5a3c,0xb54a3a,0x7b5f8e,0xc9a24a];
      var DOORS=[cat.door,0xe0b23a,0x4f8a6a,0xb8473a,0x4a79b8,0xfff8ea,0x3f8f8f];
      var wstyle=round?['plain','stone'][Math.floor(rnd()*2)]:['plain','stone','timber','logs'][Math.floor(rnd()*4)];
      var wcol=rnd()<.35?cat.wall:WALLS[Math.floor(rnd()*WALLS.length)];
      if(wstyle==='logs')wcol=0xc98a4b;
      var rcol=rnd()<.45?cat.roof:ROOFS[Math.floor(rnd()*ROOFS.length)];
      var dcol=rnd()<.4?cat.door:DOORS[Math.floor(rnd()*DOORS.length)];
      var arched=rnd()<.6;
      var wall;
      if(round){
        wall=add(g,new T.CylinderGeometry(.5,.5,h,24),lam(wcol),0,h/2,0);wall.scale.set(w,1,d);
        var bs=add(g,new T.CylinderGeometry(.5,.5,.5,24),lam(0xd8c9ad),0,.25,0);bs.scale.set(w+.15,1,d+.15);
      }else{
        wall=add(g,new T.BoxGeometry(w,h,d),lam(wcol),0,h/2,0);
        add(g,new T.BoxGeometry(w+.15,.5,d+.15),lam(0xd8c9ad),0,.25,0);
      }
      pick(wall);
      if(wstyle==='stone'){
        if(round){var sb=add(g,new T.CylinderGeometry(.5,.5,h*.38,24),lam(0xcbbd9f),0,h*.19,0);sb.scale.set(w+.06,1,d+.06);}
        else add(g,new T.BoxGeometry(w+.1,h*.38,d+.1),lam(0xcbbd9f),0,h*.19,0);
      }else if(wstyle==='timber'){
        var tm2=lam(0x5e4128);
        for(var tk=0;tk<=4;tk++){var tx=-w/2+tk*(w/4);add(g,new T.BoxGeometry(.16,h,.1),tm2,tx,h/2,d/2+.04);add(g,new T.BoxGeometry(.16,h,.1),tm2,tx,h/2,-d/2-.04);}
        add(g,new T.BoxGeometry(w,.16,.1),tm2,0,h*.62,d/2+.04);add(g,new T.BoxGeometry(w,.16,.1),tm2,0,h-.1,d/2+.04);
        [-1,1].forEach(function(sd){add(g,new T.BoxGeometry(.1,.16,d),tm2,sd*(w/2+.04),h*.62,0);});
      }else if(wstyle==='logs'){
        var lm=lam(0x8a5a2c);
        for(var lk=1;lk<Math.floor(h/.5);lk++){add(g,new T.BoxGeometry(w+.05,.08,d+.05),lm,0,lk*.5,0);}
      }
      var roof;
      if(shape==='pyr'){
        var rg=new T.ConeGeometry(.7071,roofH,4);rg.rotateY(Math.PI/4);
        roof=add(g,rg,lam(rcol,.08),0,h+roofH/2,0);roof.scale.set(w+1.4,1,d+1.4);
      }else if(shape==='dome'){
        var tiers=4;roof=null;
        for(var tr2=0;tr2<tiers;tr2++){
          var u=tr2/tiers,rr2=1-u*.85,tgm=new T.CylinderGeometry(.5*rr2*.92,.5*(1-(tr2-0)/tiers*.85+.12),roofH/tiers+.05,24);
          var tmesh=add(g,tgm,lam(rcol,.1+u*.06),0,h+roofH/tiers*(tr2+.5),0);tmesh.scale.set(w+1.1,1,d+1.1);if(!roof)roof=tmesh;pick(tmesh);
        }
        var cap=add(g,new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2),lam(rcol,.18),0,h+roofH-.02,0);cap.scale.set((w+1.1)*.2,.6,(d+1.1)*.2);
      }else{
        var shp=new T.Shape();shp.moveTo(-.5,0);shp.lineTo(.5,0);shp.lineTo(0,1);shp.lineTo(-.5,0);
        var pg=new T.ExtrudeGeometry(shp,{depth:1,bevelEnabled:false});pg.translate(0,0,-.5);
        if(shape==='gableX')pg.rotateY(Math.PI/2);
        roof=add(g,pg,lam(rcol,.08),0,h,0);roof.scale.set(w+1.4,roofH,d+1.4);
        /* pignons colorés (mur) pour éviter un triangle plein de couleur de toit */
      }
      if(roof)pick(roof);
      if(SN){
        if(shape==='pyr'){var sg0=new T.ConeGeometry(.7071,roofH*.62,4);sg0.rotateY(Math.PI/4);var sr=add(g,sg0,lam(0xffffff,.55),0,h+roofH-roofH*.31+.03,0);sr.scale.set((w+1.4)*.64+.2,1,(d+1.4)*.64+.2);}
        else if(shape==='dome'){var sd2=add(g,new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2),lam(0xffffff,.55),0,h+roofH*.55,0);sd2.scale.set((w+1.1)*.7,roofH*.9,(d+1.1)*.7);}
        else{var spg=pg.clone();var sr2=add(g,spg,lam(0xffffff,.55),0,h+roofH*.36,0);sr2.scale.set((w+1.4)*.66+.2,roofH*.64,(d+1.4)*.66+.2);}
      }
      add(g,new T.BoxGeometry(.9,1.8,.9),lam(0xc8b79b),w*.22,h+roofH*.62,-d*.2);
      /* porte */
      add(g,new T.BoxGeometry(1.3,2.1,.16),lam(dcol),0,1.05,d/2+.03);
      if(arched)add(g,new T.CylinderGeometry(.65,.65,.16,12),lam(dcol),0,2.1,d/2+.03).rotation.x=Math.PI/2;
      else{add(g,new T.BoxGeometry(1.5,.14,.2),lam(0xfff8ea),0,2.17,d/2+.06);add(g,new T.BoxGeometry(.06,2.0,.18),lam(0xfff8ea),0,1.05,d/2+.12);}
      add(g,new T.SphereGeometry(.09,6,5),lam(0xf0c35a,.5),.4,1.05,d/2+.16);
      var wreath=add(g,new T.TorusGeometry(.32,.09,6,12),lam(rnd()<.5?0xff8fb4:0x7ac26a,.15),0,arched?2.25:2.5,d/2+.14);
      function winZ(x){return round?(d/2)*Math.sqrt(Math.max(.05,1-Math.pow(x/(w/2),2)))+.02:d/2;}
      windowAt(g,-w*.3,h*.55,winZ(-w*.3)+.06,1.0,1.1);windowAt(g,w*.3,h*.55,winZ(w*.3)+.06,1.0,1.1);
      /* pas japonais devant la porte */
      add(g,new T.BoxGeometry(1.7,.1,2.6),lam(0xe0cfa8),0,.07,d/2+1.4);
      /* décors */
      var nf=Math.round(5+(sc!=null?sc:3)*1.6),FC=[[0xff5a5a,0xffd45a,0xffffff,0xff8fb4],[0xff8a3c,0xffd45a,0xffffff],[0xb48cff,0xffffff,0xff8fb4],[0xffffff,0xffe38a]][Math.floor(rnd()*4)];
      var gset=((vix||0)*3+Math.floor(rnd()*3))%4;
      function hedge(x1,x2,z){
        var L=Math.abs(x2-x1),cxh=(x1+x2)/2;
        add(g,new T.BoxGeometry(L,.9,.9),lam(0x3f9a3f,.1),cxh,.5,z);
        for(var hk=0;hk<=Math.round(L/.8);hk++){add(g,new T.SphereGeometry(.55,8,6),lam(0x4fae4a,.12),x1+(x2>x1?1:-1)*hk*(L/Math.max(1,Math.round(L/.8))),.95,z+Math.sin(hk*2)*.06);}
      }
      if(gset===0){
        flowers(g,-w*.3,d/2+.9,nf,rnd,FC);flowers(g,w*.3,d/2+.9,nf,rnd,FC);
        bush(g,-w/2-.5,d/2-.6,.9);bush(g,w/2+.5,d/2-.6,.9);
      }else if(gset===1){
        /* haies de part et d'autre du chemin, parterres derrière */
        hedge(-w/2-1.2,-1.5,d/2+3.4);hedge(1.5,w/2+1.2,d/2+3.4);
        flowers(g,-w*.3,d/2+1.4,nf,rnd,FC);flowers(g,w*.3,d/2+1.4,nf,rnd,FC);
        bush(g,-w/2-.5,d/2-.6,.8);
      }else if(gset===2){
        /* barrière en bois, arbre fruitier et fleurs */
        fenceLine(g,-w/2-1.2,d/2+3.4,-1.5,d/2+3.4);fenceLine(g,1.5,d/2+3.4,w/2+1.2,d/2+3.4);
        flowers(g,-w*.3,d/2+1,nf,rnd,FC);flowers(g,w*.3,d/2+1,nf,rnd,FC);
        tree(g,-w/2-2.8,-d*.1,.85+rnd()*.2,true,rnd,false);
      }else{
        /* banc, boîte aux lettres et grand pot, comme devant les maisons du jeu */
        add(g,new T.BoxGeometry(1.8,.2,.6),lam(0xb9824a),-w*.32,.55,d/2+.8);add(g,new T.BoxGeometry(1.8,.5,.12),lam(0xb9824a),-w*.32,.9,d/2+.5);
        [-.75,.75].forEach(function(o){add(g,new T.BoxGeometry(.14,.5,.5),lam(0x3a3a3a),-w*.32+o,.28,d/2+.8);});
        add(g,new T.CylinderGeometry(.07,.07,1.1,5),lam(0x8a5a2c),w/2+.9,.55,d/2+1.8);add(g,new T.BoxGeometry(.5,.38,.7),lam(0xe0533d),w/2+.9,1.25,d/2+1.8);
        add(g,new T.CylinderGeometry(.35,.28,.5,8),lam(0xc9835a),w*.34,.25,d/2+.9);var cone=add(g,new T.ConeGeometry(.5,1.5,8),lam(0x3f8f3f,.1),w*.34,1.2,d/2+.9);
        flowers(g,w*.12,d/2+1.2,Math.round(nf*.7),rnd,FC);
        bush(g,w/2+.5,d/2-.6,.8);
      }
      lampPost(g,-w/2-1.4,d/2+.9);
      colliders.push({minx:cx-w/2,maxx:cx+w/2,minz:cz-d/2,maxz:cz+d/2});
      var sx=w/2+2.2;
      if(it.category==='Restaurant'){
        add(g,new T.CylinderGeometry(.8,.8,.1,12),lam(0xfff0cf),sx,.95,d/2-.2);add(g,new T.CylinderGeometry(.1,.1,.9,6),lam(0x8a5a33),sx,.5,d/2-.2);
        [[-1.3,0],[1.3,0]].forEach(function(o){add(g,new T.BoxGeometry(.6,.1,.6),lam(0xb9824a),sx+o[0],.55,d/2-.2+o[1]);add(g,new T.BoxGeometry(.6,.7,.1),lam(0xb9824a),sx+o[0],.95,d/2-.2-.28);});
        add(g,new T.CylinderGeometry(.22,.22,.1,8),lam(0xe0533d,.3),sx,1.05,d/2-.2);
        for(var s1=0;s1<3;s1++){var sm=add(g,new T.SphereGeometry(.45,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}),w*.22,h+roofH+.8,-d*.2);sm.userData.ph=s1/3;anims.push({t:'smoke',m:sm,y0:h+roofH+.8,x0:w*.22,z0:-d*.2});}
      }else if(it.category==='Café'){
        add(g,new T.CylinderGeometry(.08,.08,2.6,6),lam(0xe8e0cf),sx,1.3,d/2);
        var par=add(g,new T.ConeGeometry(1.7,.7,10),lam(0xe8923a,.15),sx,2.7,d/2);
        add(g,new T.CylinderGeometry(.7,.7,.1,12),lam(0xfff0cf),sx,.9,d/2);
        add(g,new T.CylinderGeometry(.9,.65,1.1,12),lam(0xfff8ea),0,h+roofH+.55,0);
        add(g,new T.CylinderGeometry(.78,.78,.08,12),lam(0x6b3b1f),0,h+roofH+1.08,0);
        add(g,new T.TorusGeometry(.42,.1,6,10),lam(0xfff8ea),.95,h+roofH+.6,0);
        for(var s2=0;s2<3;s2++){var st=add(g,new T.SphereGeometry(.3,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false}),0,h+roofH+1.4,0);st.userData.ph=s2/3;anims.push({t:'smoke',m:st,y0:h+roofH+1.4,x0:0,z0:0});}
      }else if(it.category==='Bar'){
        [[-w/2-1.3,d/2+1.6],[-w/2-1.3,d/2+2.6]].forEach(function(p){add(g,new T.CylinderGeometry(.55,.55,.9,10),lam(0x8a5a2c),p[0]-.2,.45,p[1]);add(g,new T.TorusGeometry(.55,.04,4,10),lam(0x3a2a1a),p[0]-.2,.3,p[1]).rotation.x=Math.PI/2;});
        for(var k2=0;k2<7;k2++){var bx=-w/2+k2*(w/6);add(g,new T.SphereGeometry(.15,6,5),bas(0xffe08a),bx,h-.5+Math.sin(k2/6*Math.PI)*-.35,d/2+.45);}
      }else if(it.category==='Boutique'){
        [-1,1].forEach(function(s){add(g,new T.BoxGeometry(1.3,.35,.5),lam(0xb9824a),s*w*.3,h*.55-.85,d/2+.3);flowers(g,s*w*.3,d/2+.32,4,rnd,[0xff8fb4,0xffffff]);});
        var cols=[0xff8fb4,0xffd45a,0xffffff,0x9bdcff,0xb48cff];
        for(var k3=0;k3<9;k3++){var f=add(g,new T.ConeGeometry(.22,.45,3),lam(cols[k3%5],.2),-w/2+k3*(w/8),h-.25,d/2+.6);f.rotation.x=Math.PI;}
      }else if(it.category==='Culture'){
        for(var k4=0;k4<4;k4++)add(g,new T.CylinderGeometry(.22,.26,h-.3,10),lam(0xffffff),-w/2+.8+k4*((w-1.6)/3),(h-.3)/2+.2,d/2+.9);
        add(g,new T.BoxGeometry(w-.2,.3,1.1),lam(0xe8e0cf),0,h-.1,d/2+.9);
        add(g,new T.BoxGeometry(w+.2,.25,1.6),lam(0xe0d6bf),0,.12,d/2+.9);
        add(g,new T.CylinderGeometry(.5,.6,1.1,8),lam(0xdcd5c4),sx,.55,d/2);add(g,new T.SphereGeometry(.5,10,8),lam(0xf1ece0),sx,1.5,d/2);
      }else if(it.category==='Écosse'){
        add(g,new T.CylinderGeometry(.06,.06,2.4,6),lam(0xe8e6e0),sx,1.2,d/2);
        var mf=add(g,new T.PlaneGeometry(1.5,1),new T.MeshLambertMaterial({map:scotTex(),side:T.DoubleSide}),sx+.8,2.0,d/2);mf.rotation.y=-.25;
        add(g,new T.SphereGeometry(.12,6,5),lam(0xe8c34a,.4),sx,2.45,d/2);
        flowers(g,sx-.4,d/2+.9,6,rnd,[0xb06cd8,0xd48cf0,0xff8fb4]);
        flowers(g,-w*.1,d/2+2.1,5,rnd,[0xb06cd8,0xd48cf0]);
        for(var rk=0;rk<4;rk++)add(g,new T.DodecahedronGeometry(.4+rnd()*.25,0),lam(0x9a9a94),-w/2-1.8+rnd()*.7,.3,-d*.1+rk*.7);
      }else{
        add(g,new T.CylinderGeometry(.07,.07,1.3,5),lam(0xb9824a),sx,.65,d/2);
        add(g,new T.BoxGeometry(.5,.4,.8),lam(0x4a79b8),sx+.9,1.3,d/2);add(g,new T.BoxGeometry(.8,.12,.08),lam(0x2f4f7a),sx+.9,1.55,d/2+.35);
        var cr=add(g,new T.OctahedronGeometry(.6,0),lam(col,.4),0,h+roofH+1.2,0);anims.push({t:'spin',m:cr});
      }
      top=h+roofH;
    }
    b.top=top;
    blob(g,0,.4,w*.62,d*.6);
    /* étoile des coups de cœur */
    if(!todo&&sc!=null&&sc>=4.5){
      var st2=add(g,new T.OctahedronGeometry(.7,0),lam(0xffd23d,.7),0,top+3.6,0);st2.scale.y=1.35;anims.push({t:'spin',m:st2,bob:true,y0:top+3.6});b.star=st2;
    }
    /* anneau de sélection */
    var ring=new T.Mesh(new T.RingGeometry(Math.max(w,d)*.7,Math.max(w,d)*.7+.4,40),new T.MeshBasicMaterial({color:0xfff2a0,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.14;g.add(ring);b.ring=ring;
    var sub=(!todo&&sc!=null)?('★'+sc.toFixed(1).replace('.',',')):'';
    var lb=labelSprite(it.name||'Sans nom',cat.e,col,sub,false);lb.position.set(0,top+(todo?3.3:2.2),0);g.add(lb);b.label=lb;lb.visible=false;
    if(todo){var q=labelSprite('À tester','🧭',col,'',false);q.scale.multiplyScalar(.6);q.position.set(0,top+1.0,0);g.add(q);b.todoTag=q;}
    buildings.push(b);return b;
  }

  /* ----- disposition ----- */
  /* ===== piscine : bassin, plage en dalles, plongeoir, échelle, transats, parasol, bouée et canard ===== */
  var poolTex=null,POOL=null;
  function poolWaterTex(){
    if(poolTex)return poolTex;
    var cv=document.createElement('canvas');cv.width=cv.height=128;var g=cv.getContext('2d');
    g.fillStyle='#46d3ea';g.fillRect(0,0,128,128);
    for(var i=0;i<38;i++){var x=(i*53)%128,y=(i*37)%128,r=8+(i%5)*5;var gr=g.createRadialGradient(x,y,1,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.34)');gr.addColorStop(1,'rgba(255,255,255,0)');
      [-128,0,128].forEach(function(ox){[-128,0,128].forEach(function(oy){g.fillStyle=gr;g.beginPath();g.arc(x+ox,y+oy,r,0,6.283);g.fill();});});}
    g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;
    for(i=0;i<9;i++){g.beginPath();var yy=i*15+4;g.moveTo(0,yy);for(var xx=0;xx<=128;xx+=8)g.lineTo(xx,yy+Math.sin(xx*.15+i)*3);g.stroke();}
    poolTex=new T.CanvasTexture(cv);poolTex.wrapS=poolTex.wrapT=T.RepeatWrapping;poolTex.repeat.set(2,1);return poolTex;
  }
  function poolBuild(city,n,plats){
    var a=-Math.PI/2+Math.PI/n,CR=40,cxp=Math.cos(a)*CR,czp=Math.sin(a)*CR;
    var WL=16,WW=8,DL=WL+4.4,DZ0=-6.5,DZ1=6.5,CZ=-.9,i;
    POOL={a:a,cx:cxp,cz:czp,WL:WL,WW:WW,CZ:CZ,th0:a-Math.PI/n};
    var pg=new T.Group();pg.position.set(cxp,0,czp);pg.rotation.y=Math.PI/2-a;city.add(pg);
    var ice=SN;
    plats.push({x:cxp,z:czp,h:14});
    add(pg,new T.BoxGeometry(DL,.22,DZ1-DZ0),lam(0xe8dcc2),0,.11,(DZ0+DZ1)/2);                 /* plage en dalles */
    for(i=-9;i<=9;i++)add(pg,new T.BoxGeometry(.05,.01,DZ1-DZ0),lam(0xcdbf9f,.1),i*1.1,.225,(DZ0+DZ1)/2);
    add(pg,new T.BoxGeometry(DL+.7,.1,DZ1-DZ0+.7),lam(0xd1c19b),0,.05,(DZ0+DZ1)/2);
    add(pg,new T.BoxGeometry(WL+.6,.14,WW+.6),lam(0xffffff),0,.19,CZ);                         /* margelle */
    add(pg,new T.BoxGeometry(WL,.2,WW),lam(0x8fe3f0,.25),0,.2,CZ);                             /* fond */
    for(i=-1;i<=1;i+=2)add(pg,new T.BoxGeometry(WL-1,.01,.18),lam(0x2f7fc8,.3),0,.301,CZ+i*1.9);  /* lignes de nage */
    [[0,CZ-WW/2-.15,WL+.6,.35],[0,CZ+WW/2+.15,WL+.6,.35],[-WL/2-.15,CZ,.35,WW],[WL/2+.15,CZ,.35,WW]].forEach(function(c){add(pg,new T.BoxGeometry(c[2],.3,c[3]),lam(0xfbfbf4,.2),c[0],.36,c[1]);});
    var tx=poolWaterTex();tx.repeat.set(4,2);
    var wm=new T.MeshLambertMaterial({map:tx,color:ice?0xeefaff:0xffffff,emissive:ice?0x7aa3b0:0x1a7f94,transparent:true,opacity:ice?.97:.9});
    var wt=new T.Mesh(new T.PlaneGeometry(WL,WW),wm);wt.rotation.x=-Math.PI/2;wt.position.set(0,.34,CZ);pg.add(wt);
    /* échelles aux deux coins */
    [[WL/2+.05,CZ-2.6],[WL/2+.05,CZ+2.6]].forEach(function(q){
      [-.5,.5].forEach(function(z){var r=new T.Mesh(new T.TorusGeometry(.34,.035,6,14,Math.PI),lam(0xd6dbe0,.5));r.position.set(q[0],.64,q[1]+z);r.rotation.y=Math.PI/2;pg.add(r);});
      add(pg,new T.CylinderGeometry(.03,.03,1.0,5),lam(0xd6dbe0,.5),q[0]-.25,.5,q[1]).rotation.x=Math.PI/2;});
    /* plongeoir bas et plongeoir haut avec tour */
    add(pg,new T.BoxGeometry(.5,.55,.6),lam(0xd6dbe0,.4),-WL/2-.6,.5,CZ+2.1);
    add(pg,new T.BoxGeometry(2.2,.08,.55),lam(0x3c8fe0,.35),-WL/2+.55,.82,CZ+2.1);
    [[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]].forEach(function(q){add(pg,new T.CylinderGeometry(.06,.06,2.4,5),lam(0xd6dbe0,.5),-WL/2-.9+q[0],1.3,CZ-2.1+q[1]);});
    add(pg,new T.BoxGeometry(.9,.1,.9),lam(0xd6dbe0,.4),-WL/2-.9,2.5,CZ-2.1);
    add(pg,new T.BoxGeometry(2.6,.09,.6),lam(0xff7a4a,.35),-WL/2+.2,2.56,CZ-2.1);
    /* bouées de couloir */
    for(i=0;i<=20;i++){var bx=-WL/2+.6+i*(WL-1.2)/20;var bl=add(pg,new T.SphereGeometry(.11,7,6),lam(i%2?0xff5a5a:0xffffff,.5),bx,.4,CZ+WW/2-1.0);}
    /* transats, parasols, tables sur la plage extérieure */
    var zc=4.9;
    function lounger(x,col){
      var lg=new T.Group();lg.position.set(x,.22,zc);pg.add(lg);
      add(lg,new T.BoxGeometry(1.9,.14,.8),lam(col,.4),0,.18,0);
      var bk=add(lg,new T.BoxGeometry(.7,.14,.8),lam(col,.4),-.95,.42,0);bk.rotation.z=.9;
      add(lg,new T.BoxGeometry(1.9,.04,.3),lam(0xffffff,.4),0,.27,0);
      [[-.8,-.3],[-.8,.3],[.8,-.3],[.8,.3]].forEach(function(q){add(lg,new T.CylinderGeometry(.04,.04,.18,5),lam(0xb9824a),q[0],.09,q[1]);});
    }
    function parasol(x,c1){
      var pr=new T.Group();pr.position.set(x,.22,zc+1.3);pg.add(pr);
      add(pr,new T.CylinderGeometry(.045,.05,2.5,6),lam(0xf4efe6,.4),0,1.25,0);
      var cone=add(pr,new T.ConeGeometry(1.6,.55,10),lam(c1,.4),0,2.65,0);
      for(var q=0;q<5;q++){var sg=new T.Mesh(new T.ConeGeometry(1.61,.56,10,1,false,q*1.2566,.6283),lam(0xffffff,.45));sg.position.set(0,2.65,0);pr.add(sg);}
      if(ice)cone.scale.set(.7,1.2,.7);
    }
    [[-7.4,0xffd45a],[-4.4,0xff8fb4],[-.4,0x7fd0ff],[2.6,0xffd45a],[5.6,0xff8fb4],[8.0,0x7fd0ff]].forEach(function(q){lounger(q[0],q[1]);});
    parasol(-5.9,0xff6f7a);parasol(1.1,0x4aa3e8);parasol(6.8,0xffb02a);
    /* petite table avec cocktails */
    var tb=new T.Group();tb.position.set(-2.4,.22,zc+.1);pg.add(tb);
    add(tb,new T.CylinderGeometry(.04,.04,.6,6),lam(0xf4efe6,.4),0,.3,0);add(tb,new T.CylinderGeometry(.34,.34,.05,12),lam(0xf4efe6,.4),0,.62,0);
    add(tb,new T.CylinderGeometry(.06,.045,.2,6),lam(0xff8a3a,.5),.12,.75,0);add(tb,new T.CylinderGeometry(.06,.045,.2,6),lam(0xff5a8a,.5),-.1,.75,.08);
    /* flotteurs qui dérivent : flamant, bouée bleue, ballon, canards */
    function ring(c1,c2,sc){
      var fl=new T.Group();pg.add(fl);
      var tr=new T.Mesh(new T.TorusGeometry(.5*sc,.2*sc,10,18),lam(c1,.45));tr.rotation.x=Math.PI/2;fl.add(tr);
      for(var q=0;q<6;q++){var sa=q/6*6.283;var st=new T.Mesh(new T.SphereGeometry(.12*sc,6,5),lam(c2,.5));st.position.set(Math.cos(sa)*.5*sc,.16*sc,Math.sin(sa)*.5*sc);st.scale.y=.55;fl.add(st);}
      return fl;
    }
    function duck(sc){
      var du=new T.Group();pg.add(du);var dY=lam(0xffe14a,.5);
      add(du,new T.SphereGeometry(.28*sc,10,8),dY,0,.18*sc,0).scale.set(1,.8,1.2);add(du,new T.SphereGeometry(.18*sc,10,8),dY,0,.5*sc,.18*sc);
      add(du,new T.BoxGeometry(.16*sc,.06*sc,.14*sc),lam(0xff9a2a,.5),0,.47*sc,.4*sc);[-1,1].forEach(function(s){add(du,new T.SphereGeometry(.03*sc,5,4),lam(0x1d1a1c),s*.08*sc,.55*sc,.31*sc);});
      return du;
    }
    function ball(){
      var bg2=new T.Group();pg.add(bg2);
      [0xff5a5a,0xffffff,0x4aa3e8,0xffd45a].forEach(function(c,k){var seg=new T.Mesh(new T.SphereGeometry(.42,12,8,k*1.5708,1.5708),lam(c,.5));bg2.add(seg);});
      return bg2;
    }
    var fl1=ring(0xff7fa8,0xffffff,1),fl2=ring(0x4aa3e8,0xffffff,.9),bl2=ball(),d1=duck(1),d2=duck(.7),d3=duck(.55);
    var floats=[[fl1,-3.5,CZ-.6,.35,.4,1.6,.9,0],[fl2,2.5,CZ-1.4,.3,.5,1.3,.8,1.7],[bl2,6,CZ+.1,.45,.35,1.4,.7,3.1],[d1,-.5,CZ+.9,.38,.5,1.2,.8,.7],[d2,.8,CZ-1.9,.33,.45,1.5,.6,2.2],[d3,4.2,CZ+1.4,.3,.4,1.0,.5,4]];
    floats.forEach(function(f){f[0].position.set(f[1],.36,f[2]);});
    anims.push({t:'pool',m:wt,floats:floats,ice:ice});
    /* collisions : on ne marche pas dans l'eau */
    var lx=[Math.sin(a),-Math.cos(a)],lz=[Math.cos(a),Math.sin(a)];
    for(var u=-WL/2+1;u<=WL/2-1;u+=2.2)[-2.4,0,2.4].forEach(function(v){var x=cxp+lx[0]*u+lz[0]*(CZ+v),z=czp+lx[1]*u+lz[1]*(CZ+v);colliders.push({minx:x-1.6,maxx:x+1.6,minz:z-1.6,maxz:z+1.6});});
    var lb=labelSprite('Piscine','🏊',0x2fb3d8,'',false);lb.position.set(cxp,5.6,czp);lb.scale.multiplyScalar(1.1);city.add(lb);
  }

  /* ===== lac de lave : croûte noire, fissures incandescentes, bulles, braises, rochers ===== */
  var LAVA=null,lavaTexA=null,lavaTexB=null;
  function lavaTexes(){
    if(lavaTexA)return;
    var cv=document.createElement('canvas');cv.width=cv.height=256;var g=cv.getContext('2d'),i,r=mkrng(77);
    g.fillStyle='#ff7a14';g.fillRect(0,0,256,256);
    for(i=0;i<46;i++){var x=r()*256,y=r()*256,rd=10+r()*26;var gr=g.createRadialGradient(x,y,1,x,y,rd);gr.addColorStop(0,'rgba(255,230,90,.9)');gr.addColorStop(1,'rgba(255,230,90,0)');
      [-256,0,256].forEach(function(ox){[-256,0,256].forEach(function(oy){g.fillStyle=gr;g.beginPath();g.arc(x+ox,y+oy,rd,0,6.283);g.fill();});});}
    g.fillStyle='#2a1410';
    for(i=0;i<34;i++){var cx=r()*256,cy=r()*256,pr=14+r()*20,pts=6+Math.floor(r()*3);
      [-256,0,256].forEach(function(ox){[-256,0,256].forEach(function(oy){g.beginPath();for(var q=0;q<pts;q++){var an=q/pts*6.283,rr=pr*(.6+((q*7+i)%5)/10);g.lineTo(cx+ox+Math.cos(an)*rr,cy+oy+Math.sin(an)*rr);}g.closePath();g.fill();});});}
    lavaTexA=new T.CanvasTexture(cv);lavaTexA.wrapS=lavaTexA.wrapT=T.RepeatWrapping;lavaTexA.repeat.set(2,2);
    var c2=document.createElement('canvas');c2.width=c2.height=128;var g2=c2.getContext('2d');
    for(i=0;i<30;i++){var x2=r()*128,y2=r()*128,r2=6+r()*14;var gr2=g2.createRadialGradient(x2,y2,1,x2,y2,r2);gr2.addColorStop(0,'rgba(255,210,70,.85)');gr2.addColorStop(1,'rgba(255,120,20,0)');
      [-128,0,128].forEach(function(ox){[-128,0,128].forEach(function(oy){g2.fillStyle=gr2;g2.beginPath();g2.arc(x2+ox,y2+oy,r2,0,6.283);g2.fill();});});}
    lavaTexB=new T.CanvasTexture(c2);lavaTexB.wrapS=lavaTexB.wrapT=T.RepeatWrapping;lavaTexB.repeat.set(2,2);
  }
  function lavaBuild(city,n,plats){
    lavaTexes();
    var k=Math.floor(n/2),a=-Math.PI/2+(2*k+1)*Math.PI/n,CR=38,R=7.4,cxl=Math.cos(a)*CR,czl=Math.sin(a)*CR,i,r=mkrng(909);
    var lg=new T.Group();lg.position.set(cxl,0,czl);city.add(lg);
    LAVA={a:a,cx:cxl,cz:czl,R:R,thr:a-Math.PI/n,light:null};
    plats.push({x:cxl,z:czl,h:12});
    var sc=new T.Mesh(new T.CircleGeometry(R+4.4,28),lam(0x3a2c2a,.1));sc.rotation.x=-Math.PI/2;sc.position.y=.13;lg.add(sc);       /* sol brûlé */
    var sc2=new T.Mesh(new T.CircleGeometry(R+1.4,28),lam(0x241816,.15));sc2.rotation.x=-Math.PI/2;sc2.position.y=.15;lg.add(sc2);
    var m1=new T.MeshBasicMaterial({map:lavaTexA,color:0xffffff});
    var l1=new T.Mesh(new T.CircleGeometry(R,32),m1);l1.rotation.x=-Math.PI/2;l1.position.y=.3;lg.add(l1);
    var m2=new T.MeshBasicMaterial({map:lavaTexB,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false});
    var l2=new T.Mesh(new T.CircleGeometry(R,32),m2);l2.rotation.x=-Math.PI/2;l2.position.y=.33;lg.add(l2);
    var rockM=lam(0x3b3436,.12),rockH=lam(0x2a2326,.12);
    for(i=0;i<24;i++){var an=i/24*6.283+r()*.1,rr=R+.35+r()*.5,sz=.8+r()*.9;var rk=add(lg,new T.SphereGeometry(sz,7,6),i%3?rockM:rockH,Math.cos(an)*rr,sz*.5,Math.sin(an)*rr);rk.scale.set(1,.7+r()*.3,1.1);rk.rotation.y=r()*3;}
    for(i=0;i<7;i++){var an2=r()*6.283,rr2=R+2.2+r()*2.2,h=1.4+r()*2;var sp=add(lg,new T.ConeGeometry(.45+r()*.3,h,5),lam(0x2f2538,.15),Math.cos(an2)*rr2,h/2,Math.sin(an2)*rr2);sp.rotation.z=(r()-.5)*.3;}
    var bubs=[];for(i=0;i<7;i++){var bb=add(lg,new T.SphereGeometry(.5,8,6),new T.MeshBasicMaterial({color:0xffb030}),0,.35,0);bb.userData={ph:r()*8,x:(r()*2-1)*R*.7,z:(r()*2-1)*R*.7};bb.scale.setScalar(.001);bubs.push(bb);}
    var emb=[];for(i=0;i<16;i++){var em=add(lg,new T.SphereGeometry(.09,5,4),new T.MeshBasicMaterial({color:0xffa030,transparent:true}),0,1,0);em.userData={ph:r(),x:(r()*2-1)*R*.8,z:(r()*2-1)*R*.8,dx:(r()-.5)*3,dz:(r()-.5)*3};emb.push(em);}
    var li=new T.PointLight(0xff6a20,.9,34);li.position.set(0,3,0);lg.add(li);LAVA.light=li;
    anims.push({t:'lava',m1:m1,m2:m2,bubs:bubs,emb:emb,li:li});
    for(var gx=-6;gx<=6;gx+=3)for(var gz=-6;gz<=6;gz+=3)if(Math.hypot(gx,gz)<R+.4)colliders.push({minx:cxl+gx-2,maxx:cxl+gx+2,minz:czl+gz-2,maxz:czl+gz+2});
    var lb=labelSprite('Lave','🌋',0xd9501a,'',false);lb.position.set(cxl,5.4,czl);lb.scale.multiplyScalar(1.1);city.add(lb);
    /* le bouton rouge « ne pas appuyer » côté place */
    var pd=new T.Group(),ppx=-Math.cos(a)*(R+3.6)-Math.sin(a)*3.2,ppz=-Math.sin(a)*(R+3.6)+Math.cos(a)*3.2;pd.position.set(cxl+ppx,0,czl+ppz);city.add(pd);
    add(pd,new T.CylinderGeometry(.7,.85,1.0,12),lam(0x4a4a52,.2),0,.5,0);
    add(pd,new T.CylinderGeometry(.62,.62,.12,12),lam(0xffd45a,.5),0,1.06,0);
    var bt=add(pd,new T.CylinderGeometry(.42,.42,.3,14),new T.MeshLambertMaterial({color:0xff2a2a,emissive:0x8a0f0f}),0,1.27,0);
    var sg=labelSprite('Ne pas appuyer','⚠️',0xd9501a,'',false);sg.position.set(0,3.3,0);sg.scale.multiplyScalar(.55);pd.add(sg);
    LAVA.btn=bt;LAVA.px=cxl+ppx;LAVA.pz=czl+ppz;
    colliders.push({minx:cxl+ppx-.9,maxx:cxl+ppx+.9,minz:czl+ppz-.9,maxz:czl+ppz+.9});
  }

  function layout(items){
    SS=SEAS[seasonName()];SN=snowOn();fSnow.visible=SN;ground.material.map=SN?snowTexture():grass();ground.material.needsUpdate=true;if(snowPts)snowPts.visible=SN;
    disposeTree(city);while(city.children.length)city.remove(city.children[0]);
    colliders=[];buildings=[];pickables=[];anims=[];signs=[];winMats=[];haloMats=[];minimapInfo=[];roadDirs=[];
    var cats=(opts.cats&&opts.cats.length?opts.cats:Object.keys(CAT)),S=13,by={},maxFoot=0,rnd=mkrng(4242);CATL=cats;
    cats.forEach(function(c){by[c]=[];});
    items.forEach(function(it){var c=by[it.category]?it.category:cats[cats.length-1];by[c].push(it);});
    var side={},foot={};
    cats.forEach(function(c){side[c]=Math.max(3,Math.ceil(Math.sqrt(by[c].length+1)));foot[c]=side[c]*S+8;if(foot[c]>maxFoot)maxFoot=foot[c];});
    var R=Math.max(68,(maxFoot+22)/(2*Math.sin(Math.PI/cats.length))),maxHalf=0,plats=[],roads=[];
    /* colliders du centre */
    colliders.push({minx:-3.6,maxx:3.6,minz:-3.6,maxz:3.6});
    for(var li=0;li<5;li++){var la=li/5*6.283+.3;lampPost(city,Math.cos(la)*10.5,Math.sin(la)*10.5);}
    cats.forEach(function(c,ci){
      var th=-Math.PI/2+ci*2*Math.PI/cats.length,cx=Math.cos(th)*R,cz=Math.sin(th)*R,cat=CAT[c]||CAT.Autre,col=cat.c,F=foot[c];
      var ux=Math.cos(th),uz=Math.sin(th);roadDirs.push([ux,uz]);
      maxHalf=Math.max(maxHalf,R+F/2);plats.push({x:cx,z:cz,h:F/2});
      var lawn=new T.Mesh(new T.BoxGeometry(F,.12,F),new T.MeshLambertMaterial({color:SN?0xeef5fb:SS.lawn}));lawn.position.set(cx,.06,cz);city.add(lawn);
      var bord=new T.Mesh(new T.BoxGeometry(F+.8,.1,F+.8),lam(0xd9c28f));bord.position.set(cx,.05,cz);city.add(bord);
      /* chemin de terre vers la place */
      var r0=15,r1=R,L=r1-r0,mid=(r0+r1)/2,rot=Math.atan2(ux,uz);
      var rg=new T.PlaneGeometry(5,L);rg.rotateX(-Math.PI/2);
      var rd=new T.Mesh(rg,lam(0xe6c48a));rd.position.set(ux*mid,.045,uz*mid);rd.rotation.y=rot;city.add(rd);
      var eg=new T.PlaneGeometry(5.9,L);eg.rotateX(-Math.PI/2);
      var ed=new T.Mesh(eg,lam(0xd1a86a));ed.position.set(ux*mid,.03,uz*mid);ed.rotation.y=rot;city.add(ed);
      roads.push({ux:ux,uz:uz,r0:r0,r1:r1});
      /* pont sur la rivière */
      var bg=new T.Group();bg.position.set(ux*RR,0,uz*RR);bg.rotation.y=rot;city.add(bg);
      add(bg,new T.BoxGeometry(5.4,.2,RW+3),lam(0xc99562),0,.12,0);
      for(var pl=-5;pl<=5;pl++)add(bg,new T.BoxGeometry(5.5,.05,.08),lam(0x9b6b3d),0,.23,pl*.55);
      [-1,1].forEach(function(s){for(var q=-1;q<=1;q+=1){add(bg,new T.CylinderGeometry(.14,.16,1,6),lam(0xb9824a),s*2.7,.6,q*(RW/2+.6));}
        add(bg,new T.BoxGeometry(.16,.16,RW+2.4),lam(0xc99562),s*2.7,1,0);});
      /* lampadaires le long du chemin */
      for(var d2=r0+RW+14;d2<r1-F/2+2;d2+=14){[-1,1].forEach(function(sd){lampPost(city,ux*d2-uz*sd*3.9,uz*d2+ux*sd*3.9);});}
      /* arche d'entrée */
      var ex=cx-ux*(F/2/Math.max(Math.abs(ux),Math.abs(uz))),ez=cz-uz*(F/2/Math.max(Math.abs(ux),Math.abs(uz)));
      var ar=new T.Group();ar.position.set(ex,0,ez);ar.rotation.y=rot;city.add(ar);
      [-3.4,3.4].forEach(function(s){add(ar,new T.BoxGeometry(.7,5.4,.7),lam(0xa8723d),s,2.7,0);colliders.push({minx:ex+s*uz-.5,maxx:ex+s*uz+.5,minz:ez-s*ux-.5,maxz:ez-s*ux+.5});});
      add(ar,new T.BoxGeometry(8.4,.7,.8),lam(0xa8723d),0,5.4,0);
      add(ar,new T.BoxGeometry(2.2,1.3,.5),lam(col,.15),0,6.4,0);
      for(var wv=0;wv<5;wv++)add(ar,new T.SphereGeometry(.28,6,5),lam(0xffd45a,.4),-1.6+wv*.8,6.3+(wv%2)*.15,.35);
      var sg2=labelSprite(c.toUpperCase(),cat.e,col,'',true);sg2.position.set(ex,8.6,ez);sg2.scale.multiplyScalar(.62);city.add(sg2);signs.push(sg2);
      /* clôtures + arbres sur les côtés opposés à la place */
      var hf=F/2-.4,nrm=[[0,-1],[0,1],[-1,0],[1,0]],corners=[[-hf,-hf],[hf,-hf],[hf,hf],[-hf,hf]];
      nrm.forEach(function(n,k){
        if(n[0]*(-ux)+n[1]*(-uz)>.35)return;
        var a=n[0]!==0?[[n[0]*hf,-hf],[n[0]*hf,hf]]:[[-hf,n[1]*hf],[hf,n[1]*hf]];
        fenceLine(city,cx+a[0][0],cz+a[0][1],cx+a[1][0],cz+a[1][1]);
        for(var t=-hf+4;t<=hf-3;t+=6.6){
          var tx=n[0]!==0?cx+n[0]*(hf-2.2):cx+t,tz=n[0]!==0?cz+t:cz+n[1]*(hf-2.2);
          if(rnd()<.62)tree(city,tx,tz,.95+rnd()*.35,rnd()<.5,rnd,true);else{bush(city,tx,tz,1.3);flowers(city,tx+1.3,tz,5,rnd,[0xff8fb4,0xffd45a,0xffffff]);}
        }
      });
      /* maisons */
      var n=by[c].length,sd2=side[c],slots=[];
      for(var rr=0;rr<sd2;rr++)for(var cc=0;cc<sd2;cc++)slots.push([cx+(cc-(sd2-1)/2)*S,cz+(rr-(sd2-1)/2)*S]);
      by[c].forEach(function(it,ix){build(it,slots[ix][0],slots[ix][1],mkrng(ix*97+ci*13+5),ix+ci*2);});
      var ns=slots[n];
      if(ns){
        var lot=new T.Mesh(new T.BoxGeometry(cat.w,.1,cat.d),new T.MeshBasicMaterial({color:0xfff2a0,transparent:true,opacity:.35,depthWrite:false}));
        lot.position.set(ns[0],.2,ns[1]);city.add(lot);anims.push({t:'lot',m:lot});
        add(city,new T.BoxGeometry(.18,1.3,.18),lam(0xb9824a),ns[0]+cat.w/2-.4,.65,ns[1]+cat.d/2-.4);
      }
      if(c==='Écosse'){
        var fa=0,fd=F/2-5.2; /* drapeau tourné vers la caméra par défaut (sud) */
        scotFlag(city,cx+ux*fd,cz+uz*fd,fa,14);
        flowers(city,cx+ux*(fd-1.4)-uz*1.6,cz+uz*(fd-1.4)+ux*1.6,8,rnd,[0xb06cd8,0xd48cf0,0xff8fb4]);
        flowers(city,cx+ux*(fd-1.4)+uz*1.6,cz+uz*(fd-1.4)-ux*1.6,8,rnd,[0xb06cd8,0xd48cf0,0xffffff]);
      }
      minimapInfo.push({x:cx,z:cz,F:F,c:col});
    });
    poolBuild(city,cats.length,plats);
    lavaBuild(city,cats.length,plats);
    bound=maxHalf+22;
    /* arbres épars dans les espaces libres et autour du village */
    var tr=mkrng(31337),placed=0,tries=0;
    function inPlat(x,z,m){for(var k=0;k<plats.length;k++){var p=plats[k];if(Math.abs(x-p.x)<p.h+m&&Math.abs(z-p.z)<p.h+m)return true;}return false;}
    function nearRoad(x,z,m){for(var k=0;k<roads.length;k++){var r=roads[k],al=x*r.ux+z*r.uz,lat=Math.abs(x*r.uz-z*r.ux);if(al>r.r0-6&&al<r.r1+4&&lat<m)return true;}return false;}
    while(placed<110&&tries<2200){
      tries++;var rr2=19+tr()*(bound+55),an=tr()*6.283,x=Math.cos(an)*rr2,z=Math.sin(an)*rr2;
      if(Math.hypot(x,z)<RR+RW/2+4&&Math.hypot(x,z)>RR-RW/2-4)continue;
      if(Math.hypot(x,z)<19)continue;
      if(inPlat(x,z,5)||nearRoad(x,z,6))continue;
      var inside=Math.hypot(x,z)<bound-2;
      if(tr()<.8)tree(city,x,z,.9+tr()*.7,tr()<.35,tr,inside);else{bush(city,x,z,1.2+tr()*.6);flowers(city,x+1.4,z,5,tr,[0xff8fb4,0xffd45a,0xffffff,0xb48cff]);}
      placed++;
    }
    applyMode();
  }

  /* ----- heure du jour ----- */
  var modeName='day',modeSel=opts.time||'auto';
  function autoMode(){var hr=(typeof opts.hour==='number')?opts.hour:new Date().getHours();return(hr>=8&&hr<17)?'day':((hr>=17&&hr<20)||hr===7)?'dusk':'night';}
  function applyMode(){
    modeName=(modeSel==='auto')?autoMode():modeSel;
    var m=MODES[modeName];
    paintSky(m);scene.fog.color.setHex(m.fog);scene.fog.density=modeName==='night'?.006:.0035;
    amb.color.setHex(m.amb[0]);amb.intensity=m.amb[1];sun.color.setHex(m.sun[0]);sun.intensity=m.sun[1];
    hemi.color.setHex(m.hemi[0]);hemi.groundColor.setHex(m.hemi[1]);hemi.intensity=m.hemi[2];
    winMats.forEach(function(w){w.emissiveIntensity=m.win;});
    haloMats.forEach(function(h2){h2.opacity=m.lamp*.4;});
    cloudMat.opacity=.9*m.clouds;clouds.visible=m.clouds>.05;
    starMat.opacity=m.stars;
    grassTex.needsUpdate=false;
    ground.material.color.setHex(SN?0xffffff:SS.tint).multiply(new T.Color(modeName==='night'?0x6a7fb5:modeName==='dusk'?0xffe0cc:0xffffff));
    if(avatar)avatar.lamp.intensity=m.lamp*.9;
  }

  /* neige qui tombe */
  var snowN=420,snowPos=new Float32Array(snowN*3),snowSeed=[];
  for(i=0;i<snowN;i++){snowPos[i*3]=(Math.random()-.5)*110;snowPos[i*3+1]=Math.random()*45;snowPos[i*3+2]=(Math.random()-.5)*110;snowSeed.push(Math.random()*6.283);}
  var snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));
  var snowPts=new T.Points(snowGeo,new T.PointsMaterial({color:0xffffff,size:3.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.92,depthWrite:false}));
  snowPts.frustumCulled=false;snowPts.visible=false;scene.add(snowPts);

  /* habitants qui se promènent */
  var vill=[],people=VPAL;
  function lowerTo(pal){if(pal.toL)return;pal.toL={};Object.keys(pal.to||{}).forEach(function(k){pal.toL[k.toLowerCase()]=pal.to[k];});}
  function buildVill(list){
    vill.forEach(function(v){endAct(v);if(v.m){scene.remove(v.m.g);disposeTree(v.m.g);}if(v.bub){scene.remove(v.bub);}});
    vill.length=0;meet=null;people=list;dressed='';
    var leaders=0,nl=0;
    list.forEach(function(pal){lowerTo(pal);if(!pal.walk||!list.some(function(o){return o!==pal&&String(o.nm||'').toLowerCase()===pal.walk.toLowerCase();}))nl++;});
    list.forEach(function(pal,vi){
      var v={m:null,mode:'ring',ang:0,dir:1,r:8.8,road:0,d:12,dmax:34,lat:(vi%2?1:-1)*1.2,wait:0,t:Math.random()*10,x:0,z:0,hd:0,near:false,pal:pal};
      var li=-1;if(pal.walk){li=list.findIndex(function(o){return o!==pal&&String(o.nm||'').toLowerCase()===pal.walk.toLowerCase();});}
      if(li>=0&&!list[li].walk){v.follow=li;}
      else{v.dir=leaders%2?-1:1;v.r=8.8+(leaders%2)*1.4;v.ang=leaders/Math.max(1,nl)*6.283;leaders++;}
      if(pal.nm){var sp=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,fog:false}));sp.renderOrder=40;sp.center.set(.5,0);sp.visible=false;scene.add(sp);v.bub=sp;v.ctx='';v.sayT=0;v.line='';}
      vill.push(v);
    });
    vill.forEach(function(v){if(v.follow!=null){var L=vill[v.follow];v.dir=L.dir;v.r=L.r;v.ang=L.ang-L.dir*2.2/L.r;}});
    dressVillagers();
  }
  var dressed='';
  function pickLine(arr,prev){var l=arr[Math.floor(Math.random()*arr.length)],k=0;while(l===prev&&arr.length>1&&k++<6)l=arr[Math.floor(Math.random()*arr.length)];return l;}
  function weatherTail(){return SN?' ❄ Il neige !':(modeName==='night'?' 🌙 Il fait nuit noire.':(seasonName()==='summer'?' ☀ Grand soleil !':(seasonName()==='autumn'?' 🍂 Des feuilles partout.':' ⛅ Plutôt agréable.')));}
  function updBubbles(t){
    vill.forEach(function(v){
      if(!v.bub)return;
      if(v.shout){
        if(t<v.shout.until){var tx2=bubbleTex(v.pal.nm||' ',v.pal.tc,v.shout.txt);if(v.tex!==tx2){v.tex=tx2;v.texTxt='';v.bub.material.map=tx2;v.bub.material.needsUpdate=true;v.bub.scale.set(6.2,6.2*tx2.userData.h/tx2.userData.w,1);}
          v.bub.position.set(v.x,3.7+(vill.indexOf(v)%2)*1.5,v.z);v.bub.visible=true;return;}
        v.shout=null;v.tex=null;
      }
      var ctx='',arr=null,surprise=false;
      if(v.near){ctx='dog';arr=v.pal.say||[];}
      else{
        for(var u=0;u<vill.length;u++){var o=vill[u];if(o===v||!o.pal.nm)continue;
          if(Math.hypot(o.x-v.x,o.z-v.z)<5.5){
            var sp=v.pal.toL[String(o.pal.nm||'').toLowerCase()];
            if(sp){ctx='p'+o.pal.nm;arr=sp;
              /* Alexis arrive par surprise derrière Manon */
              if(v.pal.surprise&&v.pal.surprise.who===String(o.pal.nm||'').toLowerCase()){var fx=Math.sin(o.hd),fz=Math.cos(o.hd);surprise=((v.x-o.x)*fx+(v.z-o.z)*fz)<-.4;}
            }else if(v.pal.say&&v.pal.say.length){ctx='p'+o.pal.nm;arr=v.pal.say;}
            if(ctx)break;
          }}
      }
      if(!ctx||!arr||!arr.length){v.bub.visible=false;v.ctx='';v.showUntil=0;return;}
      if(ctx!==v.ctx){v.ctx=ctx;v.nextT=0;v.showUntil=0;v.surp=surprise;}
      if(t>=v.showUntil&&t>=(v.nextT||0)){
        v.line=(surprise&&v.surp&&v.pal.surprise)?v.pal.surprise.line:pickLine(arr,v.line);v.surp=false;
        v.showUntil=t+4.2;v.nextT=t+4.2+(ctx==='dog'?1:4.5);
      }
      if(t>=v.showUntil){v.bub.visible=false;return;}
      var txt=v.line+(v.line.indexOf('bulletin météo')>=0?weatherTail():'');
      if(!v.tex||v.texTxt!==txt){v.tex=bubbleTex(v.pal.nm,v.pal.tc,txt);v.texTxt=txt;v.bub.material.map=v.tex;v.bub.material.needsUpdate=true;v.bub.scale.set(6.2,6.2*v.tex.userData.h/v.tex.userData.w,1);}
      v.bub.position.set(v.x,3.7+(vill.indexOf(v)%2)*1.5,v.z);v.bub.visible=true;
    });
  }
  function dressVillagers(){
    var sn=seasonName();if(dressed===sn)return;dressed=sn;
    vill.forEach(function(v,vi){
      endAct(v);
      if(v.m){scene.remove(v.m.g);disposeTree(v.m.g);}
      v.sw=null;v.m=makeVillager(people[vi],vi,sn);scene.add(v.m.g);
    });
  }
  function vPos(v){
    if(v.mode==='ring'){v.x=Math.cos(v.ang)*v.r;v.z=Math.sin(v.ang)*v.r;}
    else{var rd=roadDirs[v.road%Math.max(1,roadDirs.length)]||[0,-1];v.x=rd[0]*v.d-rd[1]*v.lat;v.z=rd[1]*v.d+rd[0]*v.lat;}
  }
  /* ----- baignade : en été, des villageois se mettent en maillot et vont nager ----- */
  var poolT=40,SUITS=[0xff6f93,0x3de0c8,0xffd45a,0x4aa3e8,0xb48cff];
  function pw(u,v){return [POOL.cx+Math.sin(POOL.a)*u+Math.cos(POOL.a)*v,POOL.cz-Math.cos(POOL.a)*u+Math.sin(POOL.a)*v];}
  function swimPal(pl,vi){
    var c=SUITS[vi%SUITS.length];
    return Object.assign({},pl,{nm:'',knit:false,blazer:false,sparkle:false,lotus:false,bottle:false,broom:false,dress:false,summer:c,pants:c});
  }
  function reDress(vi,swim){
    var v=vill[vi];endAct(v);if(v.m){scene.remove(v.m.g);disposeTree(v.m.g);}
    v.m=swim?makeVillager(swimPal(people[vi],vi),9,'summer'):makeVillager(people[vi],vi,seasonName());
    var rp=new T.Mesh(new T.TorusGeometry(.95,.05,6,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));
    rp.rotation.x=Math.PI/2;rp.position.y=.37;rp.visible=false;v.m.g.add(rp);v.m.rip=rp;
    scene.add(v.m.g);
  }
  function startPool(){
    if(!POOL||vill.some(function(v){return v.sw;}))return;
    var el=vill.map(function(v,i){return (!v.sw&&!v.act&&v.mode==='ring'&&!v.near&&!v.wait)?i:-1;}).filter(function(i){return i>=0;});
    if(!el.length)return;
    var c=el[Math.floor(Math.random()*el.length)],grp=[c];
    if(vill[c].follow!=null)grp.push(vill[c].follow);
    vill.forEach(function(v,i){if(v.follow===c)grp.push(i);});
    for(var k=0;k<grp.length;k++){var vv=vill[grp[k]];if(vv.sw||vv.mode!=='ring'||vv.near)return;}
    var dur=24+Math.random()*16;
    grp.forEach(function(vi,k){
      var v=vill[vi],ph=Math.atan2(v.z,v.x),d=POOL.th0-ph;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;
      var n=Math.max(1,Math.ceil(Math.abs(d)/.4)),path=[],i;
      for(i=1;i<=n;i++){var an=ph+d*i/n;path.push({x:Math.cos(an)*9.6,z:Math.sin(an)*9.6});}
      [16,27,36].forEach(function(r){path.push({x:Math.cos(POOL.th0)*r-Math.sin(POOL.th0)*k*1.2,z:Math.sin(POOL.th0)*r+Math.cos(POOL.th0)*k*1.2});});
      var vz=POOL.CZ+2.4+k*1.3,q;
      q=pw(11.6,vz);path.push({x:q[0],z:q[1]});q=pw(9.2,vz);path.push({x:q[0],z:q[1]});q=pw(6.6,vz);path.push({x:q[0],z:q[1],w:1});
      v.sw={st:'go',path:path,i:0,wet:false,t:dur+k*2,tg:null,vz:vz};
      reDress(vi,true);
    });
  }
  function swimMove(v,vi,dt,t,talk){
    var S=v.sw,tx,tz,sp=2.4;
    if(talk)return;
    if(S.st==='swim'){
      S.t-=dt;
      if(!S.tg||Math.hypot(S.tg[0]-v.x,S.tg[1]-v.z)<.5){var q=pw((Math.random()*2-1)*6.2,POOL.CZ+(Math.random()*2-1)*2.9);S.tg=q;}
      tx=S.tg[0];tz=S.tg[1];sp=.95;
      if(S.t<=0){
        var bk=[],vz=S.vz,q2;
        q2=pw(6.6,vz);bk.push({x:q2[0],z:q2[1]});q2=pw(9.2,vz);bk.push({x:q2[0],z:q2[1],w:0});q2=pw(11.6,vz);bk.push({x:q2[0],z:q2[1]});
        [36,27,16].forEach(function(r){bk.push({x:Math.cos(POOL.th0)*r,z:Math.sin(POOL.th0)*r});});
        bk.push({x:Math.cos(POOL.th0)*9.6,z:Math.sin(POOL.th0)*9.6,end:1});
        S.path=bk;S.i=0;S.st='back';
      }
    }else{
      var w=S.path[S.i];tx=w.x;tz=w.z;
      if(Math.hypot(tx-v.x,tz-v.z)<.45){
        if(w.w!=null)S.wet=!!w.w;
        if(w.end){
          v.sw=null;poolT=75+Math.random()*90;reDress(vi,false);v.mode='ring';v.ang=POOL.th0;v.r=9.6;v.wait=0;v.dir=1;return;
        }
        S.i++;
        if(S.i>=S.path.length){S.st='swim';S.wet=true;S.tg=null;return;}
        w=S.path[S.i];tx=w.x;tz=w.z;
      }
      if(S.wet)sp=1.3;
    }
    var dx=tx-v.x,dz=tz-v.z,dd=Math.hypot(dx,dz)||1;
    v.x+=dx/dd*sp*dt;v.z+=dz/dd*sp*dt;
  }

  /* ----- lave : un villageois (qui l'a choisi) glisse dedans pour rire, en ressort tout noirci ----- */
  var lavaT=55,fxl=[];
  function splash(x,z){
    for(var i=0;i<16;i++){
      var m=new T.Mesh(new T.SphereGeometry(.12+Math.random()*.12,6,5),new T.MeshBasicMaterial({color:i%3?0xff8a20:0xffd04a,transparent:true}));
      m.position.set(x,.5,z);scene.add(m);
      var a=Math.random()*6.283,sp=1.5+Math.random()*3;fxl.push({m:m,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,vy:5+Math.random()*5,t:0});
    }
  }
  function tickFx(dt){
    for(var i=fxl.length-1;i>=0;i--){
      var f=fxl[i];f.t+=dt;f.vy-=16*dt;f.m.position.x+=f.vx*dt;f.m.position.z+=f.vz*dt;f.m.position.y+=f.vy*dt;f.m.material.opacity=Math.max(0,1-f.t/1.2);
      if(f.t>1.2||f.m.position.y<0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();fxl.splice(i,1);}
    }
  }
  function sootify(m){
    var seen=[];m.g.traverse(function(o){var mt=o.material;if(!mt||!mt.color||mt.isMeshBasicMaterial||seen.indexOf(mt)>=0)return;seen.push(mt);mt.color.multiplyScalar(.3);if(mt.emissive)mt.emissive.multiplyScalar(.3);});
    m.smoke=[];for(var i=0;i<3;i++){var sm=new T.Mesh(new T.SphereGeometry(.28,7,6),new T.MeshBasicMaterial({color:0x555555,transparent:true,opacity:.6,depthWrite:false}));m.head.add(sm);m.smoke.push(sm);}
  }
  function shout(v,txt,dur,t){v.shout={txt:txt,until:performance.now()/1000+dur};}
  function startLava(){
    if(!LAVA||!POOL&&false||vill.some(function(v){return v.sw;}))return;
    var el=vill.map(function(v,i){return (v.pal.lava&&!v.sw&&!v.act&&v.mode==='ring'&&!v.near&&!v.wait&&v.follow==null)?i:-1;}).filter(function(i){return i>=0;});
    if(!el.length)return;
    var vi=el[Math.floor(Math.random()*el.length)],v=vill[vi],ph=Math.atan2(v.z,v.x),d=LAVA.thr-ph;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;
    var n=Math.max(1,Math.ceil(Math.abs(d)/.4)),path=[],i;
    for(i=1;i<=n;i++){var an=ph+d*i/n;path.push({x:Math.cos(an)*9.6,z:Math.sin(an)*9.6});}
    [16,27,36].forEach(function(r){path.push({x:Math.cos(LAVA.thr)*r,z:Math.sin(LAVA.thr)*r});});
    var rx=Math.cos(LAVA.thr)*36,rz=Math.sin(LAVA.thr)*36,ux=rx-LAVA.cx,uz=rz-LAVA.cz,ul=Math.hypot(ux,uz);
    var rim={x:LAVA.cx+ux/ul*(LAVA.R+.9),z:LAVA.cz+uz/ul*(LAVA.R+.9),rim:1};
    path.push(rim);
    v.sw={kind:'lava',st:'go',path:path,i:0,wet:false,t:0,rim:rim};
  }
  function lavaMove(v,vi,dt,t){
    var S=v.sw,tx,tz,sp=2.4;
    if(S.st==='slip'){
      S.t-=dt;v.hd=Math.atan2(LAVA.cx-v.x,LAVA.cz-v.z);
      if(S.t<=0){S.st='fall';S.u=0;S.fx=v.x;S.fz=v.z;shout(v,'Aaaaaah !!',2.4,t);}
      return;
    }
    if(S.st==='fall'){
      S.u+=dt/.9;var u=Math.min(1,S.u);v.x=S.fx+(LAVA.cx-S.fx)*u;v.z=S.fz+(LAVA.cz-S.fz)*u;
      if(S.u>=1){S.st='sunk';S.t=2.6;splash(LAVA.cx,LAVA.cz);
        vill.forEach(function(o){if((o.pal.nm||'').toLowerCase()==='pauline'&&Math.hypot(o.x-LAVA.cx,o.z-LAVA.cz)<45)shout(o,'Burn the patriarchy !!!',3.6,t);});}
      return;
    }
    if(S.st==='sunk'){
      S.t-=dt;v.m.g.visible=false;
      if(S.t<=0){
        v.x=S.rim.x;v.z=S.rim.z;v.m.g.visible=true;sootify(v.m);shout(v,'Aïe aïe aïe !',3,t);
        var bk=[];[36,27,16].forEach(function(r){bk.push({x:Math.cos(LAVA.thr)*r,z:Math.sin(LAVA.thr)*r});});
        bk.push({x:Math.cos(LAVA.thr)*9.6,z:Math.sin(LAVA.thr)*9.6,end:1});S.path=bk;S.i=0;S.st='back';
      }
      return;
    }
    var w=S.path[S.i];tx=w.x;tz=w.z;
    if(Math.hypot(tx-v.x,tz-v.z)<.45){
      if(w.rim){S.st='slip';S.t=1.2;shout(v,'Oups…',1.2,t);return;}
      if(w.end){v.sw=null;lavaT=80+Math.random()*100;reDress(vi,false);v.mode='ring';v.ang=LAVA.thr;v.r=9.6;v.wait=0;v.dir=1;return;}
      S.i++;w=S.path[S.i];tx=w.x;tz=w.z;
    }
    if(S.st==='back')sp=3.2;
    var dx=tx-v.x,dz=tz-v.z,dd=Math.hypot(dx,dz)||1;v.x+=dx/dd*sp*dt;v.z+=dz/dd*sp*dt;
  }

  /* ----- visiteurs de la lave : des messieurs qui ne viennent que pour ça ----- */
  var vis=[],visT=40,btnT=0;
  var VSKIN=[0xf6d3b8,0xf0cba8,0xe3b48e,0xc99068,0x9a6a48],VHAIR=[0x2a1d18,0x5a3b26,0x8a6a3a,0x9a9a9a,0xc4a05a],VTOP=[0x4aa3e8,0xe0504a,0x5ab85a,0xf0b030,0x8a6ad0,0x3dc8c0,0xe8e0d0],VNAME=['Un mascu','Un sexiste','Un macho','Un looksmaxxeur','Un « alpha »','Un relou','Un beauf'];
  var vlab=null;
  function lavaBtnPress(){if(!LAVA||vis.length>=4)return;btnT=.3;spawnVisitor();}
  function spawnVisitor(){
    if(!LAVA)return;
    var rn=function(a){return a[Math.floor(Math.random()*a.length)];},sh=rn(VTOP);
    var pal={nm:'',tc:0xd9501a,skin:rn(VSKIN),hair:rn(VHAIR),style:Math.random()<.5?'short':'bob',dress:false,acc:0xf4ecd8,coat:sh,autumn:sh,spring:sh,summer:sh,pants:0x4a5a7a,
      glasses:Math.random()<.35,beard:Math.random()<.5?rn(VHAIR):null,say:[],toL:{},walk:'',surprise:null,bottle:false,knit:false,blazer:false,sparkle:false,lotus:false,broom:false};
    var m=makeVillager(pal,7+Math.floor(Math.random()*3)*2,seasonName());scene.add(m.g);
    var th=LAVA.thr,sx=Math.cos(th)*62,sz=Math.sin(th)*62;
    var rx=Math.cos(th)*36,rz=Math.sin(th)*36,ux=rx-LAVA.cx,uz=rz-LAVA.cz,ul=Math.hypot(ux,uz);
    var rim={x:LAVA.cx+ux/ul*(LAVA.R+.9),z:LAVA.cz+uz/ul*(LAVA.R+.9),rim:1};
    var sp=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,fog:false}));sp.renderOrder=40;sp.center.set(.5,0);sp.visible=false;scene.add(sp);
    var v={m:m,x:sx,z:sz,hd:Math.atan2(-Math.cos(th),-Math.sin(th)),st:'go',path:[{x:Math.cos(th)*50,z:Math.sin(th)*50},{x:rx,z:rz},rim],i:0,t:0,u:0,rim:rim,bub:sp,lab:rn(VNAME),shout:null,ph:Math.random()*9};
    vis.push(v);
  }
  function vShout(v,txt,dur){v.shout={txt:txt,until:performance.now()/1000+dur};}
  function updVisitors(dt,t){
    if(!LAVA)return;
    visT-=dt;if(visT<=0){visT=60+Math.random()*50;if(vis.length<2)spawnVisitor();}
    if(btnT>0){btnT-=dt;}
    if(LAVA.btn)LAVA.btn.scale.y=btnT>0?.35:1,LAVA.btn.position.y=btnT>0?1.16:1.27;
    for(var k=vis.length-1;k>=0;k--){
      var v=vis[k],m=v.m,g=m.g,tx,tz,sp=2.6,moving=false,ox=v.x,oz=v.z,gy=0;
      if(v.st==='slip'){v.t-=dt;v.hd=Math.atan2(LAVA.cx-v.x,LAVA.cz-v.z);if(v.t<=0){v.st='fall';v.u=0;v.fx=v.x;v.fz=v.z;vShout(v,'Aaaaaah !!',2.4);}}
      else if(v.st==='fall'){
        v.u+=dt/.9;var u=Math.min(1,v.u);v.x=v.fx+(LAVA.cx-v.fx)*u;v.z=v.fz+(LAVA.cz-v.fz)*u;gy=1.5*Math.sin(Math.PI*u);
        if(v.u>=1){v.st='sunk';v.t=2.4;splash(LAVA.cx,LAVA.cz);
          vill.forEach(function(o){if((o.pal.nm||'').toLowerCase()==='pauline'&&Math.hypot(o.x-LAVA.cx,o.z-LAVA.cz)<45)shout(o,'Burn the patriarchy !!!',3.6,t);});}
      }else if(v.st==='sunk'){
        v.t-=dt;g.visible=false;
        if(v.t<=0){
          v.x=v.rim.x;v.z=v.rim.z;g.visible=true;sootify(m);vShout(v,'Aïe aïe aïe !',3);
          var th=LAVA.thr;v.path=[{x:Math.cos(th)*36,z:Math.sin(th)*36},{x:Math.cos(th)*64,z:Math.sin(th)*64,end:1}];v.i=0;v.st='back';
        }
      }else{
        var w=v.path[v.i];tx=w.x;tz=w.z;
        if(Math.hypot(tx-v.x,tz-v.z)<.45){
          if(w.rim){v.st='slip';v.t=1.2;vShout(v,'Oups…',1.2);}
          else if(w.end){scene.remove(g);disposeTree(g);scene.remove(v.bub);vis.splice(k,1);continue;}
          else{v.i++;w=v.path[v.i];tx=w.x;tz=w.z;}
        }
        if(v.st==='back')sp=3.4;
        if(v.st==='go'||v.st==='back'){var dx=tx-v.x,dz=tz-v.z,dd=Math.hypot(dx,dz)||1;v.x+=dx/dd*sp*dt;v.z+=dz/dd*sp*dt;moving=true;
          var ta=Math.atan2(dx,dz),dh=ta-v.hd;while(dh>Math.PI)dh-=6.2832;while(dh<-Math.PI)dh+=6.2832;v.hd+=dh*Math.min(1,dt*8);}
      }
      g.position.set(v.x,gy,v.z);g.rotation.y=v.hd;
      var sw=Math.sin(t*9+v.ph);
      m.footL.position.z=.08+(moving?sw*.35:0);m.footR.position.z=.08-(moving?sw*.35:0);
      m.body.position.y=moving?Math.abs(sw)*.07:0;m.body.rotation.x=0;
      m.armL.rotation.x=moving?sw*.7:0;m.armR.rotation.x=moving?-sw*.7:0;m.armL.rotation.z=m.armR.rotation.z=0;
      if(v.st==='slip'){m.body.rotation.x=-.28+Math.sin(t*18)*.12;m.armL.rotation.z=2.5+Math.sin(t*26)*.5;m.armR.rotation.z=-2.5-Math.sin(t*26)*.5;m.armL.rotation.x=m.armR.rotation.x=0;m.body.position.y=Math.abs(Math.sin(t*16))*.12;}
      if(v.st==='fall'){m.body.rotation.x=-.5;m.armL.rotation.z=2.7;m.armR.rotation.z=-2.7;m.armL.rotation.x=m.armR.rotation.x=0;}
      if(m.smoke)m.smoke.forEach(function(sm,q){var u2=((t*.6+q/3)%1);sm.position.set(Math.sin(q*2+t)*.3,1.1+u2*1.8,0);sm.scale.setScalar(.6+u2*.9);sm.material.opacity=.6*(1-u2);});
      if(v.shout&&performance.now()/1000<v.shout.until){
        var tex=bubbleTex(v.lab,0xd9501a,v.shout.txt);if(v.bub.material.map!==tex){v.bub.material.map=tex;v.bub.material.needsUpdate=true;v.bub.scale.set(6.2,6.2*tex.userData.h/tex.userData.w,1);}
        v.bub.position.set(v.x,3.7,v.z);v.bub.visible=g.visible;
      }else v.bub.visible=false;
    }
    /* bouton : visible quand le chien est près de la lave */
    if(lavaBtn){var nr=Math.hypot(P.x-LAVA.cx,P.z-LAVA.cz)<LAVA.R+10;if(nr!==lavaBtn._on){lavaBtn._on=nr;lavaBtn.style.display=nr?'block':'none';}}
  }


  /* ----- vie sociale : rencontres, séparations, activités ----- */
  var CATL=[],socT=12,meet=null,lastMet={};
  function wrapA(a){while(a>Math.PI)a-=6.2832;while(a<-Math.PI)a+=6.2832;return a;}
  function canRejoin(v){
    var L=vill[v.follow];if(!L||L.sw||v.sw||v.act)return false;
    if(v.mode==='ring'&&L.mode==='ring')return Math.abs(wrapA(v.ang-(L.ang-L.dir*2.2/L.r)))*L.r<2.8;
    if((v.mode==='out'||v.mode==='back')&&v.mode===L.mode&&v.road===L.road)return Math.abs(v.d-L.d)<3;
    return false;
  }
  function mk2(parent,geo,col,x,y,z,em){var m=new T.Mesh(geo,lam(col,em==null?.2:em));m.position.set(x,y,z);parent.add(m);return m;}
  function propCan(){
    var g=new T.Group();mk2(g,new T.CylinderGeometry(.2,.17,.3,10),0x4aa3e8,0,0,0);
    var sp=mk2(g,new T.CylinderGeometry(.04,.06,.42,6),0x4aa3e8,.3,.09,0);sp.rotation.z=-1.0;
    var hd=mk2(g,new T.TorusGeometry(.14,.025,5,10),0x2f7ac0,-.17,.06,0);hd.rotation.y=Math.PI/2;
    g.rotation.y=-Math.PI/2;return g;
  }
  function propCup(){
    var g=new T.Group();mk2(g,new T.CylinderGeometry(.13,.1,.2,10),0xfaf6ee,0,0,0);
    mk2(g,new T.CylinderGeometry(.11,.11,.02,10),0x4a2c1a,0,.1,0,.1);
    var hd=mk2(g,new T.TorusGeometry(.07,.02,5,8),0xfaf6ee,.14,0,0);
    g.steam=[0,1].map(function(i){var sm=new T.Mesh(new T.SphereGeometry(.07,6,5),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}));g.add(sm);return sm;});
    return g;
  }
  function propBook(){
    var g=new T.Group();
    var l=mk2(g,new T.BoxGeometry(.3,.04,.42),0xd94f4f,-.16,0,0);l.rotation.z=.28;
    var r=mk2(g,new T.BoxGeometry(.3,.04,.42),0xd94f4f,.16,0,0);r.rotation.z=-.28;
    mk2(g,new T.BoxGeometry(.26,.03,.38),0xfff6dc,-.15,.03,0,.4).rotation.z=.28;
    var pg=mk2(g,new T.BoxGeometry(.26,.03,.38),0xfff6dc,.15,.03,0,.4);pg.rotation.z=-.28;g.pg=pg;return g;
  }
  function groundPot(x,z){
    var g=new T.Group();g.position.set(x,0,z);
    mk2(g,new T.CylinderGeometry(.34,.26,.42,10),0xc9835a,0,.21,0);
    var pl=new T.Group();pl.position.y=.42;g.add(pl);
    for(var i=0;i<5;i++){var lf=mk2(pl,new T.ConeGeometry(.12,.5,5),0x3f9a3f,Math.sin(i*1.26)*.16,.22,Math.cos(i*1.26)*.16,.15);lf.rotation.z=Math.sin(i*1.26)*.5;lf.rotation.x=-Math.cos(i*1.26)*.5;}
    mk2(pl,new T.CylinderGeometry(.03,.03,.5,5),0x3f8f3f,0,.25,0);
    mk2(pl,new T.SphereGeometry(.14,8,6),0xff7aa8,0,.55,0,.3);
    g.plant=pl;return g;
  }
  function groundTable(x,z){
    var g=new T.Group();g.position.set(x,0,z);
    mk2(g,new T.CylinderGeometry(.62,.62,.07,14),0xb9824a,0,.95,0);
    mk2(g,new T.CylinderGeometry(.07,.1,.95,6),0x4a3a2a,0,.47,0);
    mk2(g,new T.CylinderGeometry(.3,.3,.05,10),0x4a3a2a,0,.02,0);
    mk2(g,new T.CylinderGeometry(.1,.08,.14,8),0xfaf6ee,-.2,1.05,.1);
    mk2(g,new T.CylinderGeometry(.1,.08,.14,8),0xfaf6ee,.2,1.05,-.1);
    mk2(g,new T.CylinderGeometry(.16,.16,.02,10),0xffd45a,0,1.0,0,.3);
    return g;
  }
  function groundBench(x,z,hd){
    var g=new T.Group();g.position.set(x,0,z);g.rotation.y=hd;
    mk2(g,new T.BoxGeometry(1.7,.12,.62),0xb9824a,0,.42,0);
    mk2(g,new T.BoxGeometry(1.7,.5,.1),0xb9824a,0,.8,-.3).rotation.x=-.12;
    [-.7,.7].forEach(function(o){mk2(g,new T.BoxGeometry(.12,.42,.55),0x3a3a3a,o,.2,0);});
    return g;
  }
  function startAct(v,kind,dur,t,o){
    if(v.act||v.sw||!v.m)return false;
    o=o||{};
    var M=v.m,A={kind:kind,t0:t,until:t+dur,hd:v.hd,gp:[],hand:null,drops:null,bench:false},
        fx=Math.sin(v.hd),fz=Math.cos(v.hd);
    if(kind==='water'){
      A.hand=propCan();A.hand.position.set(0,-.55,.1);M.armR.add(A.hand);
      var pot=groundPot(v.x+fx*1.4,v.z+fz*1.4);scene.add(pot);A.gp.push(pot);A.pot=pot;
      A.drops=[];for(var i=0;i<6;i++){var d=new T.Mesh(new T.SphereGeometry(.06,5,4),new T.MeshBasicMaterial({color:0x7cc4ff,transparent:true,opacity:.85}));scene.add(d);A.drops.push(d);A.gp.push(d);}
    }else if(kind==='coffee'){
      A.hand=propCup();A.hand.position.set(0,-.6,.12);M.armR.add(A.hand);
    }else if(kind==='read'){
      A.hand=propBook();A.hand.position.set(0,1.25,.62);A.hand.rotation.x=-.95;M.body.add(A.hand);
      if(o.bench!==false&&!M.broom){var bn=groundBench(v.x-fx*.05,v.z-fz*.05,v.hd);scene.add(bn);A.gp.push(bn);A.bench=true;}
    }
    v.act=A;v.wait=dur;return true;
  }
  function endAct(v){
    var A=v.act;if(!A)return;
    A.gp.forEach(function(o){scene.remove(o);disposeTree(o);});
    if(A.hand){if(A.hand.parent)A.hand.parent.remove(A.hand);disposeTree(A.hand);}
    if(v.m){v.m.armL.rotation.set(0,0,0);v.m.armR.rotation.set(0,0,0);v.m.head.rotation.set(0,0,0);v.m.body.position.y=0;v.m.body.rotation.x=0;v.m.footL.position.z=v.m.footR.position.z=.08;}
    v.act=null;v.wait=0;
  }
  function actAnim(v,vi,t){
    var A=v.act,M=v.m,u=t-A.t0,k=A.kind;
    var hb=0;
    if(M.broom){
      /* en vol sur son balai pendant l'activité */
      hb=1.05+Math.sin(t*2+vi)*.09;
      M.body.position.y=hb;M.body.rotation.x=.1;M.head.rotation.set(0,0,0);
      M.broom.position.y=.7+hb;M.broom.rotation.x=-.16+Math.sin(t*1.6+vi)*.02;M.broom.rotation.z=Math.sin(t*1.1+vi)*.025;
      M.footL.position.set(-.42,.15+hb,.28);M.footR.position.set(.42,.15+hb,.28);
      M.boots.forEach(function(b){b.position.y=.36+hb;b.position.z=.26;});
      M.sh.scale.set(.9,1.9,1);
      M.armL.rotation.set(-.72,0,.1);M.armR.rotation.set(0,0,0);
    }else{
      M.armL.rotation.set(0,0,0);M.armR.rotation.set(0,0,0);M.head.rotation.set(0,0,0);M.body.rotation.x=0;
      M.body.position.y=Math.sin(t*2+vi)*.02;M.footL.position.z=M.footR.position.z=.08;
    }
    if(k==='water'){
      M.armR.rotation.x=-1.35+Math.sin(t*1.4)*.05;M.armR.rotation.z=-.12;M.head.rotation.x=.18;
      var fx=Math.sin(A.hd),fz=Math.cos(A.hd);
      A.drops.forEach(function(d,i){var ph=(t*1.7+i/6)%1;d.position.set(v.x+fx*(1.05+ph*.32)+Math.cos(A.hd)*.45,1.2+hb-ph*(.78+hb),v.z+fz*(1.05+ph*.32)-Math.sin(A.hd)*.45);d.visible=ph<.92;});
      var gr=.8+Math.min(1,u/12)*.45;A.pot.plant.scale.set(gr,gr,gr);
    }else if(k==='coffee'){
      var c=(u%5.2)/5.2,ra,hh=0;
      if(c<.2){ra=-.3+(-1.75)*(c/.2);hh=-.1*(c/.2);}else if(c<.45){ra=-2.05;hh=-.12;}else if(c<.62){var q=(c-.45)/.17;ra=-2.05+1.75*q;hh=-.12*(1-q);}else ra=-.3;
      M.armR.rotation.x=ra;M.armR.rotation.z=-.2;M.head.rotation.x=hh;M.armL.rotation.x=-.25;M.armL.rotation.z=.15;
      A.hand.steam.forEach(function(sm,i){var ph=(t*.7+i*.5)%1;sm.position.set(Math.sin(t*3+i)*.03,.16+ph*.35,0);sm.scale.setScalar(.7+ph*.8);sm.material.opacity=.5*(1-ph);});
    }else if(k==='read'){
      M.armL.rotation.x=M.armR.rotation.x=-1.12;M.armL.rotation.z=.4;M.armR.rotation.z=-.4;M.head.rotation.x=.42;
      A.hand.rotation.x=-.95+Math.sin(t*.8+vi)*.03;
      var fl=(u%7)/7;A.hand.pg.rotation.z=-.28-(fl<.08?Math.sin(fl/.08*Math.PI)*.9:0);
      if(A.bench&&!M.broom){M.body.position.y=-.3;M.footL.position.z=M.footR.position.z=.55;}
    }else if(k==='dance'){
      if(!M.broom){M.body.position.y=Math.abs(Math.sin(t*5.5+vi))*.22;M.body.rotation.x=Math.sin(t*5.5+vi)*.08;M.armL.rotation.z=2.5+Math.sin(t*5.5+vi)*.5;}
      M.armR.rotation.z=-2.5-Math.sin(t*5.5+vi+1)*.5;
      M.head.rotation.z=Math.sin(t*2.75+vi)*.18;
      if(!M.broom){M.footL.position.z=.08+Math.sin(t*5.5)*.2;M.footR.position.z=.08-Math.sin(t*5.5)*.2;}
      v.m.g.rotation.y=v.hd+Math.sin(t*2.2+vi)*.7;
    }
  }
  function leaderOf(i){var f=vill[i].follow;return f!=null?f:i;}
  function encounter(A,B,t){
    var ia=vill.indexOf(A),ib=vill.indexOf(B),dur=8+Math.random()*4;
    A.wait=B.wait=dur;A.face={i:ib,until:t+dur};B.face={i:ia,until:t+dur};
    lastMet[Math.min(ia,ib)+'-'+Math.max(ia,ib)]=t;
    if(Math.random()<.5){
      A.hd=Math.atan2(B.x-A.x,B.z-A.z);B.hd=Math.atan2(A.x-B.x,A.z-B.z);
      if(startAct(A,'coffee',dur,t)&&startAct(B,'coffee',dur,t)){
        var tb=groundTable((A.x+B.x)/2,(A.z+B.z)/2);scene.add(tb);A.act.gp.push(tb);
        A.act.hd=A.hd;B.act.hd=B.hd;
      }
    }
  }
  function planMeet(t){
    var c=[];vill.forEach(function(v,i){if(v.pal.nm&&!v.sw&&!v.act&&v.mode==='ring'&&!(v.chatUntil>t))c.push(i);});
    var best=null,bs=-1;
    for(var x=0;x<c.length;x++)for(var y=x+1;y<c.length;y++){
      var a=c[x],b=c[y];if(leaderOf(a)===leaderOf(b))continue;
      var A=vill[a],B=vill[b],dep=(A.pal.toL&&A.pal.toL[String(B.pal.nm).toLowerCase()])||(B.pal.toL&&B.pal.toL[String(A.pal.nm).toLowerCase()]);
      var sc=(t-(lastMet[a+'-'+b]||-120))*(dep?1.8:1)*(.5+Math.random());
      if(sc>bs){bs=sc;best=[a,b];}
    }
    if(!best)return;
    var A2=vill[best[0]],B2=vill[best[1]];
    [A2,B2].forEach(function(X){if(X.follow!=null){X.free=true;X.freeUntil=t+50;}X.noRoad=t+16;});
    A2.dir=1;B2.dir=-1;
    meet={a:best[0],b:best[1],until:t+20};
  }
  function planSplit(t){
    var c=[];vill.forEach(function(v,i){if(v.follow!=null&&!v.free&&!v.act&&!v.sw&&!v.near&&v.mode==='ring')c.push(v);});
    if(!c.length)return;var v=c[Math.floor(Math.random()*c.length)];
    v.free=true;v.freeUntil=t+28+Math.random()*22;v.dir=-v.dir;v.noRoad=t+10;
  }
  function planAct(t){
    var c=[];vill.forEach(function(v,i){if(!v.sw&&!v.act&&!v.near&&!(v.chatUntil>t)&&v.m&&(v.follow==null||v.free)&&v.mode!=='toroad')c.push(v);});
    if(!c.length)return;var v=c[Math.floor(Math.random()*c.length)],vi=vill.indexOf(v);
    var rn=(v.mode==='out'||v.mode==='back')?CATL[v.road]:'',kind;
    if(rn==='Balade'&&v.d>16&&Math.random()<.8)kind='read';
    else if(rn==='Café'&&Math.random()<.8)kind='coffee';
    else kind=['water','coffee','read','dance'][Math.floor(Math.random()*4)];
    var dur=14+Math.random()*10,grp=[v];
    vill.forEach(function(f){if(f.follow===vi&&!f.free&&!f.act&&!f.sw&&f.m)grp.push(f);});
    grp.forEach(function(g,k){if(k===0||Math.random()<.8)startAct(g,kind,dur,t,{bench:rn==='Balade'?true:Math.random()<.5});});
  }
  function socialTick(dt,t){
    socT-=dt;
    if(meet){
      var A=vill[meet.a],B=vill[meet.b];
      if(!A||!B||t>meet.until||A.sw||B.sw||A.act||B.act)meet=null;
      else if(Math.hypot(A.x-B.x,A.z-B.z)<3.4){encounter(A,B,t);meet=null;}
    }
    vill.forEach(function(v){
      if(v.act&&(t>=v.act.until||v.sw))endAct(v);
      if(v.free&&t>=v.freeUntil&&canRejoin(v))v.free=false;
    });
    if(socT>0)return;
    socT=10+Math.random()*12;
    var r=Math.random();
    if(r<.45)planMeet(t);else if(r<.62)planSplit(t);else planAct(t);
  }

  function updVillagers(dt,t){
    socialTick(dt,t);
    tickFx(dt);
    lavaT-=dt;if(lavaT<=0){lavaT=40+Math.random()*30;startLava();}
    if(seasonName()==='summer'&&!SN&&modeName!=='night'){poolT-=dt;if(poolT<=0){poolT=30+Math.random()*40;startPool();}}
    var chatN=0;vill.forEach(function(w){if(w.chatUntil>t&&Math.hypot(P.x-w.x,P.z-w.z)<9.5)chatN++;});
    vill.forEach(function(v,vi){
      var ox=v.x,oz=v.z,sp3=2.1,talk=false;
      var dd=Math.hypot(P.x-v.x,P.z-v.z),fol=v.follow!=null&&!v.free;
      if(v.chatUntil>t&&dd<9.5&&!v.act){v.near=true;talk=true;}
      else if(!v.act&&!v.sw&&!(v.cool>t)&&dd<6.5&&chatN<2){
        v.chatUntil=t+6+Math.random()*5;v.cool=v.chatUntil+22+Math.random()*26;chatN++;v.near=true;talk=true;
      }else v.near=false;
      if(v.sw){if(v.sw.kind==='lava')lavaMove(v,vi,dt,t);else swimMove(v,vi,dt,t,talk);}else{
      if(fol&&!talk){var Ld=vill[v.follow];if(!Ld.near){v.mode=Ld.mode;v.dir=Ld.dir;v.r=Ld.r;v.road=Ld.road;v.dmax=Ld.dmax;v.wait=0;
          if(Ld.mode==='ring'||Ld.mode==='toroad')v.ang=Ld.ang-Ld.dir*2.2/Ld.r;else{v.d=Ld.d-(Ld.mode==='back'?-2.2:2.2);v.lat=Ld.lat*-1;}}
        else v.wait=0;}
      if(fol&&!talk){}
      else if(!talk&&v.wait>0){v.wait-=dt;}
      else if(!talk){
        if(v.mode==='ring'){
          v.ang+=v.dir*sp3/v.r*dt;
          if(roadDirs.length&&!(v.noRoad>t)&&Math.random()<dt*.07){v.mode='toroad';v.road=Math.floor(Math.random()*roadDirs.length);}
        }else if(v.mode==='toroad'){
          var rd=roadDirs[v.road]||[0,-1],ta=Math.atan2(rd[1],rd[0]),da=ta-v.ang;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;
          v.dir=da>=0?1:-1;v.ang+=v.dir*sp3/v.r*dt;
          if(Math.abs(da)<.12){v.mode='out';v.d=v.r;v.dmax=28+Math.random()*30;}
        }else if(v.mode==='out'){
          v.d+=sp3*dt;if(v.d>=v.dmax){v.mode='back';v.wait=2+Math.random()*3;}
        }else if(v.mode==='back'){
          v.d-=sp3*dt;if(v.d<=v.r+.3){v.mode='ring';v.ang=Math.atan2((roadDirs[v.road]||[0,-1])[1],(roadDirs[v.road]||[0,-1])[0]);v.dir=Math.random()<.5?1:-1;}
        }
      }
      vPos(v);}
      var mvx=v.x-ox,mvz=v.z-oz,moving=Math.hypot(mvx,mvz)>.0005&&!talk;
      var g=v.m.g;g.position.set(v.x,0,v.z);
      if(talk){var th=Math.atan2(P.x-v.x,P.z-v.z),dh=th-v.hd;while(dh>Math.PI)dh-=6.2832;while(dh<-Math.PI)dh+=6.2832;v.hd+=dh*Math.min(1,dt*6);}
      else if(v.act){var dh3=v.act.hd-v.hd;while(dh3>Math.PI)dh3-=6.2832;while(dh3<-Math.PI)dh3+=6.2832;v.hd+=dh3*Math.min(1,dt*6);}
      else if(v.face&&v.face.until>t&&vill[v.face.i]){var fo=vill[v.face.i],dh4=Math.atan2(fo.x-v.x,fo.z-v.z)-v.hd;while(dh4>Math.PI)dh4-=6.2832;while(dh4<-Math.PI)dh4+=6.2832;v.hd+=dh4*Math.min(1,dt*5);}
      else if(moving){var ta2=Math.atan2(mvx,mvz),dh2=ta2-v.hd;while(dh2>Math.PI)dh2-=6.2832;while(dh2<-Math.PI)dh2+=6.2832;v.hd+=dh2*Math.min(1,dt*8);}
      g.rotation.y=v.hd;
      if(v.act){actAnim(v,vi,t);return;}
      v.t+=dt*(moving?9:0);var sw=Math.sin(v.t);
      if(v.m.broom){
        /* en vol sur son balai, assise à califourchon */
        var H=1.05+Math.sin(t*2+vi)*.09+(moving?.05:0),M=v.m;
        M.body.position.y=H;M.body.rotation.x=moving?.34:.24;
        M.broom.position.y=.7+H;M.broom.rotation.x=-.16-(moving?.05:0)+Math.sin(t*1.6+vi)*.02;M.broom.rotation.z=Math.sin(t*1.1+vi)*.025;
        M.footL.position.set(-.42,.15+H,.28+Math.sin(t*3+vi)*.04);M.footR.position.set(.42,.15+H,.28-Math.sin(t*3+vi)*.04);
        M.boots.forEach(function(b){b.position.y=.36+H;b.position.z=.26;});
        M.sh.scale.set(.9,1.9,1);
        M.armL.rotation.x=-.72;M.armL.rotation.z=.1;
        M.bottle&&(M.bottle.visible=talk);
        if(talk){M.armR.rotation.z=-2.5+Math.sin(t*9)*.35;M.armR.rotation.x=0;M.head.rotation.z=Math.sin(t*3)*.08;}
        else{M.armR.rotation.z=-.1;M.armR.rotation.x=-.72;M.head.rotation.z=0;}
        return;
      }
      v.m.footL.position.z=.08+(moving?sw*.35:0);v.m.footR.position.z=.08-(moving?sw*.35:0);
      v.m.body.position.y=moving?Math.abs(sw)*.07:Math.sin(t*2+vi)*.02;
      v.m.armL.rotation.x=moving?sw*.7:0;
      if(v.sw&&v.sw.kind==='lava'){
        var LS=v.sw.st;
        if(LS==='slip'){v.m.body.rotation.x=-.28+Math.sin(t*18)*.12;v.m.armL.rotation.z=2.5+Math.sin(t*26)*.5;v.m.armR.rotation.z=-2.5-Math.sin(t*26)*.5;v.m.armL.rotation.x=v.m.armR.rotation.x=0;v.m.body.position.y=Math.abs(Math.sin(t*16))*.12;}
        else if(LS==='fall'){var uu=Math.min(1,v.sw.u);g.position.y=1.5*Math.sin(Math.PI*uu);v.m.body.rotation.x=-.5;v.m.armL.rotation.z=2.7;v.m.armR.rotation.z=-2.7;v.m.armL.rotation.x=v.m.armR.rotation.x=0;}
        else{v.m.body.rotation.x=0;v.m.armL.rotation.z=0;v.m.armR.rotation.z=0;}
        if(v.m.smoke)v.m.smoke.forEach(function(sm,k){var u2=((t*.6+k/3)%1);sm.position.set(Math.sin(k*2+t)*.3,1.1+u2*1.8,0);sm.scale.setScalar(.6+u2*.9);sm.material.opacity=.6*(1-u2);});
      }else if(v.m.body.rotation.x){v.m.body.rotation.x=0;}
      var wet=!!(v.sw&&v.sw.wet);
      if(v.m.rip){v.m.rip.visible=wet;if(wet){var rs=1+Math.sin(t*3+vi)*.08;v.m.rip.scale.set(rs,rs,1);}}
      v.m.footL.visible=v.m.footR.visible=!wet;
      if(wet){
        v.m.body.position.y=-.62+Math.sin(t*2.2+vi)*.05;
        var fast=moving?5:2;
        v.m.armL.rotation.x=-2.1+Math.sin(t*fast)*.7;v.m.armR.rotation.x=-2.1-Math.sin(t*fast)*.7;v.m.armR.rotation.z=0;
        v.m.head.rotation.z=Math.sin(t*1.5+vi)*.06;
        if(talk){v.m.armR.rotation.z=-2.5+Math.sin(t*9)*.35;v.m.armR.rotation.x=0;}
        return;
      }
      if(v.m.bottle)v.m.bottle.visible=talk;
      if(talk){v.m.armR.rotation.z=-2.5+Math.sin(t*9)*.35;v.m.armR.rotation.x=0;v.m.head.rotation.z=Math.sin(t*3)*.08;}
      else{v.m.armR.rotation.z=0;v.m.armR.rotation.x=moving?-sw*.7:0;v.m.head.rotation.z=0;}
    });
  }

  /* ----- joueur ----- */
  var avatar=null,avatarKey='miles',P={x:0,z:11,h:Math.PI,phase:0,idle:0,tx:null,tz:null,tb:null,path:null};
  function setAvatar(k){
    if(!DOGS[k])return;
    if(avatar){scene.remove(avatar.group);disposeTree(avatar.group);}
    avatarKey=k;avatar=makeDog(DOGS[k]);scene.add(avatar.group);avatar.lamp.intensity=MODES[modeName].lamp*.9;
  }
  setAvatar(opts.avatar||'miles');
  var zs=[zSprite(),zSprite(),zSprite()];zs.forEach(function(z){scene.add(z);});
  var pose={pitch:0,drop:0,hind:0,tuck:0,tilt:0,nod:0,eye:1,scr:0},dogState='stand';
  var TARGETS={stand:{pitch:0,drop:0,hind:0,tuck:0,tilt:0,nod:0,eye:1,scr:0},sit:{pitch:-.5,drop:-.3,hind:-1.3,tuck:0,tilt:0,nod:0,eye:1,scr:0},groom:{pitch:-.5,drop:-.3,hind:-1.3,tuck:0,tilt:.4,nod:.3,eye:.8,scr:1},sleep:{pitch:0,drop:-.55,hind:0,tuck:1,tilt:.08,nod:.6,eye:.08,scr:0}};
  /* ----- Philae : vol, vol stationnaire, butinage ----- */
  var MS={perch:null,landed:0,fold:0,h:2.2,fl:0,t0:0,feed:0};
  function perchList(){
    var out=[],winter=seasonName()==='winter',v=new T.Vector3();
    perches.forEach(function(pc){
      var r=pc.g;while(r.parent)r=r.parent;if(r!==scene)return;
      if(winter&&pc.k!=='b')return;
      pc.g.updateWorldMatrix(true,false);v.set(pc.x,pc.y,pc.z);pc.g.localToWorld(v);
      out.push({x:v.x,y:v.y,z:v.z});
    });
    return out;
  }
  function poseMoth(a,moving,dt,t){
    zs.forEach(function(z){z.visible=false;});
    var st;
    if(moving||P.idle<1.3){MS.perch=null;MS.landed=0;st=moving?'fly':'hover';}
    else{
      if(!MS.perch&&!MS.none){
        var best=null,bd=(seasonName()==='winter'?90:30),L=perchList();
        L.forEach(function(q){var d=Math.hypot(q.x-P.x,q.z-P.z);if(d<bd){bd=d;best=q;}});
        if(best)MS.perch=best;else MS.none=true;
      }
      if(MS.perch){
        var ex=MS.perch.x-P.x,ez=MS.perch.z-P.z,dd=Math.hypot(ex,ez);
        if(dd>.25){
          var sp3=Math.min(5,2+dd*1.2);P.x+=ex/dd*sp3*dt;P.z+=ez/dd*sp3*dt;
          var ta=Math.atan2(ex,ez),da=ta-P.h;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;P.h+=da*Math.min(1,dt*8);
          st='fly';
        }else{
          P.x+=ex*Math.min(1,dt*6);P.z+=ez*Math.min(1,dt*6);MS.landed=Math.min(1,MS.landed+dt*1.4);st=MS.landed>.6?'feed':'hover';
        }
      }else st='hover';
    }
    if(P.idle<.05)MS.none=false;
    dogState=st;
    var landed=(st==='feed');
    var tgtH=landed?(MS.perch.y+.25):(st==='fly'?2.3:2.0+Math.sin(t*1.7)*.18);
    var kh=Math.min(1,dt*(landed?3:4));MS.h+=(tgtH-MS.h)*kh;
    var tgtFold=landed?.9:0;MS.fold+=(tgtFold-MS.fold)*Math.min(1,dt*(landed?4:8));
    var ph=t*(st==='fly'?26:22);
    var flap;
    if(landed){flap=Math.max(0,Math.sin(t*1.3)*Math.sin(t*.37))*.0+.06*Math.sin(t*2.1);if(Math.sin(t*.9)>.93)flap=Math.sin(t*30)*.4;}
    else flap=.12+.75*Math.sin(ph);
    a.wings.forEach(function(w){
      var tilt=-.55*MS.fold+flap*(1-MS.fold)+flap*.3*MS.fold;
      w.outer.rotation.z=w.s*tilt;
      w.wi.rotation.y=w.s*(MS.fold*1.45+(1-MS.fold)*(st==='fly'?.32:.05));
      w.fw.rotation.y=-w.s*(landed?0:.1)*Math.sin(ph+.6)*.5*0;
      w.fw.rotation.z=0;
    });
    a.inner.rotation.x=landed?.2:(st==='fly'?.22:-.32);
    a.inner.rotation.z=landed?0:Math.sin(t*1.3)*.05;
    a.abd.rotation.x=landed?.15:(st==='fly'?.05:.5)+Math.sin(t*3)*.02;
    a.head.rotation.x=landed?.5+Math.sin(t*1.1)*.06:0;
    MS.feed+=((landed?1:0)-MS.feed)*Math.min(1,dt*2.5);
    a.prob.scale.y=Math.max(.001,MS.feed*1.1*(MS.landed>.9?1:.3));
    a.prob.rotation.x=.9;
    a.ants.forEach(function(ag){var s=ag.userData.s;ag.rotation.x=.95+(landed?Math.sin(t*5+s)*.06:0);ag.rotation.z=-s*(.55+(landed?.1:0)+Math.sin(t*2+s)*.04);});
    a.legs.forEach(function(lg){
      var i=lg.userData.i,s=lg.userData.s,sweep=landed?(.3+(i-1)*.3):1.15;
      lg.rotation.x=sweep+(landed?0:Math.sin(t*5+i)*.05);
      lg.rotation.z=-s*(landed?.35:.15);
    });
    a.y=MS.h;
    a.sh.position.y=(.1-MS.h)/a.scl;
    var sc=Math.max(.45,1-MS.h*.12);a.sh.scale.set(1.3*sc,1.5*sc,1);a.sh.material.opacity=.26*sc;
  }

  function poseDog(a,moving,sw,dt,t){
    var st;
    if(moving||P.idle<1.2)st='stand';
    else if(P.idle>26)st='sleep';
    else{var c=(P.idle-1.2)%12;st=(c>5&&c<9.5)?'groom':'sit';}
    dogState=st;
    if(!moving&&P.idle>1.4){var dh0=-P.h;while(dh0>Math.PI)dh0-=6.2832;while(dh0<-Math.PI)dh0+=6.2832;P.h+=dh0*Math.min(1,dt*2.2);}
    var T2=TARGETS[st],k=Math.min(1,dt*(st==='sleep'?2.2:5));
    for(var key in T2)pose[key]+=(T2[key]-pose[key])*k;
    var br=Math.sin(t*(st==='sleep'?1.6:2.2))*(st==='sleep'?.035:.015);
    a.inner.rotation.x=pose.pitch;
    a.inner.position.y=pose.drop+(moving?Math.abs(Math.sin(P.phase))*.1:br);
    a.inner.position.z=-pose.pitch*.35;
    var scr=pose.scr*Math.sin(t*20)*.35;
    a.legs[0].rotation.x=sw;a.legs[1].rotation.x=-sw-pose.scr*(1.9+Math.sin(t*9)*.25);
    a.legs[2].rotation.x=-sw+pose.hind*(moving?0:1);
    a.legs[3].rotation.x=sw+pose.hind*(moving?0:1)+(scr!==0?-.35*pose.scr+scr:0);
    a.legs.forEach(function(l){l.scale.y=1-.62*pose.tuck;});
    a.tail.rotation.y=Math.sin(t*(moving?11:(st==='sleep'?.8:4.5)))*(moving?.5:(st==='sleep'?.1:.38));
    a.head.rotation.z=(moving?0:Math.sin(t*.8)*.1*(1-pose.tuck))+pose.tilt+(pose.scr?Math.sin(t*20)*.04*pose.scr:0);
    a.head.rotation.x=pose.nod;
    a.eyes.forEach(function(e){e.scale.y=e.userData.sy*(.1+.9*Math.min(1,pose.eye));});
    /* Zzz */
    var sleepy=pose.tuck>.7;
    zs.forEach(function(z,i){
      z.visible=sleepy;if(!sleepy)return;
      var ph=((t*.45)+i/3)%1;z.position.set(P.x+.9+ph*1.6,2.2+ph*2.6,P.z+.6);var sc=1.1+ph*1.5;z.scale.set(sc,sc,1);z.material.opacity=1-ph;
    });
  }


  /* ----- animaux compagnons : suivent l'animal dirigé ----- */
  var pets=[];
  function petClean(c){scene.remove(c.a.group);disposeTree(c.a.group);}
  function syncPets(keys){
    pets=pets.filter(function(c){if(keys.indexOf(c.key)<0){petClean(c);return false;}return true;});
    keys.forEach(function(k){
      if(!DOGS[k]||pets.some(function(c){return c.key===k;}))return;
      var a=makeDog(DOGS[k]);a.group.remove(a.lamp);scene.add(a.group);
      var ang=P.h+Math.PI+(pets.length%2?1:-1)*.8,d=3+pets.length*.4;
      var c={key:k,a:a,x:P.x+Math.sin(ang)*d,z:P.z+Math.cos(ang)*d,h:P.h,phase:0,idle:0,off:Math.random()*6,wait:Math.random()*3,goal:null,landOn:null,
        pose:{pitch:0,drop:0,hind:0,tuck:0,tilt:0,nod:0,eye:1,scr:0},mh:2.2,ms:0};
      pets.push(c);
    });
  }
  function petGoal(c){
    c.landOn=null;
    if(c.a.moth){
      var L=perchList();
      if(L.length&&Math.random()<.55){var q=L[Math.floor(Math.random()*L.length)];c.goal={x:q.x,z:q.z};c.landOn=q;return;}
    }
    for(var k=0;k<14;k++){
      var an=Math.random()*6.283,r=6+Math.random()*16,x=c.x+Math.sin(an)*r,z=c.z+Math.cos(an)*r;
      if(Math.hypot(x,z)>bound-4)continue;
      if(!c.a.moth){
        if(riverBlocked(x,z,.9))continue;
        var bad=false;
        for(var q2=0;q2<colliders.length;q2++){var cc=colliders[q2];if(x>cc.minx-1.4&&x<cc.maxx+1.4&&z>cc.minz-1.4&&z<cc.maxz+1.4){bad=true;break;}}
        if(bad)continue;
      }
      c.goal={x:x,z:z};return;
    }
    c.wait=2;
  }
  function stepPets(dt,t){
    pets.forEach(function(c,i){
      var a=c.a,moving=false,vx=0,vz=0,sp=a.moth?4.5:6.5,dd=0;
      if(c.wait>0){c.wait-=dt;if(c.wait<=0)c.goal=null;}
      if(!c.goal&&!(c.wait>0))petGoal(c);
      if(c.goal){
        var ex=c.goal.x-c.x,ez=c.goal.z-c.z;dd=Math.hypot(ex,ez);
        if(a.moth)sp=Math.min(5,2+dd*1.2);
        if(dd<(a.moth?.25:.6)){
          c.goal=null;
          c.wait=c.landOn?5+Math.random()*6:(a.moth?1+Math.random()*3:(Math.random()<.3?26+Math.random()*24:4+Math.random()*10));
        }else{moving=true;vx=ex/dd*sp;vz=ez/dd*sp;}
      }
      var ox=c.x,oz=c.z;c.x+=vx*dt;c.z+=vz*dt;
      if(!a.moth){
        if(riverBlocked(c.x,c.z,.3)){c.x=ox;c.z=oz;}
        var rr=.7;
        for(var q=0;q<colliders.length;q++){
          var cc=colliders[q];
          if(c.x>cc.minx-rr&&c.x<cc.maxx+rr&&c.z>cc.minz-rr&&c.z<cc.maxz+rr){
            var l1=c.x-(cc.minx-rr),r1=(cc.maxx+rr)-c.x,t1=c.z-(cc.minz-rr),b1=(cc.maxz+rr)-c.z,m=Math.min(l1,r1,t1,b1);
            if(m===l1)c.x=cc.minx-rr;else if(m===r1)c.x=cc.maxx+rr;else if(m===t1)c.z=cc.minz-rr;else c.z=cc.maxz+rr;
          }
        }
      }
      var m2=Math.hypot(c.x,c.z);if(m2>bound){c.x*=bound/m2;c.z*=bound/m2;}
      if(moving&&Math.hypot(c.x-ox,c.z-oz)<sp*dt*.3){c.stall=(c.stall||0)+dt;if(c.stall>.7){c.goal=null;c.stall=0;c.wait=.2;}}else c.stall=0;
      if(moving){var ta=Math.atan2(vx,vz),da=ta-c.h;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;c.h+=da*Math.min(1,dt*10);c.phase+=dt*sp*1.2;c.idle=0;}
      else c.idle+=dt;
      var sw=moving?Math.sin(c.phase)*.75:0;
      if(a.moth){
        var landed=!c.goal&&!!c.landOn&&c.wait>0&&dd<1;
        landed=!c.goal&&!!c.landOn&&c.wait>0;
        var tgtH=landed?(c.landOn.y+.25):(2+Math.sin(t*1.7+i)*.2+(moving?.3:0));
        c.mh+=(tgtH-c.mh)*Math.min(1,dt*(landed?3:4));
        c.fold=(c.fold||0)+((landed?.9:0)-(c.fold||0))*Math.min(1,dt*(landed?4:8));
        var fo=c.fold,fl=landed?.06*Math.sin(t*2.1):.12+.75*Math.sin(t*24+i);
        a.wings.forEach(function(w){w.outer.rotation.z=w.s*(-.55*fo+fl*(1-fo)+fl*.3*fo);w.wi.rotation.y=w.s*(fo*1.45+(1-fo)*(moving?.32:.05));});
        a.inner.rotation.x=landed?.2:(moving?.22:-.32);a.abd.rotation.x=(landed?.15:(moving?.05:.5))+Math.sin(t*3)*.02;
        a.head.rotation.x=landed?.5:0;
        c.feed=(c.feed||0)+((landed?1:0)-(c.feed||0))*Math.min(1,dt*2.5);
        a.prob.scale.y=Math.max(.001,c.feed*1.1);a.prob.rotation.x=.9;
        a.ants.forEach(function(ag){var s2=ag.userData.s;ag.rotation.x=.95;ag.rotation.z=-s2*(.55+Math.sin(t*2+s2)*.04);});
        a.legs.forEach(function(lg){var ii=lg.userData.i;lg.rotation.x=landed?(.3+(ii-1)*.3):1.15;lg.rotation.z=-lg.userData.s*(landed?.35:.15);});
        a.sh.position.y=(.1-c.mh)/a.scl;var sc=Math.max(.45,1-c.mh*.12);a.sh.scale.set(1.3*sc,1.5*sc,1);a.sh.material.opacity=.26*sc;
        a.group.position.set(c.x,c.mh,c.z);a.group.rotation.y=c.h;return;
      }
      var idl=c.idle+c.off,st;
      if(moving||c.idle<1.2)st='stand';else if(idl>28)st='sleep';else{var cy=(idl-1.2)%12;st=(cy>5&&cy<9.5)?'groom':'sit';}
      var T2=TARGETS[st],kk=Math.min(1,dt*(st==='sleep'?2.2:5)),pz=c.pose;
      for(var key in T2)pz[key]+=(T2[key]-pz[key])*kk;
      var br=Math.sin(t*(st==='sleep'?1.6:2.2)+i)*(st==='sleep'?.035:.015);
      a.inner.rotation.x=pz.pitch;
      a.inner.position.y=pz.drop+(moving?Math.abs(Math.sin(c.phase))*.1:br);
      a.inner.position.z=-pz.pitch*.35;
      var scr=pz.scr*Math.sin(t*20)*.35;
      a.legs[0].rotation.x=sw;a.legs[1].rotation.x=-sw-pz.scr*(1.9+Math.sin(t*9)*.25);
      a.legs[2].rotation.x=-sw+pz.hind*(moving?0:1);
      a.legs[3].rotation.x=sw+pz.hind*(moving?0:1)+(scr!==0?-.35*pz.scr+scr:0);
      a.legs.forEach(function(l){l.scale.y=1-.62*pz.tuck;});
      a.tail.rotation.y=Math.sin(t*(moving?11:(st==='sleep'?.8:4.5)))*(moving?.5:(st==='sleep'?.1:.38));
      a.head.rotation.z=(moving?0:Math.sin(t*.8)*.1*(1-pz.tuck))+pz.tilt+(pz.scr?Math.sin(t*20)*.04*pz.scr:0);
      a.head.rotation.x=pz.nod;
      a.eyes.forEach(function(e){e.scale.y=e.userData.sy*(.1+.9*Math.min(1,pz.eye));});
      a.group.position.set(c.x,0,c.z);a.group.rotation.y=c.h;
    });
  }

  /* ----- chemin : grille + recherche en largeur ----- */
  function findPath(tx,tz){
    var GC=1.5,N=Math.ceil(bound/GC)+2,Wd=2*N+1,blocked=new Uint8Array(Wd*Wd),i,j,k;
    function ci(v){return Math.max(0,Math.min(Wd-1,Math.round(v/GC)+N));}
    for(i=0;i<Wd;i++)for(j=0;j<Wd;j++){var wx=(i-N)*GC,wz=(j-N)*GC;if(Math.hypot(wx,wz)>bound-1||riverBlocked(wx,wz,.9))blocked[j*Wd+i]=1;}
    colliders.forEach(function(c){
      for(i=ci(c.minx-1.05);i<=ci(c.maxx+1.05);i++)for(j=ci(c.minz-1.05);j<=ci(c.maxz+1.05);j++){
        var wx=(i-N)*GC,wz=(j-N)*GC;
        if(wx>c.minx-1.05&&wx<c.maxx+1.05&&wz>c.minz-1.05&&wz<c.maxz+1.05)blocked[j*Wd+i]=1;
      }
    });
    var si=ci(P.x),sj=ci(P.z),gi=ci(tx),gj=ci(tz);
    blocked[sj*Wd+si]=0;
    if(blocked[gj*Wd+gi]){
      var best=null,bd=1e9;
      for(i=0;i<Wd;i++)for(j=0;j<Wd;j++)if(!blocked[j*Wd+i]){var dd=Math.hypot(i-gi,j-gj);if(dd<bd){bd=dd;best=[i,j];}}
      if(!best)return null;gi=best[0];gj=best[1];
    }
    var prev=new Int32Array(Wd*Wd).fill(-2),q=[sj*Wd+si],qi=0;prev[sj*Wd+si]=-1;
    var D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],goal=gj*Wd+gi;
    while(qi<q.length&&prev[goal]===-2){
      var cur2=q[qi++],cx2=cur2%Wd,cz2=(cur2-cx2)/Wd;
      for(k=0;k<8;k++){
        var nx=cx2+D[k][0],nz=cz2+D[k][1];if(nx<0||nz<0||nx>=Wd||nz>=Wd)continue;
        var ni=nz*Wd+nx;if(prev[ni]!==-2||blocked[ni])continue;
        if(k>3&&(blocked[cz2*Wd+nx]||blocked[nz*Wd+cx2]))continue;
        prev[ni]=cur2;q.push(ni);
      }
    }
    if(prev[goal]===-2)return null;
    var pts=[],c3=goal;while(c3!==-1){var cx3=c3%Wd;pts.push([(cx3-N)*GC,((c3-cx3)/Wd-N)*GC]);c3=prev[c3];}
    pts.reverse();
    function clear(a,b){var n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(GC*.5));for(var t=0;t<=n;t++){var x=a[0]+(b[0]-a[0])*t/n,z=a[1]+(b[1]-a[1])*t/n;if(blocked[ci(z)*Wd+ci(x)])return false;}return true;}
    var out=[],idx=0;
    while(idx<pts.length-1){var far=idx+1;for(var m=pts.length-1;m>idx+1;m--){if(clear(pts[idx],pts[m])){far=m;break;}}out.push(pts[far]);idx=far;}
    return out;
  }
  function setTarget(x,z,tb){
    var path=findPath(x,z);P.tb=tb||null;
    if(!path||!path.length){P.tx=x;P.tz=z;P.path=null;return;}
    var f=path.shift();P.tx=f[0];P.tz=f[1];P.path=path;
  }

  /* ----- entrées ----- */
  var keys={},joy={x:0,y:0},zoom=1,active=false,raf=0,last=0,cur=null,frame=0;
  function typing(){var e=document.activeElement;return e&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName);}
  var KMAP={arrowup:'u',w:'u',z:'u',arrowdown:'d',s:'d',arrowleft:'l',a:'l',q:'l',arrowright:'r',d:'r'};
  window.addEventListener('keydown',function(e){
    if(!active||typing())return;
    var k=KMAP[e.key.toLowerCase()];
    if(k){keys[k]=true;P.tx=null;e.preventDefault();}
  });
  window.addEventListener('keyup',function(e){var k=KMAP[e.key.toLowerCase()];if(k)keys[k]=false;});
  window.addEventListener('blur',function(){keys={};});

  var lavaBtn=document.createElement('button');lavaBtn.type='button';lavaBtn.textContent='🌋 Envoyer un monsieur';lavaBtn.setAttribute('aria-label','Envoyer un monsieur dans la lave');
  lavaBtn.style.cssText='position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:none;z-index:6;padding:11px 16px;border-radius:999px;border:2px solid #ffb02a;background:rgba(48,14,6,.9);color:#ffe0a0;font:700 14px system-ui,sans-serif;box-shadow:0 0 18px rgba(255,120,20,.55);touch-action:manipulation;white-space:nowrap';
  lavaBtn.addEventListener('pointerdown',function(e){e.stopPropagation();});
  lavaBtn.addEventListener('click',function(e){e.stopPropagation();lavaBtnPress();});
  host.appendChild(lavaBtn);
  var jb=document.createElement('div');jb.className='world-joy';jb.innerHTML='<i></i>';host.appendChild(jb);
  var knob=jb.firstChild,jid=null;
  function jset(e){
    var r=jb.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,m=Math.hypot(dx,dy),mx=r.width/2-14;
    if(m>mx){dx=dx/m*mx;dy=dy/m*mx;}
    knob.style.transform='translate('+dx+'px,'+dy+'px)';joy.x=dx/mx;joy.y=-dy/mx;P.tx=null;
  }
  jb.addEventListener('pointerdown',function(e){jid=e.pointerId;jb.setPointerCapture(jid);jset(e);e.preventDefault();e.stopPropagation();});
  jb.addEventListener('pointermove',function(e){if(e.pointerId===jid)jset(e);});
  function jend(e){if(e.pointerId!==jid)return;jid=null;joy.x=joy.y=0;knob.style.transform='';}
  jb.addEventListener('pointerup',jend);jb.addEventListener('pointercancel',jend);

  var ray=new T.Raycaster(),ndc=new T.Vector2(),gp=new T.Plane(new T.Vector3(0,1,0),0),down=null;
  cv.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY,t:Date.now()};});
  cv.addEventListener('pointerup',function(e){
    if(!down)return;var mv=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=Date.now()-down.t;down=null;
    if(mv>8||dt>450)return;
    var r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));
    ray.setFromCamera(ndc,camera);
    var hit=ray.intersectObjects(pickables,false)[0];
    if(hit&&hit.object.userData.b){var bb=hit.object.userData.b;setTarget(bb.door.x,bb.door.z,bb);return;}
    var pt=new T.Vector3();if(ray.ray.intersectPlane(gp,pt)){var m=Math.hypot(pt.x,pt.z);if(m>bound){pt.x*=bound/m;pt.z*=bound/m;}setTarget(pt.x,pt.z,null);}
  });
  cv.addEventListener('wheel',function(e){if(!active)return;e.preventDefault();zoom=Math.max(.55,Math.min(1.7,zoom+(e.deltaY>0?.08:-.08)));},{passive:false});

  /* mini-carte */
  var mm=document.createElement('canvas');mm.className='world-mm';mm.width=240;mm.height=240;mm.setAttribute('aria-hidden','true');host.appendChild(mm);
  function drawMap(){
    var g=mm.getContext('2d'),W=240,s=(W/2-8)/bound;g.clearRect(0,0,W,W);
    g.fillStyle='rgba(134,204,93,.88)';g.beginPath();g.arc(W/2,W/2,W/2-2,0,6.283);g.fill();g.strokeStyle='#fff6dc';g.lineWidth=4;g.stroke();
    function X(x){return W/2+x*s;}
    g.strokeStyle='#5ab8f0';g.lineWidth=RW*s;g.beginPath();g.arc(W/2,W/2,RR*s,0,6.283);g.stroke();
    minimapInfo.forEach(function(d){g.fillStyle='rgba(255,246,220,.55)';g.strokeStyle=hex(d.c);g.lineWidth=2;g.fillRect(X(d.x-d.F/2),X(d.z-d.F/2),d.F*s,d.F*s);g.strokeRect(X(d.x-d.F/2),X(d.z-d.F/2),d.F*s,d.F*s);});
    buildings.forEach(function(b){g.fillStyle=(cur&&cur===b)?'#fff':hex(b.col);g.strokeStyle='#5a4030';g.lineWidth=1;var r=(cur&&cur===b)?5.5:3.6;g.beginPath();g.arc(X(b.cx),X(b.cz),r,0,6.283);g.fill();g.stroke();});
    g.save();g.translate(X(P.x),X(P.z));g.rotate(-P.h+Math.PI);g.fillStyle='#ff5a5a';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(-6,6);g.closePath();g.fill();g.stroke();g.restore();
  }

  /* ----- boucle ----- */
  function size(){
    var w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  if(window.ResizeObserver)new ResizeObserver(size).observe(host);
  window.addEventListener('resize',size);

  function step(dt){
    var sp2=9,moving=false,vx=0,vz=0,mag=0;
    var ix=(keys.r?1:0)-(keys.l?1:0)+joy.x,iz=(keys.d?1:0)-(keys.u?1:0)-joy.y,il=Math.hypot(ix,iz);
    if(il>.12){P.tb=null;P.tx=null;P.path=null;mag=Math.min(1,il);vx=ix/il*sp2*mag;vz=iz/il*sp2*mag;moving=true;}
    else if(P.tx!=null){
      var ex=P.tx-P.x,ez=P.tz-P.z,dd=Math.hypot(ex,ez);
      if(dd<.8){if(P.path&&P.path.length){var nw=P.path.shift();P.tx=nw[0];P.tz=nw[1];}else{P.tx=null;}}else{vx=ex/dd*sp2;vz=ez/dd*sp2;moving=true;mag=1;}
    }
    var ox=P.x,oz=P.z;P.x+=vx*dt;P.z+=vz*dt;
    if(riverBlocked(P.x,P.z,.3)){
      var rl=Math.hypot(ox,oz)||1,nxr=ox/rl,nzr=oz/rl,vn=vx*nxr+vz*nzr,tx2=vx-vn*nxr,tz2=vz-vn*nzr;
      P.x=ox+tx2*dt;P.z=oz+tz2*dt;
      if(riverBlocked(P.x,P.z,.3)){P.x=ox;P.z=oz;}
    }
    var rr=.9;
    for(var i=0;i<colliders.length;i++){
      var c=colliders[i];
      if(P.x>c.minx-rr&&P.x<c.maxx+rr&&P.z>c.minz-rr&&P.z<c.maxz+rr){
        var pl2=P.x-(c.minx-rr),pr=(c.maxx+rr)-P.x,pt2=P.z-(c.minz-rr),pb=(c.maxz+rr)-P.z,m=Math.min(pl2,pr,pt2,pb);
        if(m===pl2)P.x=c.minx-rr;else if(m===pr)P.x=c.maxx+rr;else if(m===pt2)P.z=c.minz-rr;else P.z=c.maxz+rr;
      }
    }
    var m2=Math.hypot(P.x,P.z);if(m2>bound){P.x*=bound/m2;P.z*=bound/m2;}
    if(moving){var ta=Math.atan2(vx,vz),da=ta-P.h;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;P.h+=da*Math.min(1,dt*12);P.phase+=dt*sp2*1.25*Math.max(.5,mag);P.idle=0;}
    else P.idle+=dt;
    var a=avatar,sw=moving?Math.sin(P.phase)*.75:0;
    if(a.moth)poseMoth(a,moving,dt,performance.now()/1000);else poseDog(a,moving,sw,dt,performance.now()/1000);
    a.group.position.set(P.x,a.moth?a.y:0,P.z);a.group.rotation.y=P.h;
    stepPets(dt,performance.now()/1000);
  }

  function proximity(){
    var best=null,bd=1e9;
    buildings.forEach(function(b){
      var ex=Math.max(Math.abs(P.x-b.cx)-b.w/2,0),ez=Math.max(Math.abs(P.z-b.cz)-b.d/2,0),dd=Math.hypot(ex,ez);b._d=dd;
      if(dd<bd){bd=dd;best=b;}
    });
    if(P.tb&&P.tb._d<5.5){best=P.tb;bd=P.tb._d;}
    var lim=(cur&&best===cur)?5.6:4.2,next=(best&&bd<lim)?best:null;
    if(next!==cur){cur=next;if(opts.onNear)opts.onNear(cur?cur.item:null);}
  }

  function loop(ts){
    raf=requestAnimationFrame(loop);
    var dt=Math.min(.05,(ts-last)/1000||.016);last=ts;frame++;
    step(dt);proximity();
    var t=ts/1000;
    fountainTick(t);
    riverGlint.material.opacity=.14+Math.sin(t*1.5)*.06;
    anims.forEach(function(an){
      if(an.t==='spin'){an.m.rotation.y=t*1.1;if(an.bob)an.m.position.y=an.y0+Math.sin(t*2)*.35;}
      else if(an.t==='smoke'){var p=((t*.35)+an.m.userData.ph)%1;an.m.position.set(an.x0+p*.8,an.y0+p*3,an.z0);an.m.scale.setScalar(.6+p*1.1);an.m.material.opacity=.5*(1-p);}
      else if(an.t==='lot')an.m.material.opacity=.22+Math.sin(t*2)*.14;
      else if(an.t==='lava'){
        an.m1.map&&0;lavaTexA.offset.set(t*.012,t*.008);lavaTexB.offset.set(-t*.025,t*.02);an.m2.opacity=.55+Math.sin(t*1.7)*.2;
        an.li.intensity=(modeName==='night'?1.7:modeName==='dusk'?1.2:.8)+Math.sin(t*3.1)*.12;
        an.bubs.forEach(function(b){var u=((t*.35+b.userData.ph)%2.2);b.position.set(b.userData.x,.35,b.userData.z);b.scale.setScalar(u<1.6?Math.sin(u/1.6*1.57)*.55+.001:.001);b.scale.y=b.scale.x*.7;});
        an.emb.forEach(function(e){var u=(t*.18+e.userData.ph)%1;e.position.set(e.userData.x+e.userData.dx*u,.5+u*5.5,e.userData.z+e.userData.dz*u);e.material.opacity=1-u;e.scale.setScalar(1-u*.6);});
      }
      else if(an.t==='flag'){
        var P2=an.m.geometry.attributes.position,A=P2.array,B=an.base,
            gust=.8+.25*Math.sin(t*.45+an.ph)+.15*Math.sin(t*1.3+an.ph*2),sp=4.6+gust*2.2;
        for(var fi=0;fi<A.length;fi+=3){
          var bx=B[fi]-.14,by2=B[fi+1],u=Math.max(0,bx/an.FW);
          var amp=(.05+.7*u)*gust;
          A[fi+2]=Math.sin(bx*1.25-t*sp+an.ph)*amp+Math.sin(bx*.55+by2*.9-t*sp*.6)*.16*u*gust;
          A[fi]=B[fi]-Math.abs(A[fi+2])*.09;
          A[fi+1]=by2-u*u*.35*(1.1-gust*.5)+Math.sin(bx*.9-t*sp*.8)*.05*u;
        }
        P2.needsUpdate=true;an.m.geometry.computeVertexNormals();
      }
      else if(an.t==='pool'){if(!an.ice){an.m.material.map.offset.set(t*.03,t*.018);an.floats.forEach(function(f){var o=f[0];o.position.set(f[1]+Math.sin(t*f[3]+f[7])*f[5],.36+Math.sin(t*2+f[7])*.025,f[2]+Math.cos(t*f[4]+f[7])*f[6]*.8);o.rotation.y=t*.25+f[7];});}}
    });
    updVillagers(dt,t);updVisitors(dt,t);updBubbles(t);
    if(SN){var sa=snowGeo.attributes.position.array;for(var si=0;si<snowN;si++){sa[si*3+1]-=dt*(3.2+(si%5)*.5);sa[si*3]+=Math.sin(t*.8+snowSeed[si])*dt*.6;if(sa[si*3+1]<0){sa[si*3+1]=45;}}snowGeo.attributes.position.needsUpdate=true;snowPts.position.set(camera.position.x,0,camera.position.z-18);}
    clouds.children.forEach(function(cg){cg.position.x+=dt*1.6;if(cg.position.x>260)cg.position.x=-260;});
    buildings.forEach(function(b){
      var near=b._d<30||b===cur;if(b.label.visible!==near)b.label.visible=near;
      b.ring.material.opacity=b===cur?(.6+Math.sin(t*5)*.25):0;
      if(b.todoTag)b.todoTag.visible=near;
    });
    var z=zoom;
    signs.forEach(function(sg){var dx=sg.position.x-camera.position.x,dz=sg.position.z-camera.position.z,dd=Math.hypot(dx,dz,sg.position.y-camera.position.y);sg.visible=dd>30;});
    camera.position.x+=((P.x)-camera.position.x)*Math.min(1,dt*5);
    camera.position.z+=((P.z+20*z)-camera.position.z)*Math.min(1,dt*5);
    camera.position.y+=((21*z)-camera.position.y)*Math.min(1,dt*5);
    camera.lookAt(camera.position.x,.5,camera.position.z-26*z);
    if(frame%2===0)drawMap();
    renderer.render(scene,camera);
  }
  function start(){if(raf)return;size();last=performance.now();camera.position.set(P.x,21,P.z+20);raf=requestAnimationFrame(loop);}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=0;}keys={};joy.x=joy.y=0;}

  var lastItems=opts.items||[];
  function buildingsToItems(){return lastItems;}
  layout(lastItems);
  buildVill((opts.people&&opts.people.length)?opts.people.map(personFromDoc):VPAL);

  return {
    setData:function(items){lastItems=items;layout(items);cur=null;if(opts.onNear)opts.onNear(null);},
    setAvatar:setAvatar,
    getAvatar:function(){return avatarKey;},
    buildingsInfo:function(){return buildings.map(function(b){return {id:b.id,cx:b.cx,cz:b.cz};});},
    setAnimals:function(keys,ctrl){if(!DOGS[ctrl])return;if(ctrl!==avatarKey)setAvatar(ctrl);syncPets((keys||[]).filter(function(k){return k!==ctrl;}));},
    getAnimals:function(){return {ctrl:avatarKey,pets:pets.map(function(c){return c.key;}),pos:pets.map(function(c){return [Math.round(c.x),Math.round(c.z),c.goal?1:0,Math.round(c.idle)];})};},
    setTime:function(m){modeSel=(m==='day'||m==='dusk'||m==='night')?m:'auto';applyMode();},
    getTime:function(){return {sel:modeSel,mode:modeName};},
    setSeason:function(m){seasonSel=(m==='spring'||m==='summer'||m==='autumn'||m==='winter')?m:'auto';layout(lastItems);dressVillagers();},
    setWeather:function(m){wxSel=(m==='snow'||m==='clear')?m:'auto';layout(buildingsToItems());},
    _vill:function(){return vill;},
    _act:function(i,k){return startAct(vill[i],k,16,performance.now()/1000);},
    _meet:function(a,b){planMeet(performance.now()/1000);return meet;},
    _split:function(){planSplit(performance.now()/1000);},
    _social:function(){return {lastMet:lastMet,meet:meet,socT:socT};},
    setPeople:function(list){buildVill((list&&list.length)?list.map(personFromDoc):VPAL);},
    getState:function(){return {dog:dogState,snow:SN,villagers:vill.length,season:seasonName()};},
    idleFor:function(sec){P.idle=sec;},
    _startPool:function(){poolT=-1;},
    _startLava:function(){lavaT=-1;},
    sendVisitor:function(){lavaBtnPress();},
    _visitors:function(){return vis;},
    zoomBy:function(d){zoom=Math.max(.55,Math.min(1.7,zoom+d));},
    setActive:function(on){active=!!on;if(on)start();else stop();},
    goTo:function(id){var b=buildings.filter(function(x){return x.id===id;})[0];if(b){setTarget(b.door.x,b.door.z,b);}},
    snapshot:function(){return {x:P.x,z:P.z,near:cur&&cur.item&&cur.item.id,count:buildings.length,bound:bound};},
    teleport:function(x,z){P.x=x;P.z=z;P.tx=null;P.path=null;},
    avatars:Object.keys(DOGS).map(function(k){return {key:k,name:DOGS[k].name};})
  };
}
window.CockpitWorld={create:create};
})();
