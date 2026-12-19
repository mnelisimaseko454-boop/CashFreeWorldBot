const TelegramBot = require('node-telegram-bot-api');
const TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL;

if(!TOKEN){ console.log('NO BOT_TOKEN'); }
else{
  const bot = new TelegramBot(TOKEN, { polling: true });
  bot.onText(/\/start(.*)/, async (msg, match) => {
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId,
      'CashFreeWorld - Quiz - Watch\n\nEarn Coins - Convert - Withdraw\nMin Withdraw R100\nPay: Capitec / Gram / Tron / USDT / Stars\n\nTap OPEN to play 👇',
      { reply_markup: { inline_keyboard: [[ { text: 'OPEN CashFreeWorld', web_app: { url: WEBAPP_URL } } ]] } }
    );
  });
  console.log('Bot running...');
}
