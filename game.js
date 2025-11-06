// ----- Main Menu Buttons -----
const playBtn = document.getElementById('playBtn');
const howBtn = document.getElementById('howBtn');
const quitBtn = document.getElementById('quitBtn');
const backBtn = document.getElementById('backBtn');
const menuBtn = document.getElementById('menuBtn');

const menu = document.getElementById('menu');
const howTo = document.getElementById('howTo');
const buttonsDiv = document.getElementById('buttons');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

playBtn.addEventListener('click', () => {
  menu.classList.add('hidden');
  canvas.classList.remove('hidden');
  menuBtn.classList.remove('hidden');
  startGame();
});

howBtn.addEventListener('click', () => {
  buttonsDiv.classList.add('hidden');
  howTo.classList.remove('hidden');
});

backBtn.addEventListener('click', () => {
  howTo.classList.add('hidden');
  buttonsDiv.classList.remove('hidden');
});

quitBtn.addEventListener('click', () => {
  alert('Thanks for playing Cyberdash!');
});

// Hamburger button returns to menu
menuBtn.addEventListener('click', () => {
  running = false;
  gameOverScreen = false;
  bullets = [];
  enemies = [];
  particles = [];
  score = 0;
  player.health = 100;
  canvas.classList.add('hidden');
  menuBtn.classList.add('hidden');
  menu.classList.remove('hidden');
});

// ----- Game Variables -----
let lastTime = 0, spawnTimer = 0, spawnInterval = 1200;
let bullets = [], enemies = [], particles = [];
let score = 0, running = true, gameOverScreen = false;

const player = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  r: 16,
  speed: 220,
  angle: 0,
  health: 100,
  shotCooldown: 0,
  shootRate: 150
};

const keys = {};
let mouse = { x: canvas.width/2, y: canvas.height/2, down:false };

window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  mouse.x = (e.clientX - rect.left) * scaleX;
  mouse.y = (e.clientY - rect.top) * scaleY;
});
canvas.addEventListener('mousedown', () => { mouse.down = true; });
window.addEventListener('mouseup', () => { mouse.down = false; });

// ----- Utilities -----
const rand = (min,max) => Math.random()*(max-min)+min;
const dist = (a,b,c,d) => Math.hypot(a-c,b-d);

function spawnBullet(x,y,angle){
  bullets.push({ x, y, vx: Math.cos(angle)*800, vy: Math.sin(angle)*800, r:4, life:1200, born: performance.now() });
}

function spawnEnemy(){
  const edge = Math.floor(rand(0,4));
  let x,y; const pad=30;
  if(edge===0){ x=-pad; y=rand(0,canvas.height); }
  else if(edge===1){ x=canvas.width+pad; y=rand(0,canvas.height); }
  else if(edge===2){ x=rand(0,canvas.width); y=-pad; }
  else { x=rand(0,canvas.width); y=canvas.height+pad; }
  const size = Math.round(rand(12,28));
  enemies.push({ x, y, r:size, speed:rand(45,90), hp:Math.max(1,Math.floor(size/8)), color:`hsl(${rand(0,360)} 70% 55%)` });
}

function spawnParticles(x,y,count,speed){
  for(let i=0;i<count;i++){
    const a = rand(0, Math.PI*2); const s = rand(20,speed);
    particles.push({ x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(300,700),born:performance.now(),r:rand(1,3)});
  }
}

function gameOver(){
  running=false;
  gameOverScreen=true;
}

// ----- Game Loop -----
function startGame(){
  lastTime = performance.now();
  running = true;
  gameOverScreen = false;
  bullets=[]; enemies=[]; particles=[]; score=0; player.health=100; spawnInterval=1200;
  requestAnimationFrame(loop);
}

function loop(ts){
  const dt = Math.min(40, ts - lastTime) / 1000;
  lastTime = ts;

  if(running) update(dt);

  draw();

  requestAnimationFrame(loop);
}

// ----- Update -----
function update(dt){
  // Player movement
  let vx=0,vy=0;
  if(keys['w']) vy-=1;
  if(keys['s']) vy+=1;
  if(keys['a']) vx-=1;
  if(keys['d']) vx+=1;
  const len = Math.hypot(vx,vy)||1;
  player.x += (vx/len)*player.speed*dt;
  player.y += (vy/len)*player.speed*dt;
  player.x = Math.max(player.r, Math.min(canvas.width-player.r, player.x));
  player.y = Math.max(player.r, Math.min(canvas.height-player.r, player.y));

  // Player aiming
  player.angle = Math.atan2(mouse.y-player.y, mouse.x-player.x);

  // Shooting
  player.shotCooldown -= dt*1000;
  if(mouse.down && player.shotCooldown<=0){
    spawnBullet(player.x+Math.cos(player.angle)*(player.r+6), player.y+Math.sin(player.angle)*(player.r+6), player.angle);
    player.shotCooldown = player.shootRate;
    spawnParticles(player.x+Math.cos(player.angle)*(player.r+6), player.y+Math.sin(player.angle)*(player.r+6),6,130);
  }

  // Bullets update
  const now = performance.now();
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(now-b.born>b.life || b.x<-20||b.x>canvas.width+20||b.y<-20||b.y>canvas.height+20) bullets.splice(i,1);
  }

  // Enemies update
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    const angle = Math.atan2(player.y-e.y,player.x-e.x);
    e.x += Math.cos(angle)*e.speed*dt;
    e.y += Math.sin(angle)*e.speed*dt;

    // Hit player
    if(dist(e.x,e.y,player.x,player.y)<e.r+player.r){
      player.health -=14;
      spawnParticles(player.x,player.y,10,160);
      enemies.splice(i,1);
      if(player.health<=0) gameOver();
      continue;
    }

    // Bullets
    for(let j=bullets.length-1;j>=0;j--){
      if(dist(e.x,e.y,bullets[j].x,bullets[j].y)<e.r+bullets[j].r){
        e.hp--;
        spawnParticles(bullets[j].x,bullets[j].y,6,90);
        bullets.splice(j,1);
        if(e.hp<=0){ enemies.splice(i,1); score++; }
        break;
      }
    }
  }

  // Spawn enemies
  spawnTimer += dt*1000;
  if(spawnTimer>=spawnInterval){ spawnTimer=0; spawnEnemy(); spawnInterval=Math.max(350, spawnInterval-6); }

  // Particles update
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(now-p.born>p.life) particles.splice(i,1);
  }
}

// ----- Draw -----
function draw(){
  ctx.fillStyle="#111"; ctx.fillRect(0,0,canvas.width,canvas.height);

  // Player
  if(player.health>0){
    ctx.save();
    ctx.translate(player.x,player.y); ctx.rotate(player.angle);
    ctx.fillStyle="#00bfff"; ctx.beginPath(); ctx.arc(0,0,player.r,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="#e6eef8"; ctx.fillRect(player.r-2,-6,18,12);
    ctx.restore();
  }

  // Bullets
  bullets.forEach(b=>{
    ctx.fillStyle="#ffd93d";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fill();
  });

  // Enemies
  enemies.forEach(e=>{
    ctx.fillStyle=e.color;
    ctx.beginPath();
    ctx.arc(e.x,e.y,e.r,0,Math.PI*2);
    ctx.fill();
  });

  // Particles
  particles.forEach(p=>{
    ctx.fillStyle="rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fill();
  });

  // Score & Health
  ctx.fillStyle="#00ff88";
  ctx.font="20px Orbitron";
  ctx.fillText(`Score: ${score}`,10,25);
  ctx.fillText(`Health: ${Math.max(0,player.health)}`,10,50);

  // Game Over Screen
  if(gameOverScreen){
    ctx.fillStyle="rgba(0,0,0,0.7)";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#ff0044";
    ctx.font="64px Orbitron";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("GAME OVER", canvas.width/2, canvas.height/2 - 40);
    ctx.font="28px Orbitron";
    ctx.fillStyle="#fff";
    ctx.fillText(`Score: ${score}`, canvas.width/2, canvas.height/2 + 10);
    ctx.fillText("Use ☰ to return to the menu", canvas.width/2, canvas.height/2 + 50);
  }
}

// Start rendering loop immediately (so canvas is never blank)
lastTime = performance.now();
requestAnimationFrame(loop);
