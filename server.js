const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3847;
const DATA_FILE = path.join(__dirname, 'data', 'finance.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// ─── MIME types ────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.ico':  'image/x-icon',
  '.png':  'image/png',
  '.svg':  'image/svg+xml',
};

// ─── Seed data ─────────────────────────────────────────────────────────────
const SEED = {
  transactions: [
    { id: "t1",  type: "income",  amount: 8500,   description: "Salário",               category: "Salário",       date: "2025-04-05", note: "Caixa Econômica Federal", recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t2",  type: "income",  amount: 1200,   description: "Freelance Dev",          category: "Freelance",     date: "2025-04-10", note: "Projeto React",           recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t3",  type: "expense", amount: 1800,   description: "Aluguel",               category: "Moradia",       date: "2025-04-01", note: "Vence todo dia 1",        recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t4",  type: "expense", amount: 320,    description: "Supermercado",          category: "Alimentação",   date: "2025-04-08", note: "",                        recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t5",  type: "expense", amount: 89.90,  description: "Internet Vivo",         category: "Utilidades",    date: "2025-04-03", note: "Fibra 300mb",             recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t6",  type: "expense", amount: 189,    description: "Plano de Saúde",        category: "Saúde",         date: "2025-04-05", note: "Unimed",                  recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t7",  type: "expense", amount: 450,    description: "iPhone 15 Pro Max",     category: "Tecnologia",    date: "2025-04-12", note: "Parcelado Apple Store",   recurrent: false, installment: true,  installmentTotal: 12,   installmentCurrent: 3 },
    { id: "t8",  type: "expense", amount: 75,     description: "Restaurante",           category: "Alimentação",   date: "2025-04-14", note: "Jantar aniversário",      recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t9",  type: "expense", amount: 59.90,  description: "Netflix + Spotify",     category: "Lazer",         date: "2025-04-02", note: "",                        recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t10", type: "expense", amount: 280,    description: "Combustível",           category: "Transporte",    date: "2025-04-07", note: "Gasolina mês",            recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t11", type: "income",  amount: 650,    description: "Venda Notebook Antigo", category: "Extra",         date: "2025-04-09", note: "OLX",                     recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t12", type: "expense", amount: 120,    description: "Farmácia",              category: "Saúde",         date: "2025-04-11", note: "Medicamentos mensais",    recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t13", type: "expense", amount: 200,    description: "Academia",              category: "Saúde",         date: "2025-04-04", note: "SmartFit",                recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t14", type: "expense", amount: 340,    description: "Roupas",                category: "Vestuário",     date: "2025-04-13", note: "Renner",                  recurrent: false, installment: true,  installmentTotal: 3,    installmentCurrent: 1 },
    { id: "t15", type: "income",  amount: 8500,   description: "Salário",               category: "Salário",       date: "2025-03-05", note: "Caixa Econômica Federal", recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t16", type: "expense", amount: 1800,   description: "Aluguel",               category: "Moradia",       date: "2025-03-01", note: "",                        recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t17", type: "expense", amount: 410,    description: "Supermercado",          category: "Alimentação",   date: "2025-03-10", note: "",                        recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t18", type: "expense", amount: 89.90,  description: "Internet Vivo",         category: "Utilidades",    date: "2025-03-03", note: "",                        recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t19", type: "expense", amount: 550,    description: "Viagem Caldas Novas",   category: "Lazer",         date: "2025-03-20", note: "Hotel + passeios",        recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t20", type: "income",  amount: 9700,   description: "Salário",               category: "Salário",       date: "2025-02-05", note: "Caixa Econômica Federal", recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t21", type: "expense", amount: 1800,   description: "Aluguel",               category: "Moradia",       date: "2025-02-01", note: "",                        recurrent: true,  installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t22", type: "expense", amount: 290,    description: "Supermercado",          category: "Alimentação",   date: "2025-02-12", note: "",                        recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
    { id: "t23", type: "expense", amount: 1200,   description: "Notebook Acessórios",   category: "Tecnologia",    date: "2025-02-18", note: "SSD + Memória RAM",       recurrent: false, installment: true,  installmentTotal: 6,    installmentCurrent: 1 },
    { id: "t24", type: "expense", amount: 180,    description: "Consulta Médica",       category: "Saúde",         date: "2025-02-22", note: "Cardiologista",           recurrent: false, installment: false, installmentTotal: null, installmentCurrent: null },
  ],
  goals: [
    { id: "g1", name: "Reserva de Emergência", target: 30000, current: 12500, deadline: "2025-12-31", color: "#22c55e" },
    { id: "g2", name: "Viagem para Europa",    target: 15000, current: 4200,  deadline: "2026-06-30", color: "#3b82f6" },
    { id: "g3", name: "Entrada Apartamento",   target: 80000, current: 28000, deadline: "2027-01-01", color: "#f59e0b" },
  ],
  fixedBills: [
    { id: "f1", name: "Aluguel",       amount: 1800,  dueDay: 1,  category: "Moradia",    active: true },
    { id: "f2", name: "Internet Vivo", amount: 89.90, dueDay: 3,  category: "Utilidades", active: true },
    { id: "f3", name: "Plano de Saúde",amount: 189,   dueDay: 5,  category: "Saúde",      active: true },
    { id: "f4", name: "Academia",      amount: 200,   dueDay: 4,  category: "Saúde",      active: true },
    { id: "f5", name: "Netflix+Spotify",amount: 59.90,dueDay: 2,  category: "Lazer",      active: true },
    { id: "f6", name: "Energia Elétrica",amount: 145, dueDay: 15, category: "Utilidades", active: true },
  ]
};

// ─── Init data file ─────────────────────────────────────────────────────────
function loadData() {
  const dataDir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ─── Route helpers ───────────────────────────────────────────────────────────
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('Invalid JSON')); }
    });
  });
}

// ─── Static file server ──────────────────────────────────────────────────────
function serveStatic(res, filePath) {
  const ext = path.extname(filePath);
  if (!fs.existsSync(filePath)) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

// ─── Main server ─────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const method = req.method;

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE', 'Access-Control-Allow-Headers': 'Content-Type' });
    return res.end();
  }

  // ── API routes ──────────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const data = loadData();

    // Transactions
    if (pathname === '/api/transactions') {
      if (method === 'GET') return json(res, 200, data.transactions);
      if (method === 'POST') {
        const body = await readBody(req);
        body.id = 't' + Date.now();
        data.transactions.push(body);
        saveData(data);
        return json(res, 201, body);
      }
    }

    const txMatch = pathname.match(/^\/api\/transactions\/(.+)$/);
    if (txMatch) {
      const id = txMatch[1];
      if (method === 'PUT') {
        const body = await readBody(req);
        const idx = data.transactions.findIndex(t => t.id === id);
        if (idx === -1) return json(res, 404, { error: 'Not found' });
        data.transactions[idx] = { ...data.transactions[idx], ...body };
        saveData(data);
        return json(res, 200, data.transactions[idx]);
      }
      if (method === 'DELETE') {
        data.transactions = data.transactions.filter(t => t.id !== id);
        saveData(data);
        return json(res, 200, { ok: true });
      }
    }

    // Goals
    if (pathname === '/api/goals') {
      if (method === 'GET') return json(res, 200, data.goals);
      if (method === 'POST') {
        const body = await readBody(req);
        body.id = 'g' + Date.now();
        data.goals.push(body);
        saveData(data);
        return json(res, 201, body);
      }
    }

    const goalMatch = pathname.match(/^\/api\/goals\/(.+)$/);
    if (goalMatch) {
      const id = goalMatch[1];
      if (method === 'PUT') {
        const body = await readBody(req);
        const idx = data.goals.findIndex(g => g.id === id);
        if (idx === -1) return json(res, 404, { error: 'Not found' });
        data.goals[idx] = { ...data.goals[idx], ...body };
        saveData(data);
        return json(res, 200, data.goals[idx]);
      }
      if (method === 'DELETE') {
        data.goals = data.goals.filter(g => g.id !== id);
        saveData(data);
        return json(res, 200, { ok: true });
      }
    }

    // Fixed bills
    if (pathname === '/api/fixed-bills') {
      if (method === 'GET') return json(res, 200, data.fixedBills);
      if (method === 'POST') {
        const body = await readBody(req);
        body.id = 'f' + Date.now();
        data.fixedBills.push(body);
        saveData(data);
        return json(res, 201, body);
      }
    }

    const billMatch = pathname.match(/^\/api\/fixed-bills\/(.+)$/);
    if (billMatch) {
      const id = billMatch[1];
      if (method === 'PUT') {
        const body = await readBody(req);
        const idx = data.fixedBills.findIndex(b => b.id === id);
        if (idx === -1) return json(res, 404, { error: 'Not found' });
        data.fixedBills[idx] = { ...data.fixedBills[idx], ...body };
        saveData(data);
        return json(res, 200, data.fixedBills[idx]);
      }
      if (method === 'DELETE') {
        data.fixedBills = data.fixedBills.filter(b => b.id !== id);
        saveData(data);
        return json(res, 200, { ok: true });
      }
    }

    return json(res, 404, { error: 'Route not found' });
  }

  // ── Static files ─────────────────────────────────────────────────────────
  if (pathname === '/' || pathname === '/index.html') {
    return serveStatic(res, path.join(PUBLIC_DIR, 'index.html'));
  }
  const staticFile = path.join(PUBLIC_DIR, pathname);
  if (fs.existsSync(staticFile) && fs.statSync(staticFile).isFile()) {
    return serveStatic(res, staticFile);
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   💰  Finance Dashboard  —  Rodando!          ║');
  console.log(`║   http://localhost:${PORT}                     ║`);
  console.log('║   Pressione Ctrl+C para encerrar              ║');
  console.log('╚══════════════════════════════════════════════╝\n');
  // Auto-open browser on Windows
  const { exec } = require('child_process');
  exec(`start http://localhost:${PORT}`);
});
