// node cap.cjs <all k/n | t1,t2,…>, depuis le dossier de travail (film.html, les photos, a.woff2)
const {chromium}=require('playwright'),fs=require('fs'),[,,mode,part='0/1']=process.argv,[k,n]=part.split('/').map(Number);
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`file://${process.cwd()}/film.html`);await p.evaluate(()=>load());
const s=async(t,f)=>{await p.evaluate(t=>draw(t),t);await p.screenshot({path:f,type:'jpeg',quality:93})};
if(mode!=='all'){fs.mkdirSync('s',{recursive:true});for(const t of mode.split(','))await s(+t,`s/${t.padStart(6,'0')}.jpg`)}else{fs.mkdirSync('out',{recursive:true});const N=await p.evaluate(()=>N);for(let i=k;i<N;i+=n)await s(i/60+.0001,`out/${String(i).padStart(4,'0')}.jpg`)}await b.close()})()
