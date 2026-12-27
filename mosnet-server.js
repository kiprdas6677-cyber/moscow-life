// Moscow Life / MosNet API server. Node.js 20+, no external dependencies.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PORT=Number(process.env.PORT||3000),ORIGIN=process.env.CORS_ORIGIN||'*',DATA=process.env.DATA_FILE||path.join(__dirname,'mosnet-data.json');
let db={users:[],posts:[]};try{db=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch{}
const save=()=>fs.writeFileSync(DATA,JSON.stringify(db,null,2));
const send=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(obj))};
const body=req=>new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>20000)reject(new Error('Слишком большой запрос'))});req.on('end',()=>{try{resolve(JSON.parse(raw||'{}'))}catch{reject(new Error('Некорректный JSON'))}})});
const hash=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
const tokenFor=()=>crypto.randomBytes(32).toString('hex');
const userFor=req=>{const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');return db.users.find(u=>u.token===t)};
const clean=s=>String(s||'').trim().replace(/[<>]/g,'').slice(0,1000);
const server=http.createServer(async(req,res)=>{if(req.method==='OPTIONS')return send(res,204,{});try{
 const url=new URL(req.url,'http://localhost'),route=url.pathname;
 if(route==='/health')return send(res,200,{ok:true,service:'MosNet API'});
 if(route==='/api/register'&&req.method==='POST'){const b=await body(req),username=clean(b.username).slice(0,24),password=String(b.password||'');if(!/^[\p{L}\p{N}_-]{3,24}$/u.test(username))return send(res,400,{error:'Имя: 3–24 буквы, цифры, _ или -'});if(password.length<8||password.length>100)return send(res,400,{error:'Пароль должен содержать 8–100 символов'});if(db.users.some(u=>u.username.toLowerCase()===username.toLowerCase()))return send(res,409,{error:'Это имя уже занято'});const salt=crypto.randomBytes(16).toString('hex'),token=tokenFor();db.users.push({id:crypto.randomUUID(),username,salt,passwordHash:hash(password,salt),token,createdAt:new Date().toISOString()});save();return send(res,201,{token,username})}
 if(route==='/api/login'&&req.method==='POST'){const b=await body(req),u=db.users.find(x=>x.username.toLowerCase()===clean(b.username).toLowerCase());if(!u||hash(String(b.password||''),u.salt)!==u.passwordHash)return send(res,401,{error:'Неверное имя пользователя или пароль'});u.token=tokenFor();save();return send(res,200,{token:u.token,username:u.username})}
 const user=userFor(req);if(!user)return send(res,401,{error:'Сначала войди в МосНет'});
 if(route==='/api/posts'&&req.method==='GET')return send(res,200,{posts:db.posts.slice(-100).reverse()});
 if(route==='/api/posts'&&req.method==='POST'){const b=await body(req),text=clean(b.text);if(!text)return send(res,400,{error:'Публикация не может быть пустой'});const post={id:crypto.randomUUID(),author:user.username,text,createdAt:new Date().toISOString(),likes:0,likedBy:[],comments:[]};db.posts.push(post);save();return send(res,201,{post})}
 const m=route.match(/^\/api\/posts\/([^/]+)\/(like|comments)$/);if(m){const post=db.posts.find(p=>p.id===m[1]);if(!post)return send(res,404,{error:'Публикация не найдена'});if(m[2]==='like'&&req.method==='POST'){const i=post.likedBy.indexOf(user.id);if(i<0)post.likedBy.push(user.id);else post.likedBy.splice(i,1);post.likes=post.likedBy.length;save();return send(res,200,{likes:post.likes,liked:i<0})}if(m[2]==='comments'&&req.method==='POST'){const b=await body(req),text=clean(b.text);if(!text)return send(res,400,{error:'Комментарий пустой'});post.comments.push({id:crypto.randomUUID(),author:user.username,text,createdAt:new Date().toISOString()});post.comments=post.comments.slice(-100);save();return send(res,201,{comments:post.comments})}}
 return send(res,404,{error:'Маршрут не найден'});
 }catch(e){return send(res,400,{error:e.message||'Ошибка запроса'})}});
server.listen(PORT,'0.0.0.0',()=>console.log('MosNet API listening on '+PORT));
