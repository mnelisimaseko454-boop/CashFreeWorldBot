// ===== CashFreeWorld - Freecash + Casino - FULL - PROFITABLE =====
// Ads Rewarded Only Spot 475580 | Giga Offerwall 9564 | 1000 Coins = R5 | Min R100 | Need 3 Offerwall | NO IN-PAGE
const express = require('express');
const path = require('path');
const { Telegraf } = require('telegraf');
const { createClient } = require('@supabase/supabase-js');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));
const PORT = process.env.PORT || 10000;
const BOT_TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN || '';
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://cashfreeworld.onrender.com';
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';
const ADMIN_ID = parseInt(process.env.ADMIN_ID || '0');
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || '';
const GROUP_URL = 'https://t.me/ShayaEarnNetwork';
const TOPUP_ACCOUNT = '1893275807';
const COINS_PER_2ADS = 2;
const COINS_PER_1000_RAND = 5.00;
const MIN_WITHDRAW_COINS = 20000;
const MIN_WITHDRAW_RAND = 100;
const DAILY_ADS_FREE = 10;
const REFERRAL_COINS = 10;
const OFFERWALL_REQUIRED = 3;
const MAX_CONVERT_PER_DAY = 5000;
const GIGA_PROJECT = '9564';
const AD_SPOT = '475580';
const MAX_CASINO_WIN = 5000;
let supabase = null;
try { if (SUPABASE_URL && SUPABASE_KEY) { supabase = createClient(SUPABASE_URL, SUPABASE_KEY); console.log('Supabase connected'); } } catch(e){ console.log('Supabase failed', e.message); }
let USDT_TO_ZAR = 16.59, lastRateFetch = 0;
async function refreshRate(){ const now=Date.now(); if(now-lastRateFetch<30*60*1000) return USDT_TO_ZAR; try{ const r=await fetch('https://api.exchangerate-api.com/v4/latest/USD'); const d=await r.json(); if(d&&d.rates&&d.rates.ZAR){ USDT_TO_ZAR=parseFloat(d.rates.ZAR); lastRateFetch=now; } }catch(e){} return USDT_TO_ZAR; }
refreshRate(); setInterval(refreshRate, 30*60*1000);
function todayStr(){ return new Date().toISOString().slice(0,10); }
function coinsToRand(c){ return (c/1000*COINS_PER_1000_RAND); }
function giveText(c){ return c? '+'+c+' Coins':'Nothing'; }
const LEVEL_NAMES = ['Free','Starter','Bronze','Bronze+','Silver','Silver+','Gold','Gold+','Platinum','Platinum+','Diamond','Diamond+','Ruby','Ruby+','Emerald','Emerald+','Sapphire','Sapphire+','Master','KING'];
const LEVEL_STARS = [0,10,20,35,50,75,100,130,170,210,260,320,380,450,550,650,800,1000,1300,2000];
const LEVEL_COINS = [0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
function levelAds(l){ return DAILY_ADS_FREE * Math.max(1,l||1); }
const LEVELS={}; for(let i=0;i<20;i++){ const lvl=i+1; LEVELS[lvl]={name:LEVEL_NAMES[i],starsCost:LEVEL_STARS[i],coinsCost:LEVEL_COINS[i],adReward:COINS_PER_2ADS,adCashSA:0,adUSD:0,withdrawMin:MIN_WITHDRAW_COINS,quizReward:2,adLimit:levelAds(lvl),minWithdrawUSDT:20,minWithdrawSA:MIN_WITHDRAW_RAND,minWithdrawUSA:20}; }
function getLevel(u){ return LEVELS[u.level||1]; }
function getVipName(u){ return (LEVELS[u.level||1]&&LEVELS[u.level||1].name||'FREE').toUpperCase(); }
const QUIZ_UNLOCK_ADS = 20;
const TOPUP_PACKAGES = [{id:'p29',coins:500,price:29,label:'R29 - 500 Coins'},{id:'p79',coins:1500,price:79,label:'R79 - 1500 Coins'},{id:'p179',coins:4000,price:179,label:'R179 - 4000 Coins'},{id:'p349',coins:9000,price:349,label:'R349 - 9000 Coins'},{id:'p699',coins:20000,price:699,label:'R699 - 20000 Coins'}];
const BUY_COINS_PACKAGES = [{id:'c500',coins:500,price:20,label:'500 Coins - R20'},{id:'c1500',coins:1500,price:50,label:'1500 Coins - R50'},{id:'c5000',coins:5000,price:150,label:'5000 Coins - R150'},{id:'c15000',coins:15000,price:400,label:'15000 Coins - R400'}];
const ALL_BUY_PACKAGES = TOPUP_PACKAGES.concat(BUY_COINS_PACKAGES);
const tasksList = [
  {id:1,title:'Join Shaya Earn Network',link:GROUP_URL,reward_cash:0,reward_coins:20,type:'join_group',desc:'Join group, then Claim'},
  {id:2,title:'Invite 3 Friends',link:'https://t.me/CashFreeWorldBot',reward_cash:0,reward_coins:30,type:'invite_3',desc:'Invite 3 friends'},
  {id:3,title:'Share CashFreeWorld on WhatsApp',link:'https://t.me/CashFreeWorldBot',reward_cash:0,reward_coins:10,type:'share_whatsapp',desc:'Share, then Claim'},
];
const users = new Map(); const withdrawals=[]; const vipRequests=[]; const offerwallRewards=[]; const offerwallPending=[];
function parseTopupCallback(data,prefix){ const rest=data.replace(prefix,''); const last=rest.lastIndexOf('_'); if(last===-1) return {userId:rest,packageId:''}; return {userId:rest.slice(0,last),packageId:rest.slice(last+1)}; }
async function sbGetUser(id){ if(!supabase) return null; try{ let r=await supabase.from('users').select('*').eq('id',String(id)).single(); if(r.data) return r.data; const n=parseInt(id); if(!isNaN(n)){ const r2=await supabase.from('users').select('*').eq('user_id',n).single(); return r2.data||null; } return null; }catch(e){ return null; } }
async function sbUpsertUser(u){ if(!supabase) return; try{ await supabase.from('users').upsert({id:String(u.id),user_id:parseInt(u.id)||null,username:u.username||'',first_name:u.first_name||u.name||'',name:u.name||u.first_name||'',region:u.region,currency:u.currency,balance:u.balance,coins:u.coins,points:0,level:u.level||1,total_ads:u.total_ads||0,referrals:u.referrals||0,streak:u.streak||0,total_earned:u.total_earned||0,vip_level:getVipName(u),vip_until:u.vip_until||null,daily_ads:u.dailyAds||0,daily_date:u.dailyDate||'',last_daily:u.lastDaily||null,last_quiz:u.lastQuiz||0,last_ad:u.lastAd||0,ads_today:u.adsToday||0,last_ad_day:u.lastAdDay||'',tasks_done:u.tasksDone||[],completed_tasks:u.completedTasks||[],pending_topup:u.pendingTopup||null,pending_withdraw:u.pendingWithdraw||null,device_id:u.device_id||null,unlocked_levels:u.unlockedLevels||[1],level_expires_at:u.levelExpiresAt||0,referred_by:u.referred_by||null,offerwall_completed:u.offerwall_completed||0,converted_today:u.convertedToday||0,convert_date:u.convertDate||'',casino_won:u.casinoWon||0,casino_lost:u.casinoLost||0},{onConflict:'id'}); }catch(e){ console.log('sb upsert',e.message); } }
async function sbInsert(t,row){ if(!supabase) return; try{ await supabase.from(t).insert(row); }catch(e){} }
async function getUser(id){ const key=String(id); if(users.has(key)) return users.get(key); const sb=await sbGetUser(key); if(sb){ const u={id:key,user_id:sb.user_id||parseInt(key)||null,username:sb.username||'',first_name:sb.first_name||sb.name||'friend',name:sb.first_name||sb.name||'friend',region:sb.region||'SA',currency:'R',balance:parseFloat(sb.balance||0),coins:parseInt(sb.coins||0),points:0,level:parseInt(sb.level||1),total_ads:parseInt(sb.total_ads||0),referrals:parseInt(sb.referrals||0),streak:parseInt(sb.streak||0),total_earned:parseFloat(sb.total_earned||0),vip_level:sb.vip_level||'FREE',vip_until:sb.vip_until||null,dailyAds:parseInt(sb.daily_ads||0),dailyDate:sb.daily_date||todayStr(),lastDaily:sb.last_daily||null,lastQuiz:sb.last_quiz||0,lastAd:sb.last_ad||0,adsToday:sb.ads_today||0,lastAdDay:sb.last_ad_day||'',tasksDone:sb.tasks_done||[],completedTasks:sb.completed_tasks||sb.tasks_done||[],pendingTopup:sb.pending_topup||null,pendingWithdraw:sb.pending_withdraw||null,device_id:sb.device_id||null,unlockedLevels:sb.unlocked_levels||[1],levelExpiresAt:sb.level_expires_at||0,referred_by:sb.referred_by||null,offerwall_completed:sb.offerwall_completed||0,convertedToday:sb.converted_today||0,convertDate:sb.convert_date||'',casinoWon:sb.casino_won||0,casinoLost:sb.casino_lost||0}; users.set(key,u); return u; } return null; }
async function createUser(id,data){ data=data||{}; const key=String(id); const u={id:key,user_id:parseInt(id)||null,username:data.username||'',first_name:data.first_name||data.name||'friend',name:data.first_name||data.name||'friend',region:'SA',currency:'R',balance:0,coins:0,points:0,level:1,total_ads:0,referrals:0,streak:0,total_earned:0,vip_level:'FREE',vip_until:null,dailyAds:0,dailyDate:todayStr(),lastDaily:null,lastQuiz:0,lastAd:0,adsToday:0,lastAdDay:'',tasksDone:[],completedTasks:[],pendingTopup:null,pendingWithdraw:null,device_id:data.device_id||null,unlockedLevels:[1],levelExpiresAt:0,referred_by:data.referred_by||null,offerwall_completed:0,convertedToday:0,convertDate:'',casinoWon:0,casinoLost:0}; users.set(key,u); await sbUpsertUser(u); if(data.referred_by&&String(data.referred_by)!==key){ let ref=await getUser(data.referred_by); if(!ref) ref=await createUser(data.referred_by,{}); ref.coins+=REFERRAL_COINS; ref.referrals+=1; await updateUser(ref.id,{coins:ref.coins,referrals:ref.referrals}); } return u; }
async function getUserAsync(id,name,extra){ extra=extra||{}; let u=await getUser(id); if(!u) u=await createUser(id,{first_name:name,name:name,device_id:extra.device_id,referred_by:extra.referred_by}); if(name){u.name=name;u.first_name=name;} if(extra.device_id) u.device_id=extra.device_id; if(u.level>1&&u.levelExpiresAt&&Date.now()>u.levelExpiresAt){ u.level=Math.max(1,u.level-1); u.levelExpiresAt=0; u.vip_level=getVipName(u); await updateUser(u.id,{level:u.level,levelExpiresAt:0,vip_level:u.vip_level}); } if(u.dailyDate!==todayStr()){u.dailyAds=0;u.dailyDate=todayStr();} if(u.convertDate!==todayStr()){u.convertedToday=0;u.convertDate=todayStr();} return u; }
async function updateUser(id,patch){ let u=users.get(String(id))||await getUser(id); if(!u) return null; Object.assign(u,patch); users.set(String(id),u); await sbUpsertUser(u); return u; }
function formatUserForFrontend(u){ if(u.dailyDate!==todayStr()){u.dailyAds=0;u.dailyDate=todayStr();} const lvl=getLevel(u); const dailyLimit=lvl.adLimit, dailyAds=u.dailyAds||0; return {id:u.id,user_id:u.user_id||u.id,username:u.username,first_name:u.first_name,name:u.name,region:'SA',currency:'R',balance:u.balance,coins:u.coins,points:0,level:u.level,total_ads:u.total_ads,referrals:u.referrals,streak:u.streak,total_earned:u.total_earned,vip_level:getVipName(u),vipBadge:getVipName(u),vip_until:u.vip_until,levelName:lvl.name,perAd:{cash:0,coins:COINS_PER_2ADS,usd:0,dailyLimit,minWithdrawUSDT:20},dailyLimit,dailyAds,dailyLeft:Math.max(0,dailyLimit-dailyAds),minWithdrawUSDT:20,minCash:MIN_WITHDRAW_RAND,minLabel:'R'+MIN_WITHDRAW_RAND,usdtToZar:USDT_TO_ZAR,usdtBalance:parseFloat((u.balance/USDT_TO_ZAR).toFixed(4)),unlockedLevels:u.unlockedLevels||[1],levelExpiresAt:u.levelExpiresAt||0,expiresInDays:u.levelExpiresAt?Math.max(0,Math.ceil((u.levelExpiresAt-Date.now())/86400000)):0,withdrawMin:MIN_WITHDRAW_COINS,quizUnlocked:(u.total_ads||0)>=QUIZ_UNLOCK_ADS,quizNeed:Math.max(0,QUIZ_UNLOCK_ADS-(u.total_ads||0)),offerwall_completed:u.offerwall_completed||0,offerwall_needed:OFFERWALL_REQUIRED,coinsToRand:coinsToRand(u.coins),casinoWon:u.casinoWon||0,casinoLost:u.casinoLost||0}; }
function getPerAd(u){ const lvl=getLevel(u); return {cash:0,coins:COINS_PER_2ADS,usd:0,dailyLimit:lvl.adLimit,minWithdrawUSDT:20}; }
let bot=null; if(BOT_TOKEN){ try{ bot=new Telegraf(BOT_TOKEN); console.log('Bot created - CashFreeWorld'); }catch(e){ console.log('Bot create failed',e.message); } }
app.get('/manifest.json',(req,res)=>{ res.json({name:"CashFreeWorld",short_name:"CashFreeWorld",description:"CashFreeWorld - Freecash + Casino - Quiz, Slots, Mines, Crash, Offerwall",start_url:"/",display:"standalone",background_color:"#0b0f14",theme_color:"#0b3d91",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png"},{src:"/icon-512.png",sizes:"512x512",type:"image/png"}]}); });
app.get('/sw.js',(req,res)=>{ res.type('application/javascript').send(`const CACHE='cfw-v1';self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/index.html','/manifest.json'])));self.skipWaiting();});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim();});self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match('/index.html'))));});`); });
app.get('/health',(req,res)=>res.json({ok:true,bot:'CashFreeWorld',adSpot:AD_SPOT,giga:GIGA_PROJECT,inPage:'REMOVED',time:new Date().toISOString()}));
app.get('/api/version',(req,res)=>res.json({version:'cashfreeworld-freecash-casino-profitable',giga:GIGA_PROJECT,adSpot:AD_SPOT,inPage:'REMOVED - Rewarded Only',minSA:'R100 flat',perAd:'0 Cash + 2 Coins per 2 ads',coins:'1000 = R5',withdraw:'CASH + 3 Offerwall',casino:'House Edge 5%, Max Win 5000'}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.get('/api/rate',async(req,res)=>{ const r=await refreshRate(); res.json({usdtToZar:r,coinsPer1000:COINS_PER_1000_RAND}); });
app.get('/api/convert-usdt',async(req,res)=>{ const usdt=parseFloat(req.query.usdt||0); const r=await refreshRate(); res.json({usdt,zar:(usdt*r).toFixed(2),rate:r}); });
app.get('/api/vip-plans',(req,res)=>{ const out={}; for(let i=1;i<=20;i++){ const l=LEVELS[i]; out[l.name]={name:l.name,level:i,perAdCoins:COINS_PER_2ADS,dailyLimit:l.adLimit,minWithdrawUSDT:20,days:30,stars:l.starsCost,coinsCost:l.coinsCost,withdrawMin:MIN_WITHDRAW_COINS,minRand:MIN_WITHDRAW_RAND}; } res.json(out); });
app.get('/api/user/:id',async(req,res)=>{ const u=await getUserAsync(req.params.id,null); if(!u) return res.json({error:'user not found - send /start first'}); res.json(formatUserForFrontend(u)); });
app.post('/api/sync',async(req,res)=>{ const b=req.body; let u=await getUserAsync(b.user_id,null); const patch={}; if(b.balance!==undefined) patch.balance=parseFloat(b.balance); if(b.coins!==undefined) patch.coins=parseInt(b.coins); if(b.total_ads!==undefined) patch.total_ads=parseInt(b.total_ads); if(b.referrals!==undefined) patch.referrals=parseInt(b.referrals); if(b.streak!==undefined) patch.streak=parseInt(b.streak); const upd=await updateUser(u.id,patch); res.json({success:true,user:formatUserForFrontend(upd)}); });
app.post('/api/watch',async(req,res)=>{
  const u0=req.body; let u=await getUserAsync(u0.user_id,null);
  if(u0.adCount!==undefined&&parseInt(u0.adCount)<2) return res.json({error:'Watch 2 ads first!'});
  if(u.dailyDate!==todayStr()){u.dailyAds=0;u.dailyDate=todayStr();}
  const perAd=getPerAd(u);
  if((u.dailyAds||0)>=perAd.dailyLimit) return res.json({error:'Daily limit reached! '+getVipName(u)+' = '+perAd.dailyLimit+'/day. Buy Level '+((u.level||1)+1)+' for +10/day!',dailyAds:u.dailyAds,dailyLimit:perAd.dailyLimit});
  const upd=await updateUser(u.id,{coins:u.coins+COINS_PER_2ADS,total_ads:(u.total_ads||0)+1,dailyAds:(u.dailyAds||0)+1,dailyDate:todayStr(),lastAd:Date.now(),adsToday:(u.adsToday||0)+1,lastAdDay:todayStr()});
  res.json({success:true,earnedCash:0,earnedCoins:COINS_PER_2ADS,dailyAds:upd.dailyAds,dailyLimit:perAd.dailyLimit,dailyLeft:perAd.dailyLimit-upd.dailyAds,balance:upd.balance});
});
app.post('/api/casino',async(req,res)=>{
  const b=req.body; let u=await getUserAsync(b.user_id,null);
  const bet=parseInt(b.bet||0); const win=parseInt(b.win||0); const game=b.game||'casino';
  if(bet<10||bet>500) return res.json({error:'Bet must be 10-500 Coins'});
  if(win<0||win>MAX_CASINO_WIN) return res.json({error:'Win capped at '+MAX_CASINO_WIN});
  const upd=await updateUser(u.id,{casinoWon:(u.casinoWon||0)+(win>0?win:0),casinoLost:(u.casinoLost||0)+(win===0?bet:0)});
  res.json({success:true,game,bet,win,coins:upd.coins});
});
app.post('/api/earn',async(req,res)=>{
  const b=req.body; const id=b.userId||b.user_id; const u=await getUserAsync(id,b.name,{device_id:b.device_id});
  if(b.action==='quiz'){
    if((u.total_ads||0)<QUIZ_UNLOCK_ADS) return res.json({coins:u.coins,msg:'Quiz Locked! Watch '+(QUIZ_UNLOCK_ADS-(u.total_ads||0))+' more ads.',locked:true});
    if(Date.now()-(u.lastQuiz||0)<20*60*60*1000) return res.json({coins:u.coins,msg:'Already played today'});
    return res.json({coins:u.coins,quiz:[{q:'What is 2+3?',options:['4','5','6','7'],answer:1}]});
  }
  if(b.action==='quiz_done'){
    if(Date.now()-(u.lastQuiz||0)<20*60*60*1000) return res.json({coins:u.coins,msg:'Already played today'});
    const reward=b.score>=3?(b.score*1):0;
    const upd=reward>0?await updateUser(u.id,{coins:u.coins+reward,lastQuiz:Date.now()}):await updateUser(u.id,{lastQuiz:Date.now()});
    return res.json({coins:upd.coins,msg:reward>0?'Score '+b.score+'/5. +'+reward+' Coins!':'Score '+b.score+'/5. Need 3+.'});
  }
  res.json({coins:u.coins});
});
app.post('/api/daily',async(req,res)=>{
  const u0=req.body; let u=await getUserAsync(u0.user_id,null);
  if(u.lastDaily===todayStr()) return res.json({error:'Already claimed today!'});
  const upd=await updateUser(u.id,{coins:u.coins+20,streak:(u.streak||0)+1,lastDaily:todayStr()});
  res.json({success:true,bonusCash:0,bonusCoins:20,streak:upd.streak,balance:upd.balance});
});
app.post('/api/convert',async(req,res)=>{
  const u0=req.body; let u=await getUserAsync(u0.user_id,null);
  if((u.coins||0)<1000) return res.json({error:'Need 1000 Coins. You have '+u.coins+'.'});
  if(u.convertDate!==todayStr()){u.convertedToday=0;u.convertDate=todayStr();}
  if((u.convertedToday||0)>=MAX_CONVERT_PER_DAY) return res.json({error:'Daily convert limit! Max 5000 Coins/day (R25).'});
  const available=Math.min(Math.floor(u.coins/1000)*1000,MAX_CONVERT_PER_DAY-(u.convertedToday||0));
  if(available<1000) return res.json({error:'Daily convert limit reached!'});
  const cashValue=coinsToRand(available);
  const upd=await updateUser(u.id,{balance:parseFloat((u.balance+cashValue).toFixed(2)),coins:u.coins-available,total_earned:parseFloat(((u.total_earned||0)+cashValue).toFixed(2)),convertedToday:(u.convertedToday||0)+available,convertDate:todayStr()});
  res.json({success:true,converted:parseFloat(cashValue.toFixed(2)),balance:upd.balance,coinsLeft:upd.coins});
});
app.post('/api/vip',async(req,res)=>{
  const b=req.body; const id=b.userId||b.user_id; const u=await getUserAsync(id,b.name,{device_id:b.device_id});
  if(b.action==='info') return res.json({level:u.level||1,levelName:getLevel(u).name,vip_level:getVipName(u),points:0,coins:u.coins,balance:u.balance,levels:LEVELS,packages:TOPUP_PACKAGES,buyCoins:BUY_COINS_PACKAGES,unlockedLevels:u.unlockedLevels||[1],levelExpiresAt:u.levelExpiresAt||0,topupAccount:TOPUP_ACCOUNT,minSA:MIN_WITHDRAW_RAND,minUSA:20});
  if(b.action==='levelup'){
    const target=Number(b.targetLevel); const lvl=LEVELS[target]; if(!lvl) return res.json({msg:'Invalid level'});
    const unlocked=u.unlockedLevels||[1]; const isNext=target===(u.level||1)+1; const isUnlocked=unlocked.indexOf(target)!==-1;
    if(!isNext&&!isUnlocked) return res.json({msg:'Cant jump! Buy Level '+((u.level||1)+1)+' first.'});
    if(target<=(u.level||1)) return res.json({msg:'Already this level or higher'});
    if(b.payWith==='coins'){ if((u.coins||0)<lvl.coinsCost) return res.json({msg:'Need '+lvl.coinsCost+' Coins. You have '+(u.coins||0)}); await updateUser(u.id,{coins:u.coins-lvl.coinsCost}); }
    else return res.json({msg:'Choose Coins. Stars = pay in Telegram with /vip'});
    const newUnlocked=[]; const all=(u.unlockedLevels||[1]).concat([target,target<20?target+1:target]); all.forEach(x=>{if(newUnlocked.indexOf(x)===-1) newUnlocked.push(x);});
    const upd=await updateUser(u.id,{level:target,vip_level:lvl.name.toUpperCase(),vip_until:new Date(Date.now()+30*86400000).toISOString().slice(0,10),levelExpiresAt:Date.now()+30*86400000,unlockedLevels:newUnlocked});
    return res.json({msg:'LEVEL UP! You are now '+lvl.name+'! Ads: '+levelAds(target)+'/day • Min R100',level:upd.level,coins:upd.coins});
  }
  if(b.action==='topup_request'){
    const pkg=ALL_BUY_PACKAGES.find(p=>p.id===b.packageId); if(!pkg) return res.json({msg:'Package not found'});
    await updateUser(u.id,{pendingTopup:{packageId:b.packageId,coins:pkg.coins||0,price:pkg.price,proof:b.proof||'',date:new Date().toISOString(),label:pkg.label}});
    if(ADMIN_ID&&bot){ await bot.telegram.sendMessage(ADMIN_ID,'TOPUP REQUEST\n\nUser: '+u.name+' (@'+u.username+') ID:'+u.id+'\nPackage: '+pkg.label+' - R'+pkg.price+'\nGive: '+giveText(pkg.coins||0)+'\nProof: '+b.proof+'\nBank: Capitec '+TOPUP_ACCOUNT,{reply_markup:{inline_keyboard:[[{text:'Approve',callback_data:'approve_topup_'+u.id+'_'+b.packageId}],[{text:'Reject',callback_data:'reject_topup_'+u.id}]]}}).catch(()=>{}); }
    return res.json({msg:'Topup request sent! '+giveText(pkg.coins||0)+'. Admin will check Capitec '+TOPUP_ACCOUNT+'.'});
  }
  res.json({msg:'OK'});
});
app.post('/api/vip-stars-invoice',async(req,res)=>{
  const b=req.body; let u=await getUserAsync(b.user_id,null); if(!u) return res.json({error:'user not found - send /start first'});
  if(!BOT_TOKEN) return res.json({error:'Bot not connected'});
  try{
    let target=b.targetLevel||b.level; let planName=b.plan;
    if(target){ planName=LEVELS[Number(target)]&&LEVELS[Number(target)].name; }
    else if(planName){ const f=Object.values(LEVELS).find(l=>l.name.toLowerCase()===String(planName).toLowerCase()); if(f) target=Object.keys(LEVELS).find(k=>LEVELS[k].name===f.name); }
    if(!target) target=(u.level||1)+1; target=Number(target); const lvl=LEVELS[target]; if(!lvl) return res.json({error:'Invalid level'});
    const stars=Math.floor(Number(lvl.starsCost||250)); const payload='vip_'+lvl.name+'_'+u.id+'_'+Date.now();
    const body={chat_id:parseInt(u.id)||u.user_id,title:'CashFreeWorld '+lvl.name,description:lvl.name+' - 30 Days - 2 Coins / 2 ads - '+lvl.adLimit+'/day - R100 Min',payload,provider_token:'',currency:'XTR',prices:[{label:lvl.name+' - 30 Days',amount:stars}],start_parameter:'vip_'+lvl.name};
    if(!parseInt(u.id)) return res.json({error:'Stars only in Telegram. Open bot, type /vip'});
    const tgRes=await fetch('https://api.telegram.org/bot'+BOT_TOKEN+'/sendInvoice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const tgData=await tgRes.json(); if(!tgData.ok) return res.json({error:'Could not send invoice. Press /start first. '+(tgData.description||'')});
    res.json({success:true,stars,plan:lvl.name,level:target});
  }catch(e){ res.json({error:'Could not send invoice. '+e.message}); }
});
app.post('/api/buy-stars',(req,res)=>res.json({error:'Stars = VIP ONLY.'}));
app.post('/api/request-vip',async(req,res)=>{ const b=req.body; let u=await getUserAsync(b.user_id,null); const o={id:vipRequests.length+1,user_id:parseInt(u.id)||u.id,username:u.username,first_name:u.first_name,plan:b.plan,method:b.method||'Stars',proof:b.proof||'',status:'pending',created_at:new Date().toISOString()}; vipRequests.push(o); await sbInsert('vip_requests',o); res.json({success:true,plan:b.plan}); });
app.post('/api/withdraw',async(req,res)=>{
  const b=req.body; const id=b.user_id||b.userId; let u=await getUserAsync(id,b.name);
  let cleanMethod=(b.method||'').trim();
  if(cleanMethod.toLowerCase().includes('trc20')||cleanMethod.toLowerCase().includes('paypal')) return res.json({error:'PayPal and TRC20 REMOVED.'});
  if(cleanMethod==='USDT (TON) - Telegram Wallet'||cleanMethod==='Telegram Wallet') cleanMethod='Dollars (USDT) - Walt';
  if(cleanMethod==='Gram Wallet (TON)'||cleanMethod==='Gram Wallet') cleanMethod='Gram - Walt';
  if(cleanMethod==='usdt') cleanMethod='Dollars (USDT) - Walt';
  if(!cleanMethod) cleanMethod='Dollars (USDT) - Walt';
  const walletVal=(b.wallet||b.detail||'').trim(); if(!walletVal) return res.json({error:'Enter wallet / account / number'});
  const isData=cleanMethod.toLowerCase().includes('data')||b.method==='data';
  if(!isData&&(u.offerwall_completed||0)<OFFERWALL_REQUIRED) return res.json({error:'🔒 Withdraw locked! Complete '+OFFERWALL_REQUIRED+' Offerwall offers in Browser first. You have '+(u.offerwall_completed||0)+'/3. Tap Offerwall → Complete offer → Claim Pending.'});
  const isAirtime=cleanMethod.toLowerCase().includes('airtime')||b.method==='airtime';
  if(isData){
    if((u.balance||0)<5) return res.json({error:'Need R5 Cash for Data. Balance: R'+(u.balance||0).toFixed(2)});
    await updateUser(u.id,{balance:parseFloat((u.balance-5).toFixed(2)),pendingWithdraw:{method:'Data',detail:walletVal,network:b.network,amountLabel:'R5 - 1GB TikTok Data (24h)',amountCash:5,date:new Date().toISOString()}});
    const wh={id:withdrawals.length+1,user_id:parseInt(u.id)||u.id,userKey:String(u.id),username:u.username,first_name:u.first_name,method:'Data',wallet:walletVal,detail:walletVal,network:b.network,amountCash:5,amountLabel:'R5 - 1GB TikTok Data (24h)',coinsUsed:0,region:'SA',vip_level:getVipName(u),status:'pending',created_at:new Date().toISOString()}; withdrawals.push(wh); await sbInsert('withdrawals',wh);
    if(ADMIN_ID&&bot) await bot.telegram.sendMessage(ADMIN_ID,'WITHDRAW DATA\nUser: '+u.name+' ID:'+u.id+'\nR5 Data to '+walletVal,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});
    return res.json({success:true,msg:'Request sent! R5 Data to '+walletVal+'.'});
  }
  if(isAirtime){
    const amt=parseInt(b.amount)||5; if((u.balance||0)<amt) return res.json({error:'Need R'+amt+' Cash for Airtime. Balance: R'+(u.balance||0).toFixed(2)});
    await updateUser(u.id,{balance:parseFloat((u.balance-amt).toFixed(2)),pendingWithdraw:{method:'Airtime',detail:walletVal,network:b.network,amountLabel:'R'+amt+' Airtime',amountCash:amt,date:new Date().toISOString()}});
    const wh={id:withdrawals.length+1,user_id:parseInt(u.id)||u.id,userKey:String(u.id),username:u.username,first_name:u.first_name,method:'Airtime',wallet:walletVal,detail:walletVal,network:b.network,amountCash:amt,amountLabel:'R'+amt+' Airtime',coinsUsed:0,region:'SA',vip_level:getVipName(u),status:'pending',created_at:new Date().toISOString()}; withdrawals.push(wh); await sbInsert('withdrawals',wh);
    if(ADMIN_ID&&bot) await bot.telegram.sendMessage(ADMIN_ID,'WITHDRAW AIRTIME\nUser: '+u.name+' ID:'+u.id+'\nR'+amt+' to '+walletVal,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});
    return res.json({success:true,msg:'Request sent! R'+amt+' Airtime.'});
  }
  if(cleanMethod==='Capitec / Bank'||b.method==='capitec'){
    if((u.balance||0)<MIN_WITHDRAW_RAND) return res.json({error:'Need R'+MIN_WITHDRAW_RAND+' Cash. Balance: R'+(u.balance||0).toFixed(2)+'. Convert Coins first.'});
    await updateUser(u.id,{balance:parseFloat((u.balance-MIN_WITHDRAW_RAND).toFixed(2)),pendingWithdraw:{method:'Capitec',detail:walletVal,amountLabel:'R'+MIN_WITHDRAW_RAND,amountCash:MIN_WITHDRAW_RAND,date:new Date().toISOString()}});
    const wh={id:withdrawals.length+1,user_id:parseInt(u.id)||u.id,userKey:String(u.id),username:u.username,first_name:u.first_name,method:'Capitec / Bank',wallet:walletVal,detail:walletVal,amountCash:MIN_WITHDRAW_RAND,amountLabel:'R'+MIN_WITHDRAW_RAND,coinsUsed:0,region:'SA',vip_level:getVipName(u),status:'pending',created_at:new Date().toISOString()}; withdrawals.push(wh); await sbInsert('withdrawals',wh);
    if(ADMIN_ID&&bot) await bot.telegram.sendMessage(ADMIN_ID,'WITHDRAW CAPITEC\nUser: '+u.name+' ID:'+u.id+'\nR'+MIN_WITHDRAW_RAND+' to '+walletVal,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});
    return res.json({success:true,msg:'Withdraw sent! R'+MIN_WITHDRAW_RAND+' via Capitec.'});
  }
  if(u.balance<MIN_WITHDRAW_RAND) return res.json({error:'Min withdraw is R100 CASH ONLY. You have R'+u.balance.toFixed(2)+'.'});
  if((cleanMethod==='Dollars (USDT) - Walt'||cleanMethod==='Gram - Walt')&&walletVal.indexOf('UQ')!==0) return res.json({error:'Wrong address! Walt addresses start with UQ...'});
  const usdtAmount=u.balance/USDT_TO_ZAR; const w={id:withdrawals.length+1,user_id:parseInt(u.id)||u.id,userKey:String(u.id),username:u.username,first_name:u.first_name,method:cleanMethod,wallet:walletVal,detail:walletVal,amountCash:parseFloat(u.balance.toFixed(2)),amountLabel:'R'+u.balance.toFixed(2)+' = $'+usdtAmount.toFixed(2)+' USDT',usdtAmount:parseFloat(usdtAmount.toFixed(2)),region:'SA',vip_level:getVipName(u),status:'pending',created_at:new Date().toISOString()}; withdrawals.push(w); await sbInsert('withdrawals',w);
  await updateUser(u.id,{balance:0,pendingWithdraw:{method:cleanMethod,detail:walletVal,amountLabel:'R'+w.amountCash+' = $'+w.usdtAmount+' USDT',amountCash:w.amountCash,date:new Date().toISOString(),withdrawId:w.id}});
  if(bot&&ADMIN_ID) bot.telegram.sendMessage(ADMIN_ID,'NEW WITHDRAW WALT\nUser: '+u.first_name+' ID: '+u.id+'\nAmount: R'+w.amountCash+' = $'+w.usdtAmount+' USDT\nMethod: '+w.method+'\nWallet: '+walletVal,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});
  res.json({success:true,usdtAmount:w.usdtAmount});
});
app.get('/api/withdraw-history',async(req,res)=>{ const uid=String(req.query.user_id||req.query.userId||''); if(!uid) return res.json([]); const list=withdrawals.filter(w=>String(w.user_id)===uid||String(w.user_id)===String(parseInt(uid))||(w.userKey&&String(w.userKey)===uid)).slice().reverse(); res.json(list.map(w=>({id:w.id,method:w.method,detail:w.wallet||w.detail||'',amountCash:w.amountCash||0,amountLabel:w.amountLabel||'',coinsUsed:w.coinsUsed||0,usdtAmount:w.usdtAmount||0,status:w.status||'pending',created_at:w.created_at||new Date().toISOString()}))); });
app.get('/api/tasks',async(req,res)=>{ const userId=req.query.user_id||req.query.userId; let completed=[]; let referrals=0; if(userId){ const u=await getUserAsync(userId,null); if(u){ completed=u.completedTasks||u.tasksDone||[]; referrals=u.referrals||0; } } const out=tasksList.map(t=>{ const done=completed.indexOf(t.id)!==-1||completed.indexOf(String(t.id))!==-1; let progress=t.desc; if(t.type==='invite_3') progress=referrals+'/3 friends'; return {id:t.id,title:t.title,link:t.link,reward_cash:0,reward_coins:t.reward_coins,type:t.type,desc:t.desc,done,canClaim:!done,progress,referrals}; }); res.json(out); });
app.post('/api/complete-task',async(req,res)=>{ const b=req.body; const id=b.user_id||b.userId; const tid=parseInt(b.taskId||b.task_id); let u=await getUserAsync(id,null); if(!u) return res.json({error:'user not found'}); const task=tasksList.find(t=>t.id===tid); if(!task) return res.json({error:'Task not found'}); const completed=u.completedTasks||u.tasksDone||[]; if(completed.indexOf(tid)!==-1) return res.json({error:'Already claimed!'}); if(task.type==='invite_3'&&(u.referrals||0)<3) return res.json({error:'Need 3 friends. You have '+(u.referrals||0)+'/3.'}); const upd=await updateUser(u.id,{coins:(u.coins||0)+task.reward_coins,completedTasks:completed.concat([tid]),tasksDone:(u.tasksDone||[]).concat([tid])}); res.json({success:true,msg:'Task Done! +'+task.reward_coins+' Coins!',balance:upd.balance,coins:upd.coins}); });
app.post('/api/task-click',(req,res)=>res.json({success:true,msg:'Click tracked. Now Claim!'}) );
app.get('/api/leaderboard',(req,res)=>{ const all=Array.from(users.values()).sort((a,b)=>(b.balance+(b.coins/1000)*COINS_PER_1000_RAND)-(a.balance+(a.coins/1000)*COINS_PER_1000_RAND)).slice(0,20).map(u=>({user_id:u.user_id||u.id,username:u.username,first_name:u.first_name,region:'SA',vip_level:getVipName(u),balance:u.balance,coins:u.coins})); res.json(all); });
// ===== OFFERWALL 9564 - FIXED - GET + POST - GIGA USES GET =====
async function handleOfferwallWebhook(b, res){
  const uid = String(b.userId || b.user_id || b.sub1 || b.sub_id || '');
  const amount = Math.floor(parseFloat(b.amount || b.reward || b.payout || 0));
  console.log('GIGA WEBHOOK HIT:', uid, amount, b);
  if(!uid || !amount) return res.json({ok:false, error:'Missing userId/amount', received:b});
  let u = await getUserAsync(uid, null);
  if(!u) u = await createUser(uid, {});
  // Prevent double credit for same rewardId
  const rewardId = String(b.rewardId || b.reward_id || b.transactionId || b.transaction_id || '');
  if(rewardId){
    const already = offerwallRewards.find(r => r.rewardId===rewardId && String(r.user_id)===String(u.id));
    if(already) return res.json({ok:true, duplicate:true, coinsAdded:0, offerwall_completed:u.offerwall_completed||0});
  }
  const upd = await updateUser(u.id, { coins: (u.coins||0)+amount, offerwall_completed: (u.offerwall_completed||0)+1 });
  offerwallRewards.push({ user_id: u.id, amount, rewardId, source:'giga-webhook-9564', created_at: new Date().toISOString() });
  offerwallPending.forEach(p=>{ if(String(p.user_id)===String(u.id)) p.claimed=true; });
  return res.json({ok:true, coinsAdded: amount, offerwall_completed: upd.offerwall_completed});
}
app.post('/api/offerwall-credit',async(req,res)=>{ const b=req.body; let u=await getUserAsync(b.user_id,null); const coinsToAdd=Math.floor(parseFloat(b.amount)||0); if(coinsToAdd<=0) return res.json({error:'Invalid amount'}); const upd=await updateUser(u.id,{coins:(u.coins||0)+coinsToAdd,offerwall_completed:(u.offerwall_completed||0)+1}); offerwallRewards.push({user_id:u.id,amount:coinsToAdd,source:'giga-9564-sdk',created_at:new Date().toISOString()}); res.json({success:true,coinsAdded:coinsToAdd,offerwall_completed:upd.offerwall_completed,user:formatUserForFrontend(upd)}); });
app.get('/api/offerwall-pending',(req,res)=>{ const uid=String(req.query.user_id||''); if(!uid) return res.json({pending:[],totalCoins:0}); const list=offerwallPending.filter(p=>String(p.user_id)===uid&&!p.claimed); res.json({pending:list,totalCoins:list.reduce((s,p)=>s+p.amount,0)}); });
app.post('/api/offerwall-webhook',async(req,res)=>{ await handleOfferwallWebhook(req.body||{}, res); });
app.get('/api/offerwall-webhook',async(req,res)=>{ await handleOfferwallWebhook(req.query||{}, res); });
app.get('/api/offerwall-url',(req,res)=>{ const uid=req.query.user_id||'guest'; res.json({url:'https://wall.giga.pub/?projectId='+GIGA_PROJECT+'&userId='+encodeURIComponent(uid)+'&sub1='+encodeURIComponent(uid)}); });
async function fetchYouTube(query,region,maxResults){ maxResults=maxResults||12; if(!YOUTUBE_API_KEY) return []; try{ const rc=region==='SA'?'ZA':'US'; const url='https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults='+maxResults+'&q='+encodeURIComponent(query)+'&regionCode='+rc+'&key='+YOUTUBE_API_KEY; const r=await fetch(url); const d=await r.json(); if(!d.items) return []; return d.items.map(it=>({id:it.id.videoId,title:it.snippet.title,channel:it.snippet.channelTitle,thumb:it.snippet.thumbnails&&it.snippet.thumbnails.medium&&it.snippet.thumbnails.medium.url||'',views:'Trending',url:'https://www.youtube.com/watch?v='+it.id.videoId})); }catch(e){ return []; } }
app.get('/api/videos/trending',async(req,res)=>res.json(await fetchYouTube(req.query.region==='SA'?'Amapiano trending South Africa 2026':'Trending USA Hip Hop 2026',req.query.region||'SA')));
app.get('/api/videos/music',async(req,res)=>res.json(await fetchYouTube(req.query.region==='SA'?'Amapiano Kabza De Small':'Hip Hop 2026',req.query.region||'SA')));
app.get('/api/videos/search',async(req,res)=>res.json(await fetchYouTube(req.query.q||'Amapiano',req.query.region||'SA')));
app.get('/api/admin/pending',(req,res)=>res.json({withdrawals:withdrawals.filter(w=>w.status==='pending'),vipRequests:vipRequests.filter(v=>v.status==='pending')}));
const GROUP_CHAT_ID = process.env.GROUP_CHAT_ID || '-1003867683507';
const DAILY_POSTS = [
  "🔥 GOOD MORNING CashFreeWorld!\n\n📺 Watch Ads = Coins — 2 Ads = 2 Coins\n🎰 Casino = Slots, Mines, Crash, Dice, Roulette, Blackjack\n🧠 Quiz = +Coins (after 20 ads)\n🏦 Topup Capitec 1893275807 = Buy Coins\n👑 VIP: 2 Coins / 2 ads • Ads = 10 x Level • Min R100 • Need 3 Offerwall\n💸 Withdraw: CASH ONLY • 1000 Coins = R5 • Data R5 Cash\n🌐 Offerwall 9564 OPENS IN BROWSER!\n\n👉 Open CashFreeWorld Bot",
  "💰 WHO WON IN CASINO TODAY?\n\nShow proof! Topup R29 → Get 500 Coins\nCapitec: 1893275807\nInvite 3 friends = +30 Coins!\n👉 CashFreeWorld Bot",
  "🏆 LEADERBOARD!\n\nTop earners featured! Watch Ads (L1 = 10/day, L20 = 200/day)\nVIP = Coins / Stars ONLY\n\n👉 CashFreeWorld Bot",
  "⏰ EVENING REMINDER!\n\nClaim Daily + Quiz before midnight!\nOfferwall in Browser = Fastest Coins!\nCapitec: 1893275807\n👉 CashFreeWorld Bot",
];
let dailyPostIndex=0;
async function sendDailyPost(){ if(!bot||!GROUP_CHAT_ID) return; try{ const msg=DAILY_POSTS[dailyPostIndex%DAILY_POSTS.length]; dailyPostIndex++; await bot.telegram.sendMessage(GROUP_CHAT_ID,msg); }catch(e){ console.log('Daily post failed',e.message); } }
setInterval(sendDailyPost,6*60*60*1000); setTimeout(sendDailyPost,60*1000);
if(bot){
  bot.start(async function(ctx){
    const user_id=ctx.from.id; const payload=ctx.startPayload||''; let referred_by=null;
    if(payload.indexOf('ref_')===0) referred_by=payload.replace('ref_','');
    else if(payload&&(/^\d+$/.test(payload)||payload.indexOf('web_')===0)) referred_by=payload;
    else if(payload&&payload.indexOf('cfw_')===0) referred_by=payload;
    let u=await getUser(user_id); if(!u) u=await createUser(user_id,{username:ctx.from.username||'',first_name:ctx.from.first_name||'',referred_by:referred_by?String(referred_by):null});
    const rate=await refreshRate();
    await ctx.replyWithMarkdown('Welcome to *CashFreeWorld* '+u.first_name+'!\n\n🌍 *Freecash + Casino*\n\n🎰 Casino: Slots • Mines • Crash • Dice • Roulette • Blackjack\n🧠 Quiz: +1 per correct (after 20 ads)\n📺 Watch: 2 Ads = 2 Coins (Spot 475580 - Rewarded Only)\n🎯 Offerwall 9564: Big Coins - OPENS IN BROWSER\n🎡 Spin • 🎫 Scratch • 🪙 Tap\n\nCoins: 1000 = R5 • Min R100 • Need 3 Offerwall for withdraw\nVIP: Coins / Stars ONLY • 10 ads x Level\n\nTopup: Capitec '+TOPUP_ACCOUNT+' = Buy Coins\nWithdraw: CASH ONLY • Airtime CASH • Data R5 Cash 1GB TikTok 24h\n1 USDT = R'+rate.toFixed(2)+' LIVE • 18+ Play Responsibly\n\nTap below', {reply_markup:{inline_keyboard:[[{text:'🌍 OPEN CashFreeWorld', web_app:{url:WEBAPP_URL}}],[{text:'Join Shaya Earn Network', url:GROUP_URL}]]}});
  });
  bot.command('getgroupid',async function(ctx){ await ctx.reply('Group Chat ID:\n'+ctx.chat.id+'\nType: '+ctx.chat.type); });
  bot.command('postnow',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); await sendDailyPost(); await ctx.reply('Posted!'); });
  bot.command('balance',async function(ctx){ let u=await getUser(ctx.from.id); if(!u) return ctx.reply('Send /start first'); const f=formatUserForFrontend(u); ctx.reply('Balance: R'+f.balance.toFixed(2)+'\nCoins: '+f.coins+' (1000 = R5)\nAds Today: '+f.dailyAds+'/'+f.dailyLimit+'\nVIP: '+f.vip_level+'\nMin: R100 • Offerwall: '+f.offerwall_completed+'/3 • Casino Won: '+(f.casinoWon||0)); });
  bot.command('play',async function(ctx){ await ctx.reply('🌍 Tap to Play CashFreeWorld!',{reply_markup:{inline_keyboard:[[{text:'🌍 PLAY NOW', web_app:{url:WEBAPP_URL}}]]}}); });
  bot.command('casino',async function(ctx){ await ctx.reply('🎰 Casino: Slots, Mines, Crash, Dice, Roulette, Blackjack - Open app!',{reply_markup:{inline_keyboard:[[{text:'🎰 OPEN CASINO', web_app:{url:WEBAPP_URL}}]]}}); });
  bot.command('vip',async function(ctx){ let u=await getUserAsync(ctx.from.id,ctx.from.first_name); const next=Math.min(20,(u.level||1)+1); const lvl=LEVELS[next]; await ctx.reply('Your Level: '+getVipName(u)+' ('+u.level+'/20)\nCoins: '+u.coins+'\nAds: '+levelAds(u.level||1)+'/day • Min: R100\nNext: L'+next+' '+lvl.name+'\nCost: '+lvl.coinsCost+' Coins OR '+lvl.starsCost+' Stars',{reply_markup:{inline_keyboard:[[{text:'Buy '+lvl.name+' - '+lvl.starsCost+' Stars',callback_data:'buy_stars_'+next}],[{text:'OPEN APP',web_app:{url:WEBAPP_URL}}]]}}); });
  bot.command('vipall',async function(ctx){ let txt='ALL 20 VIP\nPer ad: 2 Coins / 2 ads\n\n'; for(let i=1;i<=20;i++){ txt+=i+'. '+LEVELS[i].name+' - '+LEVELS[i].coinsCost+' Coins / '+LEVELS[i].starsCost+' Stars - '+LEVELS[i].adLimit+'/day - Min R100\n'; } await ctx.reply(txt); });
  bot.command('approve',async function(ctx){
    if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only');
    const parts=ctx.message.text.trim().split(/\s+/); const targetId=parts[1]; let pkgId=parts[2]; if(!targetId||!pkgId) return ctx.reply('Usage: /approve <ID> <package>');
    if(pkgId==='29') pkgId='p29'; if(pkgId==='79') pkgId='p79'; if(pkgId==='179') pkgId='p179'; if(pkgId==='349') pkgId='p349'; if(pkgId==='699') pkgId='p699';
    let target=await getUser(targetId); if(!target){ for(let kv of users){ if(String(kv[1].user_id)===String(targetId)||String(kv[1].id)===String(targetId)){ target=kv[1]; break; } } }
    const pkg=ALL_BUY_PACKAGES.find(p=>p.id===pkgId); if(!target||!pkg) return ctx.reply('User or package not found');
    const giveCoins=(target.pendingTopup&&target.pendingTopup.coins)||pkg.coins||0;
    await updateUser(target.id,{coins:target.coins+giveCoins,pendingTopup:null});
    ctx.reply('Approved! '+giveText(giveCoins)+' to '+target.name);
    try{ const chatId=parseInt(target.id)||target.user_id; if(chatId) await ctx.telegram.sendMessage(chatId,'TOPUP APPROVED! '+giveText(giveCoins)+'!'); }catch(e){}
  });
  bot.command('pending',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); let list=[]; for(let kv of users){ const u=kv[1]; if(u.pendingTopup) list.push({id:u.id,name:u.name,pending:u.pendingTopup}); } if(!list.length) return ctx.reply('No pending topups.'); let txt='PENDING ('+list.length+')\n\n'; list.forEach((p,i)=>{ txt+=(i+1)+'. '+p.name+' ID:'+p.id+' - '+p.pending.label+' Proof:'+p.pending.proof+'\n'; }); await ctx.reply(txt); });
  bot.command('approveall',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); let list=[]; for(let kv of users){ const u=kv[1]; if(u.pendingTopup) list.push(u); } if(!list.length) return ctx.reply('No pending.'); let n=0; for(let u of list){ const pi=u.pendingTopup; const pkg=ALL_BUY_PACKAGES.find(p=>p.id===pi.packageId); if(!pkg) continue; await updateUser(u.id,{coins:(u.coins||0)+(pi.coins||pkg.coins),pendingTopup:null}); n++; } await ctx.reply('Approved '+n+' topups.'); });
  bot.command('reject',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); const tid=ctx.message.text.trim().split(/\s+/)[1]; let t=await getUser(tid); if(!t||!t.pendingTopup) return ctx.reply('No pending.'); await updateUser(t.id,{pendingTopup:null}); await ctx.reply('Rejected for '+t.name); });
  bot.command('approvevip',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); const parts=ctx.message.text.split(' '); const tid=parts[1]; const ln=parseInt(parts[2])||2; let u=await getUser(tid); if(!u) return ctx.reply('User not found'); const lvl=LEVELS[ln]; const until=new Date(Date.now()+30*86400000).toISOString().slice(0,10); const nu=[]; const all=(u.unlockedLevels||[1]).concat([ln,ln<20?ln+1:ln]); all.forEach(x=>{if(nu.indexOf(x)===-1) nu.push(x);}); await updateUser(u.id,{level:ln,vip_level:lvl.name.toUpperCase(),vip_until:until,levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu}); ctx.reply('Approved '+lvl.name+' for '+u.name); });
  bot.command('paywithdraw',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return ctx.reply('Admin only'); const id=parseInt(ctx.message.text.split(' ')[1]); const w=withdrawals.find(x=>x.id===id); if(!w) return ctx.reply('Withdraw not found'); w.status='paid'; ctx.reply('Marked #'+id+' as PAID'); try{ await ctx.telegram.sendMessage(w.user_id,'Your withdraw has been PAID!'); }catch(e){} });
  bot.command('stats',async function(ctx){ if(ctx.from.id!==ADMIN_ID) return; ctx.reply('STATS\nUsers: '+users.size+'\nWithdraws Paid: '+withdrawals.filter(w=>w.status==='paid').length+'\nPending: '+withdrawals.filter(w=>w.status==='pending').length+'\nRate: 1 USDT = R'+USDT_TO_ZAR.toFixed(2)+'\nCoins: 1000 = R5\nOfferwall: 9564 • Ad Spot: 475580 • In-Page: REMOVED'); });
  bot.on('new_chat_members',async function(ctx){ try{ const ms=ctx.message.new_chat_members||[]; for(let m of ms){ if(m.is_bot) continue; await ctx.reply('Welcome '+(m.first_name||'friend')+' to CashFreeWorld!\n\nWatch 2 Ads = 2 Coins\nCasino = Slots, Mines, Crash\nTopup Capitec 1893275807 = Buy Coins\nWithdraw: R100 + 3 Offerwall\nOfferwall 9564 OPENS IN BROWSER!\n\nOpen Bot - PLAY'); } }catch(e){} });
  bot.on('pre_checkout_query',async function(ctx){ try{ await ctx.answerPreCheckoutQuery(true); }catch(e){} });
  bot.on('successful_payment',async function(ctx){
    const pay=ctx.message.successful_payment; const payload=pay.invoice_payload||''; if(payload.indexOf('buy_coins_')===0){ await ctx.reply('Stars = VIP ONLY.'); return; }
    let target=null; const m=payload.match(/vip_(.+)_(\d+)_/); if(m){ const name=m[1]; const f=Object.entries(LEVELS).find(kv=>kv[1].name===name); if(f) target=parseInt(f[0]); }
    if(!target){ const parts=payload.split('_'); target=parseInt(parts[1])||2; }
    const lvl=LEVELS[target]||LEVELS[2]; const user_id=ctx.from.id; const starsPaid=pay.total_amount; const until=new Date(Date.now()+30*86400000).toISOString().slice(0,10);
    let u=await getUser(user_id); if(!u) u=await createUser(user_id,{username:ctx.from.username||'',first_name:ctx.from.first_name||''});
    const nu=[]; const all=(u.unlockedLevels||[1]).concat([target,target<20?target+1:target]); all.forEach(x=>{if(nu.indexOf(x)===-1) nu.push(x);});
    await updateUser(u.id,{level:target,vip_level:lvl.name.toUpperCase(),vip_until:until,levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu});
    await ctx.reply('VIP ACTIVATED!\nPlan: '+lvl.name+'\nPaid: '+starsPaid+' Stars\nUntil: '+until+'\nAds: '+levelAds(target)+'/day • Min R100',{reply_markup:{inline_keyboard:[[{text:'OPEN APP',web_app:{url:WEBAPP_URL}}]]}});
    if(ADMIN_ID){ try{ await ctx.telegram.sendMessage(ADMIN_ID,'STARS RECEIVED!\nUser: '+ctx.from.first_name+' ID: '+user_id+'\nPlan: '+lvl.name+'\nStars: '+starsPaid); }catch(e){} }
  });
  bot.on('callback_query',async function(ctx){
    const data=ctx.callbackQuery&&ctx.callbackQuery.data||''; const fromId=ctx.from&&ctx.from.id;
    if(data.indexOf('approve_topup_')===0||data.indexOf('reject_topup_')===0||data.indexOf('approve_withdraw_')===0||data.indexOf('reject_withdraw_')===0){ if(fromId!==ADMIN_ID){ try{ await ctx.answerCbQuery('Admin only'); }catch(e){} return; } }
    if(data.indexOf('approve_topup_')===0){
      const parsed=parseTopupCallback(data,'approve_topup_'); const userId=parsed.userId; const packageId=parsed.packageId;
      const target=await getUser(userId); const pkg=ALL_BUY_PACKAGES.find(p=>p.id===packageId); if(!target||!pkg){ try{ await ctx.answerCbQuery('Not found'); }catch(e){} return; }
      const giveCoins=(target.pendingTopup&&target.pendingTopup.coins)||pkg.coins||0;
      await updateUser(target.id,{coins:(target.coins||0)+giveCoins,pendingTopup:null});
      try{ await ctx.answerCbQuery('Approved!'); }catch(e){}
      try{ await ctx.editMessageText('APPROVED - TOPUP\n'+target.name+' ID:'+target.id+'\n'+pkg.label+'\n'+giveText(giveCoins)); }catch(e){}
      try{ const chatId=parseInt(target.id)||target.user_id; if(chatId) await ctx.telegram.sendMessage(chatId,'TOPUP APPROVED! '+giveText(giveCoins)+'!'); }catch(e){}
      return;
    }
    if(data.indexOf('reject_topup_')===0){ const userId=data.replace('reject_topup_',''); const target=await getUser(userId); if(target) await updateUser(target.id,{pendingTopup:null}); try{ await ctx.answerCbQuery('Rejected'); }catch(e){} try{ await ctx.editMessageText('REJECTED - TOPUP\n'+(target&&target.name||'')+' ID:'+userId); }catch(e){} return; }
    if(data.indexOf('approve_withdraw_')===0){ const userId=data.replace('approve_withdraw_',''); for(let i=withdrawals.length-1;i>=0;i--){ if(String(withdrawals[i].user_id)===String(userId)||String(withdrawals[i].userKey)===String(userId)){ if(withdrawals[i].status==='pending'){ withdrawals[i].status='paid'; break; } } } try{ await ctx.answerCbQuery('Marked as Paid'); }catch(e){} try{ await ctx.editMessageText('PAID - Admin confirmed'); }catch(e){} const target=await getUser(userId); if(target) await updateUser(target.id,{pendingWithdraw:null}); try{ const chatId=parseInt(userId); if(chatId) await ctx.telegram.sendMessage(chatId,'Your withdraw has been PAID!'); }catch(e){} return; }
    if(data.indexOf('reject_withdraw_')===0){ const userId=data.replace('reject_withdraw_',''); for(let i=withdrawals.length-1;i>=0;i--){ if(String(withdrawals[i].user_id)===String(userId)||String(withdrawals[i].userKey)===String(userId)){ if(withdrawals[i].status==='pending'){ withdrawals[i].status='rejected'; break; } } } const target=await getUser(userId); if(target&&target.pendingWithdraw){ const rc=target.pendingWithdraw.amountCash||0; if(rc>0) await updateUser(target.id,{balance:parseFloat(((target.balance||0)+rc).toFixed(2)),pendingWithdraw:null}); else await updateUser(target.id,{pendingWithdraw:null}); } try{ await ctx.answerCbQuery('Rejected & Refunded'); }catch(e){} try{ await ctx.editMessageText('REJECTED - WITHDRAW\nCash refunded.'); }catch(e){} return; }
    if(data.indexOf('buy_stars_')===0){ const target=parseInt(data.split('_')[2]); const lvl=LEVELS[target]; try{ await ctx.answerCbQuery(); }catch(e){} try{ await ctx.telegram.sendInvoice(ctx.from.id,'CashFreeWorld '+lvl.name,lvl.name+' - 30 Days - 2 Coins / 2 ads - '+lvl.adLimit+'/day - Min R100 CASH','vip_'+lvl.name+'_'+ctx.from.id+'_'+Date.now(),'', 'XTR',[{label:lvl.name+' - 30 Days',amount:lvl.starsCost}]); }catch(e){ await ctx.reply('Stars failed: '+e.message); } return; }
  });
  bot.launch().then(()=>console.log('Bot launched - CashFreeWorld Freecash + Casino')).catch(e=>console.log('Bot launch failed',e.message));
  process.once('SIGINT',()=>bot.stop('SIGINT')); process.once('SIGTERM',()=>bot.stop('SIGTERM'));
} else console.log('BOT_TOKEN not set - bot disabled, API still works');
app.listen(PORT,()=>{ console.log('CashFreeWorld Freecash + Casino running on '+PORT); console.log('WebApp: '+WEBAPP_URL); });
