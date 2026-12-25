// Steruje osobnym Chrome bez okna (pusty profil) i robi zrzuty.
// node tools/przegladarka.js URL KATALOG_ZRZUTOW PORT SCENARIUSZ.js   (wzory: tools/scenariusze/)
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const [,,strona,out,port]=process.argv, sl=ms=>new Promise(r=>setTimeout(r,ms));
const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+out+'/profil'+port,'--no-first-run','--hide-scrollbars','--window-size=1440,860','about:blank'],{stdio:'ignore'});
const straz=setTimeout(()=>{console.log('LIMIT CZASU');ch.kill();process.exit(1)},75000);
(async()=>{
 let ws;for(let i=0;i<60&&!ws;i++){await sl(250);try{const l=await(await fetch(`http://127.0.0.1:${port}/json`)).json();ws=l.find(x=>x.type==='page').webSocketDebuggerUrl}catch(e){}}
 const s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let id=0;const cz={};
 s.onmessage=m=>{m=JSON.parse(m.data);if(m.id){cz[m.id](m);delete cz[m.id]}else if(m.method==='Runtime.exceptionThrown')console.log('WYJATEK',m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&/error|warn/.test(m.params.type))console.log(m.params.type,m.params.args.map(a=>a.value||a.description).join(' ').slice(0,900))};
 const c=(method,params={})=>new Promise(r=>{cz[++id]=r;s.send(JSON.stringify({id,method,params}))});
 const js=async e=>{const r=await c('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)console.log('JS',r.result.exceptionDetails.exception?.description);return r.result.result.value};
 const zdj=async n=>{const r=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(r.result.data,'base64'));console.log('zrzut',n)};
 const ekran=(w,h,m)=>c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:!!m});
 const mysz=async(x,y)=>{for(const type of['mouseMoved','mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',clickCount:1})};
 await c('Runtime.enable');await c('Page.enable');await ekran(1440,860);await c('Page.navigate',{url:strona});await sl(4000);
 try{await require(process.argv[5])({c,js,zdj,mysz,sl,ekran})}catch(e){console.log('BLAD',e)}
 clearTimeout(straz);await c('Browser.close');process.exit(0)})();
