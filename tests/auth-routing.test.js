import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import worker from '../src/worker.js';

test('health checks required tables without exposing user data', async () => {
  const statements=[];
  const DB={prepare(sql){statements.push(sql);return {first:async()=>null};}};
  const response=await worker.fetch(new Request('https://example.test/api/health'),{DB});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{status:'ready'});
  assert.deepEqual(statements,['SELECT id,name,email,salt,password_hash,timezone,created_at FROM users LIMIT 1','SELECT token_hash,user_id,expires_at FROM sessions LIMIT 1','SELECT id,user_id,title,starts_at,ends_at,location,meet_url,notes,status,created_at,updated_at FROM events LIMIT 1']);
});

test('unknown account gets a normal login error', async () => {
  const DB={prepare(){return {bind(){return {first:async()=>null};}};}};
  const response=await worker.fetch(new Request('https://example.test/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'none@example.test',password:'incorrect'})}),{DB});
  assert.equal(response.status,401);
  assert.deepEqual(await response.json(),{error:'Correo o contraseña incorrectos.'});
});

test('registration identifies an existing account without changing its password', async () => {
  const DB={prepare(sql){assert.match(sql,/SELECT id FROM users/);return {bind(){return {first:async()=>({id:'existing'})};}};}};
  const response=await worker.fetch(new Request('https://example.test/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Diego',email:'diego@example.test',password:'12345678'})}),{DB});
  assert.equal(response.status,409);
  assert.deepEqual(await response.json(),{error:'Este correo ya tiene una cuenta. Pulsa Ingresar.'});
});
