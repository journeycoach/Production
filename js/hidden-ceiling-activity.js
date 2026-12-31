// Cumulative counters survive retries. No choices, text, identity or wall-clock timestamps.
export function questionTimer(previous, now = () => performance.now()) {
  const stats = previous ? structuredClone(previous) : {seq:0,last:0,resumed:false,questions:[]};
  if (previous) stats.resumed = true;
  let active=0, mark=0, until=0, visible=true;
  function tick() {
    const time=now();
    if (active && visible) {
      const row=stats.questions[active-1];
      row.ms=Math.min(172800000,row.ms+Math.max(0,Math.min(time,until)-mark));
    }
    mark=time;
    return time;
  }
  function touch() { until=tick()+60000; }
  return {
    touch,
    visible(value) { tick(); visible=value; if(value) touch(); },
    enter(number) {
      tick();
      if (number && active!==number) {
        const q=stats.questions[number-1] ||= {ms:0,visits:0,changed:false,done:false};
        if (!previous || stats.seq!==previous.seq || number!==previous.last) q.visits++;
        stats.last=number;
      }
      active=number;
      touch();
    },
    edit() { if(active) stats.questions[active-1].changed=true; },
    advance() { if(active) stats.questions[active-1].done=true; },
    snapshot() {
      tick();
      return {...stats,seq:++stats.seq,questions:stats.questions.map(q=>({...q,ms:Math.round(q.ms)}))};
    }
  };
}
