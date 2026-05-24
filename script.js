const SITE_PASSWORD = "230709";

const lockScreen = document.querySelector("#lockScreen");
const mainContent = document.querySelector("#mainContent");
const passwordForm = document.querySelector("#passwordForm");
const passwordInput = document.querySelector("#passwordInput");
const passwordMessage = document.querySelector("#passwordMessage");
const bgm = document.querySelector("#bgm");
const musicBtn = document.querySelector("#musicBtn");
const openHandwrite = document.querySelector("#openHandwrite");
const handwriteGallery = document.querySelector("#handwriteGallery");
const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxClose = document.querySelector("#lightboxClose");
const lightboxFullscreen = document.querySelector("#lightboxFullscreen");
const openingSection = document.querySelector("#opening");
const openingCanvas = document.querySelector("#birthdayCanvas");
const openingCopy = document.querySelector(".opening-copy");

function revealVisibleBlocks() {
  document.querySelectorAll(".fade-up").forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88) {
      item.classList.add("is-visible");
    }
  });
}

class StarFieldSystem {
  constructor(count) {
    this.count = count;
    this.stars = [];
  }

  reset(width, height) {
    this.stars = Array.from({ length: this.count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.8 + 0.6,
      alpha: Math.random() * 0.6 + 0.2,
      speed: Math.random() * 0.015 + 0.003,
      drift: (Math.random() - 0.5) * 0.04,
      hue: Math.random() > 0.5 ? 210 : 315,
    }));
  }

  update(width) {
    this.stars.forEach((star) => {
      star.alpha += star.speed;
      if (star.alpha > 0.95 || star.alpha < 0.18) {
        star.speed *= -1;
      }

      star.x += star.drift;
      if (star.x < -5) {
        star.x = width + 5;
      } else if (star.x > width + 5) {
        star.x = -5;
      }
    });
  }

  draw(ctx) {
    this.stars.forEach((star) => {
      ctx.beginPath();
      ctx.fillStyle = `hsla(${star.hue}, 100%, 88%, ${star.alpha})`;
      ctx.shadowColor = `hsla(${star.hue}, 100%, 80%, 0.85)`;
      ctx.shadowBlur = 12;
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }
}

class FireworkRocket {
  constructor(width, height, targetX, targetY, color) {
    this.x = width * (0.12 + Math.random() * 0.76);
    this.y = height + 18;
    this.targetX = targetX;
    this.targetY = targetY;
    this.color = color;
    this.size = 2.4 + Math.random() * 1.4;
    this.trail = [];
    this.vx = (targetX - this.x) * 0.018;
    this.vy = -7.6 - Math.random() * 1.3;
    this.done = false;
  }

  update() {
    this.trail.push({ x: this.x, y: this.y, alpha: 0.8 });
    if (this.trail.length > 16) {
      this.trail.shift();
    }

    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.026;

    if (this.y <= this.targetY || Math.abs(this.x - this.targetX) < 12) {
      this.done = true;
    }
  }

  draw(ctx) {
    this.trail.forEach((point, index) => {
      const alpha = (index + 1) / this.trail.length;
      ctx.beginPath();
      ctx.fillStyle = this.color.replace("ALPHA", (alpha * 0.42).toFixed(3));
      ctx.shadowColor = this.color.replace("ALPHA", "0.55");
      ctx.shadowBlur = 12;
      ctx.arc(point.x, point.y, this.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.beginPath();
    ctx.fillStyle = this.color.replace("ALPHA", "0.98");
    ctx.shadowColor = this.color.replace("ALPHA", "0.95");
    ctx.shadowBlur = 18;
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

class BirthdayOpeningAnimation {
  constructor(section, canvas, copyBlock) {
    this.section = section;
    this.canvas = canvas;
    this.copyBlock = copyBlock;
    this.ctx = canvas?.getContext("2d");
    this.running = false;
    this.phaseStart = 0;
    this.lastTimestamp = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = 0;
    this.height = 0;
    this.palette = [
      "hsla(205, 100%, 72%, ALPHA)",
      "hsla(222, 100%, 78%, ALPHA)",
      "hsla(286, 90%, 77%, ALPHA)",
      "hsla(326, 100%, 78%, ALPHA)",
    ];

    this.stars = new StarFieldSystem(180);
    this.rockets = [];
    this.sparkBursts = [];
    this.textParticles = [];
    this.textTargets = [];
    this.textChunks = [];
    this.cakeParticles = [];
    this.cakeTargets = [];
    this.cakeTargetsByStage = new Map();
    this.wishParticles = [];
    this.wishTargets = [];
    this.ambientDust = [];
    this.nextLaunchAt = 0;
    this.launchIndex = 0;
    this.copyShown = false;
    this.wishShown = false;
    this.autoNavigated = false;
    this.resizeRaf = 0;

    this.timeline = {
      launchFireworks: 3600,
      formText: 2200,
      textHold: 2600,
      transition: 1400,
      buildCake: 5200,
      cakeZoomIn: 4200,
      wishHold: 5000,
    };

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);
  }

  start() {
    if (!this.canvas || !this.ctx || this.running) {
      return;
    }

    this.running = true;
    this.phaseStart = performance.now();
    this.lastTimestamp = this.phaseStart;
    this.copyShown = false;
    this.wishShown = false;
    this.autoNavigated = false;
    this.copyBlock?.classList.remove("is-ready");
    this.resize();
    window.addEventListener("resize", this.handleResize);
    requestAnimationFrame(this.loop);
  }

  handleResize() {
    cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = requestAnimationFrame(() => {
      this.resize();
    });
  }

  resize() {
    const rect = this.section.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(640, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.stars.reset(this.width, this.height);
    this.ambientDust = this.createAmbientDust();
    this.textTargets = this.buildTextTargets();
    this.textChunks = this.chunkTargets(this.textTargets, 7);
    this.cakeTargets = this.buildCakeTargets();
    this.cakeTargetsByStage = this.groupCakeTargets(this.cakeTargets);
    this.wishTargets = this.buildWishTargets();
    this.resetAnimationState();
  }

  resetAnimationState() {
    this.rockets = [];
    this.sparkBursts = [];
    this.textParticles = [];
    this.cakeParticles = this.cakeTargets.map((target) => this.createCakeParticle(target));
    this.wishParticles = [];
    this.nextLaunchAt = 450;
    this.launchIndex = 0;
    this.copyShown = false;
    this.wishShown = false;
    this.autoNavigated = false;
    this.copyBlock?.classList.remove("is-ready");
    this.phaseStart = performance.now();
  }

  createAmbientDust() {
    return Array.from({ length: 28 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: Math.random() * 2 + 0.8,
      speedY: Math.random() * 0.16 + 0.02,
      speedX: (Math.random() - 0.5) * 0.1,
      alpha: Math.random() * 0.28 + 0.06,
    }));
  }

  buildTextTargets() {
    const offscreen = document.createElement("canvas");
    offscreen.width = this.width;
    offscreen.height = this.height;
    const ctx = offscreen.getContext("2d");
    const text = "郭颐璇，生日快乐。";
    let fontSize = Math.max(52, Math.min(132, this.width * 0.095));

    ctx.clearRect(0, 0, offscreen.width, offscreen.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    const maxTextWidth = this.width * 0.88;
    const measuredWidth = ctx.measureText(text).width;
    if (measuredWidth > maxTextWidth) {
      fontSize = Math.max(44, fontSize * (maxTextWidth / measuredWidth));
    }
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, this.width / 2, this.height * 0.34);

    return this.samplePixels(ctx, offscreen.width, offscreen.height, 5).map((point, index) => ({
      ...point,
      size: 1.8 + Math.random() * 2.2,
      color: this.pickPaletteColor(index),
    }));
  }

  buildWishTargets() {
    const offscreen = document.createElement("canvas");
    offscreen.width = this.width;
    offscreen.height = this.height;
    const ctx = offscreen.getContext("2d");
    const text = "许个愿望吧";
    let fontSize = Math.max(48, Math.min(118, this.width * 0.08));

    ctx.clearRect(0, 0, offscreen.width, offscreen.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    const maxTextWidth = this.width * 0.72;
    const measuredWidth = ctx.measureText(text).width;
    if (measuredWidth > maxTextWidth) {
      fontSize = Math.max(42, fontSize * (maxTextWidth / measuredWidth));
    }
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, this.width / 2, this.height * 0.35);

    return this.samplePixels(ctx, offscreen.width, offscreen.height, 5).map((point, index) => ({
      ...point,
      size: 1.8 + Math.random() * 2.2,
      color: this.pickPaletteColor(index),
    }));
  }

  buildCakeTargets() {
    const stages = [];
    const baseX = this.width / 2;
    const baseY = this.height * 0.64;
    const cakeWidth = Math.min(this.width * 0.38, 380);
    const layerHeight = Math.min(this.height * 0.078, 58);

    const drawStage = (drawer) => {
      const offscreen = document.createElement("canvas");
      offscreen.width = this.width;
      offscreen.height = this.height;
      const ctx = offscreen.getContext("2d");
      drawer(ctx, baseX, baseY, cakeWidth, layerHeight);
      return this.samplePixels(ctx, offscreen.width, offscreen.height, 5, true);
    };

    stages.push(
      drawStage((ctx, x, y, w, h) => {
        ctx.fillStyle = "#8cb9ff";
        ctx.beginPath();
        ctx.ellipse(x, y + h * 2.08, w * 0.68, h * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f8b6eb";
        ctx.beginPath();
        ctx.roundRect(x - w * 0.48, y + h * 0.45, w * 0.96, h * 1.34, 28);
        ctx.fill();
      }).map((point, index) => ({
        ...point,
        stage: 0,
        order: index,
      }))
    );

    stages.push(
      drawStage((ctx, x, y, w, h) => {
        ctx.fillStyle = "#ffd5f3";
        ctx.beginPath();
        ctx.roundRect(x - w * 0.48, y + h * 0.45, w * 0.96, h * 0.48, 20);
        ctx.fill();

        ctx.fillStyle = "#9fcaff";
        ctx.beginPath();
        ctx.roundRect(x - w * 0.42, y - h * 0.28, w * 0.84, h * 0.98, 24);
        ctx.fill();

        ctx.fillStyle = "#f6b4e3";
        ctx.beginPath();
        ctx.roundRect(x - w * 0.34, y - h * 1.02, w * 0.68, h * 0.84, 20);
        ctx.fill();
      }).map((point, index) => ({
        ...point,
        stage: 1,
        order: index,
      }))
    );

    stages.push(
      drawStage((ctx, x, y, w, h) => {
        ctx.fillStyle = "#ffffff";
        const dollop = (dx, dy, r) => {
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          ctx.fill();
        };

        dollop(-w * 0.32, h * 0.4, h * 0.24);
        dollop(-w * 0.12, h * 0.32, h * 0.26);
        dollop(w * 0.08, h * 0.34, h * 0.25);
        dollop(w * 0.28, h * 0.42, h * 0.22);
        dollop(-w * 0.24, -h * 0.38, h * 0.22);
        dollop(0, -h * 0.46, h * 0.26);
        dollop(w * 0.24, -h * 0.36, h * 0.22);
        dollop(-w * 0.16, -h * 1.08, h * 0.2);
        dollop(w * 0.12, -h * 1.08, h * 0.22);
      }).map((point, index) => ({
        ...point,
        stage: 2,
        order: index,
      }))
    );

    stages.push(
      drawStage((ctx, x, y, w, h) => {
        const strawberry = (dx, dy, scale) => {
          const px = x + dx;
          const py = y + dy;
          ctx.fillStyle = "#ff84ba";
          ctx.beginPath();
          ctx.moveTo(px, py - 10 * scale);
          ctx.bezierCurveTo(px - 18 * scale, py - 20 * scale, px - 18 * scale, py + 6 * scale, px, py + 16 * scale);
          ctx.bezierCurveTo(px + 18 * scale, py + 6 * scale, px + 18 * scale, py - 20 * scale, px, py - 10 * scale);
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(px - 8 * scale + i * 5 * scale, py + 2 * scale, 1.2 * scale, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = "#b9ffd7";
          ctx.beginPath();
          ctx.moveTo(px, py - 16 * scale);
          ctx.lineTo(px - 8 * scale, py - 8 * scale);
          ctx.lineTo(px, py - 6 * scale);
          ctx.lineTo(px + 8 * scale, py - 8 * scale);
          ctx.closePath();
          ctx.fill();
        };

        strawberry(-w * 0.18, -h * 1.28, 0.72);
        strawberry(w * 0.18, -h * 1.3, 0.72);
        strawberry(0, -h * 0.54, 0.6);

        ctx.fillStyle = "#99bbff";
        ctx.beginPath();
        ctx.roundRect(x - 6, y - h * 2.08, 12, h * 0.82, 8);
        ctx.fill();

        ctx.fillStyle = "#ffd0ef";
        ctx.beginPath();
        ctx.ellipse(x, y - h * 2.24, 10, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }).map((point, index) => ({
        ...point,
        stage: 3,
        order: index,
      }))
    );

    return stages.flat();
  }

  samplePixels(ctx, width, height, step, keepColor = false) {
    const image = ctx.getImageData(0, 0, width, height);
    const points = [];

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const index = (y * width + x) * 4;
        const alpha = image.data[index + 3];
        if (alpha < 120) {
          continue;
        }

        const point = { x, y };
        if (keepColor) {
          point.color = `rgba(${image.data[index]}, ${image.data[index + 1]}, ${image.data[index + 2]}, ${Math.max(0.45, alpha / 255)})`;
        }
        points.push(point);
      }
    }

    return points;
  }

  chunkTargets(targets, count) {
    const chunks = [];
    const chunkSize = Math.ceil(targets.length / count);

    for (let index = 0; index < count; index += 1) {
      chunks.push(targets.slice(index * chunkSize, (index + 1) * chunkSize));
    }

    return chunks;
  }

  groupCakeTargets(targets) {
    const grouped = new Map();
    targets.forEach((target) => {
      const current = grouped.get(target.stage) || [];
      current.push(target);
      grouped.set(target.stage, current);
    });
    return grouped;
  }

  createCakeParticle(target) {
    return {
      x: this.width / 2 + (Math.random() - 0.5) * 180,
      y: this.height * 0.9 + Math.random() * 110,
      tx: target.x,
      ty: target.y,
      color: target.color,
      size: 2.1 + Math.random() * 2.8,
      stage: target.stage,
      order: target.order,
      alpha: 0,
      active: false,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -Math.random() * 3.2,
    };
  }

  createWishParticle(target) {
    return {
      x: this.width / 2 + (Math.random() - 0.5) * 260,
      y: this.height * 0.56 + (Math.random() - 0.5) * 140,
      tx: target.x,
      ty: target.y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      size: target.size,
      color: target.color,
      alpha: 0,
    };
  }

  pickPaletteColor(index) {
    return this.palette[index % this.palette.length];
  }

  withAlpha(color, alpha) {
    const safeAlpha = Math.max(0, Math.min(1, alpha));

    if (color.includes("ALPHA")) {
      return color.replace("ALPHA", safeAlpha.toFixed(3));
    }

    const rgbaMatch = color.match(/rgba?\(([^)]+)\)/);
    if (!rgbaMatch) {
      return color;
    }

    const channels = rgbaMatch[1].split(",").map((item) => item.trim());
    const rgb = channels.slice(0, 3).join(", ");
    return `rgba(${rgb}, ${safeAlpha.toFixed(3)})`;
  }

  spawnRocket() {
    const bandX = this.width * 0.26 + Math.random() * this.width * 0.48;
    const bandY = this.height * (0.22 + Math.random() * 0.16);
    const color = this.pickPaletteColor(this.launchIndex);
    const rocket = new FireworkRocket(this.width, this.height, bandX, bandY, color);

    rocket.chunk = this.textChunks[this.launchIndex] || [];
    this.rockets.push(rocket);
    this.launchIndex += 1;
  }

  explodeRocket(rocket) {
    const burstColor = rocket.color;
    const burstParticles = Array.from({ length: 42 }, () => ({
      x: rocket.x,
      y: rocket.y,
      vx: (Math.random() - 0.5) * 6.2,
      vy: (Math.random() - 0.5) * 6.2,
      life: 1,
      decay: 0.012 + Math.random() * 0.016,
      size: 1.8 + Math.random() * 3,
      color: burstColor,
    }));

    this.sparkBursts.push(...burstParticles);

    rocket.chunk.forEach((target, index) => {
      this.textParticles.push({
        x: rocket.x,
        y: rocket.y,
        tx: target.x,
        ty: target.y,
        vx: (Math.random() - 0.5) * 6 + (index % 2 === 0 ? 1.2 : -1.2),
        vy: (Math.random() - 0.5) * 6 - 1.8,
        size: target.size,
        color: target.color,
        alpha: 0.16,
        life: 1,
      });
    });
  }

  getPhase(elapsed) {
    const marks = {
      launchFireworks: this.timeline.launchFireworks,
      formText: this.timeline.launchFireworks + this.timeline.formText,
      textHold: this.timeline.launchFireworks + this.timeline.formText + this.timeline.textHold,
      transition:
        this.timeline.launchFireworks +
        this.timeline.formText +
        this.timeline.textHold +
        this.timeline.transition,
      buildCake:
        this.timeline.launchFireworks +
        this.timeline.formText +
        this.timeline.textHold +
        this.timeline.transition +
        this.timeline.buildCake,
      cakeZoomIn:
        this.timeline.launchFireworks +
        this.timeline.formText +
        this.timeline.textHold +
        this.timeline.transition +
        this.timeline.buildCake +
        this.timeline.cakeZoomIn,
    };

    if (elapsed < marks.launchFireworks) {
      return "launch_fireworks";
    }
    if (elapsed < marks.formText) {
      return "explode_and_form_text";
    }
    if (elapsed < marks.textHold) {
      return "text_hold";
    }
    if (elapsed < marks.transition) {
      return "transition";
    }
    if (elapsed < marks.buildCake) {
      return "build_particle_strawberry_cake";
    }
    if (elapsed < marks.cakeZoomIn) {
      return "cake_zoom_in";
    }
    return "wish_hold";
  }

  updateAmbientDust() {
    this.ambientDust.forEach((dust) => {
      dust.y -= dust.speedY;
      dust.x += dust.speedX;
      if (dust.y < -10) {
        dust.y = this.height + 10;
        dust.x = Math.random() * this.width;
      }
    });
  }

  updateFireworks(elapsed) {
    if (this.launchIndex < this.textChunks.length && elapsed >= this.nextLaunchAt) {
      this.spawnRocket();
      this.nextLaunchAt += 430;
    }

    this.rockets.forEach((rocket) => rocket.update());
    const exploded = this.rockets.filter((rocket) => rocket.done);
    this.rockets = this.rockets.filter((rocket) => !rocket.done);
    exploded.forEach((rocket) => this.explodeRocket(rocket));

    this.sparkBursts.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= 0.985;
      particle.vy = particle.vy * 0.985 + 0.028;
      particle.life -= particle.decay;
    });
    this.sparkBursts = this.sparkBursts.filter((particle) => particle.life > 0.02);
  }

  updateTextParticles(phase, phaseElapsed) {
    this.textParticles.forEach((particle) => {
      if (phase === "transition" || phase === "build_particle_strawberry_cake" || phase === "cake_zoom_in" || phase === "wish_hold") {
        particle.vx *= 0.98;
        particle.vy += 0.01;
        particle.alpha *= 0.966;
        particle.y += particle.vy + 0.2;
        particle.x += particle.vx;
        return;
      }

      const dx = particle.tx - particle.x;
      const dy = particle.ty - particle.y;
      particle.vx += dx * 0.017;
      particle.vy += dy * 0.017;
      particle.vx *= 0.82;
      particle.vy *= 0.82;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.alpha = Math.min(1, particle.alpha + 0.035);

      if (phase === "text_hold") {
        particle.x += Math.sin((phaseElapsed + particle.tx) * 0.003) * 0.2;
        particle.y += Math.cos((phaseElapsed + particle.ty) * 0.003) * 0.2;
      }
    });

    if (phase === "transition" || phase === "build_particle_strawberry_cake" || phase === "cake_zoom_in" || phase === "wish_hold") {
      this.textParticles = this.textParticles.filter((particle) => particle.alpha > 0.04);
    }
  }

  updateCakeParticles(phase, elapsed) {
    if (phase !== "build_particle_strawberry_cake" && phase !== "cake_zoom_in") {
      return;
    }

    const buildStart =
      this.timeline.launchFireworks +
      this.timeline.formText +
      this.timeline.textHold +
      this.timeline.transition;

    const buildElapsed = Math.max(0, elapsed - buildStart);
    const progress = Math.min(1, buildElapsed / this.timeline.buildCake);
    const stageProgress = [
      Math.min(1, progress / 0.22),
      progress <= 0.18 ? 0 : Math.min(1, (progress - 0.18) / 0.26),
      progress <= 0.46 ? 0 : Math.min(1, (progress - 0.46) / 0.22),
      progress <= 0.72 ? 0 : Math.min(1, (progress - 0.72) / 0.2),
    ];

    this.cakeParticles.forEach((particle) => {
      const stageRatio = stageProgress[particle.stage] || 0;
      const stageTargets = this.cakeTargetsByStage.get(particle.stage) || [];
      const revealCount = Math.floor(stageTargets.length * stageRatio);
      particle.active = revealCount > particle.order;

      if (!particle.active) {
        particle.alpha *= 0.95;
        return;
      }

      const dx = particle.tx - particle.x;
      const dy = particle.ty - particle.y;
      particle.vx += dx * 0.018;
      particle.vy += dy * 0.018;
      particle.vx *= 0.82;
      particle.vy *= 0.82;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.alpha = Math.min(1, particle.alpha + 0.04);
    });

    if (!this.copyShown && phase === "cake_zoom_in" && openingCopy) {
      openingCopy.classList.add("is-ready");
      openingCopy.classList.add("is-visible");
      this.copyShown = true;
    }
  }

  updateWishParticles(phase) {
    if (phase !== "wish_hold") {
      return;
    }

    if (!this.wishShown) {
      this.wishParticles = this.wishTargets.map((target) => this.createWishParticle(target));
      this.wishShown = true;
    }

    this.wishParticles.forEach((particle) => {
      const dx = particle.tx - particle.x;
      const dy = particle.ty - particle.y;
      particle.vx += dx * 0.018;
      particle.vy += dy * 0.018;
      particle.vx *= 0.82;
      particle.vy *= 0.82;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.alpha = Math.min(1, particle.alpha + 0.045);
    });
  }

  drawBackground() {
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, "#030713");
    gradient.addColorStop(0.38, "#091224");
    gradient.addColorStop(0.74, "#111a33");
    gradient.addColorStop(1, "#181433");
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);

    const horizon = this.ctx.createRadialGradient(
      this.width / 2,
      this.height * 0.95,
      0,
      this.width / 2,
      this.height * 0.95,
      this.width * 0.45
    );
    horizon.addColorStop(0, "rgba(112, 91, 187, 0.18)");
    horizon.addColorStop(0.45, "rgba(76, 112, 204, 0.12)");
    horizon.addColorStop(1, "rgba(0, 0, 0, 0)");
    this.ctx.fillStyle = horizon;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  drawAmbientDust() {
    this.ambientDust.forEach((dust) => {
      this.ctx.beginPath();
      this.ctx.fillStyle = `rgba(255, 255, 255, ${dust.alpha})`;
      this.ctx.shadowColor = "rgba(255, 255, 255, 0.4)";
      this.ctx.shadowBlur = 12;
      this.ctx.arc(dust.x, dust.y, dust.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;
  }

  drawRockets() {
    this.rockets.forEach((rocket) => rocket.draw(this.ctx));
  }

  drawSparkBursts() {
    this.sparkBursts.forEach((particle) => {
      this.ctx.beginPath();
      this.ctx.fillStyle = this.withAlpha(particle.color, particle.life);
      this.ctx.shadowColor = this.withAlpha(particle.color, Math.min(0.8, particle.life));
      this.ctx.shadowBlur = 16;
      this.ctx.arc(particle.x, particle.y, particle.size * particle.life, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;
  }

  drawTextParticles() {
    this.textParticles.forEach((particle) => {
      this.ctx.beginPath();
      this.ctx.fillStyle = this.withAlpha(particle.color, particle.alpha);
      this.ctx.shadowColor = this.withAlpha(particle.color, Math.min(1, particle.alpha + 0.1));
      this.ctx.shadowBlur = 20;
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;
  }

  drawWishParticles() {
    this.wishParticles.forEach((particle) => {
      this.ctx.beginPath();
      this.ctx.fillStyle = this.withAlpha(particle.color, particle.alpha);
      this.ctx.shadowColor = this.withAlpha(particle.color, Math.min(1, particle.alpha + 0.1));
      this.ctx.shadowBlur = 20;
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;
  }

  drawCakeParticles(phase, elapsed) {
    if (phase !== "build_particle_strawberry_cake" && phase !== "cake_zoom_in" && phase !== "wish_hold") {
      return;
    }

    const buildEnd =
      this.timeline.launchFireworks +
      this.timeline.formText +
      this.timeline.textHold +
      this.timeline.transition +
      this.timeline.buildCake;
    const zoomElapsed = Math.max(0, elapsed - buildEnd);
    const scale =
      phase === "cake_zoom_in" || phase === "wish_hold"
        ? 1 + Math.min(0.22, zoomElapsed / this.timeline.cakeZoomIn * 0.22)
        : 1;
    const centerX = this.width / 2;
    const centerY = this.height * 0.64;

    this.cakeParticles.forEach((particle) => {
      if (particle.alpha <= 0.04) {
        return;
      }

      const drawX = centerX + (particle.x - centerX) * scale;
      const drawY = centerY + (particle.y - centerY) * scale;
      const drawSize = particle.size * scale;

      this.ctx.beginPath();
      this.ctx.fillStyle = this.withAlpha(particle.color, particle.alpha);
      this.ctx.shadowColor = this.withAlpha(particle.color, 0.85);
      this.ctx.shadowBlur = particle.stage >= 2 ? 20 : 14;
      this.ctx.arc(drawX, drawY, drawSize, 0, Math.PI * 2);
      this.ctx.fill();
    });

    this.ctx.shadowBlur = 0;

    if (phase === "cake_zoom_in" || phase === "wish_hold") {
      const glow = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, this.width * 0.18);
      glow.addColorStop(0, "rgba(255, 214, 245, 0.18)");
      glow.addColorStop(0.4, "rgba(171, 214, 255, 0.12)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      this.ctx.fillStyle = glow;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  loop(timestamp) {
    if (!this.running) {
      return;
    }

    const elapsed = timestamp - this.phaseStart;
    const phase = this.getPhase(elapsed);
    const phaseElapsed = elapsed - this.getPhaseOffset(phase);

    this.drawBackground();
    this.stars.update(this.width);
    this.stars.draw(this.ctx);
    this.updateAmbientDust();
    this.drawAmbientDust();
    this.updateFireworks(elapsed);
    this.updateTextParticles(phase, phaseElapsed);
    this.updateCakeParticles(phase, elapsed);
    this.updateWishParticles(phase);

    this.drawRockets();
    this.drawSparkBursts();
    this.drawTextParticles();
    this.drawCakeParticles(phase, elapsed);
    this.drawWishParticles();

    if (phase === "wish_hold" && phaseElapsed >= this.timeline.wishHold && !this.autoNavigated) {
      this.autoNavigated = true;
      document.querySelector("#ceremony")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    this.lastTimestamp = timestamp;
    requestAnimationFrame(this.loop);
  }

  getPhaseOffset(phase) {
    if (phase === "launch_fireworks") {
      return 0;
    }
    if (phase === "explode_and_form_text") {
      return this.timeline.launchFireworks;
    }
    if (phase === "text_hold") {
      return this.timeline.launchFireworks + this.timeline.formText;
    }
    if (phase === "transition") {
      return this.timeline.launchFireworks + this.timeline.formText + this.timeline.textHold;
    }
    if (phase === "build_particle_strawberry_cake") {
      return this.timeline.launchFireworks + this.timeline.formText + this.timeline.textHold + this.timeline.transition;
    }
    if (phase === "cake_zoom_in") {
      return (
        this.timeline.launchFireworks +
        this.timeline.formText +
        this.timeline.textHold +
        this.timeline.transition +
        this.timeline.buildCake
      );
    }
    return (
      this.timeline.launchFireworks +
      this.timeline.formText +
      this.timeline.textHold +
      this.timeline.transition +
      this.timeline.buildCake +
      this.timeline.cakeZoomIn
    );
  }
}

let openingAnimation = null;

function showMainSite() {
  if (!lockScreen || !mainContent) {
    return;
  }

  lockScreen.classList.add("hidden");
  mainContent.classList.remove("hidden");

  const opening = document.querySelector("#opening");
  if (opening) {
    opening.scrollIntoView({ behavior: "smooth" });
  }

  if (!openingAnimation && openingSection && openingCanvas) {
    openingAnimation = new BirthdayOpeningAnimation(openingSection, openingCanvas, openingCopy);
  }

  openingAnimation?.start();
  revealVisibleBlocks();
}

if (passwordForm && passwordInput && passwordMessage) {
  passwordForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (passwordInput.value.trim() === SITE_PASSWORD) {
      passwordMessage.textContent = "";
      showMainSite();
      return;
    }

    passwordMessage.textContent = "再想想那个特别的日子。";
    passwordInput.value = "";
    passwordInput.focus();
  });
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(button.dataset.next);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
            }
          });
        },
        { threshold: 0.15 }
      )
    : null;

document.querySelectorAll(".fade-up").forEach((item) => {
  if (observer) {
    observer.observe(item);
  } else {
    item.classList.add("is-visible");
  }
});

document.querySelectorAll("img").forEach((image) => {
  image.addEventListener("error", () => {
    image.classList.add("is-missing");
  });

  if (image.complete && image.naturalWidth === 0) {
    image.classList.add("is-missing");
  }
});

if (bgm && musicBtn) {
  const updateMusicButton = (isPlaying) => {
    musicBtn.textContent = "♪";
    musicBtn.classList.toggle("playing", isPlaying);
    musicBtn.setAttribute("aria-pressed", String(isPlaying));
    musicBtn.setAttribute("aria-label", isPlaying ? "暂停《晚安》" : "播放《晚安》");
  };

  updateMusicButton(false);
  bgm.volume = 0.8;

  bgm.addEventListener("ended", () => {
    updateMusicButton(false);
  });

  bgm.addEventListener("error", () => {
    console.error("Audio failed to load.");
    updateMusicButton(false);
  });

  musicBtn.addEventListener("click", async () => {
    try {
      if (bgm.paused) {
        await bgm.play();
        updateMusicButton(true);
      } else {
        bgm.pause();
        updateMusicButton(false);
      }
    } catch (error) {
      console.error("Music playback failed.", error);
      updateMusicButton(false);
    }
  });
}

if (openHandwrite && handwriteGallery) {
  openHandwrite.addEventListener("click", () => {
    handwriteGallery.classList.toggle("is-open");
    openHandwrite.textContent = handwriteGallery.classList.contains("is-open")
      ? "收起手写祝福"
      : "打开手写祝福";
  });
}

function openLightbox(src, alt) {
  if (!lightbox || !lightboxImage) {
    return;
  }

  lightboxImage.src = src;
  lightboxImage.alt = alt || "";
  lightbox.classList.add("is-active");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function exitLightboxFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }

  if (lightboxFullscreen) {
    lightboxFullscreen.classList.remove("is-fullscreen");
    lightboxFullscreen.setAttribute("aria-label", "全屏查看");
  }
}

function closeLightbox() {
  if (!lightbox || !lightboxImage) {
    return;
  }

  lightbox.classList.remove("is-active");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  exitLightboxFullscreen();
  lightboxImage.src = "";
}

function toggleLightboxFullscreen() {
  if (!lightbox || !lightboxFullscreen) {
    return;
  }

  if (!document.fullscreenElement) {
    lightbox
      .requestFullscreen()
      .then(() => {
        lightboxFullscreen.classList.add("is-fullscreen");
        lightboxFullscreen.setAttribute("aria-label", "退出全屏");
      })
      .catch(() => {});
  } else {
    document.exitFullscreen()
      .then(() => {
        lightboxFullscreen.classList.remove("is-fullscreen");
        lightboxFullscreen.setAttribute("aria-label", "全屏查看");
      })
      .catch(() => {});
  }
}

document.querySelectorAll(".lightbox-target").forEach((img) => {
  img.addEventListener("click", () => {
    openLightbox(img.src, img.alt);
  });
});

if (lightboxClose) {
  lightboxClose.addEventListener("click", closeLightbox);
}

if (lightboxFullscreen) {
  lightboxFullscreen.addEventListener("click", toggleLightboxFullscreen);
}

if (lightboxImage) {
  lightboxImage.addEventListener("click", (event) => {
    event.stopPropagation();
    closeLightbox();
  });
}

const lightboxOverlay = lightbox?.querySelector(".lightbox-overlay");
if (lightboxOverlay) {
  lightboxOverlay.addEventListener("click", closeLightbox);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && lightbox?.classList.contains("is-active")) {
    closeLightbox();
  }
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && lightboxFullscreen) {
    lightboxFullscreen.classList.remove("is-fullscreen");
    lightboxFullscreen.setAttribute("aria-label", "全屏查看");
  }
});

window.addEventListener("scroll", revealVisibleBlocks, { passive: true });
window.addEventListener("load", revealVisibleBlocks);
