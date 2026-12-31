(() => {
  const panel = document.querySelector('[data-panel="leader-assessments"]');
  const get = id => panel.querySelector('#lhc-' + id);
  const centers = ['head','heart','action'];
  const labels = {head:'Head',heart:'Heart',action:'Action',head_heart:'Head + Heart',
    head_action:'Head + Action',heart_action:'Heart + Action',inconclusive:'Head + Heart + Action'};
  const ranks = ['most','middle','least'];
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
      <p>Each column shows Most / Middle / Least counts.</p>
      <table><thead><tr><th>Situation</th>${centers.map(k=>'<th>'+labels[k]+'</th>').join('')}</tr></thead>
      <tbody>${group[0].responses.map((q,i)=>`<tr><td>${i+1}. ${escape(q.question)}</td>
      ${centers.map(k=>'<td>'+ranks.map(rank=>group.filter(r=>r.responses[i][rank].center===k).length).join(' / ')+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
  }
  let rows=[], filtered=[], page=0;
  const size=25;
  for (const [key,label] of Object.entries(labels)) get('outcome').add(new Option(label,key));

  function detail(r) {
    const {order,pressure} = r.report;
    return `${pressure ? '<h4>'+escape(pressure.title)+'</h4><p>'+escape(pressure.text)+'</p>' : ''}
      <table><thead><tr><th>Center</th><th>Most</th><th>Middle</th><th>Least</th></tr></thead>
      <tbody>${order.map(k=>`<tr><th>${labels[k]}</th>${counts(r,k).map(n=>'<td>'+n+'</td>').join('')}</tr>`).join('')}</tbody></table>
      ${r.result.mostScores ? '<h4>Section points · '+order.map(k=>labels[k]).join(' / ')+'</h4>'+sections.map((title,i)=>title+' · '+order.map(k=>sectionPoints(r,i)[centers.indexOf(k)]).join(' / ')).join('<br>') : ''}
      <p>Source · ${escape(r.source)}<br>${Object.entries(r.attribution).filter(([,v])=>v).map(([k,v])=>escape(k)+' · '+escape(v)).join('<br>')}</p>
      <p>Email status updated · ${date(r.email_status_at)}</p>
      ${r.responses.map((q,i)=>`<p><strong>${i+1}. ${escape(q.question)}</strong>
      ${ranks.map(k=>`<br>${k} (${escape(labels[q[k].center])}) · ${escape(q[k].text)}`).join('')}</p>`).join('')}`;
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

  function render() {
    renderActivity();
    const term=get('search').value.trim().toLowerCase(), outcome=get('outcome').value;
    const version=get('version').value, positions=get('pattern').value;
    filtered=rows.filter(r=>(!version || r.result.version===version) && (!positions || pattern(r)===positions) &&(!outcome || r.result_center===outcome) &&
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
      <tr><td><button type="button" class="btn btn-secondary btn-sm" data-row="${start+i}" aria-expanded="false">${escape(r.name)}</button><br>${escape(r.email)}</td>
      <td>${date(r.completed_at)}<br>${escape(r.result.version)}${pattern(r)==='same'?'<br><small>Same positions throughout</small>':''}</td><td>${escape(r.report.label)}<br>${r.report.order.map(k=>labels[k]+' '+r.result.scores[k]).join(' · ')} ${r.result.mostScores ? 'points' : 'Most'}</td>
      <td>${escape(r.email_status)}</td><td>${date(r.clicked_at)}</td><td>${date(r.booked_at)}</td><td>${escape(source(r))}</td></tr>
      <tr hidden><td colspan="7"></td></tr>`).join('') || '<tr><td colspan="7">No matching completions.</td></tr>';
    get('prev').disabled=!page;
    get('next').disabled=start+size>=filtered.length;
    get('export').disabled=!filtered.length;
    get('status').textContent=filtered.length ? `Showing ${start+1}–${Math.min(start+size,filtered.length)} of ${filtered.length}` : '';
  }
  get('rows').onclick=e=>{
    const button=e.target.closest('[data-row]');
    if(!button) return;
    const tr=button.closest('tr').nextElementSibling;
    tr.hidden=!tr.hidden;
    button.setAttribute('aria-expanded',String(!tr.hidden));
    tr.firstElementChild.innerHTML=tr.hidden?'':detail(filtered[button.dataset.row]);
  };
  get('search').oninput=get('outcome').onchange=get('version').onchange=get('pattern').onchange=()=>{page=0;render();};
  get('prev').onclick=()=>{page--;render();};
  get('next').onclick=()=>{page++;render();};
  get('export').onclick=()=>{
    const traffic=['source','firstSource','landingPage','referrer','utmSource','utmMedium','utmCampaign','utmTerm','utmContent'];
    const header=['Name','Email','Completed','Outcome','Overall order','Pressure observation','Version','Answer positions',...sections.flatMap(s=>centers.map(k=>s+' '+labels[k]+' points')),...centers.map(k=>labels[k]+' points'),...centers.flatMap(k=>ranks.map(rank=>labels[k]+' '+rank)),
      'Email status','Status time','Clicked','Booked','Entry source',...traffic,
      ...filtered[0].responses.flatMap((q,i)=>['Question '+(i+1),...ranks.map(k=>'Q'+(i+1)+' '+k)])];
    const data=filtered.map(r=>[r.name,r.email,r.completed_at,r.report.label,r.report.order.map(k=>labels[k]).join(" / "),r.report.pressure?.text,r.result.version,pattern(r),...sections.flatMap((s,i)=>r.result.mostScores?sectionPoints(r,i):['','','']),...centers.map(k=>r.result.mostScores?r.result.scores[k]:''),...centers.flatMap(k=>counts(r,k)),
      r.email_status,r.email_status_at,r.clicked_at,r.booked_at,r.source,...traffic.map(k=>r.attribution[k]),
      ...r.responses.flatMap(q=>[q.question,...ranks.map(k=>labels[q[k].center]+' · '+q[k].text)])]);
    const cell=x=>'"'+String(x??'').replace(/^([\s]*[=+@-])/,"'$1").replace(/"/g,'""')+'"';
    const csv=[header,...data].map(row=>row.map(cell).join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='leaders-hidden-ceiling.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  window.loadLeaderAssessments=get('refresh').onclick=async()=>{
    if(get('refresh').disabled)return;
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
      const {ASSESSMENT_FORM}=await import('/js/hidden-ceiling-core.js?v=15');
      prompts=ASSESSMENT_FORM.questions;
      const {resultView} = await import('/js/hidden-ceiling-presentation.js?v=17');
      rows=all.map(r=>{
        const {order,label,observations}=resultView(r.result);
        return {...r,report:{order,label,pressure:observations.find(x=>x.kind==='pressure')}};
      });
      render();
    } catch {performanceRows=null;funnel=null;renderActivity();get('status').textContent='Unable to load assessments. Refresh to retry.';}
    finally {get('refresh').disabled=false;}
  };
})();
