const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PORT=Number(process.env.PORT||3001),ROOT=__dirname,PUBLIC=path.join(ROOT,'public'),STORAGE=process.env.STORAGE_DIR||ROOT,DATA=path.join(STORAGE,'data'),UPLOADS=path.join(STORAGE,'uploads'),DB=path.join(DATA,'db.json');
fs.mkdirSync(DATA,{recursive:true});fs.mkdirSync(UPLOADS,{recursive:true});
const empty={users:[],posts:[],sessions:{}};
let db;try{db=JSON.parse(fs.readFileSync(DB,'utf8'))}catch{db=empty}
const save=()=>fs.writeFileSync(DB,JSON.stringify(db,null,2));
const send=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))};
const read=req=>new Promise((ok,no)=>{let a=[];req.on('data',c=>a.push(c));req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(a).toString()||'{}'))}catch{no(Error('Invalid JSON'))}})});
const safe=u=>({id:u.id,name:u.name,email:u.email}),hash=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
function current(req){let t=(req.headers.authorization||'').replace(/^Bearer\s+/,'');return db.users.find(u=>u.id===db.sessions[t])}
async function upload(req,res){
 const u=current(req);if(!u)return send(res,401,{error:'Please log in.'});
 const ct=req.headers['content-type']||'',m=ct.match(/boundary=(?:"([^"]+)"|([^;]+))/i);if(!m)return send(res,400,{error:'Multipart upload required.'});
 const boundary=Buffer.from('--'+(m[1]||m[2])),chunks=[];for await(const c of req)chunks.push(c);const raw=Buffer.concat(chunks);
 if(raw.length>6*25*1024*1024+1024*1024)return send(res,413,{error:'Total upload is too large.'});
 const files=[];let pos=0;
 while((pos=raw.indexOf(boundary,pos))!==-1){
  pos+=boundary.length;if(raw[pos]===45&&raw[pos+1]===45)break;if(raw[pos]===13&&raw[pos+1]===10)pos+=2;
  const he=raw.indexOf(Buffer.from('\r\n\r\n'),pos);if(he<0)break;const h=raw.subarray(pos,he).toString();
  const end=raw.indexOf(boundary,he+4);if(end<0)break;let de=end;if(raw[de-2]===13&&raw[de-1]===10)de-=2;
  const filename=(h.match(/filename="([^"]*)"/i)||[])[1]||'',mime=(h.match(/content-type:\s*([^\r\n]+)/i)||[])[1]||'';
  const data=raw.subarray(he+4,de);
  if(filename&&data.length){
   if(files.length>=6)return send(res,400,{error:'Maximum 6 attachments per post.'});
   if(data.length>25*1024*1024)return send(res,413,{error:'Each file must be 25 MB or smaller.'});
   const allowed=/^(image\/(jpeg|png|gif|webp)|video\/(mp4|webm|ogg|quicktime)|audio\/(mpeg|mp3|wav|ogg|webm|mp4|aac|x-m4a))$/i;
   if(!allowed.test(mime))return send(res,400,{error:'Unsupported file type. Choose an image, audio or video file.'});
   const ext=path.extname(filename).toLowerCase().replace(/[^.a-z0-9]/g,'').slice(0,8)||'.dat',stored=crypto.randomUUID()+ext;
   fs.writeFileSync(path.join(UPLOADS,stored),data);files.push({url:'/uploads/'+stored,name:path.basename(filename),mime,size:data.length});
  }pos=end;
 }
 return send(res,201,{files});
}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=url.pathname;
 if(p==='/health'&&req.method==='GET')return send(res,200,{ok:true});
 if(p==='/api/upload'&&req.method==='POST')return await upload(req,res);
 if(p.startsWith('/api/')){
  const b=['POST','PUT'].includes(req.method)?await read(req):{};
  if(p==='/api/register'&&req.method==='POST'){
   if(!b.name||!b.email||!b.password||b.password.length<6)return send(res,400,{error:'Name, email and password (6+ characters) are required.'});
   if(db.users.some(x=>x.email.toLowerCase()===b.email.toLowerCase()))return send(res,409,{error:'Email already registered.'});
   const salt=crypto.randomBytes(16).toString('hex'),u={id:crypto.randomUUID(),name:b.name.trim(),email:b.email.trim(),salt,pass:hash(b.password,salt)};
   db.users.push(u);const token=crypto.randomUUID();db.sessions[token]=u.id;save();return send(res,201,{token,user:safe(u)});
  }
  if(p==='/api/login'&&req.method==='POST'){
   const u=db.users.find(x=>x.email.toLowerCase()===String(b.email||'').toLowerCase());
   if(!u||hash(b.password||'',u.salt)!==u.pass)return send(res,401,{error:'Invalid email or password.'});
   const token=crypto.randomUUID();db.sessions[token]=u.id;save();return send(res,200,{token,user:safe(u)});
  }
  const u=current(req);if(!u)return send(res,401,{error:'Please log in.'});
  if(p==='/api/me')return send(res,200,{user:safe(u)});
  if(p==='/api/posts'&&req.method==='GET')return send(res,200,{posts:[...db.posts].reverse().map(x=>({...x,author:safe(db.users.find(a=>a.id===x.userId)||{id:'',name:'Former user',email:''}),likedByMe:x.likes.includes(u.id)}))});
  if(p==='/api/posts'&&req.method==='POST'){
   if(!String(b.content||'').trim()&&!(b.media||[]).length)return send(res,400,{error:'Write something or attach media.'});
   const post={id:crypto.randomUUID(),userId:u.id,content:String(b.content||'').trim().slice(0,2000),media:Array.isArray(b.media)?b.media.slice(0,6):[],createdAt:new Date().toISOString(),likes:[],comments:[]};db.posts.push(post);save();return send(res,201,{post});
  }
  const like=p.match(/^\/api\/posts\/([^/]+)\/like$/);if(like&&req.method==='POST'){const x=db.posts.find(a=>a.id===like[1]);if(!x)return send(res,404,{error:'Post not found.'});x.likes=x.likes.includes(u.id)?x.likes.filter(a=>a!==u.id):[...x.likes,u.id];save();return send(res,200,{likes:x.likes.length,liked:x.likes.includes(u.id)})}
  const comment=p.match(/^\/api\/posts\/([^/]+)\/comments$/);if(comment&&req.method==='POST'){const x=db.posts.find(a=>a.id===comment[1]);if(!x)return send(res,404,{error:'Post not found.'});if(!String(b.content||'').trim())return send(res,400,{error:'Comment cannot be empty.'});x.comments.push({id:crypto.randomUUID(),user:safe(u),content:String(b.content).trim().slice(0,500)});save();return send(res,201,{comments:x.comments})}
  if(p==='/api/logout'&&req.method==='POST'){const t=(req.headers.authorization||'').replace(/^Bearer\s+/,'');delete db.sessions[t];save();return send(res,200,{ok:true})}
  return send(res,404,{error:'API route not found.'});
 }
 if(p.startsWith('/uploads/')){
  const f=path.basename(p),full=path.join(UPLOADS,f);if(!fs.existsSync(full))return send(res,404,{error:'Media not found.'});
  const ext=path.extname(f).toLowerCase(),types={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.ogg':'application/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.aac':'audio/aac','.m4a':'audio/mp4','.mov':'video/quicktime'};
  res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream','X-Content-Type-Options':'nosniff'});return fs.createReadStream(full).pipe(res);
 }
 const file=p==='/'?'index.html':path.basename(p),full=path.join(PUBLIC,file);if(!fs.existsSync(full))return send(res,404,{error:'Not found'});
 const ext=path.extname(full);res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'})[ext]||'application/octet-stream'});fs.createReadStream(full).pipe(res);
}catch(e){send(res,500,{error:e.message||'Server error'})}});
server.listen(PORT,()=>console.log(`SocialSpace running at http://localhost:${PORT}`));
