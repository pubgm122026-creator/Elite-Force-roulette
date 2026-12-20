const tg=window.Telegram?.WebApp;
if(tg){tg.ready();tg.expand();}
const telegramUser=tg?.initDataUnsafe?.user||null;
const localUserId=telegramUser?.id?String(telegramUser.id):'browser-guest';
const localUserName=telegramUser?.first_name||'Игрок';
const ADMIN_TELEGRAM_ID='7838941798';
const CHANNEL_URL='https://t.me/chronopubgmobile';
const isAdmin=!!telegramUser?.id&&String(telegramUser.id)===ADMIN_TELEGRAM_ID;
const $=id=>document.getElementById(id);
let state=null,busy=false,profile=null,spinTimer=null;
const LOCAL_KEY=`elite_force_roulette_local_demo_v2_${localUserId}`;
const defaults={
 prizes:[
  {id:'full6',name:'FULL 6',icon:'🦾',stock:10,exchangeCost:1200,weight:5},
  {id:'weapon',name:'Оружие',icon:'🎯',stock:20,exchangeCost:700,weight:10},
  {id:'uc60',name:'60 UC',icon:'🪙',stock:30,exchangeCost:600,weight:12},
  {id:'butterfly',name:'Бабочка',icon:'🗡️',stock:5,exchangeCost:2000,weight:3},
  {id:'helmet',name:'Шлем',icon:'🪖',stock:30,exchangeCost:350,weight:15},
  {id:'armor',name:'Броня',icon:'🛡️',stock:30,exchangeCost:350,weight:15},
  {id:'backpack',name:'Рюкзак',icon:'🎒',stock:30,exchangeCost:300,weight:15},
  {id:'coins50',name:'50 монет',icon:'🪙',coinsAmount:50,stock:-1,exchangeCost:0,weight:18},
  {id:'coins100',name:'100 монет',icon:'🪙',coinsAmount:100,stock:-1,exchangeCost:0,weight:12},
  {id:'coins150',name:'150 монет',icon:'🪙',coinsAmount:150,stock:-1,exchangeCost:0,weight:7}
 ], tasks:[{id:'channel',title:'Подписаться на Telegram-канал',description:'Подпишись на официальный канал ELITE FORCE.',reward:100,type:'channel',channelUrl:CHANNEL_URL,enabled:true}],
 settings:{dailyLimit:10,freeSpins:2,paidSpinCost:100,dailyGift:50},
 user:{id:localUserId,firstName:localUserName,username:telegramUser?.username||'demo',coins:0,spins:0,day:'',inventory:[],completedTasks:[],lastGift:null},wins:[]
};
function dayKey(){return new Date().toLocaleDateString('en-CA');}
function localLoad(){try{const x=JSON.parse(localStorage.getItem(LOCAL_KEY)||'null');if(x&&x.user&&Array.isArray(x.prizes)){for(const p of x.prizes){if(p.id==='coins'&&!p.coinsAmount){p.id='coins100';p.name='100 монет';p.coinsAmount=100;}}for(const p of defaults.prizes){if(!x.prizes.some(old=>old.id===p.id))x.prizes.push(structuredClone(p));}return x;}}catch{}return structuredClone(defaults);}
let localDb=localLoad();
// Keep the official channel link in existing local saves as well.
for(const task of localDb.tasks||[]){if(task.type==='channel' && (!task.channelUrl || task.channelUrl==='')) task.channelUrl=CHANNEL_URL;}
localSave();
function localSave(){try{localStorage.setItem(LOCAL_KEY,JSON.stringify(localDb));}catch{}}
function resetDaily(){const d=dayKey();if(localDb.user.day!==d){localDb.user.day=d;localDb.user.spins=0;localSave();}}
function issueItem(prize,source='spin') {const item={id:'item-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),prizeId:prize.id,prizeName:prize.name,icon:prize.icon,createdAt:new Date().toISOString(),source,status:prize.coinsAmount?'Начислено':'Ожидает проверки'};if(!prize.coinsAmount){item.code='DEMO-'+Math.random().toString(36).slice(2,8).toUpperCase();item.expiresAt=Date.now()+86400000;}localDb.user.inventory.unshift(item);return item;}
function weightedPrize(){const a=localDb.prizes.filter(p=>p.stock!==0&&Math.max(0,Number(p.weight)||0)>0),sum=a.reduce((n,p)=>n+Number(p.weight),0);if(!a.length||sum<=0)return null;let r=Math.random()*sum;for(const p of a){r-=Number(p.weight);if(r<0)return p;}return a[a.length-1];}
async function api(url,opt={}){const method=(opt.method||'POST').toUpperCase();const body=opt.body?JSON.parse(opt.body):{};const response=await fetch(url,{method,headers:{'content-type':'application/json'},body:JSON.stringify({...body,initData:tg?.initData||''})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Ошибка сервера');if(url==='/api/me'){localDb.prizes=data.prizes||localDb.prizes;localDb.tasks=data.tasks||localDb.tasks;localDb.settings={...localDb.settings,dailyLimit:data.user.dailyLimit,freeSpins:data.user.freeSpins,paidSpinCost:data.user.paidSpinCost,dailyGift:data.user.dailyGift};localDb.user={...localDb.user,...data.user};localDb.wins=data.wins||[];}return data;}

function toast(s){const e=$('toast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),3200);}
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function prizeCard(p,exchange=false){const out=p.stock===0?'Нет в наличии':p.stock===-1?'Без ограничений':`Остаток: ${p.stock}`;return `<article class="item"><span class="bigico">${safe(p.icon)}</span><b>${safe(p.name)}</b><small>${out}</small>${exchange&&p.exchangeCost>0?`<strong>${p.exchangeCost} 🪙</strong><button data-exchange="${safe(p.id)}" ${p.stock===0?'disabled':''}>Обменять</button>`:''}</article>`;}
function render(){
 if(!state)return;const u=state.user;
 $('coins').textContent=Number(u.coins).toLocaleString('ru-RU');$('username').textContent=u.firstName||'Игрок';if(!busy&&$('track')&&!$('track').children.length)$('track').innerHTML=makeTrack(null,1);
 const left=Math.max(0,u.dailyLimit-u.spins);$('attempts').textContent=`Осталось попыток: ${left} из ${u.dailyLimit}`;
 $('spin').textContent=u.spins<u.freeSpins?'⟳ КРУТИТЬ':`⟳ КРУТИТЬ ЗА ${u.paidSpinCost} 🪙`;
 $('hint').textContent=u.spins<u.freeSpins?`Бесплатных попыток осталось: ${u.freeSpins-u.spins} · далее ${u.paidSpinCost} монет`:`Стоимость прокрутки — ${u.paidSpinCost} монет`;
 $('spin').disabled=busy||left===0||(u.spins>=u.freeSpins&&u.coins<u.paidSpinCost);
 $('wins').innerHTML=state.wins.map(w=>`<div class="win"><b>${safe(w.icon)} ${safe(w.player)}</b>${safe(w.prizeName)}</div>`).join('')||'Пока нет выигрышей';
 $('catalog').innerHTML=state.prizes.map(p=>prizeCard(p)).join('');$('exchange').innerHTML=state.prizes.map(p=>prizeCard(p,true)).join('');
 $('tasks').innerHTML=state.tasks.map(t=>{const done=(u.completedTasks||[]).includes(t.id);return `<article class="task"><b>${safe(t.title)}</b><p>${safe(t.description)}</p><strong>+${Number(t.reward)||0} 🪙</strong><div class="task-actions">${(t.channelUrl||state.channelUrl)?`<a class="task-link" href="${safe(t.channelUrl||state.channelUrl)}" target="_blank" rel="noopener">Перейти на канал</a>`:'<span class="muted">Ссылка на канал пока не добавлена</span>'}<button data-task="${safe(t.id)}" ${done?'disabled':''}>${done?'Выполнено':'Проверить подписку'}</button></div></article>`}).join('')||'Пока нет доступных заданий';
 $('task-note').textContent='Нажми «Перейти на канал», подпишись, затем вернись и нажми «Проверить подписку».';$('admin').classList.toggle('hidden',!state.config.admin);
}
async function refresh(){state=await api('/api/me');render();}
function makeTrack(winner,cycles=1){const pool=state?.prizes||[];if(!pool.length)return '<div class="prize">Нет призов</div>';const targetIndex=75,slot=targetIndex%pool.length,items=[];for(let c=0;c<cycles;c++){let order=pool.slice();const shift=c%order.length;order=order.slice(shift).concat(order.slice(0,shift));if(winner&&c===Math.floor(targetIndex/pool.length)){const wi=order.findIndex(p=>p.id===winner.id);if(wi<0)throw Error('Выигрышный приз отсутствует в каталоге.');[order[wi],order[slot]]=[order[slot],order[wi]];}if(items.length&&order[0].id===items[items.length-1].id){order.push(order.shift());if(winner&&c===Math.floor(targetIndex/pool.length)){const wi=order.findIndex(p=>p.id===winner.id);[order[wi],order[slot]]=[order[slot],order[wi]];}}items.push(...order);}return items.map((pr,i)=>`<div class="prize" data-prize="${safe(pr.id)}"><span class="ico">${safe(pr.icon)}</span><b>${safe(pr.name)}</b></div>`).join('');}
async function spin(){
 if(busy||!state)return;busy=true;$('spin').disabled=true;const track=$('track'),windowEl=document.querySelector('#view-home .window');
 if(!track||!windowEl){busy=false;toast('Не найден блок рулетки.');return;}
 try{const result=await api('/api/spin',{method:'POST',body:'{}'});if(!result.win?.id)throw Error('Сервер не вернул выигрышный приз.');track.style.transition='none';track.style.transform='translateX(0)';track.innerHTML=makeTrack(result.win,Math.max(10,Math.ceil(76/(state.prizes.length||10))));
  const all=[...track.children],targetIndex=75,target=all[targetIndex];if(!target||target.dataset.prize!==String(result.win.id))throw Error('Не удалось синхронизировать выигрыш с рулеткой.');
  const shift=windowEl.clientWidth/2-(target.offsetLeft+target.offsetWidth/2);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{track.style.transition='transform 6s cubic-bezier(.08,.78,.12,1)';track.style.transform=`translateX(${shift}px)`;}));
  if(spinTimer)clearTimeout(spinTimer);spinTimer=setTimeout(async()=>{target.classList.add('selected');try{await refresh();toast(`Вы выиграли: ${result.win.name}${result.win.code?` · код ${result.win.code}`:''}`);}catch(e){toast('Выигрыш сохранён, но обновить экран не удалось: '+e.message);}finally{busy=false;render();}},6300);
 }catch(e){busy=false;await refresh().catch(()=>{});toast(e.message);}
}
async function loadProfile(){try{profile=await api('/api/profile');const u=profile.user;const giftReady=!(u.lastGift&&Date.now()-u.lastGift<86400000);
 $('profile').innerHTML=`<p><b>${safe(u.firstName)}</b></p><p>Telegram ID: <b>${safe(u.id)}</b></p><p>Баланс: <b>${Number(u.coins)} 🪙</b></p><p>Приглашено друзей: ${profile.referrals}</p><button id="gift" ${giftReady?'':'disabled'}>${giftReady?`Получить ежедневный подарок (+${u.dailyGift||50} 🪙)`:'Ежедневный подарок уже получен'}</button>${profile.referralLink?`<p>Твоя реферальная ссылка:</p><input readonly value="${safe(profile.referralLink)}" id="ref-link"><button id="copy-ref">Скопировать ссылку</button>`:'<p class="muted">Реферальная ссылка появится после настройки BOT_USERNAME в Render.</p>'}`;
 $('gift').onclick=async()=>{try{const d=await api('/api/daily-gift',{method:'POST',body:'{}'});toast(`Получено ${d.reward} монет`);await refresh();await loadProfile();}catch(e){toast(e.message);}};
 if($('copy-ref'))$('copy-ref').onclick=async()=>{try{await navigator.clipboard.writeText(profile.referralLink);toast('Ссылка скопирована');}catch{toast(profile.referralLink);}};
 $('inventory').innerHTML=(u.inventory||[]).map(i=>`<article class="inventory-item"><p>${safe(i.icon||'🎁')} <b>${safe(i.prizeName)}</b> — ${safe(i.status)}</p>${i.code?`<p>Код выдачи: <strong>${safe(i.code)}</strong></p><p class="muted">Действует до: ${i.expiresAt?new Date(i.expiresAt).toLocaleString('ru-RU'):'—'}</p>`:''}${i.status==='Ожидает проверки'&&i.code?`<button data-claim-prize="${safe(i.id)}">Получить приз</button>`:''}${Number(i.convertCoins)>0&&i.status==='Ожидает проверки'?`<button class="secondary-action" data-convert="${safe(i.id)}">Обменять на ${Number(i.convertCoins)} 🪙</button>`:''}${i.status==='Запрошена выдача'?'<p class="muted">Запрос отправлен администратору. Ожидай подтверждения.</p>':''}</article>`).join('')||'Пока нет полученных призов';if(state.config.admin)await loadAdmin();
 }catch(e){toast(e.message);}}
async function loadAdmin(){
 const d=await api('/api/admin/data');
 $('admin').innerHTML=`<h3>АДМИН-ПАНЕЛЬ</h3><p class="muted">Настройки сохраняются на сервере и применяются ко всем игрокам.</p>
 <h4>Настройки рулетки</h4><div class="adminrow"><label>Бесплатные попытки в сутки<input id="set-free" type="number" min="0" value="${d.settings.freeSpins}"></label><label>Максимум попыток в сутки<input id="set-limit" type="number" min="0" value="${d.settings.dailyLimit}"></label><label>Цена прокрутки<input id="set-spin" type="number" min="0" value="${d.settings.paidSpinCost}"></label><label>Ежедневный подарок<input id="set-gift" type="number" min="0" value="${d.settings.dailyGift}"></label><button id="save-settings">Сохранить настройки</button></div>
 <h4>Призы · шанс · остаток · обмен</h4><p class="muted">«Обмен в монеты» — сколько игрок получит, если обменяет уже выигранный предмет в профиле. 0 отключает эту возможность.</p>
 ${d.prizes.map(p=>`<div class="adminrow"><b>${safe(p.icon)} ${safe(p.name)}</b><label>Вес / шанс<input type="number" min="0" step="0.1" data-field="weight" data-id="${safe(p.id)}" value="${p.weight}"></label><label>Остаток<input type="number" min="-1" data-field="stock" data-id="${safe(p.id)}" value="${p.stock}"></label><label>Цена покупки<input type="number" min="0" data-field="exchangeCost" data-id="${safe(p.id)}" value="${p.exchangeCost||0}"></label><label>Обмен в монеты<input type="number" min="0" data-field="convertCoins" data-id="${safe(p.id)}" value="${p.convertCoins||0}"></label><button data-save-prize="${safe(p.id)}">Сохранить приз</button></div>`).join('')}
 <h4>Задания</h4>${d.tasks.map(t=>`<div class="adminrow"><b>${safe(t.title)}</b><span>${t.reward} монет · ${t.enabled?'активно':'выключено'}</span></div>`).join('')}
 <h4>Выдача призов · коды</h4><p class="muted">Поиск по игроку, Telegram ID, названию приза или коду. Список прокручивается отдельно.</p><div class="code-search"><input id="code-search-input" type="search" placeholder="Найти игрока, приз или код…"><span id="code-count"></span></div><div id="admin-codes">${renderCodes(d.codes)}</div>`;
 const searchInput=$('code-search-input');searchInput.oninput=()=>{const q=searchInput.value.trim().toLowerCase();const filtered=d.codes.filter(i=>[i.userName,i.username,i.userId,i.prizeName,i.code,i.status].some(v=>String(v||'').toLowerCase().includes(q)));$('admin-codes').innerHTML=renderCodes(filtered);$('code-count').textContent=`${filtered.length} / ${d.codes.length}`;};$('code-count').textContent=`${d.codes.length} записей`;
 $('save-settings').onclick=async()=>{try{await api('/api/admin/settings',{method:'POST',body:JSON.stringify({freeSpins:$('set-free').value,dailyLimit:$('set-limit').value,paidSpinCost:$('set-spin').value,dailyGift:$('set-gift').value})});toast('Настройки сохранены на сервере');await refresh();await loadAdmin();}catch(e){toast(e.message);}};
 $('admin').querySelectorAll('[data-save-prize]').forEach(b=>b.onclick=async()=>{try{const id=b.dataset.savePrize,values={id};$('admin').querySelectorAll(`[data-id="${id}"]`).forEach(x=>values[x.dataset.field]=x.value);await api('/api/admin/prize',{method:'POST',body:JSON.stringify(values)});toast('Приз обновлён');await refresh();await loadAdmin();}catch(e){toast(e.message);}});
}
function renderCodes(items){return `<div class="codes-strip">${items.map(i=>`<article class="code-card"><b>${safe(i.icon||'🎁')} ${safe(i.prizeName)}</b>${i.code?`<strong class="red-code">${safe(i.code)}</strong>`:''}<small>Игрок: ${safe(i.userName)} ${i.username?'(@'+safe(i.username)+')':''} · ID ${safe(i.userId)}</small><small>Статус: ${safe(i.status)}</small><small>Срок: ${i.expiresAt?new Date(i.expiresAt).toLocaleString('ru-RU'):'—'}</small>${['Ожидает проверки','Запрошена выдача'].includes(i.status)?`<button data-code-status="Выдано" data-user="${safe(i.userId)}" data-item="${safe(i.id)}">Выдано</button><button class="secondary" data-code-status="Аннулирован" data-user="${safe(i.userId)}" data-item="${safe(i.id)}">Аннулировать</button>`:''}</article>`).join('')||'<p>Выигрышей не найдено.</p>'}</div>`;}
function renderUsers(items){return items.map(u=>`<article class="user-card"><b>${safe(u.firstName||'Игрок')} · ${safe(u.id)}</b><small>@${safe(u.username||'нет username')} · Баланс ${u.coins} 🪙 · Рефералов ${u.referrals}</small>${u.referralLink?`<input readonly value="${safe(u.referralLink)}"><button data-copy-user-link="${safe(u.id)}">Копировать реферальную ссылку</button>`:''}</article>`).join('')||'<p>Пользователи не найдены.</p>';}
$('spin').onclick=spin;
document.querySelectorAll('.nav button').forEach(b=>b.onclick=async()=>{document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('[id^="view-"]').forEach(x=>x.classList.add('hidden'));$('view-'+b.dataset.tab).classList.remove('hidden');if(b.dataset.tab==='profile')await loadProfile();});
document.addEventListener('click',async e=>{const claim=e.target.closest('[data-claim-prize]');if(claim){try{claim.disabled=true;await api('/api/inventory/'+encodeURIComponent(claim.dataset.claimPrize)+'/claim',{method:'POST',body:'{}'});toast('Запрос отправлен администратору. Ожидай выдачи!');await refresh();await loadProfile();}catch(x){toast(x.message);claim.disabled=false;}}const convert=e.target.closest('[data-convert]');if(convert){try{convert.disabled=true;const d=await api('/api/inventory/'+encodeURIComponent(convert.dataset.convert)+'/convert',{method:'POST',body:'{}'});toast(`Приз обменян: +${d.reward} монет`);await refresh();await loadProfile();}catch(x){toast(x.message);convert.disabled=false;}}const ex=e.target.closest('[data-exchange]');if(ex){try{const d=await api('/api/exchange/'+ex.dataset.exchange,{method:'POST',body:'{}'});toast(d.item.code?`Обмен выполнен. Код выдачи: ${d.item.code}`:'Обмен выполнен. Приз добавлен в инвентарь.');await refresh();}catch(x){toast(x.message);}}const task=e.target.closest('[data-task]');if(task){try{task.disabled=true;task.textContent='Проверяем…';const d=await api('/api/tasks/'+task.dataset.task+'/claim',{method:'POST',body:'{}'});toast(`Подписка подтверждена! Начислено ${d.reward} монет`);await refresh();}catch(x){toast(x.message);await refresh().catch(()=>{});}}const codeAction=e.target.closest('[data-code-status]');if(codeAction){try{await api(`/api/admin/codes/${encodeURIComponent(codeAction.dataset.user)}/${encodeURIComponent(codeAction.dataset.item)}`,{method:'PATCH',body:JSON.stringify({status:codeAction.dataset.codeStatus})});toast(codeAction.dataset.codeStatus==='Выдано'?'Награда отмечена как выданная':'Награда аннулирована');await loadAdmin();}catch(x){toast(x.message);}}const copy=e.target.closest('[data-copy-user-link]');if(copy){const card=copy.closest('.user-card'),input=card?.querySelector('input');if(input){input.select();try{await navigator.clipboard.writeText(input.value);toast('Ссылка скопирована');}catch{toast(input.value);}}}});
async function init(){try{await refresh();$('track').innerHTML=makeTrack(null,1);}catch(e){toast(e.message);}}
init();
