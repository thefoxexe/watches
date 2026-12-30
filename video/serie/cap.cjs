// node cap.cjs <vidéo 1|2|3, 4, 5 = concours, 6 = le 10-10> <all | temps,temps…> [pages en parallèle] ; à lancer depuis le dossier de travail
const {chromium}=require('playwright'),fs=require('fs'),D=process.cwd();const [,,v,mode,W='1']=process.argv;(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
const open=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`file://${D}/${v==='4'?'concours':v==='5'?'concours2':v==='6'?'dix':'serie'}.html?v=${v}`);await p.evaluate(()=>load());return p};
const shot=async(p,t,f,q)=>{await p.evaluate(t=>draw(t),t);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.src&&i.decode().catch(()=>{}))));await p.screenshot({path:f,type:'jpeg',quality:q})};
if(mode!=='all'){const p=await open();for(const t of mode.split(','))await shot(p,+t,`${D}/s/${v}-${t.padStart(5,'0')}.jpg`,85)}
else{fs.mkdirSync(`${D}/out${v}`,{recursive:true});await Promise.all([...Array(+W)].map(async(_,k)=>{const p=await open(),N=await p.evaluate(()=>window.N);for(let i=k;i<N;i+=+W)await shot(p,i/24+.0001,`${D}/out${v}/${String(i).padStart(4,'0')}.jpg`,94)}))}
await b.close()})()
