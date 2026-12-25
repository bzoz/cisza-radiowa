// Pomocnicze gesty dotykowe dla scenariuszy (uzywa ich scenariusze/dotyk.js).
module.exports=x=>{const {c,js,zdj,sl}=x;const o={...x};
o.tel=async(w,h,d=2)=>{await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile:true,screenOrientation:w>h?{type:'landscapePrimary',angle:90}:{type:'portraitPrimary',angle:0}});await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await sl(500)};
o.t=(type,...p)=>c('Input.dispatchTouchEvent',{type,touchPoints:p.map((q,i)=>({x:q[0],y:q[1],id:q[2]===undefined?i:q[2],radiusX:8,radiusY:8}))});
o.tap=async(q,ms=60)=>{if(!q){console.log('TAP null');return}await o.t('touchStart',q);await sl(ms);await o.t('touchEnd');await sl(250)};
o.drag=async(a,b,n=10,pusc=true)=>{await o.t('touchStart',a);await sl(40);for(let i=1;i<=n;i++){await o.t('touchMove',[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);await sl(16)}await sl(250);if(pusc){await o.t('touchEnd');await sl(250)}};
o.pinch=async(m,r0,r1,n=10)=>{const f=r=>[[m[0]-r,m[1],0],[m[0]+r,m[1],1]];await o.t('touchStart',f(r0)[0]);await o.t('touchStart',...f(r0));for(let i=1;i<=n;i++){await o.t('touchMove',...f(r0+(r1-r0)*i/n));await sl(16)}await o.t('touchEnd');await sl(300)};
o.gdzie=s=>js(`{const b=document.querySelector(${JSON.stringify(s)}),r=b&&!b.hidden&&b.getBoundingClientRect();r&&r.width?[r.x+r.width/2,r.y+r.height/2]:null}`);
o.gz=async(s,ms)=>{const p=await o.gdzie(s);if(!p){console.log('brak',s);return false}await sl(470);await o.tap(p,ms);return true};
o.pa=a=>o.gz(`#panel [data-a="${a}"]`);
o.rz=(lo,la)=>js(`Gra.rzut(Sym.vec(${lo},${la}))`);
o.panel=()=>js(`document.querySelector('#panel').hidden?'(ukryty)':document.querySelector('#panel').innerText.replace(/\\n+/g,' | ')`);
o.tost=()=>js(`document.querySelector('#tost').classList.contains('jest')?document.querySelector('#tost').innerText:''`);
o.male=(min=40)=>js(`[...document.querySelectorAll('button,[role=button],input')].filter(b=>b.offsetParent&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return [b.id||b.dataset.a||b.innerText.slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(a=>a[1]<${min}||a[2]<${min}).map(a=>a.join(' ')).join('; ')`);
o.uklad=()=>js(`JSON.stringify(Object.fromEntries(['gora','ranking','zagrozenie','log','panel','rog','tost','dymek'].map(i=>[i,document.getElementById(i)]).filter(([i,e])=>!e.hidden&&(i!=='tost'||e.classList.contains('jest'))).map(([i,e])=>{const r=e.getBoundingClientRect();return[i,[r.left,r.top,r.right,r.bottom].map(Math.round).join()]})))`);
o.uciete=()=>js(`[...document.querySelectorAll('button,button *,h1,h2,p,span,b')].filter(e=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&e.clientWidth&&(e.scrollWidth>e.clientWidth+1)).map(e=>(e.id||e.className||e.tagName)+':'+e.innerText.slice(0,40)).join('; ')`);
o.do=t=>js(`while(Sym.W.t<${t}&&!Sym.W.stop)Sym.krok()`);
o.nowa=async(ilu=1,d=3)=>{await js(`localStorage.clear();document.querySelector('#mocarstwa [data-v="${d}"]').click();document.querySelectorAll('#ilu button')[${ilu-1}].click()`);await o.gz('#graj');await sl(700)};
o.ew=js;return o};
