const rsvp = document.querySelector('[data-rsvp]');
const attendance = rsvp.elements.attendance;
const party = rsvp.querySelector('[data-party]');
const partyType = rsvp.elements.partyType;
const guests = rsvp.querySelector('[data-guests]');
const guestCount = rsvp.elements.guestCount;
const guestNames = rsvp.querySelector('[data-guest-names]');
const result = rsvp.querySelector('[data-rsvp-result]');
const guestFields = [];

function updateGuestFields() {
  const count = guestCount.validity.valid ? guestCount.valueAsNumber : 0;
  while (guestFields.length < count) {
    const number = guestFields.length + 1;
    const field = document.createElement('div');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.id = `guest-name-${number}`;
    input.name = 'guestName'; input.type = 'text';
    input.maxLength = 100;
    input.required = true;
    label.htmlFor = input.id;
    label.textContent = `Full name of guest ${number}`;
    field.append(label, input);
    guestNames.append(field);
    guestFields.push({ field, input });
  }
  guestFields.forEach(({ field, input }, index) => {
    field.hidden = input.disabled = index >= count;
  });
}

function updateAttendance() {
  party.hidden = party.disabled = attendance.value !== 'yes';
  guests.hidden = guests.disabled = party.disabled || partyType.value !== 'with-guests';
  if (!guests.disabled) updateGuestFields();
}

rsvp.addEventListener('change', (event) => {
  if (event.target.name === 'attendance' || event.target.name === 'partyType') updateAttendance();
});
window.addEventListener('pageshow', updateAttendance);
guestCount.addEventListener('input', updateGuestFields);
rsvp.addEventListener('input', (event) => {
  result.textContent = '';
  if (event.target.type === 'text') {
    const input = event.target;
    input.setCustomValidity(input.value && !input.value.trim() ? 'Please enter a name.' : '');
  }
});
rsvp.addEventListener('submit', (event) => {
  event.preventDefault();
  const reply=new FormData(rsvp);
  const name=reply.get('name').trim();
  const partyNames=[name,...reply.getAll('guestName').map(n=>n.trim())];
  const count=partyNames.length;
  const greeting='Namaste! This is '+name+' replying to Pranjal & Urvashi’s wedding invitation for 10–11 February 2027 in Saharanpur.';
  const message=reply.get('attendance')==='no'
    ? 'I won’t be able to attend. Sending you both lots of love and good wishes!'
    : (count===1?'I’ll be there!':'We’ll be there!')+'\n'+count+(count===1?' guest':' guests')+' attending — '+partyNames.join(', ')+'.';
  const link=new URL(document.querySelector('.wa-fallback a').href);
  link.search='?text='+encodeURIComponent(greeting+'\n\n'+message);
  result.textContent='Tap Send in WhatsApp to finish. If it didn’t open, you can copy your reply below.';
  const draft=document.createElement('p');
  draft.textContent=greeting+' '+message;
  result.append(draft);
  window.open(link.href,'_blank','noopener,noreferrer');
});
updateAttendance();
rsvp.hidden=false;

(() => {
  const strip=document.querySelector('.countdown'), fields=strip.querySelectorAll('b');
  const midnight=Date.parse('2027-02-11T00:00:00+05:30');
  let timer;
  function tick(){
    clearTimeout(timer);
    if(document.hidden)return;
    const ms=midnight-Date.now(), sec=Math.max(0,Math.ceil(ms/1000));
    const today=ms<=0 && ms> -86400000;
    strip.hidden=ms<=-86400000;
    if(strip.hidden)return;
    strip.querySelector('.clock').hidden=today;
    if(today)strip.querySelector('h2').textContent='It’s our wedding day!';
    const vals=[Math.floor(sec/86400), Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
    fields.forEach((field,i)=>{
      const value=String(vals[i]).padStart(2,'0');
      if(field.textContent!==value)field.textContent=value;
    });
    timer=setTimeout(tick,today?86400000+ms+10:(ms%1000||1000)+5);
  }
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pageshow',tick);
  tick();
  const back=document.querySelector('.to-top');
  const observer=new IntersectionObserver(([entry])=>{back.hidden=entry.isIntersecting});
  observer.observe(document.querySelector('.hero'));
  back.onclick=()=>document.body.focus({preventScroll:true});
})();
