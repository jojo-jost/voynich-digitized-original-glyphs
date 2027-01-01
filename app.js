'use strict';
/* Everything shown here is read from the published text files in data/pages. No server, no tracking, no sign-in. */
const $=i=>document.getElementById(i),INK=[24,21,16],HUES=[[206,44,40],[31,105,175],[190,110,0],[135,85,180],[20,125,150],[200,45,130]];
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const i in a){const v=a[i];if(i==='text')e.textContent=v;else if(i.startsWith('on'))e.addEventListener(i.slice(2),v);else if(i.startsWith('aria-'))e.setAttribute(i,v);else if(v===true)e.setAttribute(i,'');else if(v!==false&&v!=null)e.setAttribute(i,v)}e.append(...k);return e};
const num=n=>n.toLocaleString('en-US'),mb=b=>b>1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
let IX=null,CUR=null;const PAGES=new Map(),PHOTOS=new Map();
let toastT;const toast=s=>{$('toast').textContent=s;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',5000)};

/* ---------- reading the three-level file ---------- */
const runs=s=>{const R=[];s.split('/').forEach((row,y)=>{if(row.trim())for(const r of row.trim().split(' ')){const [a,b]=r.split('-');R.push(y,+a,+(b??a))}});return R};
function parse(p,t){
  const [one,rest]=t.split('## LEVEL 2'),[two,three]=rest.split('## LEVEL 3'),G=[],byId=new Map(),W=[],wk=new Map(),lines=[];
  const rows=two.split('\n').filter(l=>/^f\w+_/.test(l)).map(l=>l.split('\t'));
  for(const m of rows){const wid=m[0].split('_').slice(0,2).join('_'),key=m[1]+'|'+wid;let w=wk.get(key);if(!w){w={id:wid,line:m[1],word:m[2],gl:[],mark:''};wk.set(key,w);W.push(w)}
    const g={i:G.length+1,id:m[0],n:m[3],m,w,r:null};G.push(g);w.gl.push(g);byId.set(g.id,g)}
  for(const l of three.split('\n')){if(!/^f\w+_/.test(l))continue;const c=l.split('\t'),g=byId.get(c[0]);if(!g||!c[4])continue;g.x=+c[2];g.y=+c[3];g.r=runs(c[4]);g.wd=1;g.h=1;for(let i=0;i<g.r.length;i+=3){g.wd=Math.max(g.wd,g.r[i+2]+1);g.h=Math.max(g.h,g.r[i]+1)}}
  const byLine=new Map();for(const w of W){if(!byLine.has(w.line))byLine.set(w.line,[]);byLine.get(w.line).push(w)}
  for(const b of one.split('\n\n')){const h=b.match(/^(f\w+)\.(\S*)(.*)\n/);if(!h)continue;const get=k=>(b.match(new RegExp('^'+k+'  (.*)$','m'))||[])[1]||'',ws=byLine.get(h[2])||[],L=get('L');
    const T=L.replace(/\([^)]*\)/g,'').replace(/\[illegible\]/g,'').split(' ').filter(x=>x&&!/^-?\d+\.\d\d$|^\?$/.test(x));let j=0;
    for(const w of ws){const m=(T[j]||'').match(/^(.*?)(\^?)$/);if(m&&m[1]===w.word){w.mark=m[2];j++}}
    lines.push({no:h[2],ws,L,bad:L.includes('[illegible]')})}
  return{p,G,W,byId,lines}}
async function getPage(p){let P=PAGES.get(p);if(P)return P;const r=await fetch(`data/pages/${p}.txt`,{cache:'no-cache'});if(!r.ok)throw new Error('The file of this page could not be loaded ('+r.status+').');P=parse(p,await r.text());P.d=IX.pages.find(x=>x.p===p);while(PAGES.size>3)PAGES.delete(PAGES.keys().next().value);PAGES.set(p,P);return P}
function photo(s){let q=PHOTOS.get(s);if(!q){q=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{PHOTOS.delete(s);no(new Error('The photograph could not be loaded.'))};i.src=`photos/${s}.webp`});PHOTOS.set(s,q);while(PHOTOS.size>4)PHOTOS.delete(PHOTOS.keys().next().value)}return q}
const photosOf=d=>Promise.all(d.ph.map(async f=>({im:await photo(f[0]),x:f[1],y:f[2],w:f[4]/f[3],h:f[5]/f[3]})));
/* a glyph (or run list) as a small coloured picture */
function shape(r,w,h,c,a=255){const k=el('canvas');k.width=w;k.height=h;const x=k.getContext('2d'),im=x.createImageData(w,h),D=new Uint32Array(im.data.buffer),v=(a<<24|c[2]<<16|c[1]<<8|c[0])>>>0;for(let i=0;i<r.length;i+=3)D.fill(v,r[i]*w+r[i+1],r[i]*w+r[i+2]+1);x.putImageData(im,0,0);return k}
const wordBox=w=>{const g=w.gl.filter(g=>g.r);if(!g.length)return null;const a=Math.min(...g.map(g=>g.x)),b=Math.min(...g.map(g=>g.y));return[a,b,Math.max(...g.map(g=>g.x+g.wd))-a,Math.max(...g.map(g=>g.y+g.h))-b]};

/* ---------- light table: photograph on the left of the handle, digitized ink on the right ---------- */
class Stage{
  constructor(box,o={}){this.box=box;this.o=o;this.can=el('canvas');this.x=this.can.getContext('2d');this.tip=el('div',{class:'tip',hidden:true});this.wait=el('div',{class:'wait',role:'status',hidden:true});
    this.wipe=el('button',{class:'wipe',type:'button',role:'slider','aria-label':'Slide between photograph and digitized ink','aria-valuemin':0,'aria-valuemax':100});this.at=.5;this.mode=o.mode||'ink';this.back=true;this.colour=false;this.t=0;this.v={x:0,y:0,z:1};this.sel=null;this.hov=null;
    box.append(this.can,this.wipe,this.tip,this.wait);this.ro=new ResizeObserver(()=>this.size());this.ro.observe(box);this.hands()}
  size(){const r=this.box.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,devicePixelRatio||1),ow=this.w,oh=this.h;this.w=r.width;this.h=r.height;this.d=d;this.can.width=Math.round(r.width*d);this.can.height=Math.round(r.height*d);if(this.P){if(!ow||this.fitted)this.refit();else{this.v.x+=(ow-this.w)/2/this.v.z;this.v.y+=(oh-this.h)/2/this.v.z}}this.draw()}
  async show(p){const n=this.job=(this.job||0)+1;this.wait.hidden=false;this.wait.textContent=`Loading ${p} …`;try{const P=await getPage(p);if(n!==this.job)return null;const F=await photosOf(P.d);if(n!==this.job)return null;this.P=P;this.F=F;this.sel=this.hov=null;this.bake();this.size();this.refit();this.wait.hidden=true;return P}catch(e){if(n===this.job)this.wait.textContent=e.message+' Please try again.';throw e}}
  bake(){const b=this.P.d.b,m=8,W=b[2]-b[0]+2*m,H=b[3]-b[1]+2*m,s=W*H>12e6?.5:1,w=Math.ceil(W*s),h=Math.ceil(H*s);this.k={x:b[0]-m,y:b[1]-m,s,w,h};const c=el('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),D=new Uint32Array(im.data.buffer),O=new Uint16Array(w*h);
    for(const g of this.P.G){if(!g.r)continue;const q=this.colour?HUES[g.i%HUES.length]:INK,v=(255<<24|q[2]<<16|q[1]<<8|q[0])>>>0,ox=g.x-this.k.x,oy=g.y-this.k.y;for(let i=0;i<g.r.length;i+=3){const y=(oy+g.r[i])*s|0,a=(ox+g.r[i+1])*s|0,e=((ox+g.r[i+2])*s|0)+1;D.fill(v,y*w+a,y*w+e);O.fill(g.i,y*w+a,y*w+e)}}
    x.putImageData(im,0,0);this.ink=c;this.own=O}
  refit(){const b=this.P.d.v;const pad=20,z=Math.min(this.w/(b[2]-b[0]+2*pad),this.h/(b[3]-b[1]+2*pad));this.v={z,x:(b[0]+b[2])/2-this.w/2/z,y:(b[1]+b[3])/2-this.h/2/z};this.fitted=true;this.draw()}
  zoom(f,cx=this.w/2,cy=this.h/2){const v=this.v,z=Math.max(.05,Math.min(8,v.z*f)),x=v.x+cx/v.z,y=v.y+cy/v.z;this.v={z,x:x-cx/z,y:y-cy/z};this.fitted=false;this.draw()}
  goTo(g,near){const b=g.r?[g.x,g.y,g.wd,g.h]:wordBox(g.w);if(!b)return;const z=near?Math.max(this.v.z,Math.min(1.6,this.w/420)*18/this.P.d.U):this.v.z,sx=(b[0]+b[2]/2-this.v.x)*this.v.z,sy=(b[1]+b[3]/2-this.v.y)*this.v.z;if(near||sx<40||sy<40||sx>this.w-40||sy>this.h-40){const cx=this.mode==='both'?(this.at>.3?this.at/2:(1+this.at)/2):.5;this.v={z,x:b[0]+b[2]/2-this.w*cx/z,y:b[1]+b[3]/2-this.h/2/z};this.fitted=false}this.draw()}
  draw(){if(this.q)return;this.q=requestAnimationFrame(()=>{this.q=0;this.paint()})}
  paint(){const{x,v,w,h,d}=this;if(!this.P||!w)return;const cut=this.mode==='photo'||this.mode==='grow'?w:this.mode==='ink'?0:this.at*w,T=()=>x.setTransform(v.z*d,0,0,v.z*d,-v.x*v.z*d,-v.y*v.z*d);x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
    if(cut>0){x.save();x.beginPath();x.rect(0,0,cut,h);x.clip();T();x.imageSmoothingQuality='high';for(const f of this.F)x.drawImage(f.im,f.x,f.y,f.w,f.h);if(this.colour&&this.mode==='photo'){x.globalAlpha=.6;x.drawImage(this.ink,this.k.x,this.k.y,this.k.w/this.k.s,this.k.h/this.k.s)}
      if(this.mode==='grow'){const t=1-this.t,fill=(o,c,a)=>{x.globalCompositeOperation=o;x.fillStyle=c;x.globalAlpha=a;for(const f of this.F)x.fillRect(f.x,f.y,f.w,f.h)};if(this.back){fill('saturation','#808080',t);fill('source-over','#f7f7f5',.6*t)}else fill('source-over','#f7f7f5',t);x.globalCompositeOperation='source-over';x.globalAlpha=t;x.drawImage(this.ink,this.k.x,this.k.y,this.k.w/this.k.s,this.k.h/this.k.s);x.globalAlpha=1}
      x.restore()}
    if(cut<w){x.save();x.beginPath();x.rect(cut,0,w-cut,h);x.clip();x.imageSmoothingQuality='high';if(this.back){T();for(const f of this.F)x.drawImage(f.im,f.x,f.y,f.w,f.h);for(const[o,c]of[['saturation','#808080'],['source-over','rgba(247,247,245,.6)']]){x.globalCompositeOperation=o;x.fillStyle=c;for(const f of this.F)x.fillRect(f.x,f.y,f.w,f.h)}}else{T();x.fillStyle='#f7f7f5';for(const f of this.F)x.fillRect(f.x,f.y,f.w,f.h)}x.drawImage(this.ink,this.k.x,this.k.y,this.k.w/this.k.s,this.k.h/this.k.s);x.restore()}
    T();const lit=(g,c,a)=>{if(g.r)x.drawImage(shape(g.r,g.wd,g.h,c,a),g.x,g.y)};if(this.hov)for(const g of this.hov.w.gl)lit(g,[226,72,45],150);if(this.sel){const b=wordBox(this.sel.w);if(b){x.strokeStyle='#e2482d';x.lineWidth=2/v.z;const m=6+4/v.z;x.strokeRect(b[0]-m,b[1]-m,b[2]+2*m,b[3]+2*m)}lit(this.sel,[226,60,35],220)}
    this.wipe.hidden=this.mode!=='both';this.wipe.style.left=cut+'px';this.wipe.setAttribute('aria-valuenow',Math.round(this.at*100))}
  hit(px,py){const k=this.k,v=this.v,X=(v.x+px/v.z-k.x)*k.s,Y=(v.y+py/v.z-k.y)*k.s,r=Math.min(14,Math.max(4,6/v.z*k.s));let best=0,bd=1e9;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const x=X+i|0,y=Y+j|0,q=i*i+j*j;if(x>=0&&y>=0&&x<k.w&&y<k.h&&q<bd&&this.own[y*k.w+x]){best=this.own[y*k.w+x];bd=q}}return best?this.P.G[best-1]:null}
  hands(){const c=this.can,Q=new Map();let moved=0,last=null;const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    c.addEventListener('pointerdown',e=>{if(!this.P)return;c.setPointerCapture(e.pointerId);Q.set(e.pointerId,at(e));moved=0;last=null});
    c.addEventListener('pointermove',e=>{if(!this.P)return;const p=at(e);if(!Q.size){const g=this.hit(...p);if(g!==this.hov){this.hov=g;this.draw()}this.tip.hidden=!g;if(g){this.tip.textContent=g.w.word;this.tip.style.left=Math.min(p[0]+14,this.w-this.tip.offsetWidth-6)+'px';this.tip.style.top=Math.max(4,p[1]-38)+'px'}return}
      if(!Q.has(e.pointerId))return;const o=Q.get(e.pointerId);Q.set(e.pointerId,p);if(Q.size===2){const [a,b]=[...Q.values()],D=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last)this.zoom(D/last,(a[0]+b[0])/2,(a[1]+b[1])/2);last=D;moved=99;return}
      moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);if(moved>4){this.v.x-=(p[0]-o[0])/this.v.z;this.v.y-=(p[1]-o[1])/this.v.z;this.fitted=false;this.tip.hidden=true;this.draw()}});
    const up=e=>{if(!Q.delete(e.pointerId))return;last=null;if(e.type==='pointerup'&&moved<=4&&this.P){const g=this.hit(...at(e));if(g&&this.o.pick)this.o.pick(g)}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',()=>{if(this.hov){this.hov=null;this.tip.hidden=true;this.draw()}});
    c.addEventListener('wheel',e=>{if(!this.P||this.o.calm&&!e.ctrlKey)return;e.preventDefault();this.zoom(Math.exp(-e.deltaY*(e.deltaMode?.05:.0016)),...at(e))},{passive:false});
    let on=false;const s=this.wipe;s.addEventListener('pointerdown',e=>{on=true;this.touched=true;s.setPointerCapture(e.pointerId)});s.addEventListener('pointermove',e=>{if(on){this.at=Math.max(0,Math.min(1,at(e)[0]/this.w));this.draw()}});for(const n of['pointerup','pointercancel'])s.addEventListener(n,()=>on=false);
    s.addEventListener('keydown',e=>{const k={ArrowLeft:-.04,ArrowRight:.04}[e.key];if(k){e.preventDefault();this.touched=true;this.at=Math.max(0,Math.min(1,this.at+k));this.draw()}})}
}

/* ---------- light and dark ---------- */
{const R=document.documentElement,dark=()=>R.dataset.theme?R.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches,say=()=>$('theme').textContent=dark()?'Light mode':'Dark mode';try{const t=localStorage.getItem('vdog.theme');if(t)R.dataset.theme=t}catch(e){}
$('theme').onclick=()=>{R.dataset.theme=dark()?'light':'dark';try{localStorage.setItem('vdog.theme',R.dataset.theme)}catch(e){}say()};say();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',say);new MutationObserver(say).observe(R,{attributeFilter:['data-theme']})}

/* ---------- start page ---------- */
const HERO=['f33v'];let hero=null;
function home(){
  const t=IX.totals;document.querySelectorAll('[data-n]').forEach(e=>e.textContent=num(t[e.dataset.n]));document.querySelectorAll('[data-v]').forEach(e=>e.textContent=IX.version);document.querySelectorAll('[data-d]').forEach(e=>e.textContent=IX.date);
  $('sheet').append(...IX.pages.map(d=>el('a',{href:'#'+d.p,'data-p':d.p,title:`${num(d.w)} words, ${num(d.g)} glyphs`},el('img',{src:`data/thumbs/${d.p}.webp`,alt:'',loading:'lazy',width:d.tw,height:d.th}),el('span',{},d.p,''))));sheet(0);
  $('types').append(...IX.types.map(([n,c])=>el('button',{type:'button','data-g':n,'aria-pressed':'false',onclick:()=>{location.hash='glyph-'+n}},n,el('small',{text:num(c)}))));
  const F=[['_three_levels_complete.zip','Everything','All three levels for all pages: the reading, the measurements and the exact ink shape of every glyph.'],['_reading_and_measurements.zip','Reading and measurements','Levels 1 and 2 for all pages. Much smaller, without the exact shapes.'],['_reading_all_pages.txt','Reading only','Level 1 for all pages in one text file.']];
  $('files').append(...F.map(([s,h,p])=>{const n=IX.version+s;return el('div',{},el('div',{class:'t'},el('h3',{text:h}),el('p',{text:p})),el('span',{text:`${mb(IX.files[n])}, ${IX.date}`}),el('a',{class:'btn main',href:'downloads/'+n,download:n,text:'Download','aria-label':`Download ${h}`}))}))}
async function startHero(){if(hero)return;hero=new Stage($('herostage'),{calm:true,mode:'both',pick:g=>location.hash=g.id});$('openhero').href='#'+HERO[0];try{await hero.show(...HERO)}catch(e){return}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const t0=performance.now(),go=t=>{if(hero.touched)return;const q=Math.min(1,(t-t0)/2600);hero.at=.8-.3*(1-(1-q)**3);hero.draw();if(q<1)requestAnimationFrame(go)};requestAnimationFrame(go)}
let ALL=null,findT;$('find').addEventListener('input',()=>{clearTimeout(findT);findT=setTimeout(find,220)});
/* the overview shows 11 pages at a time, of all pages or of those that were found */
const SH=11;let S0=0;function sheet(s){const A=[...$('sheet').children],V=A.filter(a=>!a.off);S0=Math.max(0,Math.min(s,V.length-1));A.forEach(a=>a.hidden=true);const W=V.slice(S0,S0+SH);W.forEach(a=>a.hidden=false);$('snav').hidden=V.length<=SH;$('sprev').disabled=!S0;$('snext').disabled=S0+SH>=V.length;$('spos').textContent=W.length?`${W[0].dataset.p} to ${W[W.length-1].dataset.p}, ${S0+1} to ${S0+W.length} of ${V.length} pages`:''}
$('sprev').onclick=()=>sheet(Math.max(0,S0-SH));$('snext').onclick=()=>sheet(S0+SH);
async function find(){const raw=$('find').value.trim(),A=[...$('sheet').children];let q=raw;A.forEach(a=>a.lastChild.lastChild.data='');if(!q){A.forEach(a=>a.off=false);$('found').textContent='';sheet(0);return}
  if(/^\d/.test(q))q='f'+q;if(/^f(\d|ros)/i.test(q)){let n=0;for(const a of A){a.off=!a.dataset.p.toLowerCase().startsWith(q.toLowerCase());n+=!a.off}$('found').textContent=n?`${n} ${n>1?'pages':'page'}`:'No page has this name.';sheet(0);return}
  if(!ALL){$('found').textContent='Searching …';try{const r=await fetch(`downloads/${IX.version}_reading_all_pages.txt`,{cache:'no-cache'});if(!r.ok)throw 0;ALL=new Map((await r.text()).split(/\n=== /).slice(1).map(b=>[b.slice(0,b.indexOf(' ')),b.split('\n').filter(l=>l.startsWith('L  ')).flatMap(l=>l.slice(3).split(' ')).map(w=>w.replace(/\^$/,''))]))}catch(e){$('found').textContent='The search file could not be loaded. Please try again.';return}if($('find').value.trim()!==raw)return find()}
  if(q!==q.toLowerCase()&&![...ALL.values()].some(L=>L.includes(q)))q=q.toLowerCase();
  let n=0,k=0;for(const a of A){const c=(ALL.get(a.dataset.p)||[]).filter(w=>w===q).length;a.off=!c;a.lastChild.lastChild.data=c?` ${c}×`:'';k+=!!c;n+=c}$('found').textContent=n?`The word ${q} is read ${num(n)} ${n>1?'times':'time'} on ${k} ${k>1?'pages':'page'}.`:`The word ${q} is not read anywhere in this version.`;sheet(0)}
/* all examples of a glyph in the order of the book, 160 at a time */
const PER=160,GI=new Map(),GF=new Map();let gjob=0,GN=null,GP=0,GB=null;/* GB: the example that was opened last, to come back to it */
const gname=n=>n==='rare'?'rare signs':n,gback=()=>{if(GB)location.hash=`glyph-${GB.n}${GB.p>1?'/'+GB.p:''}`};
const gget=(M,k)=>{let q=M.get(k);if(!q){q=fetch(`data/glyphs/${k}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()});q.catch(()=>M.delete(k));M.set(k,q);if(M===GF&&M.size>12)M.delete(M.keys().next().value)}return q};
/* turned upright where the text runs in a circle */
const tile=(s,w,h,U,d)=>{const c=shape(runs(s),w,h,INK),z=22/U;if(!d){c.style.width=w*z+'px';c.style.height=h*z+'px';return c}const a=-d*Math.PI/180,p=Math.abs(Math.cos(a)),q=Math.abs(Math.sin(a)),W=Math.ceil(w*p+h*q),H=Math.ceil(w*q+h*p),k=el('canvas');k.width=W;k.height=H;const x=k.getContext('2d');x.translate(W/2,H/2);x.rotate(a);x.drawImage(c,-w/2,-h/2);k.style.width=W*z+'px';k.style.height=H*z+'px';return k};
async function gallery(n,from=1,keep){const T=IX.types.find(x=>x[0]===n);if(!T)return;const j=++gjob,rare=n==='rare';document.querySelectorAll('#types button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===n));$('gallery').hidden=false;$('gname').textContent=rare?'Rare signs':n;if(!keep){$('gsay').textContent='Loading …';$('tiles').replaceChildren();document.querySelectorAll('#gallery .gnav').forEach(e=>e.hidden=true)}
  try{const D=await gget(GI,n),a=Math.max(0,Math.min(D.n-1,(from|0||1)-1)),e1=Math.min(D.n,a+PER),k=Math.floor(a/D.per),k1=Math.floor((e1-1)/D.per);let L=await gget(GF,`${n}-${k}`);if(k1>k)L=L.concat(await gget(GF,`${n}-${k1}`));L=L.slice(a-k*D.per,e1-k*D.per);if(j!==gjob)return;GN=n;GP=a+1;
  $('gsay').textContent=(rare?`${T[3]} signs that occur fewer than 100 times each, ${num(D.n)} examples, rarest first.`:`${num(D.n)} examples in the order of the book, all at the same scale.`)+' Click one to see it on its page.';
  $('tiles').replaceChildren(...L.map(([id,nm,w,h,s,U,d])=>el('a',{href:'#'+id,title:`${nm}, ${id}`,'data-id':id,class:GB&&GB.id===id?'last':'',onclick:()=>{GB={n,p:a+1,id}}},tile(s,w,h,U,d),el('span',{text:rare?nm:id.split('_')[0]}))));
  document.querySelectorAll('#gallery .gnav').forEach(e=>{e.hidden=D.n<=PER;e.querySelector('.gpos').textContent=`${num(a+1)} to ${num(a+L.length)} of ${num(D.n)}`;e.querySelector('.gprev').disabled=!a;e.querySelector('.gnext').disabled=e1>=D.n});
  const G=$('gfrom');$('gfroml').hidden=!D.pages.length;if(G.dataset.g!==n){G.dataset.g=n;G.replaceChildren(...D.pages.map(([p,i])=>el('option',{value:i,text:p})))}let v=0;for(const[,i]of D.pages)if(i<=a)v=i;G.value=v;
  try{history.replaceState(null,'',`#glyph-${n}${a?'/'+(a+1):''}`)}catch(e){}const t=!keep&&GB&&GB.n===n&&GB.p===a+1&&document.querySelector('#tiles .last');if(t){t.scrollIntoView({block:'center'});t.focus({preventScroll:true})}if(Math.floor((e1+PER-1)/D.per)>k1&&e1<D.n&&(k1+1)*D.per<D.n)gget(GF,`${n}-${k1+1}`).catch(()=>{});
  }catch(e){if(j===gjob)$('gsay').textContent='These glyphs could not be loaded. Please try again.'}}
const gturn=async(d,low)=>{await gallery(GN,Math.max(1,GP+d*PER),true);if(low)$('gallery').scrollIntoView()};
document.querySelectorAll('#gallery .gnav').forEach((e,i)=>{e.querySelector('.gprev').onclick=()=>gturn(-1,i);e.querySelector('.gnext').onclick=()=>gturn(1,i)});$('gback').onclick=gback;$('gfrom').onchange=e=>gallery(GN,+e.target.value+1,true);

/* ---------- page view ---------- */
let stage=null;
async function openPage(p,gid){if(!stage){stage=new Stage($('stage'),{pick:choose});setMode('ink')}
  $('page').value=p;const i=$('page').selectedIndex;$('prev').disabled=i<=0;$('next').disabled=i>=IX.pages.length-1;
  if(!CUR||CUR.p!==p){$('sel').replaceChildren(el('p',{text:'Loading …'}));$('text').replaceChildren();try{const P=await stage.show(p);if(!P)return;CUR=P;settle(P);textList();nothing();if(stage.mode==='grow')grow(0,true)}catch(e){$('sel').replaceChildren(el('p',{text:e.message||'This page could not be loaded.'}));return}}
  if(gid&&CUR.byId.has(gid)&&(!stage.sel||stage.sel.id!==gid))choose(CUR.byId.get(gid),true)}
function setMode(m){stage.mode=m;document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));$('grow').hidden=m!=='grow';if(m==='grow'){if(stage.P)grow(0,true)}else gplay=false;stage.draw()}
/* reveal: first the digitized glyphs on the faded page, then the whole page fades over to the original */
let gplay=false,glast=0;const GTIME=6000;
function grow(t,play){stage.t=t;gplay=play;glast=0;gshow();stage.draw();if(play)requestAnimationFrame(gstep)}
function gshow(){$('gpos').value=Math.round(stage.t*1000);$('gplay').textContent=gplay?'Pause':stage.t>=1?'Play again':'Play'}
let gtick=0;function gstep(n){if(!gplay||n===gtick)return;gtick=n;if(glast&&stage.P)stage.t=Math.min(1,stage.t+Math.min(100,n-glast)/GTIME);glast=n;if(stage.t>=1)gplay=false;gshow();stage.draw();if(gplay)requestAnimationFrame(gstep)}
$('gplay').onclick=()=>gplay?grow(stage.t,false):grow(stage.t>=1?0:stage.t,true);$('gpos').oninput=e=>grow(e.target.value/1000,false);
function nothing(){const d=CUR.d;$('sel').replaceChildren(el('h2',{text:CUR.p}),el('p',{text:`${num(d.w)} words, ${num(d.g)} glyphs. Click a glyph on the page to see it closely or to trace it.`}));}
const cut=(g,Z,m,what)=>{const c=el('canvas'),b=g.r?[g.x,g.y,g.wd,g.h]:wordBox(g.w),s=Math.max(b[2],b[3])+2*m;c.width=c.height=Z;const x=c.getContext('2d'),k=Z/s,ox=b[0]+b[2]/2-s/2,oy=b[1]+b[3]/2-s/2;x.fillStyle='#f7f7f5';x.fillRect(0,0,Z,Z);x.setTransform(k,0,0,k,-ox*k,-oy*k);x.imageSmoothingQuality='high';if(what==='photo')for(const f of stage.F)x.drawImage(f.im,f.x,f.y,f.w,f.h);else if(g.r)x.drawImage(shape(g.r,g.wd,g.h,INK),g.x,g.y);return c};
function choose(g,near,list){stage.sel=g;stage.goTo(g,near);try{history.replaceState(null,'','#'+g.id)}catch(e){}
  const w=g.w,m=g.m,U=v=>v==='-'?null:v,S=$('sel'),has=wordBox(w);S.replaceChildren(el('h2',{text:g.n}),el('p',{},`Glyph ${w.gl.indexOf(g)+1} of ${w.gl.length} in the word `,el('b',{class:'eva',text:w.word}),/^r/.test(w.line)?`, row ${w.line.slice(1)||'?'} (not matched to a Zandbergen line)`:/^n/.test(w.line)?', a single word outside the numbered lines':`, line ${w.line}`));
  S.append(el('div',{class:'chips',role:'group','aria-label':'Glyphs of this word'},...w.gl.map(h=>el('button',{type:'button',text:h.n,class:h.r?'':'none','aria-pressed':h===g,title:h.r?h.id:'No shape',onclick:()=>choose(h)}))));
  if(has)S.append(el('div',{class:'pair'},el('div',{},cut(g,320,.75*CUR.d.U,'photo'),el('small',{text:'Photograph'})),el('div',{},cut(g,320,.75*CUR.d.U,'ink'),el('small',{text:g.r?'Digitized ink':'No shape'}))));
  const own=KO['M '+g.id];if(own)S.append(el('p',{class:'fine',text:'You have traced this glyph. It is saved, but not sent yet.'}));
  S.append(el('p',{class:'acts'},el('button',{type:'button',class:'main',text:own?'Change my tracing':'Trace this glyph',disabled:!has,onclick:()=>trace(g)}),el('button',{type:'button',text:'Word misread?',onclick:()=>misread(w)}),GB?el('button',{type:'button',text:`Back to ${gname(GB.n)}`,onclick:gback}):''));
  const D=[['Size',U(m[4])&&`${m[4]} wide, ${m[5]} high`],['Baseline',U(m[6])&&`reaches ${m[6]} above, ${m[7]} below`],['Slant',U(m[8])&&`${m[8]}°`],['Stroke',U(m[9])&&`${m[9]} wide`],['Darkness',U(m[11])&&`${m[11]} % darker than the parchment`],['Id',g.id]].filter(x=>x[1]);
  S.append(el('dl',{},...D.flatMap(([a,b])=>[el('dt',{text:a}),el('dd',{text:b})])),el('p',{class:'fine',text:'Lengths: 1.00 is the height of o and a on this page.'}));
  const bx=g.r?[g.x,g.y,g.wd,g.h]:has;if(bx){const f=CUR.d.ph.filter(f=>bx[1]>=f[2]).pop()||CUR.d.ph[0],k=f[6],q=v=>Math.max(0,Math.round(v)),e=60;S.append(el('p',{class:'fine'},el('a',{target:'_blank',rel:'noopener',href:`https://collections.library.yale.edu/iiif/2/${f[0]}/${q((bx[0]-f[1]-e)/k)},${q((bx[1]-f[2]-e)/k)},${q((bx[2]+2*e)/k)},${q((bx[3]+2*e)/k)}/full/0/default.jpg`,text:'Full resolution at Yale'})))}
  document.querySelectorAll('#text .on').forEach(b=>b.classList.remove('on'));const b=w.btn;if(b){b.classList.add('on');if(innerWidth>900&&!list)document.querySelector('aside').scrollTop=0}}
function textList(){const T=$('text'),P=CUR;T.replaceChildren(el('h2',{text:'Reading'}),
  el('p',{class:'acts'},el('a',{class:'btn',href:`data/pages/${P.p}.txt`,download:`${IX.version}_${P.p}.txt`,text:`Download ${P.p}`}),el('button',{type:'button',text:'Copy the text',onclick:async()=>{try{await navigator.clipboard.writeText(P.lines.map(l=>l.ws.map(w=>w.word).join(' ')).join('\n'));toast('Copied.')}catch(e){toast('Your browser did not allow copying.')}}})));
  for(const l of P.lines){T.append(el('div',{class:'ln'},el('i',{text:l.no}),el('div',{class:'ws'},...l.ws.map(w=>w.btn=el('button',{type:'button',text:w.word,onclick:()=>choose(w.gl[0],true,true)})),l.bad?el('span',{class:'fine',text:'[illegible]'}):'')));}}
$('page').addEventListener('change',e=>location.hash=e.target.value);const step=n=>{const i=IX.pages.findIndex(x=>x.p===$('page').value)+n;if(IX.pages[i])location.hash=IX.pages[i].p};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>setMode(b.dataset.m));$('zin').onclick=()=>stage.zoom(1.4);$('zout').onclick=()=>stage.zoom(1/1.4);$('zfit').onclick=()=>stage.refit();$('back').onchange=e=>{stage.back=e.target.checked;stage.draw()};$('colour').onchange=e=>{stage.colour=e.target.checked;if(stage.P){stage.bake();stage.draw()}};

/* ---------- addresses: #home, #pages, #glyph-k, #glyph-k/321 (from the 321st example), #f1v, #f1v_0001_01, #f1v_0001_01-trace ---------- */
function route(){const h0=decodeURIComponent(location.hash.slice(1)),h=h0.replace(/-trace$/,''),p=h.split('_')[0],page=IX.pages.some(x=>x.p===p);document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('home').hidden=page;$('reader').hidden=!page;$('gback').hidden=!GB;if(GB)$('gback').textContent=`‹ Back to ${gname(GB.n)}`;
  if(page){document.title=`${p} · Voynich Digitized Original Glyphs`;scrollTo(0,0);openPage(p,h.includes('_')?h:null).then(()=>{if(h!==h0&&CUR&&CUR.byId.has(h)&&stage.sel===CUR.byId.get(h)){choose(stage.sel);trace(stage.sel)}});return}
  document.title='Voynich Digitized Original Glyphs';startHero();if(/^f(\d|Ros)/.test(h))toast(`There is no page ${p} here.`);if(h.startsWith('glyph-')){const[g,i]=h.slice(6).split('/');gallery(g,+i||1);$('glyphs').scrollIntoView()}else if(h&&h!=='home'&&$(h))$(h).scrollIntoView();else scrollTo(0,0)}
(async()=>{if(document.readyState==='loading')await new Promise(r=>addEventListener('DOMContentLoaded',r));try{const r=await fetch('data/index.json',{cache:'no-cache'});if(!r.ok)throw 0;IX=await r.json()}catch(e){$('herostage').append(el('div',{class:'wait',text:'The data could not be loaded. Please reload the page.'}));return}
  $('page').append(...IX.pages.map(d=>el('option',{value:d.p,text:d.p})));home();bootCorrections();if(Object.keys(KO).length)arrived().then(n=>{if(n)toast(thanks(n))}).catch(()=>{});addEventListener('hashchange',route);route()})();
