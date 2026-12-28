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

test('new account can register and sign in with eight characters', async () => {
  const users=new Map(), sessions=new Map();
  const DB={prepare(sql){return {bind(...values){return {
    async first(){
      if(sql==='SELECT id FROM users WHERE email=?')return users.get(values[0])||null;
      if(sql==='SELECT * FROM users WHERE email=?')return users.get(values[0])||null;
      throw new Error(`Unexpected read: ${sql}`);
    },
    async run(){
      if(sql.startsWith('INSERT INTO users'))users.set(values[2],{id:values[0],name:values[1],email:values[2],salt:values[3],password_hash:values[4],created_at:values[5],timezone:'America/Lima'});
      else if(sql.startsWith('INSERT INTO sessions'))sessions.set(values[0],values[1]);
      else throw new Error(`Unexpected write: ${sql}`);
    }
  };}};}};
  const post=(path,data)=>worker.fetch(new Request(`https://example.test/api/${path}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}),{DB});
  const registered=await post('register',{name:'Diego',email:'diego@example.test',password:'12345678'});
  assert.equal(registered.status,201);
  const result=await registered.json();
  assert.equal(result.user.email,'diego@example.test');
  assert.equal(result.token.length,64);
  assert.notEqual(users.get('diego@example.test').password_hash,'12345678');
  assert.equal(sessions.size,1);
  const denied=await post('login',{email:'diego@example.test',password:'incorrect'});
  assert.equal(denied.status,401);
  const loggedIn=await post('login',{email:'diego@example.test',password:'12345678'});
  assert.equal(loggedIn.status,200);
  assert.equal((await loggedIn.json()).user.name,'Diego');
});
