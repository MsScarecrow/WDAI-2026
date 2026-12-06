const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const currentScoreEl = document.getElementById("currentScore");
const startScreenEl = document.getElementById("startScreen");
const gameOverScreenEl = document.getElementById("gameOverScreen");
const lastScoreEl = document.getElementById("lastScore");
const bestScoreEl = document.getElementById("bestScore");
const leaderboardListEl = document.getElementById("leaderboardList");
const restartBtn = document.getElementById("restartBtn");

const STORAGE_KEY = "flappy_bird_top5";

const CONFIG = {
  gravity: 1350,
  jumpVelocity: -430,
  pipeSpeed: 190,
  pipeWidth: 68,
  pipeGap: 145,
  pipeSpawnInterval: 1.65,
  groundHeight: 80,
  birdX: 110,
  birdWidth: 42,
  birdHeight: 30,
};

let gameState = "READY";
let animationFrameId = null;
let lastTimestamp = 0;

let score = 0;
let pipeSpawnTimer = 0;
let pipes = [];

const ASSET_PATHS = {
  bg: "FlappyBirdAssets/assets/Flappy Bird/background-day.png",
  ground: "FlappyBirdAssets/assets/Flappy Bird/base.png",
  pipeTop: "FlappyBirdAssets/assets/Flappy Bird/pipe-green-top.png",
  pipeBottom: "FlappyBirdAssets/assets/Flappy Bird/pipe-green.png",
  birdFrames: [
    "FlappyBirdAssets/assets/Flappy Bird/yellowbird-downflap.png",
    "FlappyBirdAssets/assets/Flappy Bird/yellowbird-midflap.png",
    "FlappyBirdAssets/assets/Flappy Bird/yellowbird-upflap.png",
  ],
  wingSound: "FlappyBirdAssets/assets/Sound Efects/wing.wav",
  hitSound: "FlappyBirdAssets/assets/Sound Efects/hit.wav",
  groundHitSound: "FlappyBirdAssets/assets/Sound Efects/die.wav",
  pointSound: "FlappyBirdAssets/assets/Sound Efects/point.wav",

  digitPaths: [
  "FlappyBirdAssets/assets/UI/Numbers/0.png",
  "FlappyBirdAssets/assets/UI/Numbers/1.png",
  "FlappyBirdAssets/assets/UI/Numbers/2.png",
  "FlappyBirdAssets/assets/UI/Numbers/3.png",
  "FlappyBirdAssets/assets/UI/Numbers/4.png",
  "FlappyBirdAssets/assets/UI/Numbers/5.png",
  "FlappyBirdAssets/assets/UI/Numbers/6.png",
  "FlappyBirdAssets/assets/UI/Numbers/7.png",
  "FlappyBirdAssets/assets/UI/Numbers/8.png",
  "FlappyBirdAssets/assets/UI/Numbers/9.png",
  ],

};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); 
    img.src = src;
  });
}

function loadAudio(src, loop = false) {
  const audio = new Audio(src);
  audio.loop = loop;
  return audio;
}

const assets = {
  bg: null,
  ground: null,
  pipeTop: null,
  pipeBottom: null,
  birdFrames: [],
  wingSound: loadAudio(ASSET_PATHS.wingSound),
  hitSound: loadAudio(ASSET_PATHS.hitSound),
  groundHitSound: loadAudio(ASSET_PATHS.groundHitSound),
  pointSound: loadAudio(ASSET_PATHS.pointSound),
  
  digits: [],
};

function renderScore(value) {
  const text = String(value);
  currentScoreEl.innerHTML = "";

  for (const char of text) {
    const digitIndex = Number(char);
    const digitImg = assets.digits[digitIndex];

    if (digitImg) {
      const imgEl = document.createElement("img");
      imgEl.src = digitImg.src;
      imgEl.alt = char;
      imgEl.className = "score-digit";
      currentScoreEl.appendChild(imgEl);
    } else {
      const span = document.createElement("span");
      span.textContent = char;
      currentScoreEl.appendChild(span);
    }
  }
}

async function loadAllAssets() {
  const loadedDigits = await Promise.all(ASSET_PATHS.digitPaths.map(loadImage));
assets.digits = loadedDigits;
  const [bg, ground, pipeTop, pipeBottom, ...birdFrames] = await Promise.all([
    loadImage(ASSET_PATHS.bg),
    loadImage(ASSET_PATHS.ground),
    loadImage(ASSET_PATHS.pipeTop),
    loadImage(ASSET_PATHS.pipeBottom),
    ...ASSET_PATHS.birdFrames.map(loadImage),
  ]);

  assets.bg = bg;
  assets.ground = ground;
  assets.pipeTop = pipeTop;
  assets.pipeBottom = pipeBottom;
  assets.birdFrames = birdFrames.filter(Boolean);
}

function playSound(audio) {
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {}); 
}

const bird = {
  x: CONFIG.birdX,
  y: canvas.height / 2,
  width: CONFIG.birdWidth,
  height: CONFIG.birdHeight,
  vy: 0,
  rotation: 0,
  frameIndex: 0,
  frameTimer: 0,
  hoverTimer: 0,

  reset() {
    this.x = CONFIG.birdX;
    this.y = canvas.height / 2 - 30;
    this.vy = 0;
    this.rotation = 0;
    this.frameIndex = 0;
    this.frameTimer = 0;
    this.hoverTimer = 0;
  },

  flap() {
    this.vy = CONFIG.jumpVelocity;
    playSound(assets.wingSound);
  },

  update(dt) {
    const floorY = canvas.height - CONFIG.groundHeight - this.height;

    if (gameState === "READY") {

      this.hoverTimer += dt * 5;
      this.y = canvas.height / 2 - 30 + Math.sin(this.hoverTimer) * 8;
      this.animateWings(dt);
      return;
    }

    if (gameState === "PLAYING" || gameState === "FALLING") {

      this.vy += CONFIG.gravity * dt;
      this.y += this.vy * dt;

      if (this.y < 0) {
        this.y = 0;
        this.vy = 0;
      }

      if (this.vy < 0) {
        this.rotation = (-25 * Math.PI) / 180; 
      } else {
        const maxAngle = (85 * Math.PI) / 180;
        this.rotation = Math.min(maxAngle, this.rotation + 4.2 * dt);
      }

      if (gameState === "PLAYING") {
        this.animateWings(dt);
      }

      if (this.y >= floorY) {
        this.y = floorY;
        this.vy = 0;

        if (gameState === "FALLING") {
          playSound(assets.groundHitSound);
        } else {
          playSound(assets.hitSound);
        }
        finishGame();
      }
    }
  },

  animateWings(dt) {
    if (assets.birdFrames.length <= 1) return;
    this.frameTimer += dt;
    if (this.frameTimer >= 0.11) {
      this.frameTimer = 0;
      this.frameIndex = (this.frameIndex + 1) % assets.birdFrames.length;
    }
  },

  draw() {
    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    ctx.rotate(this.rotation);

    const currentSprite = assets.birdFrames[this.frameIndex];
    if (currentSprite) {
      ctx.drawImage(
        currentSprite,
        -this.width / 2,
        -this.height / 2,
        this.width,
        this.height
      );
    } else {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    }

    ctx.restore();
  },
};

function spawnPipe() {
  const minTopHeight = 60;
  const maxTopHeight =
    canvas.height - CONFIG.groundHeight - CONFIG.pipeGap - 60;

  const topHeight =
    Math.floor(Math.random() * (maxTopHeight - minTopHeight + 1)) +
    minTopHeight;

  pipes.push({
    x: canvas.width,
    width: CONFIG.pipeWidth,
    topHeight,
    bottomY: topHeight + CONFIG.pipeGap,
    passed: false,
  });
}

function updatePipes(dt) {
  if (gameState !== "PLAYING") return;

  pipeSpawnTimer += dt;
  if (pipeSpawnTimer >= CONFIG.pipeSpawnInterval) {
    pipeSpawnTimer = 0;
    spawnPipe();
  }

  for (let i = pipes.length - 1; i >= 0; i--) {
    const pipe = pipes[i];
    pipe.x -= CONFIG.pipeSpeed * dt;

    if (!pipe.passed && pipe.x + pipe.width < bird.x) {
      pipe.passed = true;
      score += 1;
      renderScore(score);
      playSound(assets.pointSound);
    }

    if (checkPipeCollision(bird, pipe)) {
      startFallingAfterHit();
      return;
    }

    if (pipe.x + pipe.width < 0) {
      pipes.splice(i, 1);
    }
  }
}

function checkPipeCollision(b, pipe) {
  const pad = 4;
  const birdBox = {
    left: b.x + pad,
    right: b.x + b.width - pad,
    top: b.y + pad,
    bottom: b.y + b.height - pad,
  };

  const hitsHorizontally =
    birdBox.right > pipe.x && birdBox.left < pipe.x + pipe.width;

  if (!hitsHorizontally) return false;

  const hitsTopPipe = birdBox.top < pipe.topHeight;
  const hitsBottomPipe = birdBox.bottom > pipe.bottomY;

  return hitsTopPipe || hitsBottomPipe;
}

function drawPipes() {
  const groundTopY = canvas.height - CONFIG.groundHeight;

  for (const pipe of pipes) {
    const bottomHeight = groundTopY - pipe.bottomY;

    if (assets.pipeTop) {
      ctx.drawImage(assets.pipeTop, pipe.x, 0, pipe.width, pipe.topHeight);
    } else {
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(pipe.x, 0, pipe.width, pipe.topHeight);
    }

    if (assets.pipeBottom) {
      ctx.drawImage(
        assets.pipeBottom,
        pipe.x,
        pipe.bottomY,
        pipe.width,
        bottomHeight
      );
    } else {
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(pipe.x, pipe.bottomY, pipe.width, bottomHeight);
    }
  }
}

function getTopScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveScoreAndGetTop5(newScore) {
  const scores = getTopScores();
  scores.push(newScore);
  scores.sort((a, b) => b - a);
  const top5 = scores.slice(0, 5);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(top5));
  return top5;
}

function renderLeaderboard(top5) {
  leaderboardListEl.innerHTML = "";
  top5.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = `${entry} pkt`;
    leaderboardListEl.appendChild(li);
  });
}

function handleKeyDown(event) {
  if (event.code === "Space" && !event.repeat) {
    event.preventDefault();

    if (gameState === "READY") {
      startGameplay();
      bird.flap();
    } else if (gameState === "PLAYING") {
      bird.flap();
    }
  }
}

function handleRestartClick() {
  restartBtn.removeEventListener("click", handleRestartClick);
  resetToReadyState();
}

function bindGameControls() {
  window.removeEventListener("keydown", handleKeyDown);
  window.addEventListener("keydown", handleKeyDown);
}

function unbindGameControls() {
  window.removeEventListener("keydown", handleKeyDown);
}

function resetToReadyState() {
  gameState = "READY";
  score = 0;
  pipes = [];
  pipeSpawnTimer = 0;
  renderScore(0);

  bird.reset();

  startScreenEl.classList.add("active");
  gameOverScreenEl.classList.remove("active");

  bindGameControls();
  startGameLoop();
}

function startGameplay() {
  gameState = "PLAYING";
  startScreenEl.classList.remove("active");
  spawnPipe();
}

function startFallingAfterHit() {
  gameState = "FALLING";
  unbindGameControls();
  playSound(assets.hitSound);
  bird.vy = 120; 
}

function finishGame() {
  gameState = "GAME_OVER";
  unbindGameControls();
  cancelAnimationFrame(animationFrameId);

  const top5 = saveScoreAndGetTop5(score);
  const bestScore = top5.length > 0 ? top5[0] : score;

  lastScoreEl.textContent = score;
  bestScoreEl.textContent = bestScore;
  renderLeaderboard(top5);

  gameOverScreenEl.classList.add("active");

  restartBtn.removeEventListener("click", handleRestartClick);
  restartBtn.addEventListener("click", handleRestartClick);
}

function drawBackgroundAndGround() {
  if (assets.bg) {
    ctx.drawImage(assets.bg, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.fillStyle = "#70c5ce";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const groundY = canvas.height - CONFIG.groundHeight;
  if (assets.ground) {
    ctx.drawImage(
      assets.ground,
      0,
      groundY,
      canvas.width,
      CONFIG.groundHeight
    );
  } else {
    ctx.fillStyle = "#ded895";
    ctx.fillRect(0, groundY, canvas.width, CONFIG.groundHeight);
  }
}

function update(dt) {
  bird.update(dt);
  updatePipes(dt);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackgroundAndGround();
  drawPipes();
  bird.draw();
}

function gameLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  update(dt);
  render();

  if (gameState !== "GAME_OVER") {
    animationFrameId = requestAnimationFrame(gameLoop);
  }
}

function startGameLoop() {
  cancelAnimationFrame(animationFrameId);
  lastTimestamp = 0;
  animationFrameId = requestAnimationFrame(gameLoop);
}

async function init() {
  await loadAllAssets();
  resetToReadyState();
}

init();