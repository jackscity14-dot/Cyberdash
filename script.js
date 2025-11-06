// Top-Down Shooter — simple starter
(() => {
  // Canvas setup (internal fixed size, scaled by CSS)
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const canvasW = 960;
  const canvasH = 600;
  canvas.width = canvasW;
  canvas.height = canvasH;

  // UI
  const scoreEl = document.getElementById('score');
  const healthEl = document.getElementById('health');
  const highscoreEl = document.getElementById('highscore');
  const overlay = document.getElementById('overlay');
  const goScore = document.getElementById('goScore');
  const restartBtn = document.getElementById('restartBtn');

  // Game state
  let lastTime = 0;
  let spawnTimer = 0;
  let spawnInterval = 1200; // ms
  let bullets = [];
  let enemies = [];
  let particles = [];
  let score = 0;
  let running = true;
  let highscore = parseInt(localStorage.getItem('tds_highscore') || "0", 10);

  highscoreEl.textContent = `High: ${highscore}`;

  // Player
  const player = {
    x: canvasW / 2,
    y: canvasH / 2,
    r: 16,
    speed: 220, // px/s
    angle: 0,
    health: 100,
    shotCooldown: 0,
    shootRate: 150, // ms between shots
  };

  // Input
  const keys = {};
  let mouse = { x: canvasW/2, y: canvasH/2, down:false };

  window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
  });
  canvas.addEventListener('mousedown', e => { mouse.down = true; });
  window.addEventListener('mouseup', e => { mouse.down = false; });
  // touch support (simple)
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (t.clientX - rect.left) * scaleX;
    mouse.y = (t.clientY - rect.top) * scaleY;
    mouse.down = true;
  }, { passive:false });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (t.clientX - rect.left) * scaleX;
    mouse.y = (t.clientY - rect.top) * scaleY;
  }, { passive:false });
  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    mouse.down = false;
  });

  // Utilities
  function rand(min,max){ return Math.random()*(max-min)+min; }
  function dist(a,b,c,d){ const dx=a-c, dy=b-d; return Math.hypot(dx,dy); }

  // Bullets
  function spawnBullet(x,y,angle){
    bullets.push({
      x, y, vx: Math.cos(angle)*800, vy: Math.sin(angle)*800,
      r: 4, life: 1200, born: performance.now()
    });
  }

  // Enemies
  function spawnEnemy(){
    const edge = Math.floor(rand(0,4));
    let x,y;
    const pad = 30;
    if(edge===0){ x = -pad; y = rand(0, canvasH); }         // left
    else if(edge===1){ x = canvasW + pad; y = rand(0, canvasH); } // right
    else if(edge===2){ x = rand(0, canvasW); y = -pad; }    // top
    else { x = rand(0, canvasW); y = canvasH + pad; }       // bottom

    const size = Math.round(rand(12, 28));
    enemies.push({
      x, y, r: size, speed: rand(45, 90), hp: Math.max(1, Math.floor(size/8)), color:`hsl(${rand(0,360)} 70% 55%)`
    });
  }

  // Particles (for muzzle & hits)
  function spawnParticles(x,y, count, speed){
    for(let i=0;i<count;i++){
      const a = rand(0, Math.PI*2);
      const s = rand(20, speed);
      particles.push({
        x, y,
        vx: Math.cos(a)*s,
        vy: Math.sin(a)*s,
        life: rand(300, 700),
        born: performance.now(),
        r: rand(1,3)
      });
    }
  }

  // Collisions
  function circleHit(a,b){ return dist(a.x,a.y,b.x,b.y) <= (a.r + b.r); }

  // Game over
  function gameOver(){
    running = false;
    overlay.classList.remove('hidden');
    goScore.textContent = `Score: ${score}`;
    if(score > highscore){
      highscore = score;
      localStorage.setItem('tds_highscore', String(highscore));
      highscoreEl.textContent = `High: ${highscore}`;
    }
  }

  restartBtn.addEventListener('click', () => {
    resetGame();
    overlay.classList.add('hidden');
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
  });

  function resetGame(){
    bullets = [];
    enemies = [];
    particles = [];
    score = 0;
    player.x = canvasW/2;
    player.y = canvasH/2;
    player.health = 100;
    player.shotCooldown = 0;
    spawnTimer = 0;
    spawnInterval = 1200;
    scoreEl.textContent = `Score: ${score}`;
    healthEl.textContent = `Health: ${player.health}`;
  }

  // Initial reset
  resetGame();

  // Main loop
  function loop(ts){
    if(!lastTime) lastTime = ts;
    const dt = Math.min(40, ts - lastTime); // cap delta to avoid big jumps
    lastTime = ts;

    if(running){
      update(dt);
      draw();
      requestAnimationFrame(loop);
    }
  }

  requestAnimationFrame(loop);

  function update(dt){
    const dtSec = dt / 1000;

    // player angle toward mouse
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    // movement
    let vx = 0, vy = 0;
    if(keys['w'] || keys['arrowup']) vy -= 1;
    if(keys['s'] || keys['arrowdown']) vy += 1;
    if(keys['a'] || keys['arrowleft']) vx -= 1;
    if(keys['d'] || keys['arrowright']) vx += 1;
    const len = Math.hypot(vx, vy) || 1;
    player.x += (vx/len) * player.speed * dtSec;
    player.y += (vy/len) * player.speed * dtSec;
    // clamp to canvas
    player.x = Math.max(player.r, Math.min(canvasW - player.r, player.x));
    player.y = Math.max(player.r, Math.min(canvasH - player.r, player.y));

    // shooting
    player.shotCooldown -= dt;
    if(mouse.down && player.shotCooldown <= 0){
      // spawn bullet
      spawnBullet(player.x + Math.cos(player.angle)*(player.r+6), player.y + Math.sin(player.angle)*(player.r+6), player.angle);
      player.shotCooldown = player.shootRate;
      spawnParticles(player.x + Math.cos(player.angle)*(player.r+6), player.y + Math.sin(player.angle)*(player.r+6), 6, 130);
    }

    // bullets update
    const now = performance.now();
    for(let i = bullets.length-1; i>=0; i--){
      const b = bullets[i];
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      // lifetime
      if(now - b.born > b.life || b.x < -20 || b.x > canvasW+20 || b.y < -20 || b.y > canvasH+20){
        bullets.splice(i,1);
        continue;
      }
    }

    // enemies update
    for(let i = enemies.length-1; i>=0; i--){
      const e = enemies[i];
      // move toward player
      const angle = Math.atan2(player.y - e.y, player.x - e.x);
      e.x += Math.cos(angle) * e.speed * dtSec;
      e.y += Math.sin(angle) * e.speed * dtSec;

      // enemy hits player
      if(dist(e.x, e.y, player.x, player.y) < e.r + player.r){
        // damage and push back
        player.health -= 14;
        spawnParticles(player.x, player.y, 10, 160);
        // tiny knockback
        const dx = player.x - e.x, dy = player.y - e.y;
        const dlen = Math.hypot(dx,dy) || 1;
        player.x += (dx/dlen) * 18;
        player.y += (dy/dlen) * 18;
        // kill enemy on collision
        enemies.splice(i,1);
        if(player.health <= 0){
          player.health = 0;
          healthEl.textContent = `Health: ${player.health}`;
          gameOver();
          return;
        }
        healthEl.textContent = `Health: ${Math.max(0, Math.round(player.health))}`;
        continue;
      }

      // collisions with bullets
      for(let j = bullets.length-1; j>=0; j--){
        if(dist(e.x,e.y, bullets[j].x, bullets[j].y) < e.r + bullets[j].r){
          // hit
          e.hp -= 1;
          spawnParticles(bullets[j].x, bullets[j].y, 6, 90);
          bullets.splice(j,1);
          if(e.hp <= 0){
            // enemy dies
            score += Math.max(5, Math.round(e.r)); // bigger enemies give more points
            scoreEl.textContent = `Score: ${score}`;
            enemies.splice(i,1);
            // small chance to heal player a bit
            if(Math.random() < 0.08){
              player.health = Math.min(100, player.health + 8);
              healthEl.textContent = `Health: ${Math.round(player.health)}`;
            }
          }
          break;
        }
      }
    }

    // particle update
    for(let i = particles.length-1; i>=0; i--){
      const p = particles[i];
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if(now - p.born > p.life) particles.splice(i,1);
    }

    // spawn enemies over time (scales difficulty)
    spawnTimer += dt;
    if(spawnTimer >= spawnInterval){
      spawnTimer = 0;
      spawnEnemy();
      // gradually speed up spawns
      spawnInterval = Math.max(350, spawnInterval - 6);
    }

    // scale difficulty by score -- sometimes spawn extra
    if(score > 60 && Math.random() < 0.008) spawnEnemy();

  } // end update

  // Drawing
  function draw(){
    // Clear
    ctx.clearRect(0,0,canvasW,canvasH);

    // background grid
    const gridSize = 48;
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#ffffff';
    for(let gx=0; gx<canvasW; gx+=gridSize){
      ctx.beginPath(); ctx.moveTo(gx+0.5,0); ctx.lineTo(gx+0.5,canvasH); ctx.stroke();
    }
    for(let gy=0; gy<canvasH; gy+=gridSize){
      ctx.beginPath(); ctx.moveTo(0,gy+0.5); ctx.lineTo(canvasW,gy+0.5); ctx.stroke();
    }
    ctx.restore();

    // draw player (circle) with direction
    ctx.save();
    // shadow
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.ellipse(player.x+4, player.y+6, player.r+6, player.r+3, 0, 0, Math.PI*2);
    ctx.fill();

    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    // body
    ctx.beginPath();
    ctx.fillStyle = '#2b6cff';
    ctx.arc(0, 0, player.r, 0, Math.PI*2);
    ctx.fill();
    // gun
    ctx.fillStyle = '#e6eef8';
    ctx.fillRect(player.r-2, -6, 18, 12);
    ctx.restore();

    // bullets
    for(const b of bullets){
      ctx.beginPath();
      ctx.fillStyle = '#ffd93d';
      ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
      ctx.fill();
    }

    // enemies
    for(const e of enemies){
      // draw body
      ctx.beginPath();
      ctx.fillStyle = e.color;
      ctx.arc(e.x, e.y, e.r, 0, Math.PI*2);
      ctx.fill();
      // outline
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#001';
      ctx.stroke();
      // hp bar
      ctx.fillStyle = '#000000aa';
      ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r*2, 5);
      ctx.fillStyle = '#76ff9a';
      const hpFrac = Math.max(0, (e.hp / Math.max(1, Math.round(e.r/8))));
      ctx.fillRect(e.x - e.r, e.y - e.r - 10, e.r*2 * hpFrac, 5);
    }

    // particles
    for(const p of particles){
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
    }
  }

  // Resize canvas to keep aspect ratio but responsive width
  function fitCanvas(){
    const wrap = document.getElementById('canvasWrap');
    const availableW = Math.min(wrap.clientWidth, window.innerWidth - 40);
    // keep CSS width 100% so it scales automatically; nothing to do here
    // but ensure canvas CSS height matches ratio (we set fixed internal size)
    // The CSS already sets width:100% so it will scale automatically.
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  // Start loop is already kicked off by requestAnimationFrame

  // Simple autopause on blur
  window.addEventListener('blur', () => { mouse.down = false; });
})();
