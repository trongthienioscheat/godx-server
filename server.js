const express = require('express');
const fs = require('fs');
const crypto = require('crypto');

const ADMIN_KEY = 'dangthien';

const app = express();
app.use(express.json());

// ⚠️ FIX PORT CHO RAILWAY
const PORT = process.env.PORT || 3000;

// ⚠️ FIX PATH (Railway cần đường dẫn tuyệt đối)
const DB = './keys.json';

// ================= DB =================
function loadKeys() {
  try {
    if (!fs.existsSync(DB)) return [];
    return JSON.parse(fs.readFileSync(DB));
  } catch(e) {
    return [];
  }
}

function saveKeys(data) {
  fs.writeFileSync(DB, JSON.stringify(data,null,2));
}

function generateKey() {
  return 'GODX-' + crypto.randomBytes(6).toString('hex').toUpperCase();
}

// ================= CREATE =================
app.post('/create', (req,res)=>{
  const {adminKey, days} = req.body;

  if (adminKey !== ADMIN_KEY) {
    return res.json({error:'unauthorized'});
  }

  const d = parseInt(days);

  if (!d || d <= 0 || d > 3650) {
    return res.json({error:'days không hợp lệ'});
  }

  const keys = loadKeys();
  const key = generateKey();

  console.log('CREATE KEY:', key, '| days:', d);

  const data = {
    key,
    created: Date.now(),
    expires: Date.now() + d * 86400000,
    banned: false
  };

  keys.push(data);
  saveKeys(keys);

  res.json(data);
});

// ================= VERIFY =================
app.post('/verify', (req,res)=>{
  const {key} = req.body;

  const keys = loadKeys();
  const found = keys.find(k=>k.key===key);

  if (!found) return res.json({valid:false});

  if (found.banned) return res.json({valid:false,reason:'banned'});
  if (found.expires < Date.now()) return res.json({valid:false,reason:'expired'});

  res.json({valid:true,expires:found.expires});
});

// ================= BAN =================
app.post('/ban',(req,res)=>{
  const {adminKey, key} = req.body;

  if (adminKey !== ADMIN_KEY) {
    return res.json({error:'unauthorized'});
  }

  const keys = loadKeys();
  const k = keys.find(x=>x.key===key);

  if (k) {
    k.banned = true;
    console.log('BAN KEY:', key);
  }

  saveKeys(keys);

  res.json({ok:true});
});

// ================= ROOT TEST =================
app.get('/', (req,res)=>{
  res.send('SERVER GODX RUNNING');
});

// ================= START =================
app.listen(PORT,()=>{
  console.log('Server chạy tại port',PORT);
});