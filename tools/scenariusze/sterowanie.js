// Prawdziwe zdarzenia myszy i klawiatury: podpowiedz, cele, salwa, cofanie, ramka oraz przyciski panelu przy 20x.
module.exports=async({c,js,zdj,sl})=>{
 const m=(type,x,y,o={})=>c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!o.buttons?'none':'left',clickCount:1,modifiers:o.shift?8:0,buttons:o.buttons||0});
 const kl=async(x,y,shift,trzymaj=20)=>{await m('mouseMoved',x,y);await m('mousePressed',x,y,{shift});await sl(trzymaj);await m('mouseReleased',x,y,{shift});await sl(120)};
 const na=async(s,trzymaj)=>{const r=await js(`{const q=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();[q.x+q.width/2,q.y+q.height/2]}`);await kl(r[0],r[1],false,trzymaj)};
 const miasto=n=>js(`Gra.rzut(Sym.W.m.find(m=>m.n==='${n}').p)`),silosy=()=>js(`JSON.stringify(Sym.W.u.filter(u=>u.d===3&&u.k==='silo').map(u=>[u.tryb,u.q.length]))`);
 const z=async()=>{await c('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'z',code:'KeyZ',modifiers:2,windowsVirtualKeyCode:90});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'z',code:'KeyZ',windowsVirtualKeyCode:90});await sl(80)};
 await js('localStorage.clear()');await na('#ilu button:nth-child(5)');await na('#graj');await na('[data-a=auto]');await na('[data-a=zegar]');
 await js(`{while(Sym.W.t<1510)Sym.krok()};Gra.lecDo(Sym.vec(15,50))`);await sl(1000);
 await m('mouseMoved',340,100);await m('mousePressed',340,100,{shift:1});for(let i=1;i<9;i++)await m('mouseMoved',340+i*90,100+i*62,{shift:1,buttons:1});await m('mouseReleased',1060,596,{shift:1});await sl(200);
 console.log('po ramce',await js(`document.querySelector('#panel h2').innerText`));await na('[data-a="silo:atak"]');
 const mo=await miasto('Moskwa');await m('mouseMoved',...mo);await sl(250);console.log('podpowiedz',await js(`document.querySelector('#dymek').innerText.replace(/\\n+/g,' | ')`));
 await kl(...mo);console.log('jeden cel',await silosy());await kl(...mo,true);console.log('salwa',await silosy());await zdj('12-cele');await z();console.log('po cofnieciu',await silosy());
 await na('#tempo [data-v="20"]');let ok=0;for(let i=0;i<12;i++){const t=i%2?'atak':'obrona';await na(`[data-a="silo:${t}"]`,100);if(await js(`document.querySelector('[data-a="silo:${t}"]').getAttribute('aria-pressed')`)==='true')ok++}
 console.log('przyciski zadzialaly',ok,'z 12');
};
