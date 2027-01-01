(() => {
  const panel = document.querySelector('[data-panel="leader-assessments"]');
  const get = id => panel.querySelector('#lhc-' + id);
  const centers = ['head','heart','action'];
  const labels = {head:'Head',heart:'Heart',action:'Action',head_heart:'Head + Heart',
    head_action:'Head + Action',heart_action:'Heart + Action',inconclusive:'Head + Heart + Action'};
  const rankLabels = {most:'Most', middle:'Neutral', least:'Least'};
  const ranks = Object.keys(rankLabels);
  const date = x => x ? new Date(x).toLocaleString() : '—';
  const escape = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const source = r => r.attribution.source || r.source;
  function counts(r,k) {
    const a=(r.result.mostScores || r.result.scores)[k], b=r.result.leastScores[k];
    return [a,9-a-b,b];
  }
  // Option order shared by hc-2 through hc-5. Indices refer to centers above.
  const order = ['021','102','210','201','012','120','102','210','021'];
  function pattern(r) {
    if (!['hc-2','hc-3','hc-4','hc-5'].includes(r.result.version) || r.responses.length !== 9) return '';
    const slots = r.responses.map((q,i)=>['most','least'].map(rank=>
      order[i].indexOf(String(centers.indexOf(q[rank].center)))).join('/'));
    return new Set(slots).size === 1 ? 'same' : 'varied';
  }
  const sections = ['Where your attention goes','What stays with you','What surfaces under pressure'];
  function sectionPoints(r,index) {
    const answers = r.responses.slice(index*3,index*3+3);
    return centers.map(k=>answers.reduce((sum,q)=>sum+(q.most.center===k?2:q.middle.center===k?1:0),0));
  }
  function analysis(group) {
    if(!group.length) return '';
    return `<h4>${escape(group[0].result.version)} · ${group.length} completions</h4>
      <p>Each column shows Most / Neutral / Least counts.</p>
      <table><thead><tr><th>Situation</th>${centers.map(k=>'<th>'+labels[k]+'</th>').join('')}</tr></thead>
      <tbody>${group[0].responses.map((q,i)=>`<tr><td>${i+1}. ${escape(q.question)}</td>
      ${centers.map(k=>'<td>'+ranks.map(rank=>group.filter(r=>r.responses[i][rank].center===k).length).join(' / ')+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
  }
  let rows=[], filtered=[], page=0;
  const size=25;
  for (const [key,label] of Object.entries(labels)) get('outcome').add(new Option(label,key));

  function detail(r) {
    const {order,pressure} = r.report;
    return `<div class="launch-controls">
      <button type="button" class="btn btn-secondary" data-operation="test" data-id="${escape(r.id)}">${r.is_test?'Restore as participant':'Mark as test'}</button>
      ${!r.is_test && ['failed','sent','delivered','opened','clicked'].includes(r.email_status)?`<button type="button" class="btn btn-primary" data-operation="resend" data-id="${escape(r.id)}">Resend results email</button>`:''}
      </div>
      ${issues.includes(r.email_status)?`<p><strong>Delivery issue</strong> · ${escape(r.delivery_note||'No reason recorded. Check the provider log before retrying.')}<br>Message ID · ${escape(r.message_id||'Unavailable')}</p>`:''}
      <p>First source · ${escape(r.attribution.firstSource||'Unknown')} · Campaign source · ${escape(r.attribution.campaignSource||'Unknown')} · Referring site · ${escape(r.attribution.referralSource||'Unknown')}</p>
      ${pressure ? '<h4>'+escape(pressure.title)+'</h4><p>'+escape(pressure.text)+'</p>' : ''}
      <table><thead><tr><th>Center</th><th>Most</th><th>Neutral</th><th>Least</th></tr></thead>
      <tbody>${order.map(k=>`<tr><th>${labels[k]}</th>${counts(r,k).map(n=>'<td>'+n+'</td>').join('')}</tr>`).join('')}</tbody></table>
      ${r.result.mostScores ? '<h4>Section points · '+order.map(k=>labels[k]).join(' / ')+'</h4>'+sections.map((title,i)=>title+' · '+order.map(k=>sectionPoints(r,i)[centers.indexOf(k)]).join(' / ')).join('<br>') : ''}
      <p>Source · ${escape(r.source)}<br>${Object.entries(r.attribution).filter(([,v])=>v).map(([k,v])=>escape(k)+' · '+escape(v)).join('<br>')}</p>
      <p>Email status updated · ${date(r.email_status_at)}</p>
      ${r.responses.map((q,i)=>`<p><strong>${i+1}. ${escape(q.question)}</strong>
      ${ranks.map(k=>`<br>${rankLabels[k]} (${escape(labels[q[k].center])}) · ${escape(q[k].text)}`).join('')}</p>`).join('')}`;
  }
  let funnel,performanceRows,prompts=[];
  const situations=['Project falls behind','Stalled decision','Unexpected opportunity','Little response to a proposal','Team achievement','Team member resigns','Public challenge','Excluded from a decision','Pressure to commit'];
  function duration(ms) {
    if (ms==null) return '—';
    if (ms<1000) return '<1s';
    const seconds=Math.round(ms/1000);
    return seconds<60 ? seconds+'s' : Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s';
  }
  function renderPerformance(version,days) {
    const box=get('performance-data');
    if (!version) {box.textContent='Select one scoring version to compare the same nine questions.';return;}
    if (!Array.isArray(performanceRows)) {
      box.textContent=performanceRows===undefined?'Loading question activity…':'Question activity unavailable. Refresh to retry.';
      return;
    }
    const cohort=performanceRows.filter(r=>r.version===version && Number(r.days)===days);
    const totals=cohort.find(r=>r.question===0);
    if (!totals) {box.textContent='No question activity recorded for this period and version.';return;}
    const cards=[['Median completion',duration(totals.median)],['Average completion',duration(totals.average)],
      ['In progress',totals.reached-totals.answered-totals.stopped],['Abandoned',totals.stopped],['Resumed',totals.resumed]];
    const max=Math.max(1,...cohort.filter(r=>r.question).map(r=>r.average||0));
    box.innerHTML=`<p>${totals.reached} tracked attempts · ${totals.answered} completed · Last ${days} days · ${escape(version)}</p>
      <div id="lhc-timing">${cards.map(([title,value])=>`<div>${title}<strong>${escape(value)}</strong></div>`).join('')}</div>
      <div style="overflow:auto" tabindex="0" role="region" aria-label="Question performance table">
      <table><thead><tr>${['Question','Reached','Finished','Avg. time','Median','Abandoned','Changed','Revisited'].map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead>
      <tbody>${situations.map((title,i)=>{
        const row=cohort.find(r=>r.question===i+1)||{reached:0,answered:0};
        const metric=n=>row.reached?`<b>${n}</b> <small>${Math.round(n*100/row.reached)}%</small>`:'—';
        return `<tr><td><details><summary>Q${i+1} · ${escape(title)}</summary><p>${escape(prompts[i]?.title)}</p></details></td>
          <td>${row.reached}</td><td>${row.answered}</td>
          <td><span class="hc-time"><i style="width:${100*(row.average||0)/max}%"></i></span>${escape(duration(row.average))}</td>
          <td>${escape(duration(row.median))}</td><td>${metric(row.stopped)}</td><td>${metric(row.changed)}</td><td>${metric(row.revisited)}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function renderActivity() {
    const version=get('version').value, days=Number(get('days').value);
    renderPerformance(version,days);
    const box=get('funnel');
    get('scope').textContent=(version || 'All versions')+' · Consented attempts';
    if (!Array.isArray(funnel)) {
      box.textContent=funnel===undefined?'Loading activity…':'Activity unavailable. Refresh to retry.';
      return;
    }
    const group=funnel.filter(r=>Number(r.days)===days && (!version || r.version===version));
    const sum=key=>group.reduce((n,r)=>n+Number(r[key]),0);
    const starts=sum('starts'), completed=sum('completions'), downloads=sum('downloads');
    const percent=(n,d)=>d ? Number((100*n/d).toFixed(1))+'%' : '—';
    const cards=[
      ['Assessment starts',starts,'Reached question one'],
      ['Tracked completions',completed,'Saved results'],
      ['Completion rate',percent(completed,starts),starts ? completed+' of '+starts+' starts' : 'No tracked starts'],
      ['PDF download clicks',downloads,completed ? percent(downloads,completed)+' of tracked completions' : 'No tracked completions']
    ];
    box.innerHTML=cards.map(([label,value,caption])=>`<div>${label}<strong>${value}</strong><small>${caption}</small></div>`).join('');
  }
  get('days').onchange=renderActivity;

  const issues=['failed','bounced','complained','suppressed','delayed','delivery_delayed'];
  const launchKey='hc-launch-date';
  const since=get('since');
  const today=new Date();
  since.max=today.toISOString().slice(0,10);
  since.value=new Date(today.getTime()-29*86400000).toISOString().slice(0,10);
  try {
    const saved=localStorage.getItem(launchKey);
    if(saved && saved<=since.max && /^\d{4}-\d{2}-\d{2}$/.test(saved)) since.value=saved;
  } catch {}
  // Filter a landing cohort independently of the completion-date report below.
  const from=get('from'), to=get('to'), selection=get('filter'), comparison=get('comparison');
  const channels=['LinkedIn','Email',null];
  const rate=(n,d)=>d ? (100*n/d).toFixed(1)+'%' : '—';
  const measures=[
    ['Page loads',r=>r.views],['Unique visitors',r=>r.visitors],
    ['Started',r=>r.starts],['Completed',r=>r.completions],
    ['Visitor → start',r=>rate(r.starts,r.visitors)],
    ['Start → completion',r=>rate(r.completions,r.starts)],
    ['Visitor → completion',r=>rate(r.completions,r.visitors)],
    ['Abandoned',r=>r.abandoned],['Guide clicks',r=>r.guides],
    ['Completion → guide',r=>rate(r.guides,r.completions)]
  ];
  const empty={visitors:0,views:0,starts:0,completions:0,abandoned:0,guides:0};
  let groups=[], requestId=0, exportRows=[];
  to.max=from.max=to.value=since.max;
  from.min=to.min=new Date(today.getTime()-364*86400000).toISOString().slice(0,10);
  from.value=since.value<from.min ? from.min : since.value;

  function costs(totals){
    for(const [i,name] of ['linkedin','email'].entries()){
      const field=get(name+'-cost'), unit=get(name+'-unit');
      field.value=unit.textContent='';
      field.disabled=!totals?.[i]?.completions;
      field.oninput=()=>{
        unit.textContent=field.value && field.validity.valid
          ? '$'+(field.valueAsNumber/totals[i].completions).toFixed(2)+' per completion' : '';
      };
    }
  }
  function compare(){
    const campaign=selection.value==='*' ? null : selection.value;
    const cohort=groups.filter(r=>r.campaign===campaign && r.content===null);
    const totals=channels.map(channel=>cohort.find(r=>r.channel===channel)||{...empty,channel,campaign,content:null});
    const links=groups.filter(r=>r.content!==null && (campaign===null || r.campaign===campaign));
    costs(totals);
    get('csv').disabled=!totals[2].visitors;
    if(!totals[2].visitors){
      comparison.textContent='No tagged visits for these dates. Use Create a campaign link below to get started.';
      return;
    }
    exportRows=[...totals,...links];
    const cards=totals.slice(0,2).map(r=>`<article>
      <header>${r.channel}<strong>${rate(r.completions,r.visitors)}</strong></header>
      <progress aria-label="${r.channel} visitor to completion" value="${r.completions}" max="${r.visitors||1}"></progress>
      <small>${r.visitors ? r.completions+' of '+r.visitors+' visitors completed' : 'No tagged visitors'}</small>
    </article>`).join('');
    const rows=measures.map(([label,value])=>`<tr class="${label==='Visitor → completion'?'hc-key':''}"><th scope="row">${label}</th>${totals.map(r=>'<td>'+value(r)+'</td>').join('')}</tr>`).join('');
    comparison.innerHTML=`<div class="hc-conversions">${cards}</div>
      <div class="hc-scroll"><table aria-label="Campaign comparison"><thead><tr><th scope="col">Metric</th><th>LinkedIn</th><th>Email</th><th>Combined</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p>Page loads include reloads. Conversion rates count each browser once. Combined totals remove overlap between channels.</p>
      <details><summary>Individual posts and emails (${links.length})</summary>
        <div class="hc-scroll"><table aria-label="Links"><thead><tr><th>Campaign / link</th><th>Channel</th><th>Visitors</th><th>Started</th><th>Completed</th><th>Conversion</th></tr></thead>
        <tbody>${links.map(r=>`<tr><th scope="row">${escape(r.campaign||'Unnamed')}<br>${escape(r.content||'Default link')}</th><td>${r.channel}</td><td>${r.visitors}</td><td>${r.starts}</td><td>${r.completions}</td><td>${rate(r.completions,r.visitors)}</td></tr>`).join('')}</tbody></table></div>
      </details>`;
  }

  async function loadCampaigns(){
    const id=++requestId;
    costs();
    get('csv').disabled=selection.disabled=true;
    if(!from.validity.valid || !to.validity.valid || from.value>to.value){
      comparison.textContent='Choose a valid range within the last 365 days.';return;
    }
    comparison.textContent='Loading campaign conversions…';
    try{
      const response=await adminFetch('/api/admin/contacts?type=leader-assessments&campaigns=1&from='+from.value+'&to='+to.value);
      if(!response.ok)throw Error();
      const result=await response.json();
      if(id!==requestId)return;
      if(!Array.isArray(result))throw Error();
      groups=result;
      const last=selection.value;
      selection.replaceChildren(new Option('All campaigns','*'));
      for(const row of groups.filter(r=>r.channel===null && r.campaign!==null)){
        selection.add(new Option(row.campaign || 'Unnamed campaign',row.campaign));
      }
      if([...selection.options].some(o=>o.value===last))selection.value=last;
      selection.disabled=false;
      compare();
    }catch{
      if(id===requestId)comparison.textContent='Campaign data unavailable. Select Refresh to retry.';
    }
  }
  from.onchange=to.onchange=get('reload').onclick=loadCampaigns;
  selection.onchange=compare;
  get('csv').onclick=()=>{
    const data=[['From UTC','Through UTC','Campaign','Channel','Link',...measures.map(([name])=>name)],
      ...exportRows.map(r=>[from.value,to.value,r.campaign??'All campaigns',r.channel??'Combined',
        r.content===null?'All links':r.content||'Default link',...measures.map(([,value])=>value(r))])];
    const csv=data.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='campaigns-'+from.value+'-'+to.value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  let launchRequest=0;
  async function renderLaunch() {
    const serial=++launchRequest, box=get('launch-data');
    if(!since.value || !since.validity.valid){box.textContent='Choose a valid start date.';return;}
    box.textContent='Loading launch activity…';
    const participants=rows.filter(r=>!r.is_test && Date.parse(r.completed_at)>=Date.parse(since.value));
    const count=participants.length;
    const limited = Date.parse(since.value)<Date.now()-365*86400000;
    const campaigns=new Map(),outcomes=new Map();
    for(const r of participants){
      const a=r.attribution, name=[a.campaignSource || a.source,a.utmCampaign].filter(Boolean).join(' · ') || 'Unknown';
      const bucket=campaigns.get(name)||[0,0,0];
      bucket[0]++;if(r.clicked_at)bucket[1]++;if(r.booked_at)bucket[2]++;
      campaigns.set(name,bucket);
      outcomes.set(r.result_center,(outcomes.get(r.result_center)||0)+1);
    }
    const delivered=participants.filter(r=>['delivered','opened','clicked'].includes(r.email_status)).length;
    const rate=(a,b)=>b ? Math.round(1000*a/b)/10+'%' : '—';
    const metrics=items=>'<div class="launch-metrics">'+items.map(([k,v,h])=>`<div>${k}<strong>${v}</strong><small>${h}</small></div>`).join('')+'</div>';
    const table=(heading,headers,body)=>`<div><h4>${heading}</h4><div style="overflow:auto"><table><thead><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${body||'<tr><td colspan="'+headers.length+'">No completions in this period.</td></tr>'}</tbody></table></div></div>`;
    let tracked='Visit and start counts unavailable. Refresh to retry.';
    try {
      const response=await adminFetch('/api/admin/contacts?type=leader-assessments&since='+since.value);
      if(!response.ok)throw Error();
      const {visits,activity}=await response.json();
      const sum=k=>activity.reduce((n,r)=>n+Number(r[k]),0);
      const starts=sum('starts'),finished=sum('completions'),clicks=sum('downloads');
      tracked=limited ? 'Activity is retained for up to 365 days. Select a more recent start date to compare visits with attempts.' : metrics([
        ['Visitors',visits.visitors,visits.views+' assessment page views'],
        ['Start rate',rate(starts,visits.views),starts+' starts per '+visits.views+' views'],
        ['Completion rate',rate(finished,starts),finished+' of '+starts+' starts'],
        ['Guide clicks',rate(clicks,finished),clicks+' from results pages']
      ]);
    } catch {}
    if(serial!==launchRequest)return;
    box.innerHTML=`<h4>Consented activity</h4>${tracked}
      <p>Starts and clicks count attempts. Visitors count distinct browsers. Anonymous activity is separate from participant records. Marking a record as a test cannot remove its anonymous activity. Use practice mode for testing.</p>
      <h4>Participant results · Tests excluded</h4>${metrics([
        ['Completions',count,'Includes retakes'],
        ['Delivery confirmed',rate(delivered,count),delivered+' confirmed · '+participants.filter(r=>issues.includes(r.email_status)).length+' issues'],
        ['Call link clicks',participants.filter(r=>r.clicked_at).length,'Tracked attempts'],
        ['Attributed bookings',participants.filter(r=>r.booked_at).length,'Tracked attempts']
      ])}
      <div class="launch-tables">${table('Participant outcomes',['Source / campaign','Completed','Coaching clicks','Booked'],[...campaigns].map(([name,stats])=>'<tr><td>'+escape(name)+'</td>'+stats.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join(''))}
      ${table('Leadership focus',['Outcome','Count','Share'],[...outcomes].map(([key,n])=>'<tr><td>'+escape(labels[key])+'</td><td>'+n+'</td><td>'+rate(n,count)+'</td></tr>').join(''))}</div>`;
  }
  since.onchange=()=>{
    if(since.value && since.validity.valid)try{localStorage.setItem(launchKey,since.value)}catch{}
    renderLaunch();
  };
  get('domain').onclick=async()=>{
    get('domain').disabled=true;
    const note=get('domain-note');
    note.textContent='Checking sender domain…';
    try{
      const res=await adminFetch('/api/admin/contacts?type=leader-assessments',{method:'POST',body:JSON.stringify({operation:'domain'})});
      const data=await res.json();
      if(!res.ok)throw Error(data.error);
      note.textContent=[data.simulated?'Local simulation only':'journeycoach.co',data.domain,...data.records].join(' · ');
    }catch(e){note.textContent=e.message||'Check unavailable.'}
    finally{get('domain').disabled=false}
  };
  for(const button of panel.querySelectorAll('[data-copy-link]')){
    button.onclick=async()=>{
      const link=get(button.dataset.copyLink+'-url');
      const status=get('copy-status');
      status.textContent='';
      try{
        await navigator.clipboard.writeText(link.textContent);
        status.textContent=(button.dataset.copyLink==='linkedin'?'LinkedIn':'Email')+' link copied.';
      }catch{
        const range=document.createRange();
        range.selectNodeContents(link);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent='Link selected. Use Copy on your device.';
      }
    };
  }
  const trackLink=()=>{
    const url=new URL('https://www.journeycoach.co/leaders-hidden-ceiling.html');
    url.searchParams.set('utm_source',get('channel').value);
    url.searchParams.set('utm_medium',get('channel').value==='newsletter'?'email':'social');
    const tag=id=>get(id).value.trim().toLowerCase().replace(/[^a-z0-9_.-]+/g,'_').replace(/^[^a-z0-9]+/,'');
    url.searchParams.set('utm_campaign',tag('campaign')||'new_year_2027');
    if(tag('content'))url.searchParams.set('utm_content',tag('content'));
    get('promo').value=url.href;
  };
  get('channel').onchange=get('campaign').oninput=get('content').oninput=trackLink;
  get('promo').onclick=()=>get('promo').select();
  trackLink();

  function render() {
    renderActivity();
    const term=get('search').value.trim().toLowerCase(), outcome=get('outcome').value;
    const version=get('version').value, positions=get('pattern').value;
    const type=get('tests').value,mail=get('mail').value;
    filtered=rows.filter(r=>(type==='all'||Boolean(r.is_test)===(type==='test')) &&
      (!mail || (mail==='issues'?issues.includes(r.email_status):r.email_status===mail)) && (!version || r.result.version===version) && (!positions || pattern(r)===positions) &&(!outcome || r.result_center===outcome) &&
      [r.name,r.email,r.source,...Object.values(r.attribution)].join(' ').toLowerCase().includes(term));
    const start=page*size;
    get('summary').textContent=`${new Set(filtered.map(r=>r.email)).size} participants · ${filtered.length} completions · ${filtered.filter(r=>r.clicked_at).length} clicked · ${filtered.filter(r=>r.booked_at).length} booked`;
    const versions=[...new Set(filtered.map(r=>r.result.version))];
    get('analysis').innerHTML=versions.map(v=>analysis(filtered.filter(r=>r.result.version===v))).join('') || 'No matching completions.';
    get('distribution').innerHTML=versions.length>1 ? 'Select one version to see its outcome distribution.' : Object.entries(labels).map(([k,label])=>{
      const count=filtered.filter(r=>r.result_center===k).length;
      return `<div>${label}<br><strong>${count}</strong> · ${Math.round(100*count/(filtered.length||1))}%</div>`;
    }).join('');
    get('rows').innerHTML=filtered.slice(start,start+size).map((r,i)=>`
      <tr><td><button type="button" class="btn btn-secondary btn-sm" data-row="${start+i}" aria-expanded="false">${escape(r.name)}</button>${r.is_test?' · Test':''}<br>${escape(r.email)}</td>
      <td>${date(r.completed_at)}<br>${escape(r.result.version)}${pattern(r)==='same'?'<br><small>Same positions throughout</small>':''}</td><td>${escape(r.report.label)}<br>${r.report.order.map(k=>labels[k]+' '+r.result.scores[k]).join(' · ')} ${r.result.mostScores ? 'points' : 'Most'}</td>
      <td>${escape(r.email_status)}</td><td>${date(r.clicked_at)}</td><td>${date(r.booked_at)}</td><td>${escape(source(r))}</td></tr>
      <tr hidden><td colspan="7"></td></tr>`).join('') || '<tr><td colspan="7">No matching completions.</td></tr>';
    get('prev').disabled=!page;
    get('next').disabled=start+size>=filtered.length;
    get('export').disabled=!filtered.length;
    get('status').textContent=filtered.length ? `Showing ${start+1}–${Math.min(start+size,filtered.length)} of ${filtered.length}` : '';
  }
  get('rows').onclick=async e=>{
    const control=e.target.closest('[data-operation]');
    if(control){
      const {id,operation}=control.dataset, record=rows.find(r=>r.id===id);
      if(!record || !confirm(operation==='resend'?'Send a new private results link to '+record.email+'?':control.textContent+' for '+record.name+'?'))return;
      control.disabled=true;
      try{
        const response=await adminFetch('/api/admin/contacts?type=leader-assessments',{method:'POST',body:JSON.stringify({id,operation,test:!record.is_test})});
        const data=await response.json();
        if(!response.ok)throw Error(data.error||'Unable to update this record.');
        await window.loadLeaderAssessments();
        get('action').textContent=data.simulated?'Simulation only. No email or live record changed.':operation==='test'?'Record classification updated.':'Results email accepted for sending.';
      }catch(error){get('action').textContent=error.message;control.disabled=false}
      return;
    }
    const button=e.target.closest('[data-row]');
    if(!button) return;
    const tr=button.closest('tr').nextElementSibling;
    tr.hidden=!tr.hidden;
    button.setAttribute('aria-expanded',String(!tr.hidden));
    tr.firstElementChild.innerHTML=tr.hidden?'':detail(filtered[button.dataset.row]);
  };
  get('tests').onchange=get('mail').onchange=get('search').oninput=get('outcome').onchange=get('version').onchange=get('pattern').onchange=()=>{page=0;render();};
  get('prev').onclick=()=>{page--;render();};
  get('next').onclick=()=>{page++;render();};
  get('export').onclick=()=>{
    const traffic=['source','firstSource','referralSource','campaignSource','landingPage','referrer','utmSource','utmMedium','utmCampaign','utmTerm','utmContent'];
    const header=['Name','Email','Completed','Outcome','Overall order','Pressure observation','Version','Answer positions',...sections.flatMap(s=>centers.map(k=>s+' '+labels[k]+' points')),...centers.map(k=>labels[k]+' points'),...centers.flatMap(k=>ranks.map(rank=>labels[k]+' '+rankLabels[rank])),
      'Test record','Email status','Status time','Clicked','Booked','Entry source',...traffic,
      ...filtered[0].responses.flatMap((q,i)=>['Question '+(i+1),...ranks.map(k=>'Q'+(i+1)+' '+rankLabels[k])])];
    const data=filtered.map(r=>[r.name,r.email,r.completed_at,r.report.label,r.report.order.map(k=>labels[k]).join(" / "),r.report.pressure?.text,r.result.version,pattern(r),...sections.flatMap((s,i)=>r.result.mostScores?sectionPoints(r,i):['','','']),...centers.map(k=>r.result.mostScores?r.result.scores[k]:''),...centers.flatMap(k=>counts(r,k)),
      r.is_test?"Yes":"No",r.email_status,r.email_status_at,r.clicked_at,r.booked_at,r.source,...traffic.map(k=>r.attribution[k]),
      ...r.responses.flatMap(q=>[q.question,...ranks.map(k=>labels[q[k].center]+' · '+q[k].text)])]);
    const cell=x=>'"'+String(x??'').replace(/^([\s]*[=+@-])/,"'$1").replace(/"/g,'""')+'"';
    const csv=[header,...data].map(row=>row.map(cell).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='leaders-hidden-ceiling.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  window.loadLeaderAssessments=get('refresh').onclick=async()=>{
    if(get('refresh').disabled)return;
    loadCampaigns();
    get('refresh').disabled=true;
    performanceRows=undefined;funnel=undefined;rows=[];page=0;render();
    get('status').textContent='Loading completions…';
    try {
      let before='';
      const all=[];
      do {
        const res=await adminFetch('/api/admin/contacts?type=leader-assessments&before='+encodeURIComponent(before));
        if(!res.ok)throw Error();
        const data=await res.json();
        if (!before) {funnel=data.funnel ?? null;performanceRows=data.performance ?? null;}
        all.push(...data.rows);
        before=data.next;
      } while(before);
      const {ASSESSMENT_FORM}=await import('/js/hidden-ceiling-core.js?v=17');
      prompts=ASSESSMENT_FORM.questions;
      const {resultView} = await import('/js/hidden-ceiling-presentation.js?v=20');
      rows=all.map(r=>{
        const {order,label,observations}=resultView(r.result);
        return {...r,report:{order,label,pressure:observations.find(x=>x.kind==='pressure')}};
      });
      render();
      renderLaunch();
    } catch {performanceRows=null;funnel=null;renderActivity();get('status').textContent='Unable to load assessments. Refresh to retry.';}
    finally {get('refresh').disabled=false;}
  };
})();
