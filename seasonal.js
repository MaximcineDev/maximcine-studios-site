/* ============================================================
   Maximcine Studios — seasonal system
   Auto-detects the season and sets <html data-season>.
   Modes: winter (snow), spring (blossoms), summer (fireflies),
   autumn (leaves), newyear (fireworks, Dec 31 - Jan 2).
   In December the badge counts down to New Year.
   Test any look with ?season=spring|summer|autumn|winter|newyear
   Respects prefers-reduced-motion; rAF pauses in hidden tabs.
   ============================================================ */
(function(){
  var VALID = ['winter','spring','summer','autumn','newyear'];
  var GLYPH = { winter:'\u2744', spring:'\u273F', summer:'\u2600', autumn:'\uD83C\uDF42', newyear:'\uD83C\uDF86' };
  var LABEL = { winter:'Winter', spring:'Spring', summer:'Summer', autumn:'Autumn', newyear:'Happy New Year' };

  var now = new Date();
  var month = now.getMonth();              /* 0 = Jan ... 11 = Dec */
  var jan1 = new Date(now.getFullYear(), 0, 1);
  var jan3 = new Date(now.getFullYear(), 0, 3);
  var nextNewYear = new Date(now.getFullYear() + 1, 0, 1);

  var season;
  var countdownDays = null;
  var forced = null;
  try{ forced = new URLSearchParams(location.search).get('season'); }catch(e){}

  if(forced && VALID.indexOf(forced) !== -1){
    season = forced;
  } else if(now >= jan1 && now < jan3){
    season = 'newyear';
  } else {
    season = (month === 11 || month <= 1) ? 'winter'
           : (month <= 4) ? 'spring'
           : (month <= 7) ? 'summer' : 'autumn';
    if(month === 11){ /* December: count down to the next local New Year */
      countdownDays = Math.ceil((nextNewYear - now) / 86400000);
    }
  }

  document.documentElement.setAttribute('data-season', season);

  var badgeText = LABEL[season];
  if(season === 'winter' && countdownDays !== null){
    badgeText = 'New Year in ' + countdownDays + 'd';
  }

  /* --- badge in header nav --- */
  var nav = document.querySelector('header .nav');
  if(nav && !nav.querySelector('.season-badge')){
    var badge = document.createElement('span');
    badge.className = 'season-badge';
    badge.innerHTML = '<span class="flake" aria-hidden="true">' + GLYPH[season] + '</span> <span class="season-label"></span>';
    var list = nav.querySelector('nav');
    if(list && list.parentNode === nav){ nav.insertBefore(badge, list); }
    else{ nav.appendChild(badge); }
  }
  var lbl = document.querySelector('.season-badge .season-label');
  if(lbl){ lbl.textContent = badgeText; }

  /* Live local-time countdown: days, hours, minutes and seconds. */
  if(season === 'winter' && month === 11 && lbl){
    var countdownTarget = nextNewYear.getTime();
    function updateNewYearCountdown(){
      var remaining = Math.max(0, countdownTarget - Date.now());
      var days = Math.floor(remaining / 86400000);
      var hours = Math.floor((remaining % 86400000) / 3600000);
      var minutes = Math.floor((remaining % 3600000) / 60000);
      var seconds = Math.floor((remaining % 60000) / 1000);
      lbl.textContent = 'New Year in ' + days + 'd ' +
        String(hours).padStart(2, '0') + 'h ' +
        String(minutes).padStart(2, '0') + 'm ' +
        String(seconds).padStart(2, '0') + 's';
      if(remaining === 0){ lbl.textContent = 'Happy New Year!'; }
    }
    updateNewYearCountdown();
    window.setInterval(updateNewYearCountdown, 1000);
  }

  /* --- particles --- */
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ return; }

  var canvas = document.createElement('canvas');
  canvas.id = 'season-fx';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var w, h;
  function resize(){ w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize);
  resize();

  function R(a, b){ return a + Math.random() * (b - a); }
  var TAU = Math.PI * 2;
  var parts = [];
  var rockets = [];
  var t = 0;

  /* ---- spawners (one particle shape per season) ---- */
  function spawnFlake(init){
    return { x: R(0, w), y: init ? R(0, h) : R(-8, 0), r: R(0.6, 2.8),
      speed: R(0.35, 1.2), sway: R(0, TAU), swayAmp: R(0.3, 1.0), alpha: R(0.35, 0.85) };
  }
  function spawnPetal(init){
    return { x: R(0, w), y: init ? R(0, h) : R(-10, 0), r: R(2.2, 4.6),
      speed: R(0.5, 1.2), rot: R(0, TAU), rotSpd: R(-0.045, 0.045),
      sway: R(0, TAU), swayAmp: R(0.8, 2.0), alpha: R(0.45, 0.8),
      hue: Math.random() < 0.6 ? '#f7a8c4' : '#fbd0e0' };
  }
  function spawnLeaf(init){
    var cols = ['#d98a3d', '#b56a2e', '#e0b040', '#c4552e'];
    return { x: R(0, w), y: init ? R(0, h) : R(-12, 0), r: R(3, 5.5),
      speed: R(0.6, 1.4), rot: R(0, TAU), rotSpd: R(-0.07, 0.07),
      sway: R(0, TAU), swayAmp: R(1.2, 2.6), alpha: R(0.5, 0.85),
      color: cols[Math.floor(Math.random() * cols.length)] };
  }
  function spawnFly(init){
    return { x: R(0, w), y: init ? R(0, h) : R(h * 0.4, h),
      r: R(1.0, 2.4), phase: R(0, TAU), drift: R(-0.2, 0.2), rise: R(0.1, 0.35), alpha: R(0.3, 0.7) };
  }
  function spawnConfetti(init){
    var cols = ['#f0b429', '#ff5d6c', '#7fd8ff', '#8f7bff'];
    return { x: R(0, w), y: init ? R(0, h) : R(-12, 0),
      cw: R(3, 5.5), ch: R(4.5, 8), rot: R(0, TAU), rotSpd: R(-0.1, 0.1),
      vy: R(1.0, 2.2), vx: R(-0.4, 0.4), sway: R(0, TAU),
      color: cols[Math.floor(Math.random() * cols.length)], alpha: R(0.6, 0.95) };
  }
  function spawnBurst(x, y){
    var cols = ['#ffd166', '#ff5d6c', '#7fd8ff', '#b28dff', '#9dff9d'];
    for(var i = 0; i < 42; i++){
      var a = R(0, TAU), sp = R(1.2, 4.6);
      parts.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: R(1, 2.2), life: 1, decay: R(0.008, 0.02),
        color: cols[Math.floor(Math.random() * cols.length)] });
    }
  }

  var count = Math.min(140, Math.floor(window.innerWidth / 10));
  if(season === 'winter'){ for(var i = 0; i < count; i++) parts.push(spawnFlake(true)); }
  if(season === 'spring'){ for(var j = 0; j < Math.floor(count * 0.5); j++) parts.push(spawnPetal(true)); }
  if(season === 'summer'){ for(var k = 0; k < 40; k++) parts.push(spawnFly(true)); }
  if(season === 'autumn'){ for(var m = 0; m < Math.floor(count * 0.45); m++) parts.push(spawnLeaf(true)); }
  if(season === 'newyear'){
    for(var n = 0; n < 50; n++) parts.push(spawnConfetti(true));
    spawnBurst(w * 0.3, h * 0.3);
    spawnBurst(w * 0.7, h * 0.25);
  }

  /* ---- frame ---- */
  function draw(){
    ctx.clearRect(0, 0, w, h);
    t += 0.008;

    if(season === 'newyear'){
      /* launch a rocket every ~1.2-2.8s */
      if(Math.random() < 0.012 && rockets.length < 4){
        rockets.push({ x: R(w * 0.15, w * 0.85), y: h + 6, vy: R(-8.5, -6.2), vx: R(-0.6, 0.6) });
      }
      for(var ri = rockets.length - 1; ri >= 0; ri--){
        var rk = rockets[ri];
        rk.y += rk.vy; rk.x += rk.vx; rk.vy += 0.045;
        ctx.beginPath();
        ctx.arc(rk.x, rk.y, 2, 0, TAU);
        ctx.fillStyle = 'rgba(255,220,150,0.9)';
        ctx.fill();
        if(rk.vy > -1.2){ spawnBurst(rk.x, rk.y); rockets.splice(ri, 1); }
      }
    }

    for(var i = parts.length - 1; i >= 0; i--){
      var p = parts[i];

      if(season === 'winter'){
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = 'rgba(230,242,255,' + p.alpha + ')';
        ctx.fill();
        p.y += p.speed;
        p.x += Math.sin(t + p.sway) * p.swayAmp * 0.4;
        if(p.y > h + 4){ parts[i] = spawnFlake(false); }
      }

      else if(season === 'spring'){
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.55);
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, TAU);
        ctx.fillStyle = p.hue;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.restore();
        p.y += p.speed;
        p.rot += p.rotSpd;
        p.x += Math.sin(t + p.sway) * p.swayAmp * 0.5;
        if(p.y > h + 8){ parts[i] = spawnPetal(false); }
      }

      else if(season === 'autumn'){
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, TAU);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.restore();
        p.y += p.speed;
        p.x += Math.sin(t * 1.4 + p.sway) * p.swayAmp * 0.6;
        p.rot += p.rotSpd;
        if(p.y > h + 10){ parts[i] = spawnLeaf(false); }
      }

      else if(season === 'summer'){
        var glow = p.alpha * (0.55 + 0.45 * Math.sin(t * 3 + p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.6, 0, TAU);
        ctx.fillStyle = 'rgba(255,215,106,' + (glow * 0.25) + ')';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = 'rgba(255,225,140,' + glow + ')';
        ctx.fill();
        p.x += Math.sin(t + p.phase) * 0.3 + p.drift;
        p.y -= p.rise;
        if(p.y < -8){ parts[i] = spawnFly(false); parts[i].y = h + 6; }
      }

      else if(season === 'newyear'){
        if(p.kind === 'spark'){
          p.x += p.vx; p.y += p.vy;
          p.vy += 0.035; p.vx *= 0.985;
          p.life -= p.decay;
          if(p.life <= 0){ parts.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, TAU);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.cw / 2, -p.ch / 2, p.cw, p.ch);
          ctx.restore();
          p.y += p.vy;
          p.x += Math.sin(t * 1.6 + p.sway) * 0.6 + p.vx;
          p.rot += p.rotSpd;
          if(p.y > h + 10){ parts[i] = spawnConfetti(false); }
        }
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
