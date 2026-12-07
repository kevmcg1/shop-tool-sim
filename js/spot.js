/* No two measurements of a real part come out the same: each auto measure lands on a slightly different spot, with a slightly different feel.
   __spot(key, res) gives this go's size offset in inches: tenths mostly, now and then about a thou; on a tool that only reads .001, a thou either way
   or none. It is never the same as the one before. Masters (setting ring, gage blocks, gauge pins, reference sphere, specimen) are never offset. */
(function(){
  const last = {};
  window.__spot = function(key, res){
    res = res || .0001; const prev = last[key] || 0; let d = prev;
    for (let i = 0; i < 60 && Math.abs(d - prev) < res * .5; i++){
      if (res >= .0009) d = (Math.floor(Math.random() * 3) - 1) * .001;
      else { const tenths = Math.random() < .12 ? 8 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 5); d = (Math.random() < .5 ? -1 : 1) * tenths * .0001; }
    }
    last[key] = d; return d;
  };
})();
