const express=require('express'),path=require('path'),{Telegraf}=require('telegraf'),{createClient}=require('@supabase/supabase-js');
const app=express();app.use(express.json());
const PORT=process.env.PORT||10000,BOT_TOKEN=process.env.BOT_TOKEN||'',WEBAPP_URL=process.env.WEBAPP_URL||'https://cashfreeworldbot.onrender.com',ADMIN_ID=parseInt(process.env.ADMIN_ID||'0'),SUPABASE_URL=process.env.SUPABASE_URL||'',SUPABASE_KEY=process.env.SUPABASE_KEY||'';
const VERSION='v12';
const CAPITEC='1893275807',GRAM='UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr',TRON='TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ',USDT=TRON;
const COINS_2ADS=2,OFFER_NEED=3,MAX_CONVERT=5000,GIGA='9564',MAX_WIN=5000,REF_COINS=10,REF_PCT=0.10,DAILY_FREE=10;
const OFFERWALL_REWARD_RATE=0.5;
const MAX_PAYOUT_RATIO=0.30;
const REGIONS={SA:{flag:'🇿🇦',sym:'R',per1000:5,min:100,minL:'R100',methods:['Capitec / Bank','Gram - Walt (TON)','Tron - TRC20','Tether USDT - TRC20']},USA:{flag:'🇺🇸',sym:'$',per1000:0.28,min:6,minL:'$6',methods:['Tether USDT - TRC20','Gram - Walt (TON)','Tron - TRC20','Capitec / Bank']}};
const VIP_PRICES={2:{r:29,u:2,c:100},3:{r:49,u:3,c:200},4:{r:79,u:5,c:350},5:{r:99,u:6,c:500},6:{r:149,u:9,c:750},7:{r:199,u:12,c:1000},8:{r:249,u:14,c:1300},9:{r:299,u:17,c:1700},10:{r:399,u:22,c:2100},11:{r:499,u:28,c:2600},12:{r:599,u:33,c:3200},13:{r:699,u:39,c:3800},14:{r:799,u:44,c:4500},15:{r:999,u:55,c:5500},16:{r:1199,u:66,c:6500},17:{r:1499,u:83,c:8000},18:{r:1699,u:94,c:10000},19:{r:1899,u:105,c:13000},20:{r:1999,u:110,c:18000}};
const TOPUP_PRICES={p29:{r:29,u:2,c:500},p79:{r:79,u:5,c:1500},p179:{r:179,u:10,c:4000},p349:{r:349,u:20,c:9000},p699:{r:699,u:40,c:20000},c500:{r:20,u:1,c:500},c1500:{r:50,u:3,c:1500},c5000:{r:150,u:9,c:5000},c15000:{r:400,u:23,c:15000}};
const TOPUP_PKGS=[{id:'p29',coins:500,price:29,label:'R29 - 500 Coins'},{id:'p79',coins:1500,price:79,label:'R79 - 1500 Coins'},{id:'p179',coins:4000,price:179,label:'R179 - 4000 Coins'},{id:'p349',coins:9000,price:349,label:'R349 - 9000 Coins'},{id:'p699',coins:20000,price:699,label:'R699 - 20000 Coins'}];
const ALL_PKGS=TOPUP_PKGS.concat([{id:'c500',coins:500,price:20,label:'500 Coins - R20'},{id:'c1500',coins:1500,price:50,label:'1500 Coins - R50'},{id:'c5000',coins:5000,price:150,label:'5000 Coins - R150'},{id:'c15000',coins:15000,price:400,label:'15000 Coins - R400'}]);
const LEVEL_NAMES=['Free','Starter','Bronze','Bronze+','Silver','Silver+','Gold','Gold+','Platinum','Platinum+','Diamond','Diamond+','Ruby','Ruby+','Emerald','Emerald+','Sapphire','Sapphire+','Master','KING'];
const LEVEL_STARS=[0,10,20,35,50,75,100,130,170,210,260,320,380,450,550,650,800,1000,1300,2000];
const LEVEL_COINS=[0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
const LEVELS={};for(let i=0;i<20;i++){const l=i+1;LEVELS[l]={name:LEVEL_NAMES[i],starsCost:LEVEL_STARS[i],coinsCost:LEVEL_COINS[i],adLimit:DAILY_FREE*l};}
const TASKS=[{id:2,title:'Invite 3 Friends',link:'https://t.me/CashFreeWorldBot',reward_coins:30,type:'invite_3'},{id:3,title:'Share on WhatsApp',link:'https://t.me/CashFreeWorldBot',reward_coins:10,type:'share'}];
const users=new Map(),withdrawals=[],owRewards=[];
let supabase=null;try{if(SUPABASE_URL&&SUPABASE_KEY)supabase=createClient(SUPABASE_URL,SUPABASE_KEY);}catch(e){}
let USDT_ZAR=16.59,lastRate=0;
async function rate(){if(Date.now()-lastRate<30*60*1000)return USDT_ZAR;try{const r=await fetch('https://api.exchangerate-api.com/v4/latest/USD');const d=await r.json();if(d&&d.rates&&d.rates.ZAR){USDT_ZAR=d.rates.ZAR;lastRate=Date.now();}}catch(e){}return USDT_ZAR;}rate();
const today=()=>new Date().toISOString().slice(0,10);
const coinsToCash=(c,reg)=>c/1000*(REGIONS[reg]?REGIONS[reg].per1000:5);
const getReg=u=>REGIONS[u.region]||REGIONS.SA;
const getLvl=u=>LEVELS[u.level||1];
const getVip=u=>(LEVELS[u.level||1]?LEVELS[u.level||1].name:'FREE').toUpperCase();
const give=t=>t?'+'+t+' Coins':'Nothing';
const autoRegion=ctx=>{const l=(ctx.from.language_code||'').toLowerCase();if(l.includes('za')||['af','zu','xh'].includes(l))return 'SA';if(l==='en-us')return 'USA';return 'SA';};
function normId(raw){if(!raw)return null;let id=String(raw).trim();return id;}
function getUser(id){
  id=normId(id);
  if(!users.has(id)){
    let user_id=null;let auth_source='telegram';let device_id=id;
    if(/^\d+$/.test(id)){user_id=parseInt(id);auth_source='telegram';}
    else if(id.startsWith('web_')){auth_source='website';}
    else if(id.startsWith('browser_')){auth_source='website';}
    else if(id.startsWith('tg_')){user_id=parseInt(id.replace('tg_',''))||null;auth_source='telegram';}
    else if(id.startsWith('cfw_')){auth_source='website';device_id=id;}
    users.set(id,{id,user_id,device_id,auth_source,name:'Player',first_name:'Player',username:'',points:0,play_points:0,daily_points:0,q_index:0,correct:0,wrong:0,last_claim:null,pending_topup:null,coins:0,balance:0,level:1,total_ads:0,referrals:0,streak:0,total_earned:0,region:'SA',vip_until:null,dailyAds:0,dailyDate:today(),lastDaily:null,tasksDone:[],completedTasks:[],pendingTopup:null,pendingWithdraw:null,pendingVip:null,unlockedLevels:[1],levelExpiresAt:0,referred_by:null,offerwall_completed:0,convertedToday:0,convertDate:'',casinoWon:0,casinoLost:0,linkedIds:[id]});
  }
  return users.get(id);
}
function mergeUser(oldU,newU){
  if(!oldU)return newU;if(!newU)return oldU;
  return{...oldU,...newU,id:newU.id||oldU.id,user_id:newU.user_id||oldU.user_id,device_id:newU.device_id||oldU.device_id,auth_source:newU.auth_source||oldU.auth_source,points:Math.max(oldU.points||0,newU.points||0),play_points:Math.max(oldU.play_points||0,newU.play_points||0),daily_points:Math.max(oldU.daily_points||0,newU.daily_points||0),correct:Math.max(oldU.correct||0,newU.correct||0),wrong:Math.max(oldU.wrong||0,newU.wrong||0),q_index:Math.max(oldU.q_index||0,newU.q_index||0),coins:Math.max(oldU.coins||0,newU.coins||0),balance:Math.max(oldU.balance||0,newU.balance||0),level:Math.max(oldU.level||1,newU.level||1),total_ads:Math.max(oldU.total_ads||0,newU.total_ads||0),referrals:Math.max(oldU.referrals||0,newU.referrals||0),streak:Math.max(oldU.streak||0,newU.streak||0),total_earned:Math.max(oldU.total_earned||0,newU.total_earned||0),offerwall_completed:Math.max(oldU.offerwall_completed||0,newU.offerwall_completed||0),linkedIds:Array.from(new Set([...(oldU.linkedIds||[oldU.id]),...(newU.linkedIds||[newU.id])]))};
}
async function sbGet(id){if(!supabase)return null;try{let r=await supabase.from('users').select('*').eq('id',String(id)).single();return r.data||null;}catch(e){return null;}}
async function sbUp(u){if(!supabase)return;try{await supabase.from('users').upsert({id:String(u.id),user_id:parseInt(u.user_id)||parseInt(u.id)||null,username:u.username||'',first_name:u.first_name||'',name:u.name||'',region:u.region,balance:u.balance,coins:u.coins,level:u.level||1,total_ads:u.total_ads||0,referrals:u.referrals||0,streak:u.streak||0,total_earned:u.total_earned||0,vip_level:getVip(u),vip_until:u.vip_until||null,daily_ads:u.dailyAds||0,daily_date:u.dailyDate||'',last_daily:u.lastDaily||null,tasks_done:u.tasksDone||[],completed_tasks:u.completedTasks||[],pending_topup:u.pendingTopup||null,pending_withdraw:u.pendingWithdraw||null,pending_vip:u.pendingVip||null,unlocked_levels:u.unlockedLevels||[1],level_expires_at:u.levelExpiresAt||0,referred_by:u.referred_by||null,offerwall_completed:u.offerwall_completed||0,converted_today:u.convertedToday||0,convert_date:u.convertDate||'',casino_won:u.casinoWon||0,casino_lost:u.casinoLost||0},{onConflict:'id'});}catch(e){}}
async function createUser(id,data){data=data||{};const k=normId(id);let u=getUser(k);u.username=data.username||u.username;u.first_name=data.first_name||u.first_name;u.name=data.first_name||u.name;if(data.referred_by)u.referred_by=String(data.referred_by);users.set(k,u);await sbUp(u);if(data.referred_by&&String(data.referred_by)!==k){let r=getUser(data.referred_by);r.coins+=REF_COINS;r.points+=REF_COINS;r.referrals+=1;await updateUser(r.id,{coins:r.coins,points:r.points,referrals:r.referrals});}return u;}
async function getU(id,name,extra){extra=extra||{};let u=getUser(id);if(name&&name!=='Player'){u.name=name;u.first_name=name;}if(extra.referred_by&&!u.referred_by){u.referred_by=String(extra.referred_by);}if(u.level>1&&u.levelExpiresAt&&Date.now()>u.levelExpiresAt){u.level=Math.max(1,u.level-1);u.levelExpiresAt=0;await updateUser(u.id,{level:u.level,levelExpiresAt:0});}if(u.dailyDate!==today()){u.dailyAds=0;u.dailyDate=today();}if(u.convertDate!==today()){u.convertedToday=0;u.convertDate=today();}return u;}
async function updateUser(id,p){let u=getUser(id);Object.assign(u,p);if(p.coins!==undefined)u.points=Math.max(u.points||0,p.coins);if(p.points!==undefined)u.coins=Math.max(u.coins||0,p.points);users.set(normId(id),u);if(u.linkedIds)for(let lid of u.linkedIds){users.set(normId(lid),u);}await sbUp(u);return u;}
function fmt(u){const reg=getReg(u),lvl=getLvl(u);return{id:u.id,user_id:u.user_id||u.id,username:u.username,first_name:u.first_name,name:u.name,region:u.region||'SA',regionFlag:reg.flag,currency:reg.sym,balance:u.balance,coins:u.coins,points:u.points||u.coins,play_points:u.play_points||0,daily_points:u.daily_points||0,coinsValue:parseFloat(coinsToCash(u.coins,u.region).toFixed(2)),level:u.level,total_ads:u.total_ads,referrals:u.referrals,streak:u.streak,total_earned:u.total_earned,vip_level:getVip(u),levelName:lvl.name,dailyLimit:lvl.adLimit,dailyAds:u.dailyAds||0,minWithdrawCash:reg.min,minWithdrawLabel:reg.minL,usdtToZar:USDT_ZAR,withdrawMethods:reg.methods,offerwall_completed:u.offerwall_completed||0,casinoWon:u.casinoWon||0,casinoLost:u.casinoLost||0,linkedIds:u.linkedIds||[u.id],auth_source:u.auth_source||'telegram'};}
function calcDailyProfit(){
  let totalAds=0,totalOfferwall=0,totalCoins=0,totalBalance=0;
  for(let u of new Map(Array.from(users.values()).map(x=>[x.id,x])).values()){
    totalAds+=(u.total_ads||0); totalOfferwall+=(u.offerwall_completed||0); totalCoins+=(u.coins||0); totalBalance+=(u.balance||0);
  }
  let withdrawTotal=withdrawals.reduce((s,w)=>s+(w.amountCash||0),0);
  let adRevenue=totalAds*0.005;
  let offerwallRevenue=totalOfferwall*1.0;
  let revenue=adRevenue+offerwallRevenue;
  let offerwallCost=owRewards.reduce((s,r)=>s+(r.amount||0),0)*0.0005;
  let payouts=withdrawTotal+offerwallCost;
  let profit=revenue-payouts;
  let ratio=revenue?((payouts/revenue)*100):0;
  return {date:today(),users:users.size,totalAds,totalOfferwall,totalCoins,totalBalance,withdrawTotal,adRevenue,offerwallRevenue,revenue,payouts,profit,ratio,targetRatio:MAX_PAYOUT_RATIO*100};
}
async function sendDailyProfitToAdmin(){
  try{
    const c=calcDailyProfit();
    const msg='DAILY PROFIT REPORT - '+c.date+'\nUsers: '+c.users+'\nAds: '+c.totalAds+' - Ad Revenue: $'+c.adRevenue.toFixed(2)+'\nOfferwall Done: '+c.totalOfferwall+' - Offerwall Revenue: $'+c.offerwallRevenue.toFixed(2)+'\nWithdraws Total: R'+c.withdrawTotal.toFixed(2)+'\nTotal Revenue: $'+c.revenue.toFixed(2)+'\nTotal Payouts: $'+c.payouts.toFixed(2)+'\nProfit: $'+c.profit.toFixed(2)+'\nPayout Ratio: '+c.ratio.toFixed(1)+'% (Target <'+c.targetRatio+'%)';
    console.log('DAILY PROFIT:',msg);
    if(ADMIN_ID&&bot){await bot.telegram.sendMessage(ADMIN_ID,msg).catch(()=>{});}
    return {success:true,message:msg,stats:c};
  }catch(e){return {success:false,error:e.message};}
}
let _lastProfitDay='';
setInterval(async()=>{const d=today();if(d!==_lastProfitDay){_lastProfitDay=d;await sendDailyProfitToAdmin();}},60*60*1000);
async function verifyWallet(method,wallet){method=(method||'').toLowerCase();if(method.includes('capitec')){if(!/^\d{10}$/.test(wallet))return{valid:false,error:'Capitec must be 10 digits.'};return{valid:true,details:'Capitec OK'};}if(method.includes('gram')){if(!wallet.startsWith('UQ')&&!wallet.startsWith('EQ'))return{valid:false,error:'Gram must start UQ...'};if(wallet.length!==48)return{valid:false,error:'Gram must be 48 chars. Yours '+wallet.length};return{valid:true,details:'Gram verified'};}if(method.includes('tron')||method.includes('usdt')){if(!wallet.startsWith('T'))return{valid:false,error:'Tron/USDT must start T...'};if(wallet.length!==34)return{valid:false,error:'Tron/USDT must be 34 chars. Yours '+wallet.length};return{valid:true,details:'Tron/USDT verified'};}if(method.includes('star'))return{valid:true,details:'Stars OK'};return{valid:true,details:'Wallet OK'};}
async function verifyAmount(kind,method,tx,packageId,targetLevel){const exp=kind==='vip'?VIP_PRICES[targetLevel]:TOPUP_PRICES[packageId];if(!exp)return{valid:false,error:'Invalid package'};method=(method||'').toLowerCase();if(method.includes('capitec'))return{valid:true,details:'Capitec: Admin check R'+exp.r+' manually',expected:exp.u,needsManual:true};if(method.includes('tron')||method.includes('usdt')){try{const r=await fetch('https://api.trongrid.io/v1/transactions/'+encodeURIComponent(tx));const d=await r.json();if(!d||!d.data||!d.data.length)return{valid:false,error:'Tx NOT found on Tron. Wait 1 min.'};const r2=await fetch('https://api.trongrid.io/v1/accounts/'+encodeURIComponent(TRON)+'/transactions/trc20?limit=20');const d2=await r2.json();const my=d2&&d2.data?d2.data.find(t=>t.transaction_id===tx):null;if(my){const sent=parseFloat(my.value)/1e6;if(my.to!==TRON)return{valid:false,error:'WRONG WALLET! Sent to '+my.to+', mine is '+TRON};if(sent<exp.u*0.8)return{valid:false,error:'UNDERPAID! Sent $'+sent.toFixed(2)+', need $'+exp.u+' / R'+exp.r,sent,expected:exp.u};if(sent>exp.u*1.5)return{valid:false,error:'OVERPAID! Sent $'+sent.toFixed(2)+', need $'+exp.u};return{valid:true,details:'Verified: Sent $'+sent.toFixed(2)+' (Expected $'+exp.u+')',sent,expected:exp.u};}}catch(e){return{valid:true,details:'Tx found, amount manual',needsManual:true};}}if(method.includes('gram')){try{const r=await fetch('https://toncenter.com/api/v2/getTransactions?address='+encodeURIComponent(GRAM)+'&limit=20');const d=await r.json();const f=d&&d.result?d.result.find(t=>t.transaction_id&&t.transaction_id.hash===tx):null;if(!f)return{valid:false,error:'Tx NOT found in my Gram wallet.'};const ton=(f.in_msg&&f.in_msg.value?parseInt(f.in_msg.value):0)/1e9;const usd=ton*3;if(usd<exp.u*0.8)return{valid:false,error:'UNDERPAID! Sent $'+usd.toFixed(2)+', need $'+exp.u,sent:usd,expected:exp.u};return{valid:true,details:'Verified: Sent $'+usd.toFixed(2),sent:usd,expected:exp.u};}catch(e){return{valid:true,details:'Tx found, amount manual',needsManual:true};}}return{valid:true,details:'Amount check skipped'};}
app.get('/health',(req,res)=>res.json({ok:true,version:VERSION,pwa:true,browserAds:true,browserOffers:true,giga:GIGA,rewardedSpot:'6156612',rewardedCode:'475580',inpageSpot:'6156671',inpageCode:'475729',linking:true}));
app.get('/api/version',(req,res)=>res.json({version:VERSION,browserAds:true,browserOffers:true}));
app.get('/',(req,res)=>{res.set('Cache-Control','no-cache, no-store, must-revalidate');res.sendFile(path.join(__dirname,'index.html'),(err)=>{if(err)res.status(404).send('Not Found - Put index.html in ROOT next to server.js');});});
app.get('/index.html',(req,res)=>{res.set('Cache-Control','no-cache, no-store, must-revalidate');res.sendFile(path.join(__dirname,'index.html'),(err)=>{if(err)res.status(404).send('Not Found');});});
app.use(express.static(__dirname,{maxAge:0,setHeaders:(res,p)=>{if(p.endsWith('.html')||p.endsWith('sw.js'))res.set('Cache-Control','no-cache, no-store, must-revalidate');}}));
app.get('/manifest.json',(req,res)=>{res.set('Content-Type','application/manifest+json');res.sendFile(path.join(__dirname,'manifest.json'),(err)=>{if(err)res.json({name:'CashFreeWorld',short_name:'CashFreeWorld',start_url:'/',display:'standalone',background_color:'#0b0f14',theme_color:'#0b3d91'});});});
app.get('/sw.js',(req,res)=>{res.set('Content-Type','application/javascript');res.set('Cache-Control','no-cache, no-store, must-revalidate');res.sendFile(path.join(__dirname,'sw.js'),(err)=>{if(err)res.status(404).send('// sw.js missing - upload sw.js');});});
app.get('/icon-192.png',(req,res)=>{res.sendFile(path.join(__dirname,'icon-192.png'),(err)=>{if(err)res.status(404).send('icon-192 missing');});});
app.get('/icon-512.png',(req,res)=>{res.sendFile(path.join(__dirname,'icon-512.png'),(err)=>{if(err)res.status(404).send('icon-512 missing');});});
app.get('/api/wallets',(req,res)=>res.json({capitec:CAPITEC,gram:GRAM,tron:TRON,usdt:USDT}));
app.get('/api/user/:id',async(req,res)=>{const u=await getU(req.params.id,null);res.json(fmt(u));});
app.post('/api/region',async(req,res)=>{const u=await getU(req.body.user_id,null);await updateUser(u.id,{region:req.body.region});res.json({success:true,region:req.body.region});});
app.post('/api/set-name',async(req,res)=>{const name=(req.body.name||'').trim().slice(0,40);if(!name)return res.json({error:'No name'});const u=await getU(req.body.user_id||req.body.userId,null);await updateUser(u.id,{name:name,first_name:name});res.json({success:true,name:name});});
app.post('/api/admin-profit',async(req,res)=>{const r=await sendDailyProfitToAdmin();res.json(r);});
app.get('/api/admin-profit',async(req,res)=>{const c=calcDailyProfit();res.json({success:true,stats:c,message:'DAILY PROFIT REPORT - '+c.date+' Profit $'+c.profit.toFixed(2)+' Ratio '+c.ratio.toFixed(1)+'%'});});
app.post('/api/link',async(req,res)=>{
  const oldId=normId(req.body.oldId||req.body.old_id||req.body.browserId),newId=normId(req.body.newId||req.body.new_id||req.body.telegramId||req.body.user_id);
  if(!oldId||!newId||oldId===newId){const u=await getU(newId,null);return res.json({success:true,merged:false,user:fmt(u)});}
  const oldU=getUser(oldId),newU=getUser(newId);
  const merged=mergeUser(oldU,newU);
  merged.id=newId;merged.linkedIds=Array.from(new Set([...(oldU.linkedIds||[oldId]),...(newU.linkedIds||[newId])]));
  users.set(normId(newId),merged);users.set(normId(oldId),merged);
  for(let lid of merged.linkedIds)users.set(normId(lid),merged);
  await sbUp(merged);
  res.json({success:true,merged:true,from:{oldId,oldCoins:oldU.coins,oldPoints:oldU.points},to:{newId,newCoins:newU.coins,newPoints:newU.points},user:fmt(merged)});
});
app.post('/api/verify-wallet',async(req,res)=>{const b=req.body;const v=await verifyWallet(b.method,b.wallet||'');if(!v.valid)return res.json(v);if(b.targetLevel&&b.txHash){const a=await verifyAmount('vip',b.method,b.txHash,null,parseInt(b.targetLevel));if(!a.valid)return res.json(a);return res.json({valid:true,details:v.details+' - '+a.details,sent:a.sent,expected:a.expected,needsManual:a.needsManual});}res.json(v);});
app.post('/api/verify-topup',async(req,res)=>{const b=req.body;const a=await verifyAmount('topup',b.method,b.txHash||b.proof,b.packageId);res.json(a);});
async function doWatch(req,res){
  const b=req.body||{};const uid=b.user_id||b.userId;
  if(!uid)return res.json({error:'No user_id'});
  const u=await getU(uid,b.name||null);
  if(b.adCount!==undefined&&parseInt(b.adCount)<1)return res.json({error:'Watch 1 ad first!'});
  const lvl=getLvl(u);
  if((u.dailyAds||0)>=lvl.adLimit)return res.json({error:'Daily limit! '+getVip(u)+' = '+lvl.adLimit+'/day'});
  const upd=await updateUser(u.id,{coins:u.coins+COINS_2ADS,points:(u.points||0)+COINS_2ADS,total_ads:(u.total_ads||0)+1,dailyAds:(u.dailyAds||0)+1,dailyDate:today()});
  res.json({success:true,earnedCoins:COINS_2ADS,dailyAds:upd.dailyAds,dailyLimit:lvl.adLimit,source:b.source||'browser',coins:upd.coins});
}
app.post('/api/watch',async(req,res)=>await doWatch(req,res));
app.post('/api/browser-ad',async(req,res)=>{req.body.source=req.body.source||'browser';await doWatch(req,res);});
app.post('/api/pwa-ad',async(req,res)=>{req.body.source='pwa';await doWatch(req,res);});
app.get('/api/offerwall-status',async(req,res)=>{
  const uid=req.query.user_id||req.query.userId||'';
  if(!uid)return res.json({error:'No user_id'});
  const u=await getU(uid,null);
  const my=owRewards.filter(r=>String(r.user_id)===String(u.id));
  res.json({success:true,user_id:u.id,name:u.name,offerwall_completed:u.offerwall_completed||0,totalRewards:my.length,lastRewards:my.slice(-5),url:'https://wall.giga.pub/?projectId='+GIGA+'&userId='+encodeURIComponent(u.id)+'&sub1='+encodeURIComponent(u.id)});
});
app.post('/api/daily',async(req,res)=>{const u=await getU(req.body.user_id,null);if(u.lastDaily===today())return res.json({error:'Already claimed'});const upd=await updateUser(u.id,{coins:u.coins+20,points:(u.points||0)+20,streak:(u.streak||0)+1,lastDaily:today()});res.json({success:true,bonusCoins:20,streak:upd.streak});});
app.post('/api/convert',async(req,res)=>{const u=await getU(req.body.user_id,null);if((u.coins||0)<1000)return res.json({error:'Need 1000 Coins. You have '+u.coins});if(u.convertDate!==today()){u.convertedToday=0;u.convertDate=today();}if((u.convertedToday||0)>=MAX_CONVERT)return res.json({error:'Daily convert max 5000/day'});const avail=Math.min(Math.floor(u.coins/1000)*1000,MAX_CONVERT-(u.convertedToday||0));if(avail<1000)return res.json({error:'Daily limit'});const reg=getReg(u),cash=avail/1000*reg.per1000;const upd=await updateUser(u.id,{balance:parseFloat((u.balance+cash).toFixed(2)),coins:u.coins-avail,points:Math.max(0,(u.points||0)-avail),total_earned:parseFloat(((u.total_earned||0)+cash).toFixed(2)),convertedToday:(u.convertedToday||0)+avail,convertDate:today()});res.json({success:true,converted:parseFloat(cash.toFixed(2)),balance:upd.balance,coinsLeft:upd.coins});});
app.post('/api/vip',async(req,res)=>{
  const b=req.body;const u=await getU(b.userId||b.user_id,b.name);
  if(b.action==='info')return res.json({level:u.level||1,levelName:getLvl(u).name,vip_level:getVip(u),coins:u.coins,points:u.points||u.coins,balance:u.balance,levels:LEVELS,packages:TOPUP_PKGS,unlockedLevels:u.unlockedLevels||[1],levelExpiresAt:u.levelExpiresAt||0,wallets:{capitec:CAPITEC,gram:GRAM,tron:TRON,usdt:USDT}});
  if(b.action==='trial'){if(b.payWith==='coins'){if((u.coins||0)<20)return res.json({msg:'Need 20 Coins for Trial.'});await updateUser(u.id,{coins:u.coins-20,points:Math.max(0,(u.points||0)-20)});}const upd=await updateUser(u.id,{level:Math.min(20,(u.level||1)+1),levelExpiresAt:Date.now()+24*60*60*1000,vip_until:new Date(Date.now()+24*60*60*1000).toISOString().slice(0,10)});return res.json({msg:'VIP Trial Active 24h! Level '+upd.level});}
  if(b.action==='upgrade_request'){
    const target=Number(b.targetLevel||2),lvl=LEVELS[target];if(!lvl)return res.json({msg:'Invalid level'});
    const method=b.payMethod||'Capitec / Bank';
    if(method.includes('Coins')){if((u.coins||0)<lvl.coinsCost)return res.json({msg:'Need '+lvl.coinsCost+' Coins. You have '+(u.coins||0)});await updateUser(u.id,{coins:u.coins-lvl.coinsCost,points:Math.max(0,(u.points||0)-lvl.coinsCost)});const nu=[];const all=(u.unlockedLevels||[1]).concat([target,target<20?target+1:target]);all.forEach(x=>{if(nu.indexOf(x)===-1)nu.push(x);});await updateUser(u.id,{level:target,vip_level:lvl.name.toUpperCase(),vip_until:new Date(Date.now()+30*86400000).toISOString().slice(0,10),levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu});return res.json({msg:'VIP Upgraded to '+lvl.name+' with Coins!'});}
    if((method.toLowerCase().includes('gram')||method.toLowerCase().includes('tron')||method.toLowerCase().includes('usdt'))&&(!b.verified||!b.verified.valid))return res.json({msg:'Not Verified! Verify Tx first.'});
    await updateUser(u.id,{pendingVip:{targetLevel:target,levelName:lvl.name,payMethod:method,proof:b.proof||'',date:new Date().toISOString(),status:'pending'}});
    if(ADMIN_ID&&bot)await bot.telegram.sendMessage(ADMIN_ID,'VIP REQUEST VERIFIED\nUser: '+u.name+' ID:'+u.id+'\nWant: L'+target+' '+lvl.name+'\nPay: '+method+'\nExpected: $'+(VIP_PRICES[target]?VIP_PRICES[target].u:'?')+' / R'+(VIP_PRICES[target]?VIP_PRICES[target].r:'?')+'\nSent: '+(b.verified&&b.verified.sent?'$'+b.verified.sent:'Check manually')+'\nProof: '+(b.proof||'none')+'\n'+(b.verified?b.verified.details:''),{reply_markup:{inline_keyboard:[[{text:'Approve VIP',callback_data:'approve_vip_'+u.id+'_'+target}],[{text:'Reject',callback_data:'reject_vip_'+u.id}]]}}).catch(()=>{});
    return res.json({msg:'VIP Request Sent!'});
  }
  if(b.action==='levelup'){const target=Number(b.targetLevel),lvl=LEVELS[target];if(!lvl)return res.json({msg:'Invalid'});if(target<=(u.level||1))return res.json({msg:'Already this level'});if((u.coins||0)<lvl.coinsCost)return res.json({msg:'Need '+lvl.coinsCost+' Coins'});await updateUser(u.id,{coins:u.coins-lvl.coinsCost,points:Math.max(0,(u.points||0)-lvl.coinsCost)});const nu=[];const all=(u.unlockedLevels||[1]).concat([target,target<20?target+1:target]);all.forEach(x=>{if(nu.indexOf(x)===-1)nu.push(x);});const upd=await updateUser(u.id,{level:target,vip_level:lvl.name.toUpperCase(),vip_until:new Date(Date.now()+30*86400000).toISOString().slice(0,10),levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu});return res.json({msg:'LEVEL UP! '+lvl.name,level:upd.level});}
  if(b.action==='topup_request'){const pkg=ALL_PKGS.find(p=>p.id===b.packageId);if(!pkg)return res.json({msg:'Package not found'});await updateUser(u.id,{pendingTopup:{packageId:b.packageId,coins:pkg.coins||0,price:pkg.price,proof:b.proof||'',date:new Date().toISOString(),label:pkg.label}});if(ADMIN_ID&&bot)await bot.telegram.sendMessage(ADMIN_ID,'TOPUP REQUEST VERIFIED\nUser: '+u.name+' ID:'+u.id+'\nPackage: '+pkg.label+'\nGive: '+give(pkg.coins||0)+'\nProof: '+b.proof+'\n'+(b.verified?b.verified.details:''),{reply_markup:{inline_keyboard:[[{text:'Approve',callback_data:'approve_topup_'+u.id+'_'+b.packageId}],[{text:'Reject',callback_data:'reject_topup_'+u.id}]]}}).catch(()=>{});return res.json({msg:'Topup sent! '+give(pkg.coins||0)});}
  res.json({msg:'OK'});
});
app.post('/api/vip-stars-invoice',async(req,res)=>{const b=req.body;let u=await getU(b.user_id,null);if(!BOT_TOKEN)return res.json({error:'Bot not connected'});try{let t=Number(b.targetLevel||b.level||(u.level||1)+1);const lvl=LEVELS[t];if(!lvl)return res.json({error:'Invalid'});const body={chat_id:parseInt(u.user_id||u.id)||u.user_id,title:'CashFreeWorld '+lvl.name,description:lvl.name+' - 30 Days',payload:'vip_'+lvl.name+'_'+u.id+'_'+Date.now(),provider_token:'',currency:'XTR',prices:[{label:lvl.name,amount:lvl.starsCost}],start_parameter:'vip_'+lvl.name};if(!parseInt(u.user_id||u.id))return res.json({error:'Stars only in Telegram'});const r=await fetch('https://api.telegram.org/bot'+BOT_TOKEN+'/sendInvoice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!d.ok)return res.json({error:'Could not send invoice.'});res.json({success:true,stars:lvl.starsCost,plan:lvl.name,level:t});}catch(e){res.json({error:e.message});}});
app.post('/api/withdraw',async(req,res)=>{
  const b=req.body;let u=await getU(b.user_id||b.userId,b.name);let m=(b.method||'').trim();
  if(m.toLowerCase().includes('airtime')||m.toLowerCase().includes('data'))return res.json({error:'Airtime / Data REMOVED. Use Capitec / Gram / Tron / USDT.'});
  if(m.toLowerCase().includes('paypal'))return res.json({error:'PayPal REMOVED.'});
  if(m==='Telegram Wallet')m='Gram - Walt (TON)';if(m==='usdt')m='Tether USDT - TRC20';if(!m)m='Tether USDT - TRC20';
  const wallet=(b.wallet||b.detail||'').trim();if(!wallet)return res.json({error:'Enter wallet'});
  const reg=getReg(u);
  if(m==='Capitec / Bank'){if((u.balance||0)<reg.min)return res.json({error:'Need '+reg.minL+' Cash.'});await updateUser(u.id,{balance:parseFloat((u.balance-reg.min).toFixed(2)),pendingWithdraw:{method:'Capitec',detail:wallet,amountCash:reg.min,date:new Date().toISOString()}});const wh={id:withdrawals.length+1,user_id:parseInt(u.user_id||u.id)||u.id,userKey:String(u.id),method:'Capitec / Bank',wallet,amountCash:reg.min,status:'pending',created_at:new Date().toISOString()};withdrawals.push(wh);if(ADMIN_ID&&bot)await bot.telegram.sendMessage(ADMIN_ID,'WITHDRAW CAPITEC\nUser: '+u.name+' ID:'+u.id+'\n'+reg.minL+' to '+wallet,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});return res.json({success:true,msg:'Withdraw '+reg.minL});}
  if(u.balance<reg.min)return res.json({error:'Min '+reg.minL+' Cash.'});
  const usdAmt=u.balance/USDT_ZAR;const w={id:withdrawals.length+1,user_id:parseInt(u.user_id||u.id)||u.id,userKey:String(u.id),method:m,wallet,amountCash:parseFloat(u.balance.toFixed(2)),usdtAmount:parseFloat(usdAmt.toFixed(2)),status:'pending',created_at:new Date().toISOString()};withdrawals.push(w);await updateUser(u.id,{balance:0,pendingWithdraw:{method:m,detail:wallet,amountCash:w.amountCash,date:new Date().toISOString(),withdrawId:w.id}});if(bot&&ADMIN_ID)bot.telegram.sendMessage(ADMIN_ID,'WITHDRAW WALLET VERIFIED\nUser: '+u.first_name+' ID:'+u.id+'\nAmount: '+reg.sym+w.amountCash+' = $'+w.usdtAmount+'\nMethod: '+m+'\nWallet: '+wallet,{reply_markup:{inline_keyboard:[[{text:'Paid',callback_data:'approve_withdraw_'+u.id}],[{text:'Reject',callback_data:'reject_withdraw_'+u.id}]]}}).catch(()=>{});res.json({success:true,usdtAmount:w.usdtAmount});
});
app.get('/api/tasks',async(req,res)=>{const uid=req.query.user_id;let comp=[],refs=0;if(uid){const u=await getU(uid,null);comp=u.completedTasks||[];refs=u.referrals||0;}res.json(TASKS.map(t=>({id:t.id,title:t.title,link:t.link,reward_coins:t.reward_coins,type:t.type,done:comp.includes(t.id),progress:t.type==='invite_3'?refs+'/3':t.type})));});
app.post('/api/complete-task',async(req,res)=>{const b=req.body;let u=await getU(b.user_id||b.userId,null);const t=TASKS.find(x=>x.id===parseInt(b.taskId||b.task_id));if(!t)return res.json({error:'Task not found'});const comp=u.completedTasks||[];if(comp.includes(t.id))return res.json({error:'Already claimed!'});if(t.type==='invite_3'&&(u.referrals||0)<3)return res.json({error:'Need 3 friends.'});const upd=await updateUser(u.id,{coins:(u.coins||0)+t.reward_coins,points:(u.points||0)+t.reward_coins,completedTasks:comp.concat([t.id]),tasksDone:(u.tasksDone||[]).concat([t.id])});res.json({success:true,msg:'+'+t.reward_coins+' Coins!',coins:upd.coins});});
app.get('/api/leaderboard',(req,res)=>{
  const all=Array.from(new Map(Array.from(users.values()).map(u=>[u.id,u])).values())
    .sort((a,b)=>(b.balance+coinsToCash(b.coins,b.region))-(a.balance+coinsToCash(a.coins,a.region)));
  const list=all.slice(0,20).map((u,i)=>({rank:i+1,user_id:u.user_id||u.id,id:u.id,username:u.username,first_name:u.first_name,name:u.first_name||u.name,region:u.region||'SA',vip_level:getVip(u),balance:u.balance,coins:u.coins,totalValue:parseFloat((u.balance+coinsToCash(u.coins,u.region)).toFixed(2))}));
  const qid=req.query.user_id||req.query.userId||'';
  if(qid){
    const idx=all.findIndex(u=>String(u.id)===String(qid)||String(u.user_id)===String(qid));
    const me=idx>=0?all[idx]:null;
    return res.json({leaderboard:list,myRank:me?{rank:idx+1,user_id:me.user_id||me.id,id:me.id,username:me.username,first_name:me.first_name,balance:me.balance,coins:me.coins,totalValue:parseFloat((me.balance+coinsToCash(me.coins,me.region)).toFixed(2))}:null,myPosition:idx>=0?idx+1:null,totalUsers:all.length});
  }
  res.json(list);
});
async function handleOW(b,res){const uid=String(b.userId||b.user_id||b.sub1||'');const rawAmt=Math.floor(parseFloat(b.amount||b.reward||0));const amt=Math.floor(rawAmt*OFFERWALL_REWARD_RATE);if(!uid||!rawAmt)return res.json({ok:false,error:'Missing userId/amount'});let u=await getU(uid,null);const rid=String(b.rewardId||b.reward_id||b.transactionId||'');if(rid){const dup=owRewards.find(r=>r.rewardId===rid&&String(r.user_id)===String(u.id));if(dup)return res.json({ok:true,duplicate:true});}const upd=await updateUser(u.id,{coins:(u.coins||0)+amt,points:(u.points||0)+amt,offerwall_completed:(u.offerwall_completed||0)+1});owRewards.push({user_id:u.id,amount:amt,originalAmount:rawAmt,rewardRate:OFFERWALL_REWARD_RATE,rewardId:rid,source:'giga-9564'});if(u.referred_by){let ref=getUser(u.referred_by);const bonus=Math.floor(amt*REF_PCT);await updateUser(ref.id,{coins:(ref.coins||0)+bonus,points:(ref.points||0)+bonus});}return res.json({ok:true,coinsAdded:amt,originalAmount:rawAmt,rewardRate:OFFERWALL_REWARD_RATE,offerwall_completed:upd.offerwall_completed});}
app.post('/api/offerwall-credit',async(req,res)=>{const b=req.body;let u=await getU(b.user_id,null);const raw=Math.floor(parseFloat(b.amount)||0);const add=Math.floor(raw*OFFERWALL_REWARD_RATE);if(add<=0)return res.json({error:'Invalid'});const upd=await updateUser(u.id,{coins:(u.coins||0)+add,points:(u.points||0)+add,offerwall_completed:(u.offerwall_completed||0)+1});owRewards.push({user_id:u.id,amount:add,originalAmount:raw,rewardRate:OFFERWALL_REWARD_RATE});res.json({success:true,coinsAdded:add,originalAmount:raw,rewardRate:OFFERWALL_REWARD_RATE,offerwall_completed:upd.offerwall_completed});});
app.post('/api/offerwall-webhook',async(req,res)=>await handleOW(req.body||{},res));
app.get('/api/offerwall-webhook',async(req,res)=>await handleOW(req.query||{},res));
app.get('/api/offerwall-url',(req,res)=>{const uid=req.query.user_id||'guest';res.json({url:'https://wall.giga.pub/?projectId='+GIGA+'&userId='+encodeURIComponent(uid)+'&sub1='+encodeURIComponent(uid)});});
let bot=null;if(BOT_TOKEN){try{bot=new Telegraf(BOT_TOKEN);}catch(e){console.log('Bot fail',e.message);}}
const GROUP_ID=process.env.GROUP_CHAT_ID||'@ShayaEarnNetwork';
const DAILY_POSTS=[
{photo:'https://picsum.photos/seed/cfw-day1/800/450',text:'☀️ DAY 1 - GOOD MORNING CashFreeWorld!\n\nWatch Ads = Coins - 2 Ads = 2 Coins\nQuiz - Watch - Offerwall 9564\nTopup Capitec 1893275807\nWithdraw: Min R100 / $6\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day2/800/450',text:'🎬 DAY 2 - WATCH & EARN\n\nWatch 1 Ad = +2 Coins\n1000 Coins = R5\nDaily: Claim +20 Coins\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day3/800/450',text:'🧠 DAY 3 - QUIZ & EARN\n\nQuiz = +1 Coin per correct answer\nTop 1 Leaderboard = 100 Coins\nTimer 15s - Be fast!\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day4/800/450',text:'🎁 DAY 4 - OFFERWALL 9564\n\nComplete Offers = Big Coins\nDownload & Earn +15 / +20 Coins\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day5/800/450',text:'👑 DAY 5 - VIP LEVELS\n\nVIP = More Ads / Day\nL2 Starter - R29 / 100 Coins\nL20 KING - R1999 / 18000 Coins\nPay: Capitec / Gram / Tron / USDT / Stars\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day6/800/450',text:'💸 DAY 6 - WITHDRAW DAY\n\nMin Withdraw R100 / $6\nPay: Capitec / Gram / Tron / USDT\nConvert 1000 Coins = R5\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day7/800/450',text:'🤝 DAY 7 - INVITE & EARN 10% FOREVER\n\nInvite 3 Friends = +30 Coins\nShare your link = 10% of their earnings forever!\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day8/800/450',text:'🔥 DAY 8 - TOPUP BONUS\n\nR29 = 500 Coins\nR79 = 1500 Coins\nR179 = 4000 Coins\nCapitec: 1893275807\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day9/800/450',text:'🏆 DAY 9 - LEADERBOARD\n\nTop 10 = Featured!\nTop 1 = 100 Coins bonus\nPlay daily to stay Top 1!\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day10/800/450',text:'💎 DAY 10 - GRAM / TRON / USDT\n\nGram: UQDX...KHr\nTron: TKDF...NSQ\nOnly TON to Gram, only Tron to Tron/USDT\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day11/800/450',text:'⭐ DAY 11 - STARS VIP\n\nBuy VIP with Telegram Stars in app!\nNo bank needed - Stars only\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day12/800/450',text:'📥 DAY 12 - DOWNLOAD & EARN\n\nDownload Telegram / WhatsApp / TikTok\nWatch 1 Ad = Claim +15 / +20 Coins\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day13/800/450',text:'🎯 DAY 13 - DAILY STREAK\n\nClaim Daily +20 Coins every day\nStreak = More rewards\nDon\'t miss a day!\n\n👉 Open @CashFreeWorldBot'},
{photo:'https://picsum.photos/seed/cfw-day14/800/450',text:'🚀 DAY 14 - START TODAY\n\nNew? 3 steps:\n1. Open @CashFreeWorldBot\n2. Watch / Quiz / Offers = Coins\n3. Convert - Withdraw R100+\n\n👉 Open @CashFreeWorldBot'}
];
let _lastPostDay='';
async function sendDailyPost(){
  if(!bot||!GROUP_ID)return;
  const d=today();
  if(_lastPostDay===d)return;
  try{
    const dayNum=Math.floor(Date.now()/86400000);
    const p=DAILY_POSTS[dayNum%DAILY_POSTS.length];
    await bot.telegram.sendPhoto(GROUP_ID,p.photo,{caption:p.text,reply_markup:{inline_keyboard:[[{text:'🚀 OPEN CashFreeWorld',url:'https://t.me/CashFreeWorldBot'}]]}});
    _lastPostDay=d;
    console.log('Daily post sent to '+GROUP_ID+' day '+dayNum+' idx '+(dayNum%DAILY_POSTS.length));
  }catch(e){console.log('Daily post fail',e.message);}
}
setInterval(sendDailyPost,60*60*1000);
setTimeout(sendDailyPost,60*1000);
if(bot){
  const menu=(u)=>{return{reply_markup:{inline_keyboard:[[{text:'OPEN CashFreeWorld',web_app:{url:WEBAPP_URL}}],[{text:'Balance',callback_data:'btn_balance'},{text:'VIP',callback_data:'btn_vip'}],[{text:'Withdraw',callback_data:'btn_withdraw'},{text:'Offers',callback_data:'btn_offers'}]]}};};
  bot.start(async(ctx)=>{
    const payload=ctx.startPayload||'';let ref=null;if(payload.startsWith('ref_'))ref=payload.replace('ref_','');else if(payload&&(/^\d+$/.test(payload)||payload.startsWith('cfw_')||payload.startsWith('browser_')||payload.startsWith('web_')||payload.startsWith('tg_')))ref=payload;
    let u=await getU(String(ctx.from.id),ctx.from.first_name,{referred_by:ref});
    if(ref&&String(ref)!==String(ctx.from.id)){
      try{const r=await fetch(WEBAPP_URL+'/api/link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oldId:ref,newId:String(ctx.from.id)})});const d=await r.json();if(d.merged)console.log('Linked',ref,'->',ctx.from.id);}catch(e){}
    }
    if(!u.region){const d=autoRegion(ctx);await updateUser(u.id,{region:d});u.region=d;}
    const reg=getReg(u);
    await ctx.reply('CashFreeWorld '+u.first_name+'! '+reg.flag+'\n\nAuto-detected '+(u.region==='SA'?'South Africa - Rands':'USA - Dollars')+' from your phone - 1000 Coins = '+reg.sym+reg.per1000+' - Min '+reg.minL+'\nQuiz - Watch - Offerwall\nPay: Capitec / Gram / Tron / USDT / Stars\nLinked accounts: '+(u.linkedIds||[u.id]).length,{reply_markup:{inline_keyboard:[[{text:'OPEN CashFreeWorld',web_app:{url:WEBAPP_URL}}],[{text:'Balance',callback_data:'btn_balance'},{text:'VIP',callback_data:'btn_vip'}],[{text:'Withdraw',callback_data:'btn_withdraw'},{text:'Offers',callback_data:'btn_offers'}]]}});
  });
  bot.command('help',async(ctx)=>await ctx.reply('Help - Tap a button - Currency auto-detects from your phone IP',menu(await getU(String(ctx.from.id),null))));
  bot.command('menu',async(ctx)=>await ctx.reply('Menu:',menu(await getU(String(ctx.from.id),null))));
  bot.command('balance',async(ctx)=>{let u=await getU(String(ctx.from.id));const reg=getReg(u);ctx.reply('Balance '+reg.flag+'\nCoins: '+u.coins+' (='+reg.sym+coinsToCash(u.coins,u.region).toFixed(2)+')\nCash: '+reg.sym+u.balance.toFixed(2)+'\nAds: '+(u.dailyAds||0)+'/'+getLvl(u).adLimit+'\nVIP: '+getVip(u)+'\nOfferwall Done: '+(u.offerwall_completed||0)+'\nLinked: '+(u.linkedIds||[u.id]).join(', '),menu(u));});
  bot.command('play',async(ctx)=>await ctx.reply('Tap to Play!',{reply_markup:{inline_keyboard:[[{text:'PLAY NOW',web_app:{url:WEBAPP_URL}}]]}}));
  bot.command('offers',async(ctx)=>await ctx.reply('Offerwall 9564 - Open app - Offers - Minimum withdrawal R100',{reply_markup:{inline_keyboard:[[{text:'OPEN OFFERS',web_app:{url:WEBAPP_URL}}]]}}));
  bot.command('withdraw',async(ctx)=>{let u=await getU(String(ctx.from.id));const reg=getReg(u);await ctx.reply('Withdraw '+reg.flag+'\nCash: '+reg.sym+(u?u.balance.toFixed(2):'0')+'\nMin: '+reg.minL,{reply_markup:{inline_keyboard:[[{text:'OPEN WITHDRAW',web_app:{url:WEBAPP_URL}}]]}});});
  bot.command('vip',async(ctx)=>{let u=await getU(String(ctx.from.id),ctx.from.first_name);const reg=getReg(u),next=Math.min(20,(u.level||1)+1),lvl=LEVELS[next];await ctx.reply('VIP '+reg.flag+'\nYour: '+getVip(u)+' ('+u.level+'/20)\nNext: L'+next+' '+lvl.name+'\nCost: '+lvl.coinsCost+' Coins OR $'+(VIP_PRICES[next]?VIP_PRICES[next].u:'?')+' / R'+(VIP_PRICES[next]?VIP_PRICES[next].r:'?'),{reply_markup:{inline_keyboard:[[{text:'Buy '+lvl.name+' - '+lvl.starsCost+' Stars',callback_data:'buy_stars_'+next}],[{text:'OPEN VIP',web_app:{url:WEBAPP_URL}}]]}});});
  bot.command('stats',async(ctx)=>{if(ctx.from.id!==ADMIN_ID)return;ctx.reply('STATS\nUsers: '+users.size+'\nWithdraws: '+withdrawals.filter(w=>w.status==='pending').length+' pending\nRate: 1 USDT = R'+USDT_ZAR.toFixed(2));});
  bot.command('profit',async(ctx)=>{if(ctx.from.id!==ADMIN_ID)return;const r=await sendDailyProfitToAdmin();ctx.reply(r.message||'Profit sent');});
  bot.command('pending',async(ctx)=>{if(ctx.from.id!==ADMIN_ID)return ctx.reply('Admin only');let list=[];for(let kv of users){const u=kv[1];if(u.pendingTopup)list.push({id:u.id,name:u.name,p:u.pendingTopup});if(u.pendingVip)list.push({id:u.id,name:u.name,p:u.pendingVip});}if(!list.length)return ctx.reply('No pending.');let t='PENDING\n';list.forEach((x,i)=>{t+=(i+1)+'. '+x.name+' ID:'+x.id+' - '+(x.p.label||x.p.levelName||'')+' Proof:'+x.p.proof+'\n';});await ctx.reply(t);});
  bot.command('approvevip',async(ctx)=>{if(ctx.from.id!==ADMIN_ID)return ctx.reply('Admin only');const p=ctx.message.text.split(' ');const tid=p[1],ln=parseInt(p[2])||2;let u=getUser(tid);const lvl=LEVELS[ln];const nu=[];const all=(u.unlockedLevels||[1]).concat([ln,ln<20?ln+1:ln]);all.forEach(x=>{if(nu.indexOf(x)===-1)nu.push(x);});await updateUser(u.id,{level:ln,vip_level:lvl.name.toUpperCase(),vip_until:new Date(Date.now()+30*86400000).toISOString().slice(0,10),levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu,pendingVip:null});ctx.reply('Approved '+lvl.name+' for '+u.name);});
  bot.on('pre_checkout_query',async(ctx)=>{try{await ctx.answerPreCheckoutQuery(true);}catch(e){}});
  bot.on('successful_payment',async(ctx)=>{const pay=ctx.message.successful_payment,payload=pay.invoice_payload||'';let target=null;const m=payload.match(/vip_(.+)_(\d+)_/);if(m){const f=Object.entries(LEVELS).find(kv=>kv[1].name===m[1]);if(f)target=parseInt(f[0]);}if(!target)target=parseInt(payload.split('_')[1])||2;const lvl=LEVELS[target]||LEVELS[2],uid=String(ctx.from.id),stars=pay.total_amount,until=new Date(Date.now()+30*86400000).toISOString().slice(0,10);let u=await getU(uid);const nu=[];const all=(u.unlockedLevels||[1]).concat([target,target<20?target+1:target]);all.forEach(x=>{if(nu.indexOf(x)===-1)nu.push(x);});await updateUser(u.id,{level:target,vip_level:lvl.name.toUpperCase(),vip_until:until,levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu});await ctx.reply('VIP ACTIVATED!\nPlan: '+lvl.name+'\nPaid: '+stars+' Stars\nUntil: '+until,{reply_markup:{inline_keyboard:[[{text:'OPEN APP',web_app:{url:WEBAPP_URL}}]]}});});
  bot.on('callback_query',async(ctx)=>{
    const data=ctx.callbackQuery&&ctx.callbackQuery.data||'',fromId=ctx.from&&ctx.from.id;
    if(data==='btn_balance'){let u=await getU(String(ctx.from.id));const reg=getReg(u);await ctx.reply('Balance '+reg.flag+'\nCoins: '+u.coins+'\nCash: '+reg.sym+u.balance.toFixed(2),{reply_markup:{inline_keyboard:[[{text:'OPEN',web_app:{url:WEBAPP_URL}}]]}});return;}
    if(data==='btn_vip'){let u=await getU(String(ctx.from.id),ctx.from.first_name);const reg=getReg(u),next=Math.min(20,(u.level||1)+1);await ctx.reply('VIP '+reg.flag+'\nYour: '+getVip(u)+'\nNext: L'+next,{reply_markup:{inline_keyboard:[[{text:'OPEN VIP',web_app:{url:WEBAPP_URL}}]]}});return;}
    if(data==='btn_withdraw'){let u=await getU(String(ctx.from.id));const reg=getReg(u);await ctx.reply('Withdraw '+reg.flag+'\nCash: '+reg.sym+(u?u.balance.toFixed(2):'0'),{reply_markup:{inline_keyboard:[[{text:'OPEN WITHDRAW',web_app:{url:WEBAPP_URL}}]]}});return;}
    if(data==='btn_offers'){await ctx.reply('Offerwall 9564 - Open app - Offers',{reply_markup:{inline_keyboard:[[{text:'OPEN OFFERS',web_app:{url:WEBAPP_URL}}]]}});return;}
    if(data.startsWith('approve_')||data.startsWith('reject_')){if(fromId!==ADMIN_ID){try{await ctx.answerCbQuery('Admin only');}catch(e){}return;}}
    if(data.startsWith('approve_vip_')){const p=data.split('_'),uid=p[2],t=parseInt(p[3]);const tu=getUser(uid),lvl=LEVELS[t];if(!tu||!lvl)return;const nu=[];const all=(tu.unlockedLevels||[1]).concat([t,t<20?t+1:t]);all.forEach(x=>{if(nu.indexOf(x)===-1)nu.push(x);});await updateUser(tu.id,{level:t,vip_level:lvl.name.toUpperCase(),vip_until:new Date(Date.now()+30*86400000).toISOString().slice(0,10),levelExpiresAt:Date.now()+30*86400000,unlockedLevels:nu,pendingVip:null});try{await ctx.answerCbQuery('VIP Approved!');}catch(e){}try{await ctx.editMessageText('VIP APPROVED - '+tu.name+' to '+lvl.name);}catch(e){}try{await ctx.telegram.sendMessage(parseInt(uid)||tu.user_id,'VIP APPROVED! '+lvl.name);}catch(e){}return;}
    if(data.startsWith('reject_vip_')){const uid=data.replace('reject_vip_','');const t=getUser(uid);await updateUser(t.id,{pendingVip:null});try{await ctx.answerCbQuery('Rejected');}catch(e){}return;}
    if(data.startsWith('approve_topup_')){const rest=data.replace('approve_topup_',''),last=rest.lastIndexOf('_'),uid=rest.slice(0,last),pid=rest.slice(last+1);const t=getUser(uid),pk=ALL_PKGS.find(p=>p.id===pid);if(!t||!pk)return;const g=(t.pendingTopup&&t.pendingTopup.coins)||pk.coins;await updateUser(t.id,{coins:(t.coins||0)+g,points:(t.points||0)+g,pendingTopup:null});try{await ctx.answerCbQuery('Approved!');}catch(e){}try{await ctx.editMessageText('APPROVED - '+t.name+' '+pk.label);}catch(e){}try{await ctx.telegram.sendMessage(parseInt(t.user_id||t.id)||t.user_id,'TOPUP APPROVED! '+give(g));}catch(e){}return;}
    if(data.startsWith('reject_topup_')){const uid=data.replace('reject_topup_','');const t=getUser(uid);await updateUser(t.id,{pendingTopup:null});try{await ctx.answerCbQuery('Rejected');}catch(e){}return;}
    if(data.startsWith('approve_withdraw_')){const uid=data.replace('approve_withdraw_','');for(let i=withdrawals.length-1;i>=0;i--){if(String(withdrawals[i].user_id)===String(uid)||String(withdrawals[i].userKey)===String(uid)){if(withdrawals[i].status==='pending'){withdrawals[i].status='paid';break;}}}const t=getUser(uid);await updateUser(t.id,{pendingWithdraw:null});try{await ctx.answerCbQuery('Paid');}catch(e){}try{await ctx.editMessageText('PAID - Admin confirmed');}catch(e){}try{await ctx.telegram.sendMessage(parseInt(t.user_id||t.id),'Your withdraw PAID!');}catch(e){}return;}
    if(data.startsWith('reject_withdraw_')){const uid=data.replace('reject_withdraw_','');for(let i=withdrawals.length-1;i>=0;i--){if(String(withdrawals[i].user_id)===String(uid)||String(withdrawals[i].userKey)===String(uid)){if(withdrawals[i].status==='pending'){withdrawals[i].status='rejected';break;}}}const t=getUser(uid);if(t&&t.pendingWithdraw){const rc=t.pendingWithdraw.amountCash||0;if(rc>0)await updateUser(t.id,{balance:parseFloat(((t.balance||0)+rc).toFixed(2)),pendingWithdraw:null});else await updateUser(t.id,{pendingWithdraw:null});}try{await ctx.answerCbQuery('Rejected & Refunded');}catch(e){}return;}
    if(data.startsWith('buy_stars_')){const t=parseInt(data.split('_')[2]),lvl=LEVELS[t];try{await ctx.answerCbQuery();}catch(e){}try{await ctx.telegram.sendInvoice(ctx.from.id,'CashFreeWorld '+lvl.name,lvl.name+' - 30 Days','vip_'+lvl.name+'_'+ctx.from.id+'_'+Date.now(),'', 'XTR',[{label:lvl.name,amount:lvl.starsCost}]);}catch(e){await ctx.reply('Stars failed: '+e.message);}return;}
  });
  bot.launch().then(async()=>{console.log('Bot launched');try{await bot.telegram.setChatMenuButton({menuButton:{type:'web_app',text:'OPEN CashFreeWorld',web_app:{url:WEBAPP_URL}}});console.log('Menu Button Set');}catch(e){console.log('Menu button fail',e.message);}}).catch(e=>console.log('Bot launch failed',e.message));
  process.once('SIGINT',()=>bot.stop('SIGINT'));process.once('SIGTERM',()=>bot.stop('SIGTERM'));
}else console.log('BOT_TOKEN not set');
app.listen(PORT,()=>{console.log('CashFreeWorld '+VERSION+' running on '+PORT+' | '+WEBAPP_URL);});
