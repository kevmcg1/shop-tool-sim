// The little robot on the "How do I use it?" walkthrough card (one shared file for every tool).
// It is a small icon: it waves one arm, swings the other, blinks, and throws both arms up each time the step changes.
// window.__guideBot.mount(card) puts it in a walkthrough card, in front of the step title.
(function(){
  'use strict';
  var SVG = '<svg viewBox="0 0 48 56" aria-hidden="true" focusable="false">' +
    '<g class="gd-bot-all">' +
    '<line class="gd-bot-ant" x1="24" y1="9" x2="24" y2="3"/><circle class="gd-bot-tip" cx="24" cy="3" r="2.4"/>' +
    '<g class="gd-bot-armL"><line x1="14" y1="35" x2="5" y2="45"/><circle cx="4.2" cy="46" r="2.8"/></g>' +
    '<g class="gd-bot-armR"><line x1="34" y1="35" x2="43" y2="45"/><circle cx="43.8" cy="46" r="2.8"/></g>' +
    '<rect class="gd-bot-body" x="14" y="31" width="20" height="19" rx="5"/><circle class="gd-bot-lamp" cx="24" cy="40" r="2.6"/>' +
    '<rect class="gd-bot-head" x="10" y="9" width="28" height="20" rx="7"/>' +
    '<g class="gd-bot-eyes"><circle cx="19" cy="18.5" r="3"/><circle cx="29" cy="18.5" r="3"/></g>' +
    '<rect class="gd-bot-mouth" x="19" y="24" width="10" height="2" rx="1"/>' +
    '</g></svg>';
  var cssDone = false;
  function css(){
    if (cssDone) return; cssDone = true;
    var st = document.createElement('style');
    st.textContent =
      '.gd-bot{float:left;width:34px;height:40px;margin:0 8px 2px 0;pointer-events:none}' +
      '.gd-head .gd-bot{float:none;flex:none;width:30px;height:34px;margin:-4px 0 -4px -2px}' +
      '.gd-bot svg{width:100%;height:100%;overflow:visible;display:block}' +
      '.gd-bot-all{animation:gd-bob 2.4s ease-in-out infinite;transform-origin:24px 50px}' +
      '.gd-bot-head,.gd-bot-body{fill:var(--panel2,#1d2330);stroke:var(--accent,#7aa7ff);stroke-width:1.8}' +
      '.gd-bot-ant{stroke:var(--accent,#7aa7ff);stroke-width:1.8;stroke-linecap:round}' +
      '.gd-bot-tip,.gd-bot-lamp{fill:var(--accent,#7aa7ff)}' +
      '.gd-bot-lamp{animation:gd-lamp 1.6s ease-in-out infinite}' +
      '.gd-bot-eyes circle{fill:var(--accent,#7aa7ff);transform-box:fill-box;transform-origin:center;animation:gd-blink 4.2s infinite}' +
      '.gd-bot-mouth{fill:var(--accent,#7aa7ff);opacity:.8}' +
      '.gd-bot-armL line,.gd-bot-armR line{stroke:var(--accent,#7aa7ff);stroke-width:3.6;stroke-linecap:round}' +
      '.gd-bot-armL circle,.gd-bot-armR circle{fill:var(--panel2,#1d2330);stroke:var(--accent,#7aa7ff);stroke-width:1.8}' +
      '.gd-bot-armL{transform-origin:14px 35px;animation:gd-wave 3.2s ease-in-out infinite}' +
      '.gd-bot-armR{transform-origin:34px 35px;animation:gd-swing 2.6s ease-in-out infinite}' +
      '.gd-bot.cheer .gd-bot-armL{animation:gd-cheerL .9s ease-out 1,gd-wave 3.2s ease-in-out .9s infinite}' +
      '.gd-bot.cheer .gd-bot-armR{animation:gd-cheerR .9s ease-out 1,gd-swing 2.6s ease-in-out .9s infinite}' +
      '.gd-bot.cheer .gd-bot-all{animation:gd-hop .9s ease-out 1,gd-bob 2.4s ease-in-out .9s infinite}' +
      '@keyframes gd-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}' +
      '@keyframes gd-lamp{0%,100%{opacity:.35}50%{opacity:1}}' +
      '@keyframes gd-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}' +
      '@keyframes gd-wave{0%,12%{transform:rotate(0deg)}22%{transform:rotate(112deg)}30%{transform:rotate(80deg)}38%{transform:rotate(116deg)}46%{transform:rotate(78deg)}54%{transform:rotate(114deg)}66%,100%{transform:rotate(0deg)}}' +
      '@keyframes gd-swing{0%,100%{transform:rotate(-8deg)}30%{transform:rotate(-62deg)}55%{transform:rotate(-24deg)}80%{transform:rotate(-70deg)}}' +
      '@keyframes gd-cheerL{0%{transform:rotate(0deg)}35%{transform:rotate(150deg)}55%{transform:rotate(128deg)}75%{transform:rotate(150deg)}100%{transform:rotate(0deg)}}' +
      '@keyframes gd-cheerR{0%{transform:rotate(0deg)}35%{transform:rotate(-150deg)}55%{transform:rotate(-128deg)}75%{transform:rotate(-150deg)}100%{transform:rotate(-8deg)}}' +
      '@keyframes gd-hop{0%{transform:translateY(0)}30%{transform:translateY(-6px)}60%{transform:translateY(0)}78%{transform:translateY(-2px)}100%{transform:translateY(0)}}' +
      '@media (prefers-reduced-motion:reduce){.gd-bot-all,.gd-bot-armL,.gd-bot-armR,.gd-bot-lamp,.gd-bot-eyes circle,.gd-bot.cheer .gd-bot-armL,.gd-bot.cheer .gd-bot-armR,.gd-bot.cheer .gd-bot-all{animation:none!important}.gd-bot-armL{transform:rotate(100deg)}.gd-bot-armR{transform:rotate(-20deg)}}';
    st.textContent += '.gd-more{display:inline-flex;align-items:center;gap:6px;margin:8px 0 0;padding:3px 11px 3px 12px;border-radius:999px;border:1px solid color-mix(in srgb,var(--accent,#7aa7ff) 55%,transparent);background:transparent;color:var(--accent,#7aa7ff);font:600 12px/18px inherit;cursor:pointer}.gd-more:hover{background:color-mix(in srgb,var(--accent,#7aa7ff) 14%,transparent)}.gd-more[hidden]{display:none}.gd-more i{width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg) translateY(-2px);transition:transform .18s}.gd-more.open i{transform:rotate(-135deg) translateY(-1px)}';
    document.head.appendChild(st);
  }
  // ---- "Explain this more": a card shows a short version of its text; the button opens the full one.
  // short = the first line (plus the second when the first is only a few words), and any live "here that's 0.123" lines,
  // which the walkthrough marks with a zero-width \u200c at the start. Everything else waits behind the button.
  var ZW = String.fromCharCode(0x200c);
  function plain(l){ return String(l).replace(/<[^>]+>/g, '').trim(); }
  var ACT = /(^|[.!?:]\s+)(Switch|Press|Pick|Try|Lower|Raise|Slide|Turn|Drag|Move|Click|Use|Put|Set|Open|Close|Tap|Bring|Choose|Line|Roll|Focus|Spin|Tilt|Run|Zero|Place|Lay|Measure|Rotate|Hold|Touch|Refocus)\b/;
  function pick(full, over, acting){
    var L = String(full).split(String.fromCharCode(10)), keep = {}, i;
    if (over != null && over !== ''){ keep.over = String(over); }
    else { keep[0] = 1; var l0 = plain(L[0] || ''); if (L.length > 1 && L[1].charAt(0) !== ZW && (l0.length < 40 || /[:;,]$/.test(l0))) keep[1] = 1; }
    if (acting && keep.over == null){
      var has = false; for (i = 0; i < L.length; i++) if (keep[i] && ACT.test(plain(L[i]))) has = true;
      if (!has) for (i = 0; i < L.length; i++) if (!keep[i] && L[i].charAt(0) !== ZW && ACT.test(plain(L[i]))){ keep[i] = 1; break; }
    }
    var more = false, out = [];
    if (keep.over != null) out.push(keep.over);
    for (i = 0; i < L.length; i++){
      var status = L[i].charAt(0) === ZW;
      if (keep[i] || status) out.push(L[i]);
      else if (plain(L[i])) more = true;
    }
    if (keep.over != null && L.length) more = true;
    return { short: out.join(String.fromCharCode(10)), more: more };
  }
  function state(card){ return card._gdFold || (card._gdFold = { open: false, key: null }); }
  function label(card){
    var b = card.querySelector('.gd-more'); if (!b) return;
    var open = state(card).open;
    b.querySelector('span').textContent = open ? 'Show less' : 'Explain this more';
    b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.classList.toggle('open', open);
  }
  // the text a card should show right now; it starts every step collapsed
  function text(card, full, over, key, acting){
    var st = state(card);
    if (key !== st.key){ st.key = key; st.open = false; }
    var bot = card.querySelector('.gd-bot'), head = card.querySelector('.gd-head');   // the robot rides in the badge row, so it never pushes the title or text around
    if (bot && head && bot.parentNode !== head) head.insertBefore(bot, head.firstChild);
    var p = pick(full, over, acting), b = card.querySelector('.gd-more');
    if (b){ b.hidden = !p.more; label(card); }
    return (st.open || !p.more ? String(full) : p.short).split(ZW).join('');
  }
  // the card eases to its new size and the text fades in, instead of jumping (Explain this more / Show less)
  function boxH(card){ var cs = getComputedStyle(card), h = card.getBoundingClientRect().height; return cs.boxSizing === 'border-box' ? h : h - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth); }
  function grow(card, h0){
    if (!card.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var h1 = boxH(card); if (Math.abs(h1 - h0) < 2) return;
    if (card._gdAnim) card._gdAnim.cancel();
    var keep = card.style.overflow; card.style.overflow = 'hidden';
    var a = card._gdAnim = card.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 340, easing: 'cubic-bezier(.22,.8,.24,1)' });
    var done = function(){ if (card._gdAnim === a){ card._gdAnim = null; card.style.overflow = keep; } };
    a.onfinish = done; a.oncancel = done;
    var p = card.querySelector('p'); if (p && p.animate) p.animate([{ opacity: .2, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
  }
  function isOpen(card){ return !!(card._gdFold && card._gdFold.open); }
  function addMore(card){
    if (card.querySelector('.gd-more')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gd-more'; b.hidden = true; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span>Explain this more</span><i aria-hidden="true"></i>';
    b.addEventListener('click', function(e){ e.stopPropagation(); var st = state(card), h0 = boxH(card); st.open = !st.open; label(card); if (card._gdForce) card._gdForce(); grow(card, h0); });
    var p = card.querySelector('p'); if (p && p.parentNode) p.parentNode.insertBefore(b, p.nextSibling); else card.appendChild(b);
  }
  function mount(card){
    if (!card || card.querySelector('.gd-bot')) return;
    css();
    var bot = document.createElement('div'); bot.className = 'gd-bot'; bot.setAttribute('aria-hidden', 'true'); bot.innerHTML = SVG;
    var h4 = card.querySelector('h4');
    card.insertBefore(bot, h4 || card.firstChild);
    addMore(card);
    if (h4 && window.MutationObserver) new MutationObserver(function(){ bot.classList.remove('cheer'); void bot.offsetWidth; bot.classList.add('cheer'); }).observe(h4, { childList: true, characterData: true, subtree: true });
  }
  window.__guideBot = { mount: mount, text: text, isOpen: isOpen };
})();
