const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.join(__dirname, 'public');
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const claimed = new Set();
function send(res,status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data));}
function readBody(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>16384)reject(new Error('Request too large'));});req.on('end',()=>{try{resolve(JSON.parse(raw||'{}'));}catch{reject(new Error('Invalid JSON'));}});req.on('error',reject);});}
function verifyInitData(initData,botToken){
  if(!initData)throw new Error('Открой рулетку через Telegram, чтобы проверить подписку.');
  const params=new URLSearchParams(initData),hash=params.get('hash');if(!hash)throw new Error('Telegram не передал данные пользователя.');params.delete('hash');
  const authDate=Number(params.get('auth_date'));if(!authDate||Math.abs(Date.now()/1000-authDate)>86400)throw new Error('Сессия Telegram устарела. Перезапусти приложение.');
  const dataCheck=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join('\n');
  const secret=crypto.createHmac('sha256','WebAppData').update(botToken).digest();
  const calculated=crypto.createHmac('sha256',secret).update(dataCheck).digest('hex');
  const a=Buffer.from(calculated,'hex'),b=Buffer.from(hash,'hex');if(a.length!==b.length||!crypto.timingSafeEqual(a,b))throw new Error('Не удалось подтвердить данные Telegram. Перезапусти приложение.');
  let user;try{user=JSON.parse(params.get('user')||'{}');}catch{}if(!user?.id)throw new Error('Не найден Telegram ID.');return String(user.id);
}
const server = http.createServer(async(req,res)=>{
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  if(pathname==='/api/telegram/check-subscription'&&req.method==='POST'){
    try{
      const botToken=process.env.BOT_TOKEN,channelId=process.env.CHANNEL_ID||'@chronopubgmobile';
      if(!botToken) return send(res,503,{ok:false,error:'Проверка пока не настроена: добавь BOT_TOKEN в переменные Render.'});
      const body=await readBody(req),userId=verifyInitData(body.initData,botToken),claimKey=`${userId}:channel`;
      if(claimed.has(claimKey))return send(res,409,{ok:false,error:'Награда за подписку уже была получена.'});
      const tgResponse=await fetch(`https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${encodeURIComponent(channelId)}&user_id=${encodeURIComponent(userId)}`);
      const tgResult=await tgResponse.json();
      if(!tgResponse.ok||!tgResult.ok)return send(res,502,{ok:false,error:'Telegram не смог проверить участника. Убедись, что бот добавлен администратором канала.'});
      const member=tgResult.result,status=member?.status;
      const subscribed=['creator','administrator','member'].includes(status)||(status==='restricted'&&member.is_member===true);
      if(!subscribed)return send(res,403,{ok:false,error:'Подписка не найдена. Подпишись на канал и нажми «Проверить подписку» ещё раз.'});
      claimed.add(claimKey);
      return send(res,200,{ok:true,reward:100});
    }catch(e){return send(res,400,{ok:false,error:e.message||'Ошибка проверки подписки.'});}
  }
  if (pathname === '/health') { res.writeHead(200, {'content-type':'application/json; charset=utf-8'}); return res.end(JSON.stringify({ok:true,mode:'telegram-subscription-check'})); }
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(root, requested);
  if (!file.startsWith(root + path.sep) && file !== path.join(root,'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file,(err,data)=>{ if(err){res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});return res.end('Not found');}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(data);
  });
});
const port=Number(process.env.PORT)||3000;
server.listen(port,'0.0.0.0',()=>console.log(`ELITE FORCE roulette listening on ${port}`));
