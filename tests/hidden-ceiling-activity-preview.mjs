// Optional in-memory PostgreSQL for the localhost preview. Never use DATABASE_URL.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {VERSION} from '../js/hidden-ceiling-core.js';
import {readPerformance,storeActivity} from '../api/_hidden-ceiling-activity.js';

export async function demoDatabase() {
  const {PGlite}=await import(process.env.HC_PREVIEW_PGLITE);
  const db=new PGlite();
  const sql=async(parts,...values)=>{
    const query=parts.reduce((s,text,i)=>s+(i?'$'+i:'')+text,'');
    return (await db.query(query,values)).rows;
  };
  const migration=await fs.readFile(new URL('../api/_migrate.js',import.meta.url),'utf8');
  for (const [,q] of migration.matchAll(/sql`([^`]*leader_funnel[^`]*)`/g)) await db.exec(q);
  const dashboard=await fs.readFile(new URL('../api/admin/contacts.js',import.meta.url),'utf8');
  const aggregate=dashboard.match(/funnel = await sql`([^`]+)`/)[1];
  return {db,sql,async report(){
    return {performance:await readPerformance(sql),funnel:(await db.query(aggregate)).rows};
  }};
}

export async function seededActivity() {
  const local=await demoDatabase();
  for (let i=0;i<18;i++) {
    const complete=i<13;
    const last=complete?9:[4,4,7,3,6][i-13];
    const age=[1,2,3,4,5,6,8,9,11,12,17,22,40,10,16,32,0,1][i];
    const id=crypto.randomUUID();
    const questions=Array.from({length:last},(_,q)=>({
      visits:(q===3 && i%3===0 || (i+q)%14===0)?2:1,
      changed:q===3?i%2===0:(i*3+q)%11===0,
      done:complete || q+1<last,ms:1000*([14,17,15,41,18,23,20,21,16][q]+(i*5+q)%13)
    }));
    await storeActivity(local.sql,id,VERSION,{seq:12,last,resumed:i%4===0,questions},complete);
    await local.sql`UPDATE leader_funnel SET started_at=now()-${age}*interval '1 day'-interval '10 minutes',
      last_seen_at=now()-${age}*interval '1 day',completed_at=completed_at-${age}*interval '1 day',
      pdf_clicked_at=CASE WHEN ${i<9||i===12} THEN completed_at-${age}*interval '1 day' END WHERE attempt=${id}`;
  }
  return local;
}
