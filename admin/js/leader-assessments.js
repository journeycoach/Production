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
    return `<table><thead><tr><th>Center</th><th>Most</th><th>Middle</th><th>Least</th></tr></thead>
      <tbody>${centers.map(k=>`<tr><th>${labels[k]}</th>${counts(r,k).map(n=>'<td>'+n+'</td>').join('')}</tr>`).join('')}</tbody></table>
      ${r.result.mostScores ? '<h4>Section points · Head / Heart / Action</h4>'+sections.map((title,i)=>title+' · '+sectionPoints(r,i).join(' / ')).join('<br>') : ''}
      <p>Source · ${escape(r.source)}<br>${Object.entries(r.attribution).filter(([,v])=>v).map(([k,v])=>escape(k)+' · '+escape(v)).join('<br>')}</p>
      <p>Email status updated · ${date(r.email_status_at)}</p>
      ${r.responses.map((q,i)=>`<p><strong>${i+1}. ${escape(q.question)}</strong>
      ${ranks.map(k=>`<br>${k} (${escape(labels[q[k].center])}) · ${escape(q[k].text)}`).join('')}</p>`).join('')}`;
  }
  function render() {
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
      <td>${date(r.completed_at)}<br>${escape(r.result.version)}${pattern(r)==='same'?'<br><small>Same positions throughout</small>':''}</td><td>${escape(labels[r.result_center])}<br>${centers.map(k=>r.result.scores[k]).join(' / ')} ${r.result.mostScores ? 'points' : 'Most'}</td>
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
    const header=['Name','Email','Completed','Outcome','Version','Answer positions',...sections.flatMap(s=>centers.map(k=>s+' '+labels[k]+' points')),...centers.map(k=>labels[k]+' points'),...centers.flatMap(k=>ranks.map(rank=>labels[k]+' '+rank)),
      'Email status','Status time','Clicked','Booked','Entry source',...traffic,
      ...filtered[0].responses.flatMap((q,i)=>['Question '+(i+1),...ranks.map(k=>'Q'+(i+1)+' '+k)])];
    const data=filtered.map(r=>[r.name,r.email,r.completed_at,labels[r.result_center],r.result.version,pattern(r),...sections.flatMap((s,i)=>r.result.mostScores?sectionPoints(r,i):['','','']),...centers.map(k=>r.result.mostScores?r.result.scores[k]:''),...centers.flatMap(k=>counts(r,k)),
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
    rows=[];page=0;render();
    get('status').textContent='Loading completions…';
    try {
      let before='';
      const all=[];
      do {
        const res=await adminFetch('/api/admin/contacts?type=leader-assessments&before='+encodeURIComponent(before));
        if(!res.ok)throw Error();
        const data=await res.json();
        all.push(...data.rows);
        before=data.next;
      } while(before);
      rows=all;render();
    } catch {get('status').textContent='Unable to load assessments. Refresh to retry.';}
    finally {get('refresh').disabled=false;}
  };
})();
