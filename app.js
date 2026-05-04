const scenarios = {
  hospital: {
    type: 'Hospital referral', caller: 'St. Mary’s Hospital Case Manager', phone: '(555) 014-3301', intent: 'New skilled referral', priority: 'High',
    transcript: [
      ['ai','Thank you for calling Sunny Grove Skilled Nursing. I can help with admissions, referrals, family inquiries, or urgent transfers. How can I help today?'],
      ['caller','Hi, this is Angela from St. Mary’s. I have a Medicare patient who needs short-term rehab after hip surgery.'],
      ['ai','I can collect that referral now. What is the patient name, payer, target admit date, and skilled need?'],
      ['caller','Maria Santos, traditional Medicare, target admit tomorrow, PT/OT rehab and medication management.'],
      ['ai','Thank you. I’ll send this to admissions for review and flag it as a high-priority Medicare rehab referral. What callback number should we use?'],
      ['caller','Use 555-014-3301.'],
      ['ai','Got it. Admissions will review and follow up shortly.']
    ],
    intake: { 'Caller Type':'Hospital referral', 'Source':'St. Mary’s Hospital', 'Patient/Lead':'Maria Santos', 'Payer':'Traditional Medicare', 'Need':'Short-term rehab after hip surgery; PT/OT; med management', 'Timeline':'Target admit tomorrow', 'Callback':'(555) 014-3301', 'Recommended Action':'Add to referral queue and notify admissions' }
  },
  family: {
    type: 'Family inquiry', caller: 'Emily Parker, daughter', phone: '(555) 019-2288', intent: 'Long-term care inquiry', priority: 'Medium',
    transcript: [
      ['ai','Thank you for calling Sunny Grove Skilled Nursing. Are you calling about admissions, a current resident, or something else?'],
      ['caller','I’m looking for a place for my mom. She may need long-term care after a fall.'],
      ['ai','I’m sorry your family is dealing with that. I can collect a few details and have admissions follow up. What kind of help does your mom need?'],
      ['caller','She needs bathing help, meals, medication reminders, and maybe a secure environment.'],
      ['ai','Thank you. Is this private pay, Medi-Cal, Medicare after hospitalization, or are you unsure?'],
      ['caller','We’re unsure. We want to tour this week.'],
      ['ai','I’ll create a family inquiry and request admissions to call you about payer options and tour times.']
    ],
    intake: { 'Caller Type':'Family inquiry', 'Source':'Inbound phone call', 'Patient/Lead':'Mother of Emily Parker', 'Payer':'Unsure', 'Need':'Long-term care; bathing; meals; medication reminders; possible secure environment', 'Timeline':'Tour this week', 'Callback':'(555) 019-2288', 'Recommended Action':'Create family lead and schedule tour/assessment call' }
  },
  urgent: {
    type: 'Urgent resident issue', caller: 'Current resident family member', phone: '(555) 016-7781', intent: 'Needs nurse/admin now', priority: 'Urgent',
    transcript: [
      ['ai','Thank you for calling Sunny Grove Skilled Nursing. If this is a medical emergency, please call 911. How can I route your call?'],
      ['caller','I need to talk to the nurse. My dad says nobody came after he pressed the call light.'],
      ['ai','I understand. I’m going to prioritize this and transfer you to the nurse station. If no one answers, I’ll alert the charge nurse and administrator.'],
      ['staff','Transfer initiated: Nurse station / charge nurse escalation.']
    ],
    intake: { 'Caller Type':'Current resident/family issue', 'Source':'Inbound phone call', 'Patient/Lead':'Current resident father', 'Payer':'N/A', 'Need':'Concern about call light response', 'Timeline':'Immediate', 'Callback':'(555) 016-7781', 'Recommended Action':'Transfer to nurse station; escalate if unanswered' }
  }
};
let active = null, calls = 0, referrals = 0, families = 0, urgents = 0;
const queue = [];
const $ = s => document.querySelector(s);

function updateMetrics(){ $('#callCount').textContent=calls; $('#referralCount').textContent=referrals; $('#familyCount').textContent=families; $('#urgentCount').textContent=urgents; }
function voiceSupported(){ return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window; }
function setVoiceStatus(text){ const el=$('#voiceStatus'); if(el) el.textContent=text; }
function stopVoice(){ if(voiceSupported()) window.speechSynthesis.cancel(); setVoiceStatus('Voice stopped'); document.querySelectorAll('.msg.ai').forEach(el=>el.classList.remove('speaking')); }
function pickVoice(){
  const voices = window.speechSynthesis.getVoices();
  return voices.find(v => /female|samantha|victoria|zira|aria|jenny/i.test(v.name)) || voices.find(v => v.lang && v.lang.startsWith('en')) || voices[0];
}
function speakAiTranscript(){
  if(!active) return;
  if(!voiceSupported()){ setVoiceStatus('Voice not supported in this browser'); return; }
  stopVoice();
  const aiLines = active.transcript.filter(([who]) => who === 'ai').map(([,text]) => text);
  if(!aiLines.length) return;
  setVoiceStatus('AI voice speaking...');
  const text = aiLines.join(' ');
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if(voice) utterance.voice = voice;
  utterance.rate = 0.95;
  utterance.pitch = 1.02;
  utterance.onstart = () => document.querySelectorAll('.msg.ai').forEach(el=>el.classList.add('speaking'));
  utterance.onend = () => { setVoiceStatus('AI voice finished'); document.querySelectorAll('.msg.ai').forEach(el=>el.classList.remove('speaking')); };
  utterance.onerror = () => { setVoiceStatus('Voice playback blocked — click Replay AI voice'); document.querySelectorAll('.msg.ai').forEach(el=>el.classList.remove('speaking')); };
  window.speechSynthesis.speak(utterance);
}

function setScenario(key){ stopVoice(); active = scenarios[key]; $('#callStatus').textContent='Ringing'; $('#callerCard').innerHTML=`<h2>${active.caller}</h2><p>${active.phone}</p><span class="tag">${active.intent}</span><span class="tag">${active.priority}</span>`; $('#intentBadge').textContent='Ringing'; $('#intentBadge').className='badge'; $('#transcript').innerHTML=''; renderIntake(false); }
function answer(){ if(!active) return; calls++; if(active.type.includes('Hospital')) referrals++; if(active.type.includes('Family')) families++; if(active.priority==='Urgent') urgents++; $('#callStatus').textContent='Answered by AI'; $('#intentBadge').textContent=active.type; $('#intentBadge').className='badge '+(active.priority==='Urgent'?'hot':'good'); $('#transcript').innerHTML=active.transcript.map(([who,text])=>`<div class="msg ${who}"><b>${who==='ai'?'AI Agent':who==='staff'?'System/Staff':'Caller'}:</b> ${text}</div>`).join(''); renderIntake(true); updateMetrics(); speakAiTranscript(); }
function renderIntake(show){ if(!show || !active){ $('#intakeCard').className='intake-card empty'; $('#intakeCard').textContent='No intake captured yet.'; return; } $('#intakeCard').className='intake-card'; $('#intakeCard').innerHTML=Object.entries(active.intake).map(([k,v])=>`<div class="field"><b>${k}</b><span>${v}</span></div>`).join(''); }
function renderQueue(){ $('#queueList').innerHTML = queue.map(item=>`<article class="queue-item"><h3>${item['Patient/Lead']}</h3><p>${item.Need}</p><span class="tag">${item['Caller Type']}</span><span class="tag">${item.Payer}</span><span class="tag">${item.Timeline}</span></article>`).join('') || '<p class="intake-card empty">No AI-created items yet.</p>'; }
$('#startHospital').onclick=()=>setScenario('hospital'); $('#startFamily').onclick=()=>setScenario('family'); $('#startUrgent').onclick=()=>setScenario('urgent'); $('#answerCall').onclick=answer; $('#playVoice').onclick=speakAiTranscript; $('#stopVoice').onclick=stopVoice; $('#transferCall').onclick=()=>{ if(active){ stopVoice(); $('#callStatus').textContent='Transferred'; $('#transcript').innerHTML += `<div class="msg staff"><b>System/Staff:</b> Call transferred/escalated to the appropriate staff member.</div>`; }}; $('#endCall').onclick=()=>{ stopVoice(); $('#callStatus').textContent='Ended'; };
$('#addToQueue').onclick=()=>{ if(active){ queue.unshift(active.intake); renderQueue(); $('#callStatus').textContent='Added to queue'; }};
renderQueue(); updateMetrics();

if (voiceSupported()) window.speechSynthesis.onvoiceschanged = () => setVoiceStatus('Voice ready');
