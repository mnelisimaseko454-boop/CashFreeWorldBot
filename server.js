// CashFreeWorld - server.js - NO SUPABASE - Local + Render file DB
const express = require('express');
// ===== TELEGRAM BOT - INSIDE SAME SERVER - NO 502 =====
try{
  const TelegramBot = require('node-telegram-bot-api');
  const BOT_TOKEN = process.env.BOT_TOKEN;
  const WEBAPP_URL = process.env.WEBAPP_URL || 'https://cashfreeworldbot.onrender.com';
  if(BOT_TOKEN){
    const bot = new TelegramBot(BOT_TOKEN, { polling: true });
    bot.on('polling_error', (e)=> console.log('Bot polling error:', e.message));
    bot.onText(/\/start(.*)/, async (msg) => {
      try{
        await bot.sendMessage(msg.chat.id,
          'CashFreeWorld - Quiz - Watch\n\nEarn Coins - Convert - Withdraw\nMin Withdraw R100\nPay: Capitec / Gram / Tron / USDT / Stars\n\nTap OPEN to play 👇',
          { reply_markup: { inline_keyboard: [[ { text: 'OPEN CashFreeWorld', web_app: { url: WEBAPP_URL } } ]] } }
        );
      }catch(e){ console.log('send start failed', e.message); }
    });
    console.log('Bot running...');
  } else console.log('NO BOT_TOKEN - bot skipped, web still runs');
}catch(e){ console.log('Bot init failed:', e.message); }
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
], completed:{}, topups:[], withdrawals:[] };
try{ if(fs.existsSync(DB_FILE)){ DB = JSON.parse(fs.readFileSync(DB_FILE,'utf8')); DB.users=DB.users||{}; DB.topups=DB.topups||[]; DB.withdrawals=DB.withdrawals||[]; } }catch(e){}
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

// ===== TOPUP PACKAGES - SAME AS SHAYA STYLE =====
// R29=500, R79=1500, R179=4000, R349=9000, R699=20000 - Coins + Points same
const TOPUP_PKGS = {
  p29:{amount:29, coins:500, points:500},
  p79:{amount:79, coins:1500, points:1500},
  p179:{amount:179, coins:4000, points:4000},
  p349:{amount:349, coins:9000, points:9000},
  p699:{amount:699, coins:20000, points:20000},
};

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

// ================= TOPUP - SHAYA STYLE =================
// Frontend calls: POST /api/vip {userId, action:'topup_request', packageId:'p29', proof:'Name + Amount'}
// ALSO supports: POST /api/topup-request {user_id, packageId, proof}
function createTopup(user_id, packageId, proof){
  let u=getUser(user_id);
  let pkg=TOPUP_PKGS[packageId]; if(!pkg) return {error:'Invalid package'};
  if(!proof) return {error:'Enter proof'};
  let t={ id:newId('TOP'), user_id, name:u.name, packageId, amount:pkg.amount, coins:pkg.coins, points:pkg.points, proof, status:'pending', createdAt:new Date().toISOString() };
  DB.topups.push(t); saveDB(); return {success:true, topup:t};
}
app.post('/api/topup-request',(req,res)=>{
  let {user_id, packageId, proof} = req.body;
  let r=createTopup(user_id, packageId, proof);
  if(r.error) return res.json({success:false, error:r.error});
  res.json({success:true, msg:'Topup request sent - waiting for Admin approval', topup:r.topup});
});
app.get('/api/topup-history/:id',(req,res)=>{ res.json(DB.topups.filter(t=>t.user_id===req.params.id).reverse()); });

// ================= WITHDRAW - SHAYA STYLE =================
// Frontend calls: POST /api/withdraw {user_id, method, wallet, amount, network}
// amount = for Airtime/Data (R amount). For Cash, uses full balance. Balance HELD until admin decides.
app.post('/api/withdraw',(req,res)=>{
  let {user_id, method, wallet, amount, network} = req.body;
  let u=getUser(user_id);
  let isAirtime = method==='Airtime' || method==='Data';
  let amt;
  if(isAirtime){
    amt=Number(amount||0); if(!amt || amt<=0) return res.json({success:false, error:'Enter R amount e.g. 10'});
    // 110 Coins = R1
    let needCoins = Math.ceil(amt*110);
    if((u.coins||0) < needCoins) return res.json({success:false, error:'Need '+needCoins+' Coins for R'+amt+' Airtime'});
    u.coins -= needCoins; // held
  } else {
    let min=(u.region==='USA')?5:50; if((u.balance||0)<min) return res.json({success:false, error:'Min R50 / $5 - Balance R'+(u.balance||0).toFixed(2)});
    amt=u.balance; u.balance=0; // held
  }
  let w={ id:newId('WD'), user_id, name:u.name, method:method||'', wallet:wallet||'', amount:amt, network:network||'', coinsHeld:isAirtime?Math.ceil(amt*110):0, status:'pending', createdAt:new Date().toISOString() };
  DB.withdrawals.push(w); saveDB();
  console.log('[WITHDRAW-REQUEST]',user_id,method,wallet,amt);
  res.json({success:true, msg:'Withdraw R'+amt+' request sent - waiting for Admin approval', request:w});
});
app.get('/api/withdraw-history/:id',(req,res)=>{ res.json(DB.withdrawals.filter(w=>w.user_id===req.params.id).reverse()); });

// ================= ADMIN - SAME AS SHAYA =================
app.get('/api/admin/topups',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json(DB.topups.slice().reverse()); });
app.get('/api/admin/withdrawals',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json(DB.withdrawals.slice().reverse()); });
app.get('/api/admin/pending',(req,res)=>{ if(!isAdmin(req)) return res.status(403).json({error:'Admin only'}); res.json({ topups:DB.topups.filter(t=>t.status==='pending'), withdrawals:DB.withdrawals.filter(w=>w.status==='pending') }); });

// TOPUP APPROVE / DECLINE
app.post('/api/admin/topup-approve',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let t=DB.topups.find(x=>x.id===req.body.id); if(!t) return res.json({success:false, error:'Topup not found'});
  if(t.status!=='pending') return res.json({success:false, error:'Already '+t.status});
  let u=getUser(t.user_id); u.coins+=t.coins; u.totalEarned+=t.coins;
  t.status='approved'; t.decidedAt=new Date().toISOString(); saveDB();
  res.json({success:true, msg:'Approved +'+t.coins+' Coins to '+u.name, topup:t});
});
app.post('/api/admin/topup-decline',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let t=DB.topups.find(x=>x.id===req.body.id); if(!t) return res.json({success:false, error:'Topup not found'});
  if(t.status!=='pending') return res.json({success:false, error:'Already '+t.status});
  t.status='declined'; t.reason=req.body.reason||''; t.decidedAt=new Date().toISOString(); saveDB();
  res.json({success:true, msg:'Topup declined', topup:t});
});

// WITHDRAW APPROVE / DECLINE - Decline = REFUND
app.post('/api/admin/withdraw-approve',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let w=DB.withdrawals.find(x=>x.id===req.body.id); if(!w) return res.json({success:false, error:'Withdraw not found'});
  if(w.status!=='pending') return res.json({success:false, error:'Already '+w.status});
  w.status='approved'; w.decidedAt=new Date().toISOString(); saveDB();
  console.log('[WITHDRAW-APPROVED]',w.user_id,w.method,w.wallet,w.amount);
  res.json({success:true, msg:'Withdraw approved - pay R'+w.amount+' to '+w.wallet, withdraw:w});
});
app.post('/api/admin/withdraw-decline',(req,res)=>{
  if(!isAdmin(req)) return res.status(403).json({error:'Admin only'});
  let w=DB.withdrawals.find(x=>x.id===req.body.id); if(!w) return res.json({success:false, error:'Withdraw not found'});
  if(w.status!=='pending') return res.json({success:false, error:'Already '+w.status});
  let u=getUser(w.user_id);
  if(w.method==='Airtime' || w.method==='Data'){ u.coins+= (w.coinsHeld||0); } // refund coins
  else { u.balance=(u.balance||0)+w.amount; } // refund cash
  w.status='declined'; w.reason=req.body.reason||''; w.decidedAt=new Date().toISOString(); saveDB();
  res.json({success:true, msg:'Withdraw declined - refunded to user', withdraw:w});
});

const VIP_COINS=[0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
app.post('/api/vip',(req,res)=>{
  let {user_id, userId, action, targetLevel, packageId, proof}=req.body; let uid=user_id||userId; let u=getUser(uid);
  if(action==='topup_request'){
    let r=createTopup(uid, packageId, proof);
    if(r.error) return res.json({msg:r.error});
    return res.json({msg:'Topup request sent - waiting for Admin approval'});
  }
  if(action==='trial'){ if(u.coins<20) return res.json({msg:'Need 20 Coins for Trial'}); u.coins-=20; u.vipTrialUntil=Date.now()+86400000; u.level=Math.max(u.level,2); saveDB(); return res.json({msg:'VIP Trial 1 Day Activated!'}); }
  if(action==='levelup'){ let lvl=parseInt(targetLevel||2); let cost=VIP_COINS[lvl-1]||0; if(u.coins<cost) return res.json({msg:'Need '+cost+' Coins for Level '+lvl}); u.coins-=cost; u.level=lvl; saveDB(); return res.json({msg:'VIP Level '+lvl+' Activated!'}); }
  res.json({msg:'OK'});
});

// ================= VERIFY - ONLY ADDITION =================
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
  if(method==='Capitec / Bank'){
    if(!/^\d{10}$/.test(wallet)) return res.json({valid:false, error:'Capitec must be 10 digits'});
  }
  if(method==='Gram - Walt (TON)'){
    if(!wallet.startsWith('UQ')) return res.json({valid:false, error:'Gram Walt must start with UQ...'});
  }
  if(method==='Tron - TRC20' || method==='Tether USDT - TRC20'){
    if(!wallet.startsWith('T') || wallet.length < 30) return res.json({valid:false, error:'Tron / USDT must start with T... and be full address'});
  }
  res.json({valid:true, details:'Wallet verified: '+method+' - '+wallet});
});
app.listen(PORT, ()=>{ console.log('CashFreeWorld local+Render server on '+PORT); });
