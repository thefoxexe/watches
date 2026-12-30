// node cap.cjs <all k/n | t1,t2,…> : images du film 16/9, à lancer depuis le dossier de travail (voir LISEZMOI.md)
const {chromium}=require('playwright'),fs=require('fs'),D=process.cwd(),[,,mode,part='0/1']=process.argv,[k,n]=part.split('/').map(Number);
const {execFileSync:x}=require('child_process'),LOG=JSON.parse(x('python3',['-c','from PIL import Image;import glob,json,os;print(json.dumps([[os.path.basename(f)[:-5],(lambda s:s[0]/s[1])(Image.open(f).size)] for f in sorted(glob.glob("l/*.webp")) if os.path.basename(f)[:-5] in {l.split("~")[0] for l in open("logos.txt")} and os.path.basename(f)[:-5] not in ("apple","huawei","michael-kors","gucci","versace","police","daniel-wellington","samsung","garmin")]))'],{cwd:D}).toString());
const TALL=fs.readdirSync(D+'/ui').filter(f=>f.endsWith('-L.png')).map(f=>f.slice(0,-6)).join(' ');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));await p.addInitScript(([l,t])=>{window.R_LOGOS=l;window.TALL=t},[LOG,TALL]);await p.goto(`file://${D}/film.html`);await p.evaluate(()=>load());
const shot=async(t,f,q)=>{await p.evaluate(t=>draw(t),t);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.src&&i.decode().catch(()=>{}))));await p.screenshot({path:f,type:'jpeg',quality:q})};
if(mode!=='all'){fs.mkdirSync('s',{recursive:true});for(const t of mode.split(','))await shot(+t,`s/${t.padStart(6,'0')}.jpg`,80)}
else{fs.mkdirSync('out',{recursive:true});const N=await p.evaluate(()=>N);for(let i=k;i<N;i+=n){const f=`out/${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f)&&!process.env.FORCE)continue;const t=i/24+.0001;
 const need=await p.evaluate(t=>{const b=BG.find(b=>t>=b[0]&&t<b[1]);return b?`r/${b[2]}/${pad(Math.min(b[3],(b[2]=='ouvre'?b[5]:0)+Math.floor((t-b[0])*b[4]+.01)))}.jpg`:''},t);if(need&&!fs.existsSync(need))continue; // plan 3D pas encore rendu : relancer plus tard
 await shot(t,f,93)}}
await b.close()})()
