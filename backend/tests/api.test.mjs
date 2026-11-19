import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../server.mjs';

test('auth, isolation, persistent operations and retry deduplication', async () => {
  const server=createApp(':memory:');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  const call=async(path,token,body)=> {
    const res=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
    return {status:res.status,body:await res.json()};
  };
  try {
    assert.equal((await call('/collection')).status,401);
    assert.equal((await call('/auth/register',null,{email:'bad',password:'123'})).status,400);
    const a=(await call('/auth/register',null,{email:'a@example.test',password:'a-long-password-123'})).body;
    const b=(await call('/auth/register',null,{email:'b@example.test',password:'b-long-password-123'})).body;
    assert.ok(a.token); assert.ok(b.token);
    assert.equal((await call('/auth/login',null,{email:'a@example.test',password:'wrong-password-123'})).status,401);
    assert.ok((await call('/auth/login',null,{email:'a@example.test',password:'a-long-password-123'})).body.token);
    assert.equal((await call('/cards?q=58',a.token)).body[0].name,'Pikachu');
    const op={id:randomUUID(),cardId:'base1-58',delta:1};
    assert.equal((await call('/collection/operations',a.token,op)).status,200);
    await call('/collection/operations',a.token,op);
    assert.deepEqual((await call('/collection',a.token)).body,[{cardId:'base1-58',quantity:1}]);
    assert.deepEqual((await call('/collection',b.token)).body,[]);
    assert.equal((await call('/collection/operations',a.token,{...op,id:randomUUID(),delta:1000})).status,400);
    await call('/collection/operations',a.token,{...op,id:randomUUID(),delta:-1});
    assert.deepEqual((await call('/collection',a.token)).body,[]);
    await call('/auth/logout',a.token,{});
    assert.equal((await call('/collection',a.token)).status,401);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
