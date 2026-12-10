const express=require('express'),path=require('path'),{Telegraf}=require('telegraf'),{createClient}=require('@supabase/supabase-js');
const app=express();app.use(express.json());
const PORT=process.env.PORT||10000,BOT_TOKEN=process.env.BOT_TOKEN||'',WEBAPP_URL=process.env.WEBAPP_URL||'https://cashfreeworldbot.onrender.com',ADMIN_ID=parseInt(process.env.ADMIN_ID||'0'),SUPABASE_URL=process.env.SUPABASE_URL||'',SUPABASE_KEY=process.env.SUPABASE_KEY||'';
const VERSION='v14';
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
async function sbSaveWithdraw(w){if(!supabase)return null;try{const r=await supabase.from('withdrawals').insert({user_id:parseInt(w.user_id)||null,user_key:String(w.userKey||w.user_id),method:w.method,wallet:w.wallet,amount_cash:w.amountCash||0,usdt_amount:w.usdtAmount||0,status:w.status||'pending'}).select().single();if(r.data&&r.data.id){w.sbId=r.data.id;}return r.data;}catch(e){console.log('Withdraw save fail',e.message);return null;}}
async function sbUpdateWithdrawStatus(userKey,status){if(!supabase)return;try{await supabase.from('withdrawals').update({status:status}).eq('user_key',String(userKey)).eq('status','pending');}catch(e){console.log('Withdraw update fail',e.message);}}
async function sbSaveOwReward(r){if(!supabase)return;try{await supabase.from('ow_rewards').insert({user_id:String(r.user_id),amount:r.amount||0,original_amount:r.originalAmount||0,reward_rate:r.rewardRate||0.5,reward_id:String(r.rewardId||''),source:r.source||'giga'});}catch(e){console.log('OW save fail',e.message);}}
async function sbLoadPersisted(){if(!supabase)return;try{const w=await supabase.from('withdrawals').select('*').order('id',{ascending:true}).limit(500);if(w.data){for(const row of w.data){withdrawals.push({id:row.id,sbId:row.id,user_id:row.user_id,userKey:row.user_key,method:row.method,wallet:row.wallet,amountCash:parseFloat(row.amount_cash||0),usdtAmount:parseFloat(row.usdt_amount||0),status:row.status,created_at:row.created_at});}}const o=await supabase.from('ow_rewards').select('*').order('id',{ascending:true}).limit(1000);if(o.data){for(const row of o.data){owRewards.push({user_id:row.user_id,amount:row.amount,originalAmount:row.original_amount,rewardRate:row.reward_rate,rewardId:row.reward_id,source:row.source});}}console.log('Loaded from Supabase withdrawals:',withdrawals.length,'ow:',owRewards.length);}catch(e){console.log('Load persisted fail',e.message);}}
sbLoadPersisted();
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
async function verifyAmount(kind,method,tx,packageId,targetLevel){const exp=kind==='vip'?VIP_PRICES[targetLevel]:TOPUP_PRICES[packageId];if(!exp)return{valid:false,error:'Invalid package'};method=(method||'').toLowerCase();if(method.includes('capitec'))return{valid:true,details:'Capitec: Admin check R'+exp.r+' manually',expected:exp.u,needsManual:true};if(method.includes('tron')||method.includes('usdt')){try{const r=await fetch('https://api.trongrid.io/v1/transactions/'+encodeURIComponent(tx));const d=await r.json();if(!d||!d.data||!d.data.length)return{valid:false,error:'Tx NOT found on Tron. Wait 1 min.'};const r2=await fetch('https://api.trongrid.io/v1/accounts/'+encodeURIComponent(TRON)+'/transactions/trc20?limit=20');const d2=await r2.json();const my=d2&&d2.data?d2.data.find(t=>t.transaction_id===tx):null;if(my){const sent=parseFloat(my.value)/1e6;if(my.to!==TRON)return{valid:false,error:'WRONG WALLET! Sent to '+my.to+', mine is '+TRON};if(sent<exp.u*0.8)return{valid:false,error:'UNDERPAID! Sent $'+sent.toFixed(2)+', need $'+exp.u+' / R'+exp.r,sent,expected:exp.u};if(sent>exp.u*1.5)return{valid:false,error:'OVERPAID! Sent $'+sent.toFixed(2)+', need $'+exp.u};return{valid:true,details:'Verified: Sent $'+sent.toFixed(2)+' (Expected $'+exp.u+')',sent,expected:exp.u};}}catch(e){return{valid:true,details:'Tx found, amount manual',needsManual:true};}}if(method.includes('gram')){try{const r=await fetch('https://toncenter.com/api/v2/getTransactions?address='+encodeURIComponent(GRAM)+'&limit=20');const d=await r.json();const f=d&&d.result?d.result.find(t=>t.transaction_id&&t.transaction_id.hash===tx):null;if(!f)return{valid:false,error:'Tx NOT found in my Gram wallet.'};const ton=(f.in_msg&&f.in_msg.value?parseInt(f.in_msg.value):0)/1e9;const usd=ton*3;if(usd<exp.u*0.8)return{valid:false,error:'UNDERPAID! Sent $'+usd.toFixed(2)+', need $'+exp.u,sent:usd,expected:exp.u};return{valid:true,details:'Verified: Sent $'+usd.toFixed(2),sent:usd,expected:exp.u};}catch(e){return{valid:true,details:'Tx found, amount manual',
