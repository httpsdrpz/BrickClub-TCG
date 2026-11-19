import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scrypt as derive, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

const scrypt = promisify(derive);
const hash = value => createHash('sha256').update(value).digest('hex');
export function createApp(path = 'backend/brickclub.sqlite') {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),expires INTEGER);
    CREATE TABLE IF NOT EXISTS cards(id TEXT PRIMARY KEY,name TEXT,number TEXT,expansion TEXT,rarity TEXT,image TEXT);
    CREATE TABLE IF NOT EXISTS collection(user_id TEXT REFERENCES users(id),card_id TEXT REFERENCES cards(id),quantity INTEGER CHECK(quantity BETWEEN 0 AND 999),PRIMARY KEY(user_id,card_id));
    CREATE TABLE IF NOT EXISTS operations(user_id TEXT, id TEXT, PRIMARY KEY(user_id,id));`);
  const seed = db.prepare('INSERT OR IGNORE INTO cards VALUES(?,?,?,?,?,?)');
  for (const c of [
    ['base1-4','Charizard','4','Base Set','Rare Holo','https://images.pokemontcg.io/base1/4.png'],
    ['base1-2','Blastoise','2','Base Set','Rare Holo','https://images.pokemontcg.io/base1/2.png'],
    ['base1-15','Venusaur','15','Base Set','Rare Holo','https://images.pokemontcg.io/base1/15.png'],
    ['base1-58','Pikachu','58','Base Set','Common','https://images.pokemontcg.io/base1/58.png'],
    ['base1-1','Alakazam','1','Base Set','Rare Holo','https://images.pokemontcg.io/base1/1.png'],
    ['base1-10','Mewtwo','10','Base Set','Rare Holo','https://images.pokemontcg.io/base1/10.png'],
  ]) seed.run(...c);
  const attempts = new Map();
  const server = createServer(async (req,res) => {
    const send = (status, data) => { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(data)); };
    const fail = (status, message) => { throw Object.assign(new Error(message),{status}); };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/health') return send(200,{ok:true});
      let body = {};
      if (['POST','PUT'].includes(req.method)) {
        let raw='';
        for await (const part of req) { raw+=part; if (Buffer.byteLength(raw)>16384) fail(413,'Requisição muito grande.'); }
        try { body=JSON.parse(raw || '{}'); } catch { fail(400,'JSON inválido.'); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400,'Dados inválidos.');
      }
      if (req.method === 'POST' && ['/auth/register','/auth/login'].includes(url.pathname)) {
        const key = req.socket.remoteAddress;
        const now=Date.now();
        if (attempts.size>10000) for(const [ip,v] of attempts) if(v.until<now) attempts.delete(ip);
        const count=attempts.get(key);
        const limit=count && count.until>now ? count : {n:0,until:now+60000};
        attempts.set(key,limit); if(++limit.n>20) fail(429,'Muitas tentativas. Aguarde um minuto.');
        if (typeof body.email!=='string' || typeof body.password!=='string') fail(400,'Informe e-mail e senha.');
        const email=body.email.trim().toLowerCase();
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||body.password.length<12||body.password.length>128) fail(400,'Use um e-mail válido e senha de 12 a 128 caracteres.');
        let user=db.prepare('SELECT * FROM users WHERE email=?').get(email);
        if(url.pathname==='/auth/register') {
          const salt=randomBytes(16).toString('hex');
          const password=`${salt}:${(await scrypt(body.password,salt,64)).toString('hex')}`;
          try { const id=randomUUID(); db.prepare('INSERT INTO users VALUES(?,?,?)').run(id,email,password); user={id,email}; }
          catch { fail(409,'Não foi possível cadastrar este e-mail.'); }
        } else {
          const [salt,stored]=(user?.password || 'dummy:'+ '00'.repeat(64)).split(':');
          const candidate=await scrypt(body.password,salt,64);
          if (!timingSafeEqual(candidate,Buffer.from(stored,'hex')) || !user) fail(401,'E-mail ou senha incorretos.');
        }
        const token=randomBytes(32).toString('hex');
        db.prepare('DELETE FROM sessions WHERE expires<?').run(now);
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,now+86400000);
        return send(200,{token,user:{id:user.id,email:user.email}});
      }
      const token=req.headers.authorization?.replace(/^Bearer /,'') || '';
      const user=db.prepare('SELECT user_id AS id FROM sessions WHERE token=? AND expires>?').get(hash(token),Date.now());
      if(!user) fail(401,'Entre novamente para continuar.');
      if(req.method==='POST' && url.pathname==='/auth/logout') { db.prepare('DELETE FROM sessions WHERE token=?').run(hash(token)); return send(200,{ok:true}); }
      if(req.method==='GET' && url.pathname==='/cards') {
        const q=(url.searchParams.get('q')||'').slice(0,100).toLowerCase();
        return send(200,db.prepare('SELECT * FROM cards ORDER BY name').all().filter(c=>[c.name,c.number,c.expansion].some(v=>v.toLowerCase().includes(q))));
      }
      if(req.method==='GET' && url.pathname==='/collection') return send(200,db.prepare('SELECT card_id AS cardId,quantity FROM collection WHERE user_id=? AND quantity>0').all(user.id));
      if(req.method==='POST' && url.pathname==='/collection/operations') {
        const {id,cardId,delta}=body;
        if(typeof id!=='string'|| !/^[a-f0-9-]{36}$/i.test(id)||typeof cardId!=='string'||!Number.isInteger(delta)||Math.abs(delta)!==1) fail(400,'Operação inválida.');
        if(!db.prepare('SELECT id FROM cards WHERE id=?').get(cardId)) fail(404,'Carta não encontrada.');
        db.exec('BEGIN IMMEDIATE');
        try {
          if(!db.prepare('SELECT id FROM operations WHERE user_id=? AND id=?').get(user.id,id)) {
            const row=db.prepare('SELECT quantity FROM collection WHERE user_id=? AND card_id=?').get(user.id,cardId);
            const next=Math.max(0,Math.min(999,(row?.quantity||0)+delta));
            db.prepare('INSERT INTO collection VALUES(?,?,?) ON CONFLICT(user_id,card_id) DO UPDATE SET quantity=excluded.quantity').run(user.id,cardId,next);
            db.prepare('INSERT INTO operations VALUES(?,?)').run(user.id,id);
          }
          db.exec('COMMIT');
        } catch(e) { db.exec('ROLLBACK'); throw e; }
        return send(200,{ok:true});
      }
      send(404,{message:'Rota não encontrada.'});
    } catch(e) { send(e.status || 500,{message:e.status ? e.message : 'Erro interno. Tente novamente.'}); }
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const app=createApp(process.env.DATABASE_PATH);
  app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Brick Club API disponível na porta '+(process.env.PORT||3000)));
}
