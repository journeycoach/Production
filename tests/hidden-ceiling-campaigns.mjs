import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {demoDatabase} from './hidden-ceiling-activity-preview.mjs';
import {campaignLanding,ensureCampaignFields,recordLanding,campaignStats} from '../api/_hidden-ceiling-campaigns.js';

const base={pageKey:'assessment',path:'/leaders-hidden-ceiling.html',analyticsConsent:true,
  source:'newsletter',campaign:'New_year_2027',content:'issue1',landing:randomUUID()};
assert.equal(campaignLanding(base).channel,'Email');
for(const invalid of [{path:'/'},{analyticsConsent:false},{source:'unknown'},{landing:'bad'}])
  assert.equal(campaignLanding({...base,...invalid}),null);
assert.equal(campaignLanding({...base,content:'user@example.com'}).content,'');
if (!process.env.HC_PREVIEW_PGLITE) throw Error('Set HC_PREVIEW_PGLITE to the local PGlite module path');
const {db,sql}=await demoDatabase();
try {
  await db.exec("CREATE TABLE page_visits(page_key text,path text,visitor_key text,visited_at timestamptz default now())");
  await ensureCampaignFields(sql);
  await ensureCampaignFields(sql);
  async function land(visitor,source,stage,content='post'){
    const tag=campaignLanding({...base,source,content,landing:randomUUID()});
    await recordLanding(sql,visitor,tag);
    await recordLanding(sql,visitor,tag);
    if(stage)await sql`INSERT INTO leader_funnel(attempt,version,started_at,completed_at,pdf_clicked_at)
      VALUES (${tag.id},'hc-5',now()-interval '3 days',case when ${stage>1} then now() end,case when ${stage>2} then now() end)`;
  }
  await land('one','linkedin',1);
  await land('one','linkedin',3,'post2');
  await land('one','newsletter',2);
  await land('two','email',1);
  await land('three','linkedin',0);
  const result=await campaignStats(sql,'2001-01-01','2100-01-01');
  const total=result.find(r=>r.campaign===null&&r.channel===null);
  assert.deepEqual(total,{channel:null,campaign:null,content:null,views:5,visitors:3,starts:2,completions:1,guides:1,abandoned:1});
  const linked=result.find(r=>r.channel==='LinkedIn'&&r.campaign===null);
  assert.deepEqual([linked.views,linked.visitors,linked.starts,linked.completions,linked.abandoned],[3,2,1,1,0]);
  assert.equal(result.find(r=>r.channel==='Email'&&r.campaign==='new_year_2027'&&r.content===null).abandoned,1);
  assert.equal(result.find(r=>r.content==='post2').guides,1);
  assert.deepEqual(await campaignStats(sql,'2001-01-01','2001-01-02'),[]);
  console.log('PASS tags, deduplication, channel overlap, campaign and post totals, abandonment and date range');
} finally {await db.close()}
