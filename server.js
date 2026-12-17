// CashFreeWorld - server.js - NO SUPABASE - Local + Render file DB - Real Leaderboard Only
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 10000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });
app.get('/index.html',(req,res)=>{ res.sendFile(path.join(__dirname,'index.html')); });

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
  if(!DB.users[id]) DB.users[id]={ id, name:'Player', coins:0, balance:0, level:1, dailyAds:0, dailyDate:today(), totalEarned:0, referredBy:null, referrals:0, vipTrialUntil:0, tasksDone:{} };
  let u=DB.users[id]; if(u.dailyDate!==today()){ u.dailyAds=0; u.dailyDate=today(); }
  return u;
}
function dailyLimitFor(level){ return level<=1 ? 10 : 10 + (level-1)*10; }
function convertRate(region){ return region==='USA' ? 0.28 : 5; }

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
// REAL LEADERBOARD - only real DB users, sorted by real coins
app.get('/api/leaderboard',(req,res)=>{
  let arr=Object.values(DB.users).sort((a,b)=>(b.coins||0)-(a.coins||0)).slice(0,10).map(u=>({name:u.name||'Player', coins:u.coins||0, user_id:u.id}));
  res.json(arr);
});
app.post('/api/convert',(req,res)=>{
  let {user_id}=req.body; let u=getUser(user_id); let rate=convertRate(u.region||'SA');
  let cash=(u.coins/1000)*rate; if(cash<0.01) return res.json({success:false,error:'Not enough Coins'});
  u.balance=(u.balance||0)+cash; u.coins=0; saveDB(); res.json({success:true, converted:cash.toFixed(2), balance:u.balance});
});
app.post('/api/withdraw',(req,res)=>{
  let {user_id, method, wallet}=req.body; let u=getUser(user_id);
  let min=(u.region==='USA')?5:50; if((u.balance||0)<min) return res.json({success:false, error:'Min R50 / $5 - Balance R'+(u.balance||0).toFixed(2)});
  let amt=u.balance; u.balance=0; saveDB(); console.log('[WITHDRAW]',user_id,method,wallet,amt);
  res.json({success:true, msg:'Withdraw R'+amt.toFixed(2)+' sent to Admin - '+method+' '+wallet});
});
const VIP_COINS=[0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
app.post('/api/vip',(req,res)=>{
  let {user_id, action, targetLevel}=req.body; let u=getUser(user_id);
  if(action==='trial'){ if(u.coins<20) return res.json({msg:'Need 20 Coins for Trial'}); u.coins-=20; u.vipTrialUntil=Date.now()+86400000; u.level=Math.max(u.level,2); saveDB(); return res.json({msg:'VIP Trial 1 Day Activated!'}); }
  if(action==='levelup'){ let lvl=parseInt(targetLevel||2); let cost=VIP_COINS[lvl-1]||0; if(u.coins<cost) return res.json({msg:'Need '+cost+' Coins for Level '+lvl}); u.coins-=cost; u.level=lvl; saveDB(); return res.json({msg:'VIP Level '+lvl+' Activated!'}); }
  res.json({msg:'OK'});
});
app.listen(PORT, ()=>{ console.log('CashFreeWorld local+Render server on '+PORT); });
