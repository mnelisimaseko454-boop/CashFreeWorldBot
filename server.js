// CashFreeWorld - server.js - NO SUPABASE - Local + Render file DB
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 10000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });
app.get('/index.html',(req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });

const ADMIN_KEY = process.env.ADMIN_KEY || 'cashfree-admin-123';
const DB_FILE = path.join(__dirname,'cfw_db.json');
let DB = { users:{}, tasks:[
  {id:1,title:'Join Telegram Channel',reward_coins:10},
  {id:2,title:'Follow on X',reward_coins:10},
  {id:3,title:'Share Referral Link',reward_coins:15},
], completed:{}, topups:[], withdrawals:[], vipRequests:[] };
try{ if(fs.existsSync(DB_FILE)){ DB = JSON.parse(fs.readFileSync(DB_FILE,'utf8')); DB.users=DB.users||{}; DB.topups=DB.topups||[]; DB.withdrawals=DB.withdrawals||[]; DB.vipRequests=DB.vipRequests||[]; } }catch(e){}
function saveDB(){ try{ fs.writeFileSync(DB_FILE, JSON.stringify(DB)); }catch(e){} }
function today(){ return new Date().toISOString().slice(0,10); }
function getUser(id){
  if(!DB.users[id]) DB.users[id]={ id, name:'Player', coins:0, balance:0, level:1, dailyAds:0, dailyDate:today(), totalEarned:0, referredBy:null, referrals:0, vipTrialUntil:0, tasksDone:{} };
  let u=DB.users[id]; if(u.dailyDate!==today()){ u.dailyAds=0; u.dailyDate=today(); }
  return u;
}
function dailyLimitFor(level){ return level<=1 ? 10 : 10 + (level-1)*10; }
function convertRate(region){ return region==='USA' ? 0.28 : 5; }
function isAdmin(req){ return req.headers['x-admin-key'] === ADMIN_KEY || req.body.adminKey === ADMIN_KEY || req.query.adminKey === ADMIN_KEY; }
function newId(p){ return p+'_'+Date.now()+'_'+Math.floor(Math.random()*10000); }

// ===== TOPUP PACKAGES =====
const TOPUP_PKGS = {
  p29:{amount:29, coins:500, points:500},
  p79:{amount:79, coins:1500, points:1500},
  p179:{amount:179, coins:4000, points:4000},
  p349:{amount:349, coins:9000, points:9000},
  p699:{amount:699, coins:20000, points:20000},
};

// ===== TELEGRAM BOT - LIKE OTHER BOTS - ADMIN BUTTONS =====
const TelegramBot = require('node-telegram-bot-api');
const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://cashfreeworldbot.onrender.com';
const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID || '';
let bot = null;
async function notifyUser(user_id, text){
  try{ if(!bot || !user_id || String(user_id).startsWith('browser_')) return; await bot.sendMessage(user_id, text); }catch(e){ console.log('notify failed', e.message); }
}
async function notifyAdmin(text, buttons){
  try{ if(!bot || !ADMIN_ID) return console.log('No ADMIN_ID'); await bot.sendMessage(ADMIN_ID, text, { reply_markup: { inline_keyboard: buttons } }); }catch(e){ console.log('admin notify failed', e.message); }
}
if(BOT_TOKEN){
  bot = new TelegramBot(BOT_TOKEN, { polling: true });
  bot.on('polling_error', (e)=> console.log('Bot polling error:', e.message));
  bot.onText(/\/start(.*)/, async (msg) => {
    await bot.sendMessage(msg.chat.id,
      'CashFreeWorld - Quiz - Watch\n\nEarn Coins - Convert - Withdraw\nMin Withdraw R100\nPay: Capitec / Gram / Tron / USDT / Stars\n\nTap OPEN to play 👇',
      { reply_markup: { inline_keyboard: [[ { text: 'OPEN CashFreeWorld', web_app: { url: WEBAPP_URL } } ]] } }
    );
  });
  bot.on('callback_query', async (q) => {
    try{
      if(String(q.from.id) !== String(ADMIN_ID)) return bot.answerCallbackQuery(q.id, { text: 'Admin only', show_alert: true });
      const parts = q.data.split(':'); const action = parts[0]; const type = parts[1]; const id = parts[2];
      const isApprove = action === 'approve';
      let msg = '';
      if(type === 'topup'){
        let t = DB.topups.find(x=>x.id===id); if(!t || t.status!=='pending') return bot.answerCallbackQuery(q.id,{text:'Already '+(t?t.status:'gone')});
        if(isApprove){ let u=getUser(t.user_id); u.coins+=t.coins; u.totalEarned+=t.coins; t.status='approved'; msg='✅ Topup APPROVED\n+'+t.coins+' Coins added!\nPackage: '+t.packageId+' - R'+t.amount; }
        else{ t.status='declined'; msg='❌ Topup DECLINED\nPackage: '+t.packageId+' - R'+t.amount; }
        t.decidedAt=new Date().toISOString(); saveDB(); await notifyUser(t.user_id, msg);
      }
      if(type === 'withdraw'){
        let w = DB.withdrawals.find(x=>x.id===id); if(!w || w.status!=='pending') return bot.answerCallbackQuery(q.id,{text:'Already '+(w?w.status:'gone')});
        if(isApprove){ w.status='approved'; msg='✅ Withdraw APPROVED\nR'+w.amount+' will be paid to: '+w.wallet+'\nMethod: '+w.method; }
        else{ let u=getUser(w.user_id); if(w.method==='Airtime'||w.method==='Data') u.coins+=(w.coinsHeld||0); else u.balance=(u.balance||0)+w.amount; w.status='declined'; msg='❌ Withdraw DECLINED - Refunded\nR'+w.amount+' returned to balance.'; }
        w.decidedAt=new Date().toISOString(); saveDB(); await notifyUser(w.user_id, msg);
      }
      if(type === 'vip'){
        let vr=(DB.vipRequests||[]).find(x=>x.id===id); if(!vr || vr.status!=='pending') return bot.answerCallbackQuery(q.id,{text:'Already '+(vr?vr.status:'gone')});
        if(isApprove){ let u=getUser(vr.user_id); u.level=vr.targetLevel; vr.status='approved'; msg='✅ VIP APPROVED\nYou are now VIP Level '+vr.targetLevel+'!'; }
        else{ vr.status='declined'; msg='❌ VIP DECLINED\nLevel '+vr.targetLevel; }
        saveDB(); await notifyUser(vr.user_id, msg);
      }
      await bot.answerCallbackQuery(q.id, { text: isApprove ? 'Approved ✅' : 'Declined ❌' });
      try{ await bot.editMessageText((isApprove?'✅ APPROVED\n\n':'❌ DECLINED\n\n') + q.message.text, { chat_id: q.message.chat.id, message_id: q.message.message_id }); }catch(e){}
    }catch(e){ console.log('callback error', e.message); }
  });
  console.log('Bot running... ADMIN_ID='+ADMIN_ID);
} else console.log('NO BOT_TOKEN');

app.get('/api/tasks',(req,res)=>{
  res.json([
    {id:1,title:'Join Telegram Channel',reward_coins:10,link:'https://t.me/CashFreeWorld'},
    {id:2,title:'Follow on X',reward_coins:10,link:'https://x.com/CashFreeWorld'},
    {id:3,title:'Share Referral Link',reward_coins:15,link:''},
    {id:4,title:'Watch Video Ad',reward_coins:5,link:''},
    {id:5,title:'Daily Check-in',reward_coins:10,link:''}
  ]);
});
app.get('/api/user/:id',(req,res)=>{
  let u=getUser(req.params.id); let limit=dailyLimitFor(u.level);
  res.json({ user_id:u.id, name:u.name, coins:u.coins, points:u.coins, balance:u.balance, level:u.level, dailyAds:u.dailyAds, dailyLimit:limit, region:u.region||'SA' });
});
app.post('/api/set-name',(req,res)=>{ let {user_id,name}=req.body; if(!user_id) return res.json({error:'no id'}); let u=getUser(user_id); u.name=(name||'Player').slice(0,30); saveDB(); res.json({success:true}); });
app.post('/api/watch',(req,res)=>{
  let {user_id, adCount}=req.body; let u=getUser(user_id); let limit=dailyLimitFor(u.level);
  if(u.dailyAds>=limit) return res.json({success:false,error:'Daily task limit! '+limit+'/'+limit});
  let earn=5*(adCount||1); u.coins+=earn; u.dailyAds+=(adCount||1); u.totalEarned+=earn; saveDB();
  res.json({success:true, earnedCoins:earn, coins:u.coins, dailyAds:u.dailyAds, dailyLimit:limit});
});
app.post('/api/daily',(req,res)=>{
  let {user_id}=req.body; let u=getUser(user_id);
  if(u.dailyAds<2) return res.json({success:false,error:'Complete 2 Tasks first to claim Daily +10'});
  if(u.lastDaily===today()) return res.json({success:false,error:'Daily already claimed today'});
  u.coins+=10; u.lastDaily=today(); u.totalEarned+=10; saveDB(); res.json({success:true, coins:u.coins});
});
app.post('/api/complete-task',(req,res)=>{
  let {user_id, taskId}=req.body; let u=getUser(user_id);
  if(u.tasksDone && u.tasksDone[taskId]) return res.json({success:false,error:'Already claimed'});
  let t=DB.tasks.find(x=>x.id==taskId); if(!t) return res.json({success:false,error:'Task not found'});
  u.tasksDone=u.tasksDone||{}; u.tasksDone[taskId]=1; u.coins+=t.reward_coins; u.totalEarned+=t.reward_coins; saveDB();
  res.json({success:true, msg:'+'+t.reward_coins+' Coins!', coins:u.coins});
});
app.get('/api/leaderboard',(req,res)=>{
  let arr=Object.values(DB.users).sort((a,b)=>(b.coins||0)-(a.coins||0)).slice(0,10).map(u=>({name:u.name||'Player', coins:u.coins||0, user_id:u.id}));
  res.json(arr);
});
app.post('/api/convert',(req,res)=>{
  let {user_id}=req.body; let u=getUser(user_id); let rate=convertRate(u.region||'SA');
  let cash=(u.coins/1000)*rate; if(cash<0.01) return res.json({success:false,error:'Not enough Coins'});
  u.balance=(u.balance||0)+cash; u.coins=0; saveDB(); res.json({success:true, converted:cash.toFixed(2), balance:u.balance});
});
function createTopup(user_id, packageId, proof){
  let u=getUser(user_id);
  let pkg=TOPUP_PKGS[packageId]; if(!pkg) return {error:'Invalid package'};
  if(!proof) return {error:'Enter proof'};
  let t={ id:newId('TOP'), user_id, name:u.name, packageId, amount:pkg.amount, coins:pkg.coins, points:pkg.points, proof, status:'pending', createdAt:new Date().toISOString() };
  DB.topups.push(t); saveDB();
  notifyAdmin('🆕 NEW TOPUP\nUser: '+u.name+' ('+user_id+')\nPackage: '+packageId+' - R'+pkg.amount+' - +'+pkg.coins+' Coins\nProof: '+proof, [[{text:'✅ APPROVE',callback_data:'approve:topup:'+t.id},{text:'❌ DECLINE',callback_data:'decline:topup:'+t.id}]]);
  return {success:true, topup:t};
}
app.post('/api/topup-request',(req,res)=>{
  let {user_id, packageId, proof} = req.body;
  let r=createTopup(user_id, packageId, proof);
  if(r.error) return res.json({success:false, error:r.error});
  res.json({success:true, msg:'Topup request sent - waiting for Admin approval', topup:r.topup});
});
app.get('/api/topup-history/:id',(req,res)=>{ res.json(DB.topups.filter(t=>t.user_id===req.params.id).reverse()); });
app.post('/api/withdraw',(req,res)=>{
  let {user_id, method, wallet, amount, network} = req.body;
  let u=getUser(user_id);
  let isAirtime = method==='Airtime' || method==='Data';
  let amt;
  if(isAirtime){
    amt=Number(amount||0); if(!amt || amt<=0) return res.json({success:false, error:'Enter R amount e.g. 10'});
    let needCoins = Math.ceil(amt*110);
    if((u.coins||0) < needCoins) return res.json({success:false, error:'Need '+needCoins+' Coins for R'+amt+' Airtime'});
    u.coins -= needCoins;
  } else {
    let min=(u.region==='USA')?5:50; if((u.balance||0)<min) return res.json({success:false, error:'Min R50 / $5 - Balance R'+(u.balance||0).toFixed(2)});
    amt=u.balance; u.balance=0;
  }
  let w={ id:newId('WD'), user_id, name:u.name, method:method||'', wallet:wallet||'', amount:amt, network:network||'', coinsHeld:isAirtime?Math.ceil(amt*110):0, status:'pending', createdAt:new Date().toISOString() };
  DB.withdrawals.push(w); saveDB();
  notifyAdmin('🆕 NEW WITHDRAW\nUser: '+u.name+' ('+user_id+')\nMethod: '+method+'\nWallet: '+wallet+'\nAmount: R'+amt, [[{text:'✅ APPROVE',callback_data:'approve:withdraw:'+w.id},{text:'❌ DECLINE',callback_data:'decline:withdraw:'+w.id}]]);
  console.log('[WITHDRAW-REQUEST]',user_id,method,wallet,amt);
  res.json({success:true, msg:'Withdraw R'+amt+' request sent - waiting for Admin approval', request:w});
});
app.get('/api/withdraw-history/:id',(req,res)=>{ res.json(DB.withdrawals.filter(w=>w.user_id===req.params.id).reverse()); });
app.get('/api/admin/topups',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json(DB.topups.slice().reverse()); });
app.get('/api/admin/withdrawals',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json(DB.withdrawals.slice().reverse()); });
app.get('/api/admin/pending',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json({ topups:DB.topups.filter(t=>t.status==='pending'), withdrawals:DB.withdrawals.filter(w=>w.status==='pending') }); });
app.post('/api/admin/topup-approve',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let t=DB.topups.find(x=>x.id===req.body.id); if(!t) return res.json({success:false, error:'Topup not found'});
  if(t.status!=='pending') return res.json({success:false, error:'Already '+t.status});
  let u=getUser(t.user_id); u.coins+=t.coins; u.totalEarned+=t.coins;
  t.status='approved'; t.decidedAt=new Date().toISOString(); saveDB();
  notifyUser(t.user_id, '✅ Topup APPROVED\n+'+t.coins+' Coins added!');
  res.json({success:true, msg:'Approved +'+t.coins+' Coins to '+u.name, topup:t});
});
app.post('/api/admin/topup-decline',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let t=DB.topups.find(x=>x.id===req.body.id); if(!t) return res.json({success:false, error:'Topup not found'});
  if(t.status!=='pending') return res.json({success:false, error:'Already '+t.status});
  t.status='declined'; t.reason=req.body.reason||''; t.decidedAt=new Date().toISOString(); saveDB();
  notifyUser(t.user_id, '❌ Topup DECLINED\nPackage: '+t.packageId);
  res.json({success:true, msg:'Topup declined', topup:t});
});
app.post('/api/admin/withdraw-approve',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let w=DB.withdrawals.find(x=>x.id===req.body.id); if(!w) return res.json({success:false, error:'Withdraw not found'});
  if(w.status!=='pending') return res.json({success:false, error:'Already '+w.status});
  w.status='approved'; w.decidedAt=new Date().toISOString(); saveDB();
  notifyUser(w.user_id, '✅ Withdraw APPROVED\nR'+w.amount+' will be paid to: '+w.wallet);
  res.json({success:true, msg:'Withdraw approved - pay R'+w.amount+' to '+w.wallet, withdraw:w});
});
app.post('/api/admin/withdraw-decline',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let w=DB.withdrawals.find(x=>x.id===req.body.id); if(!w) return res.json({success:false, error:'Withdraw not found'});
  if(w.status!=='pending') return res.json({success:false, error:'Already '+w.status});
  let u=getUser(w.user_id);
  if(w.method==='Airtime' || w.method==='Data'){ u.coins+= (w.coinsHeld||0); }
  else { u.balance=(u.balance||0)+w.amount; }
  w.status='declined'; w.reason=req.body.reason||''; w.decidedAt=new Date().toISOString(); saveDB();
  notifyUser(w.user_id, '❌ Withdraw DECLINED - Refunded\nR'+w.amount+' returned to balance.');
  res.json({success:true, msg:'Withdraw declined - refunded to user', withdraw:w});
});
const VIP_COINS=[0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
app.post('/api/vip',(req,res)=>{
  let {user_id, userId, action, targetLevel, packageId, proof, payMethod}=req.body; let uid=user_id||userId; let u=getUser(uid);
  if(action==='topup_request'){
    let r=createTopup(uid, packageId, proof);
    if(r.error) return res.json({msg:r.error});
    return res.json({msg:'Topup request sent - waiting for Admin approval'});
  }
  if(action==='upgrade_request'){
    DB.vipRequests = DB.vipRequests || [];
    let vr = { id: newId('VIP'), user_id: uid, name: u.name, targetLevel: parseInt(targetLevel), payMethod: payMethod||'', proof: proof||'', status:'pending', createdAt: new Date().toISOString() };
    DB.vipRequests.push(vr); saveDB();
    notifyAdmin('🆕 NEW VIP\nUser: '+u.name+' ('+uid+')\nLevel: '+targetLevel+'\nPay: '+(payMethod||'')+'\nProof: '+(proof||''), [[{text:'✅ APPROVE',callback_data:'approve:vip:'+vr.id},{text:'❌ DECLINE',callback_data:'decline:vip:'+vr.id}]]);
    return res.json({msg:'VIP request sent - waiting for Admin approval'});
  }
  if(action==='info'){ let levels={}; for(let i=1;i<=20;i++) levels[i]={adLimit:10+(i-1)*10}; return res.json({level:u.level, levels}); }
  if(action==='trial'){ if(u.coins<20) return res.json({msg:'Need 20 Coins for Trial'}); u.coins-=20; u.vipTrialUntil=Date.now()+86400000; u.level=Math.max(u.level,2); saveDB(); return res.json({msg:'VIP Trial 1 Day Activated!'}); }
  if(action==='levelup'){ let lvl=parseInt(targetLevel||2); let cost=VIP_COINS[lvl-1]||0; if(u.coins<cost) return res.json({msg:'Need '+cost+' Coins for Level '+lvl}); u.coins-=cost; u.level=lvl; saveDB(); return res.json({msg:'VIP Level '+lvl+' Activated!'}); }
  res.json({msg:'OK'});
});
app.post('/api/verify-topup',(req,res)=>{
  let {method, txHash, packageId} = req.body;
  if(!txHash || String(txHash).trim().length < 3) return res.json({valid:false, error:'Paste EFT ref / Tx Hash'});
  if(!TOPUP_PKGS[packageId]) return res.json({valid:false, error:'Invalid package'});
  res.json({valid:true, details:'Topup '+packageId+' - '+method+' - Ref: '+txHash+' - Admin check manually', needsManual:true});
});
app.post('/api/verify-wallet',(req,res)=>{
  let {method, wallet} = req.body;
  wallet = String(wallet||'').trim();
  if(!wallet) return res.json({valid:false, error:'Enter wallet'});
  if(method==='Capitec / Bank'){ if(!/^\d{10}$/.test(wallet)) return res.json({valid:false, error:'Capitec must be 10 digits'}); }
  if(method==='Gram - Walt (TON)'){ if(!wallet.startsWith('UQ')) return res.json({valid:false, error:'Gram Walt must start with UQ...'}); }
  if(method==='Tron - TRC20' || method==='Tether USDT - TRC20'){ if(!wallet.startsWith('T') || wallet.length < 30) return res.json({valid:false, error:'Tron / USDT must start with T... and be full address'}); }
  res.json({valid:true, details:'Wallet verified: '+method+' - '+wallet});
});
// ===== LINK TELEGRAM - ONLY ADDITION =====
app.post('/api/link-telegram',(req,res)=>{
  let {browser_id, telegram_id, name} = req.body;
  if(!telegram_id) return res.json({success:false});
  let tg = getUser(String(telegram_id));
  let br = browser_id && browser_id!==String(telegram_id) ? DB.users[browser_id] : null;
  if(br){
    tg.coins += (br.coins||0); tg.balance += (br.balance||0); tg.totalEarned += (br.totalEarned||0);
    if(!tg.name || tg.name==='Player') tg.name = br.name||tg.name;
    DB.topups.forEach(t=>{ if(t.user_id===browser_id) t.user_id=String(telegram_id); });
    DB.withdrawals.forEach(w=>{ if(w.user_id===browser_id) w.user_id=String(telegram_id); });
    if(DB.vipRequests) DB.vipRequests.forEach(v=>{ if(v.user_id===browser_id) v.user_id=String(telegram_id); });
    delete DB.users[browser_id];
    saveDB();
  }
  if(name && (!tg.name || tg.name==='Player')) tg.name = name.slice(0,30);
  saveDB(); res.json({success:true, coins: tg.coins});
});
app.listen(PORT, ()=>{ console.log('CashFreeWorld local+Render server on '+PORT); });
