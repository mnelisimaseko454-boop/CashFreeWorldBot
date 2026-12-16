// CashFreeWorld - server.js - v14 leaderboard + Inpage 6156858 at button + SUPABASE ADDED - Spot 6156857
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 10000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });
app.get('/index.html',(req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });

// --- SUPABASE ADDED - ONLY ADD, NOTHING DELETED ---
let supabase = null;
try{
  const { createClient } = require('@supabase/supabase-js');
  if(process.env.SUPABASE_URL && process.env.SUPABASE_KEY){
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    console.log('Supabase loaded');
  } else {
    console.log('Supabase env missing - using file DB backup');
  }
}catch(e){ console.log('Supabase not loaded', e.message); }
async function supabaseSyncUser(u){
  if(!supabase || !u) return;
  try{ await supabase.from('users').upsert({id:u.id, name:u.name||'Player', coins:u.coins||0, balance:u.balance||0, level:u.level||1, daily_ads:u.dailyAds||0, daily_date:u.dailyDate||'', last_daily:u.lastDaily||'', total_earned:u.totalEarned||0, tasks_done:u.tasksDone||{}}); }catch(e){}
}
async function supabaseSyncCompleted(key){
  if(!supabase) return;
  try{ await supabase.from('completed').upsert({key:key}); }catch(e){}
}
async function supabaseLoad(){
  if(!supabase) return;
  try{
    let {data} = await supabase.from('users').select('*');
    if(data && data.length){
      data.forEach(row=>{
        DB.users[row.id]={ id:row.id, name:row.name||'Player', coins:row.coins||0, balance:row.balance||0, level:row.level||1, dailyAds:row.daily_ads||0, dailyDate:row.daily_date||'', lastDaily:row.last_daily||'', totalEarned:row.total_earned||0, tasksDone:row.tasks_done||{}, referredBy:null, referrals:0, vipTrialUntil:0 };
      });
      console.log('Supabase loaded users:', data.length);
    }
  }catch(e){ console.log('Supabase load failed', e.message); }
}
// --- END SUPABASE ADD ---

const DB_FILE = path.join(__dirname,'cfw_db.json');
let DB = { users:{}, tasks:[
  {id:1,title:'Join Telegram Channel',reward_coins:10},
  {id:2,title:'Follow on X',reward_coins:10},
  {id:3,title:'Share Referral Link',reward_coins:15},
], completed:{} };
try{ if(fs.existsSync(DB_FILE)){ DB = JSON.parse(fs.readFileSync(DB_FILE,'utf8')); DB.users=DB.users||{}; } }catch(e){}
function saveDB(){ try{ fs.writeFileSync(DB_FILE, JSON.stringify(DB)); }catch(e){} }
function today(){ return new Date().toISOString().slice(0,10); }
function getUser(id){
  if(!DB.users[id]){
    DB.users[id]={ id, name:'Player', coins:0, balance:0, level:1, dailyAds:0, dailyDate:today(), totalEarned:0, referredBy:null, referrals:0, vipTrialUntil:0, tasksDone:{} };
  }
  let u=DB.users[id];
  if(u.dailyDate!==today()){ u.dailyAds=0; u.dailyDate=today(); }
  return u;
}
function dailyLimitFor(level){ if(level<=1) return 10; return 10 + (level-1)*10; }
function coinsPerTask(){ return 5; }
function convertRate(region){ return region==='USA' ? 0.28 : 5; }
app.get('/api/user/:id',(req,res)=>{
  let u=getUser(req.params.id);
  let limit=dailyLimitFor(u.level);
  res.json({ user_id:u.id, name:u.name, coins:u.coins, points:u.coins, balance:u.balance, level:u.level, dailyAds:u.dailyAds, dailyLimit:limit, region:u.region||'SA' });
});
app.post('/api/set-name',(req,res)=>{
  let {user_id,name}=req.body; if(!user_id) return res.json({error:'no id'});
  let u=getUser(user_id); u.name=(name||'Player').slice(0,30); saveDB(); supabaseSyncUser(u); res.json({success:true});
});
app.post('/api/watch',(req,res)=>{
  let {user_id, adCount, source}=req.body; if(!user_id) return res.json({success:false,error:'no user'});
  let u=getUser(user_id);
  let limit=dailyLimitFor(u.level);
  if(u.dailyAds>=limit) return res.json({success:false,error:'Daily task limit! '+limit+'/'+limit+' - Upgrade VIP or come tomorrow'});
  let earn = coinsPerTask() * (adCount||1);
  u.coins+=earn; u.dailyAds+= (adCount||1); u.totalEarned+=earn; saveDB(); supabaseSyncUser(u);
  res.json({success:true, earnedCoins:earn, coins:u.coins, dailyAds:u.dailyAds, dailyLimit:limit});
});
app.post('/api/daily',(req,res)=>{
  let {user_id}=req.body; let u=getUser(user_id);
  if(u.dailyAds<2) return res.json({success:false,error:'Complete 2 Tasks first to claim Daily +10'});
  if(u.lastDaily===today()) return res.json({success:false,error:'Daily already claimed today'});
  u.coins+=10; u.lastDaily=today(); u.totalEarned+=10; saveDB(); supabaseSyncUser(u);
  res.json({success:true, coins:u.coins});
});
app.post('/api/quiz-earn',(req,res)=>{
  let {user_id, coins}=req.body; let u=getUser(user_id);
  let add=Math.floor(coins||0); if(add<=0) return res.json({success:false});
  u.coins+=add; u.totalEarned+=add; saveDB(); supabaseSyncUser(u);
  res.json({success:true, coins:u.coins});
});
app.post('/api/offerwall-credit',(req,res)=>{
  let {user_id, amount, source, rewardId}=req.body; let u=getUser(user_id);
  let raw=Math.floor(parseFloat(amount)||0); if(raw<=0) return res.json({success:false});
  let key='ow_'+(rewardId||source||'x')+'_'+user_id;
  if(DB.completed[key]) return res.json({success:true, duplicate:true, coins:u.coins});
  DB.completed[key]=1; supabaseSyncCompleted(key);
  let add=Math.floor(raw*0.5);
  u.coins+=add; u.totalEarned+=add; saveDB(); supabaseSyncUser(u);
  res.json({success:true, coinsAdded:add, coins:u.coins});
});
app.get('/api/tasks',(req,res)=>{ res.json(DB.tasks); });
app.post('/api/complete-task',(req,res)=>{
  let {user_id, taskId}=req.body; let u=getUser(user_id);
  if(u.tasksDone && u.tasksDone[taskId]) return res.json({success:false,error:'Already claimed'});
  let t=DB.tasks.find(x=>x.id==taskId); if(!t) return res.json({success:false,error:'Task not found'});
  u.tasksDone=u.tasksDone||{}; u.tasksDone[taskId]=1;
  u.coins+=t.reward_coins; u.totalEarned+=t.reward_coins; saveDB(); supabaseSyncUser(u);
  res.json({success:true, msg:'+'+t.reward_coins+' Coins!', coins:u.coins});
});
app.get('/api/leaderboard',(req,res)=>{
  let arr=Object.values(DB.users).sort((a,b)=>(b.coins||0)-(a.coins||0)).slice(0,10).map(u=>({name:u.name||'Player', coins:u.coins||0, user_id:u.id}));
  res.json(arr);
});
app.post('/api/convert',(req,res)=>{
  let {user_id}=req.body; let u=getUser(user_id);
  let rate=convertRate(u.region||'SA');
  let cash = (u.coins/1000)*rate;
  if(cash<0.01) return res.json({success:false,error:'Not enough Coins'});
  u.balance = (u.balance||0)+cash; u.coins=0; saveDB(); supabaseSyncUser(u);
  res.json({success:true, converted:cash.toFixed(2), balance:u.balance});
});
app.post('/api/verify-wallet',(req,res)=>{
  let {method,wallet}=req.body; let w=(wallet||'').trim();
  let ok=false;
  if(method && method.includes('Capitec')) ok=/^\d{10}$/.test(w);
  else if(method && method.includes('Gram')) ok=w.startsWith('UQ') && w.length>20;
  else if(method && (method.includes('Tron')||method.includes('USDT'))) ok=w.startsWith('T') && w.length>20;
  else ok=w.length>5;
  if(!ok) return res.json({valid:false, error:'Invalid wallet - Capitec 10 digits / Gram UQ... / Tron T...'});
  res.json({valid:true, details:'Wallet OK: '+w});
});
app.post('/api/verify-topup',(req,res)=>{
  let {txHash, packageId}=req.body;
  if(!txHash || txHash.length<4) return res.json({valid:false, error:'Paste EFT ref / Tx Hash'});
  res.json({valid:true, details:'Topup ref: '+txHash+' - Package: '+packageId+' - Admin will verify'});
});
app.post('/api/withdraw',(req,res)=>{
  let {user_id, method, wallet, verified}=req.body; let u=getUser(user_id);
  let min = (u.region==='USA') ? 5 : 50;
  if((u.balance||0) < min) return res.json({success:false, error:'Min R50 / $5 - Balance R'+(u.balance||0).toFixed(2)});
  let amt=u.balance; u.balance=0; saveDB(); supabaseSyncUser(u);
  console.log('[WITHDRAW]', user_id, method, wallet, amt);
  res.json({success:true, msg:'Withdraw R'+amt.toFixed(2)+' sent to Admin - '+method+' '+wallet});
});
const VIP_COINS=[0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
app.post('/api/vip',(req,res)=>{
  let {user_id, action, targetLevel, payWith, payMethod, proof, packageId, verified}=req.body;
  let u=getUser(user_id);
  if(action==='info'){
    let levels={}; for(let i=1;i<=20;i++) levels[i]={adLimit:dailyLimitFor(i)};
    return res.json({level:u.level, levels});
  }
  if(action==='trial'){
    if(u.coins<20) return res.json({msg:'Need 20 Coins for Trial'});
    u.coins-=20; u.vipTrialUntil=Date.now()+86400000; u.level=Math.max(u.level,2); saveDB(); supabaseSyncUser(u);
    return res.json({msg:'VIP Trial 1 Day Activated! Level 2 for 24h'});
  }
  if(action==='levelup'){
    let lvl=parseInt(targetLevel||2); let cost=VIP_COINS[lvl-1]||0;
    if(u.coins<cost) return res.json({msg:'Need '+cost+' Coins for Level '+lvl});
    u.coins-=cost; u.level=lvl; saveDB(); supabaseSyncUser(u);
    return res.json({msg:'VIP Level '+lvl+' Activated! '+dailyLimitFor(lvl)+' Tasks/day'});
  }
  if(action==='upgrade_request' || action==='topup_request'){
    console.log('[VIP/TOPUP]', user_id, action, targetLevel||packageId, payMethod||payWith, proof);
    return res.json({msg:'Request sent to Admin - '+ (targetLevel? 'VIP Level '+targetLevel : 'Topup '+packageId) +' - Admin will verify '+ (proof||'')});
  }
  res.json({msg:'OK'});
});
supabaseLoad();
app.listen(PORT, ()=>{ console.log('CashFreeWorld v14 server on '+PORT); });
