// node cap.cjs <all k/n | t1,t2,…> : images du film, depuis le dossier de travail
const {chromium}=require('playwright'),fs=require('fs'),D=process.cwd(),[,,mode,part='0/1']=process.argv,[k,n]=part.split('/').map(Number);
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));await p.goto(`file://${D}/film.html`);await p.evaluate(()=>load());
const shot=async(t,f)=>{await p.evaluate(t=>draw(t),t);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.src&&i.decode().catch(()=>{}))));await p.screenshot({path:f,type:'jpeg',quality:94})};
if(mode!=='all'){fs.mkdirSync('s',{recursive:true});for(const t of mode.split(','))await shot(+t,`s/${t.padStart(6,'0')}.jpg`)}
else{fs.mkdirSync('out',{recursive:true});const N=await p.evaluate(()=>N);for(let i=k;i<N;i+=n){const f=`out/${String(i).padStart(4,'0')}.jpg`,t=i/24+.0001;if(fs.existsSync(f)&&!process.env.FORCE)continue;if(!fs.existsSync(await p.evaluate(t=>src(t),t)))continue;await shot(t,f)}}
await b.close()})()
