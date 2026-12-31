"""Run with Python (pypdf), Node (playwright) and Chrome from a local checkout."""
import re, tempfile
from pathlib import Path
import subprocess, json
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
views = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {resultView} from './js/hidden-ceiling-presentation.js';
console.log(JSON.stringify([[14,8,5],[5,14,8],[8,5,14],[12,10,5],[12,5,10],[5,12,10],[10,12,5],[10,5,12],[5,10,12],[10,9,8],[10,8,9],[9,10,8],[8,10,9],[9,8,10],[8,9,10]].map(
 ([head,heart,action])=>resultView({scores:{head,heart,action}}))));
"""],cwd=root))
practice = {
'inconclusive': [
('Replay one difficult moment','Picture the moment a meeting changed direction. What caught your attention first? Write down the question you had, the emotion you noticed or the impulse you felt.'),
('Look through all three perspectives','Head: What assumption needs checking? Heart: Whose reaction deserves a closer look? Action: What step feels necessary? Which question changes how you see the meeting?'),
('Compare two situations','Recall a similar decision under less pressure. What did you notice first that time? Ask a colleague what they saw you do and how it affected the team.')],
'head': [
('Identify the missing fact','Before requesting another forecast, name the one finding that would change your decision. Ask the team how soon they can check it.'),
('Find out who is waiting','Ask a colleague, “What work is on hold while I consider this?” Weigh the cost of waiting alongside the risk of moving ahead.'),
('Make a provisional call','Choose one reversible step. Tell the team what you recommend today and what evidence would lead you to reconsider.')],
'heart': [
('Separate the observation from the story','Write down what happened in the meeting. “Nobody responded” is an observation. “They lost confidence in me” is one possible interpretation.'),
('Check your interpretation','Ask someone who was quiet, “What were you considering when I made that recommendation?” Give them time to answer.'),
('Keep your recommendation clear','State what you recommend and why in two sentences. Invite disagreement, then decide what you want to revise based on what you heard.')],
'action': [
('Notice the first impulse','When someone challenges your plan, pause long enough to name what you want to defend. Is it the deadline, the decision or your authority to make it?'),
('Hear the concern through','Ask, “What risk do you see that I may have missed?” Summarize the answer and check that you understood it before responding.'),
('Explain your boundary','Tell the team which part of the decision is fixed and why. Identify one part they can still influence and ask for their recommendation.')],
'head_heart': [
('Name the unresolved issue','List the facts you still need and the concerns you have heard. Which one could change the decision? Who can help you resolve it?'),
('Try a small experiment','Pick one part of the proposal the team can test this week. Agree on what you want to learn and who will report back.'),
('Close the conversation','Acknowledge the concern that matters most, then state the next step. Give it an owner and a date so everyone knows what happens next.')],
'head_action': [
('Hear from the people doing the work','Before assigning the plan, ask someone who will carry it out, “Where would this break down on a busy day?”'),
('Leave room for disagreement','Give everyone a minute to write down a reservation before you share your own view. Ask which concern deserves a change to the plan.'),
('Check the commitment','After the meeting, ask a colleague what they agreed to do and what might get in the way. Compare their understanding with yours.')],
'heart_action': [
('Trace a recurring problem','Compare the last two times someone brought you the same issue. Where did the work get stuck? Look for a missing decision, resource or handoff.'),
('Ask what help would look like','Before stepping in, ask, “What have you tried, and what do you need from me?” Listen for a specific request you can support.'),
('Keep ownership clear','Agree on one change the person can make before the problem returns. Set a time to check what changed and what still needs your involvement.')]
}
icons=re.findall('<svg .*?</svg>',(root/'js/results-page.js').read_text())
def page(i,body):
 return f'''<section><header><img src="assets/images/logo-160.webp">Your Journey Coach<small>The Leader’s Hidden Ceiling Assessment</small></header>{body}<footer>John Paine · Executive Coach<a href="https://www.journeycoach.co/">journeycoach.co</a>0{i} / 03</footer></section>'''
def card(icon,h,p):
 return f'<article><aside>{icon}</aside><div><h2>{h}</h2>{p}</div></article>'
css="""@page{size:letter;margin:0}*{box-sizing:border-box}body{margin:0;font:11.5pt/1.5 Inter;color:#394a45}section{width:612pt;height:792pt;position:relative;background:#fdfbf7;break-after:page}
header,footer{display:flex;align-items:center;padding:0 42pt;gap:10pt}
header{height:53pt;background:#143c35;color:white;font:700 15pt 'Playfair Display'}img{width:32pt}small,b{display:block;font:600 9pt Inter;color:#865e25;text-transform:uppercase;letter-spacing:1.2pt}small{margin-left:auto;color:#f3dfb9;font-size:8pt}main{margin:0 42pt}h1,h2,h3{color:#143c35;margin:0}h1,h3{font:700 37pt/1.2 'Playfair Display';margin:4pt 0}h2{font:600 14pt Inter;margin-bottom:5pt}
figure{margin:0 0 18pt;padding:21pt 42pt;background:linear-gradient(110deg,#f1e7d5,#fcfaf4);position:relative}em{font:italic 19pt Georgia;color:#486456}
figure svg{position:absolute;right:49pt;top:32pt;width:65pt;height:65pt;stroke-width:1}
article{display:flex;gap:14pt;background:white;border:1px solid #e8dfd3;border-radius:9pt;padding:14pt;margin-bottom:11pt}svg,aside{width:25pt;height:25pt;color:#ab7b37;flex:none}aside{font:700 18pt 'Playfair Display'}p{font-size:10pt;color:#51665c}
blockquote{margin:16pt 0 0;padding:16pt;background:#f6efe1;border-left:3pt solid #be9555;border-radius:0 8pt 8pt 0}
blockquote b{display:flex;align-items:center;gap:8pt;margin-bottom:6pt}
blockquote em{font-size:17pt;line-height:1.32;color:#143c35}
footer{position:absolute;bottom:0;left:42pt;right:42pt;padding:0;border-top:1px solid #d8cebc;height:46pt;font-size:9pt}a{color:inherit}
footer a{margin-left:auto;margin-right:16pt}h3{font-size:28pt;margin-bottom:7pt}
address{display:flex;align-items:center;gap:14pt;background:#143c35;color:white;border-radius:9pt;padding:15pt;font:10pt/1.45 Inter;margin-top:17pt}
address h2{color:white}
address a{background:#d5ad6e;padding:11pt;color:#143c35;border-radius:5pt;white-space:nowrap;text-decoration:none;font-weight:600}hr{border:none;border-bottom:1px solid #cfc4b1;margin:21pt 0 0}"""

def guide(v):
    focus, subtitle = v['focus']['title'].split(' · ')
    center = v['focus']['center']
    symbols = ''.join(icons[4+['head','heart','action'].index(k)] for k in v['selected'])
    size = 32 if len(focus)>16 else 46 if '+' in focus else 65
    style = css + f"""
    section:first-of-type article {{padding:10pt 13pt;margin-bottom:8pt}}
    section:first-of-type figure {{padding:15pt 42pt;margin-bottom:12pt}}
    section:first-of-type blockquote {{margin-top:10pt;padding:12pt 14pt}}
    section:first-of-type blockquote em {{font-size:15pt}}
    .method {{margin-top:12pt;padding:11pt 14pt;background:#eaf1ed;border-radius:8pt;color:#21483f;font:9.6pt/1.38 Inter}}
    .method b {{color:#215043;margin-bottom:4pt}}
    figure aside {{ position:absolute; right:40pt; top:0; height:100%; width:auto; display:flex; align-items:center; gap:4pt }}
    figure aside svg {{ position:static; width:{size}pt; height:{size}pt; stroke-width:1.45 }}
    h1 {{font-size:{29 if len(focus)>16 else 37}pt}}
    """
    s=f'<meta charset="utf-8"><base href="{root.as_uri()}/"><title>{focus} | The Leader’s Hidden Ceiling</title><link rel="stylesheet" href="css/fonts.css"><style>{style}</style>'
    s+=page(1,f'<figure><b>Your leadership focus</b><h1>{focus}</h1><em>{subtitle}</em><aside>{symbols}</aside></figure><main>'+''.join(card(icons[i],*x) for i,x in enumerate(v['sections'][:3]))+f"<p>{v['limitation']}</p><blockquote><b>{icons[3]}{v['sections'][3][0]}</b><em>{v['sections'][3][1]}</em></blockquote><div class='method'><b>How the current assessment is scored</b>{v['scoring']} {v['rule']}<br>{v['sharesNote']}</div></main>")
    s+=page(2,f'<figure><b>{focus} &nbsp; / &nbsp; Leadership practice</b><h3>Three shifts to try</h3>Compare your overall focus with what you chose under pressure. What changed? Try one practice below this week.</figure><main>'+''.join(card('0'+str(i),*x) for i,x in enumerate(practice[center],1))+f'''<b>One step I’ll take this week</b><hr><hr><div style="margin-top:16pt"><h2>After the conversation</h2>{v['next']}</div><address><div><h2>Explore your next step</h2>A 20-minute alignment call is an opportunity to consider what these responses may mean in your leadership context.</div><a href="https://calendly.com/johnpaine/alignment-call">Schedule an Alignment Call →</a></address></main>''')
    stretch = v['stretch']
    s+=page(3,f'''<figure><b>{focus} &nbsp; / &nbsp; Seven-day experiment</b><h3>{stretch['title']}</h3>{stretch['practice']}</figure>
    <main>
    <blockquote style="background:#e9f2ed;border-color:#347365"><b>Keep this question in mind</b><em>{stretch['prompt']}</em></blockquote>
    <div style="margin-top:20pt"><b>Day 1 &nbsp; / &nbsp; Choose a moment</b>
    Which decision or conversation will give you a chance to try this? <hr><hr></div>
    <div style="margin-top:20pt"><b>Days 2 to 6 &nbsp; / &nbsp; Try it twice</b>
    What did you notice the first time? What shifted when you tried again under pressure?<hr><hr><hr></div>
    <div style="margin-top:20pt"><b>Day 7 &nbsp; / &nbsp; Look back</b>
    Revisit the question above. What will you carry into your next conversation?<hr><hr><hr></div>
    </main>''')
    return s

# Print to a temporary directory and validate the whole set before replacing guides.
with tempfile.TemporaryDirectory() as folder:
    tmp = Path(folder)
    for i,v in enumerate(views):
        (tmp/f'{i}.html').write_text(guide(v))
    subprocess.run(['node','--input-type=commonjs','-e',"""
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage();
    for(let i=0; i<Number(process.argv[2]); i++) {
      const path = process.argv[1]+'/'+i;
      await page.goto(pathToFileURL(path+'.html').href);
      await page.evaluate(()=>document.fonts.ready);
      for (const section of await page.locator('section').all()) {
        const space = () => section.evaluate(s=>s.querySelector('footer').getBoundingClientRect().top -
          s.querySelector('main').getBoundingClientRect().bottom);
        for(let size=11.25; await space()<14 && size>=10; size-=.25)
          await section.evaluate((s,n)=>s.style.fontSize=n+'pt',size);
        if(await space()<14) throw Error('Overflow in guide '+i);
      }
      await page.pdf({path:path+'.pdf',preferCSSPageSize:true,printBackground:true});
    }
  } finally { await browser.close(); }
})()
""", folder, str(len(views))],check=True,cwd=root)
    for i,v in enumerate(views):
        pages = PdfReader(tmp/f'{i}.pdf').pages
        assert len(pages)==3 and pages[1].get('/Annots')
        text = ''.join(''.join(p.extract_text().replace('ʼ','’') for p in pages).split())
        for copy in [v['stretch']['title'],v['stretch']['practice'],v['stretch']['prompt'],*v['focus']['title'].split(' · '),v['next'],v['limitation'],v['scoring'],v['rule'],v['sharesNote'],
                     *[body for _,body in v['sections']+practice[v['focus']['center']]]]:
            assert ''.join(copy.split()) in text, copy
    for i,v in enumerate(views):
        (root/v['guides'][0]['url'].split('?')[0].lstrip('/')).write_bytes((tmp/f'{i}.pdf').read_bytes())
        print(v['focus']['title'])

# Refresh the release identifier for cached PDFs, including links in results emails.
import hashlib
core = root/'js/hidden-ceiling-core.js'
digest = hashlib.sha256(b''.join(f.read_bytes() for f in sorted((root/'assets/downloads').glob('hidden_ceiling_*.pdf')))).hexdigest()[:12]
core.write_text(re.sub("const guideRevision = '[a-f0-9]+';", f"const guideRevision = '{digest}';", core.read_text()))
