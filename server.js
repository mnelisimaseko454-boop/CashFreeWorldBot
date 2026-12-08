const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());

// PWA Manifest - served from code, no extra file needed
app.get('/manifest.json', (req,res)=>{
  res.json({
    name:"CashFreeWorld", short_name:"CashFreeWorld",
    description:"CashFreeWorld - Play Quiz, Spin, Scratch, Tap, Earn WIN",
    start_url:"/", display:"standalone",
    background_color:"#0b0f14", theme_color:"#0b3d91",
    icons:[
      {src:"/icon-192.png", sizes:"192x192", type:"image/png"},
      {src:"/icon-512.png", sizes:"512x512", type:"image/png"}
    ]
  });
});

// Service Worker - served from code
app.get('/sw.js', (req,res)=>{
  res.type('application/javascript').send(`
const CACHE='cfw-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/index.html','/manifest.json'])));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match('/index.html'))));});
`);
});

app.use(express.static(__dirname));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));

const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=>console.log('CashFreeWorld running on '+PORT));

// --- BOT - CashFreeWorldBot ---
try{
  const TelegramBot = require('node-telegram-bot-api');
  const BOT_TOKEN = process.env.BOT_TOKEN;
  const WEBAPP_URL = process.env.WEBAPP_URL || 'https://cashfreeworld.onrender.com';
  if(BOT_TOKEN){
    const bot = new TelegramBot(BOT_TOKEN, {polling:true});
    bot.onText(/\/start/, (msg)=>{
      bot.sendMessage(msg.chat.id, `🌍 *Welcome to CashFreeWorld!*\n\n🧠 Quiz • 🎡 Spin • 🎫 Scratch • 🪙 Tap\n✅ Correct = +1 WIN • ❌ Wrong = +0\n🚫 No Login Needed\n\nTap below to Play 👇`, {
        parse_mode:'Markdown',
        reply_markup:{inline_keyboard:[[{text:'🌍 PLAY - EARN WIN', web_app:{url:WEBAPP_URL}}]]}
      });
    });
    bot.onText(/\/play/, (msg)=>{
      bot.sendMessage(msg.chat.id,'🧠 Tap to Play:',{reply_markup:{inline_keyboard:[[{text:'🌍 PLAY NOW', web_app:{url:WEBAPP_URL}}]]}});
    });
    console.log('✅ CashFreeWorld Bot running - '+WEBAPP_URL);
  } else console.log('❌ NO BOT_TOKEN - Add in Render');
}catch(e){ console.log('Bot not started:', e.message); }
