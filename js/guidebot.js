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
    document.head.appendChild(st);
  }
  function mount(card){
    if (!card || card.querySelector('.gd-bot')) return;
    css();
    var bot = document.createElement('div'); bot.className = 'gd-bot'; bot.setAttribute('aria-hidden', 'true'); bot.innerHTML = SVG;
    var h4 = card.querySelector('h4');
    card.insertBefore(bot, h4 || card.firstChild);
    if (h4 && window.MutationObserver) new MutationObserver(function(){ bot.classList.remove('cheer'); void bot.offsetWidth; bot.classList.add('cheer'); }).observe(h4, { childList: true, characterData: true, subtree: true });
  }
  window.__guideBot = { mount: mount };
})();
