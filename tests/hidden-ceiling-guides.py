"""Run locally with Python, ReportLab, pypdf and Node. Uses macOS fonts."""
import subprocess, json
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
views = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {resultView} from './js/hidden-ceiling-presentation.js';
console.log(JSON.stringify([[5,3,1],[1,5,3],[3,1,5],[4,4,1],[4,1,4],[1,4,4],[3,3,3]].map(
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
for name in ['Georgia','Georgia Italic','Arial','Arial Bold']:
    fonts.registerFont(TTFont(name,'/System/Library/Fonts/Supplemental/'+name+'.ttf'))
teal,ink,muted,pale = '#07575B','#17383B','#426064','#EAF4F1'
def box(x,y,w,h,color):
    c.setFillColor(color); c.rect(x,y,w,h,stroke=0,fill=1)
def write(y,s,size=12,font='Arial',color=ink,x=52,width=508,lead=18):
    c.setFont(font,size); c.setFillColor(color)
    for line in simpleSplit(s,font,size,width):
        c.drawString(x,y,line); y-=lead
    return y
def label(y,s):
    write(y,s.upper(),10,'Arial Bold',teal)
def frame(n):
    box(0,784,612,8,teal)
    label(747,'Your Journey Coach     /     The Hidden Ceiling')
    write(747,f'0{n}   /   02',10,'Arial Bold',teal,510)
    box(52,51,508,1,'#B7CECB')
    write(30,'John Paine   ·   Executive Coach',10,'Arial',muted)
    write(30,'journeycoach.co',10,'Arial Bold',teal,479)
    c.linkURL('https://www.journeycoach.co/',(477,25,560,43))
for v in views:
    title=v['focus']['title']
    focus,sub=title.split(' · ')
    path=root/v['guides'][0]['url'].lstrip('/')
    c=Canvas(str(path),pagesize=(612,792),invariant=1)
    c.setTitle('The Hidden Ceiling | '+title); c.setAuthor('John Paine | Your Journey Coach')
    frame(1)
    write(684,focus,36,'Georgia',teal)
    write(651,sub,20,'Georgia Italic')
    write(613,v['limitation'],11,'Arial',muted,lead=16)
    for y,(heading,body) in zip([546,430,314],v['sections']):
        write(y,heading,18,'Georgia',teal)
        assert write(y-25,body,12.5,lead=18)>=y-101
    box(52,83,508,122,pale); box(52,83,4,122,teal)
    heading,body=v['sections'][3]
    write(177,heading.upper(),10,'Arial Bold',teal,72)
    assert write(149,body,15,'Georgia Italic',ink,72,463,21)>=85
    c.showPage(); frame(2)
    label(699,focus+'   /   Leadership practice')
    write(658,'Three shifts to try',29,'Georgia',teal)
    write(626,'Choose one to try this week. Use a real decision or conversation as your starting point.')
    for i,(heading,body) in enumerate(practice[v['focus']['center']]):
        y=577-108*i
        write(y,'0'+str(i+1),15,'Arial Bold',teal)
        write(y,heading,17,'Georgia',ink,92,468)
        assert write(y-24,body,12,'Arial',ink,92,468,17)>=y-94
    box(52,170,508,104,pale)
    write(248,'After the conversation',16,'Georgia',teal,70)
    write(225,v['next'],11.5,'Arial',ink,70,470,16)
    write(141,'Explore your next step',17,'Georgia',teal)
    write(120,'A 20-minute alignment call is an opportunity to consider what these responses may mean in your leadership context.',11,'Arial',ink,52,300,15)
    box(365,86,195,40,teal)
    write(102,'Schedule an Alignment Call',12,'Arial Bold','#ffffff',383,170)
    c.linkURL('https://calendly.com/johnpaine/alignment-call',(365,86,560,126))
    c.save()
    pages=PdfReader(path).pages
    text=' '.join(' '.join(p.extract_text() for p in pages).split())
    assert len(pages)==2 and all(s in text for s in [focus,sub,v['limitation'],v['next'],*[b for h,b in v['sections']]])
    print(title)
