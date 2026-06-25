const STORAGE_KEY = "dailyPulse.webPreview.v1";
const AUTH_KEY = "dailyPulse.webPreview.auth.v1";
const SESSION_KEY = "dailyPulse.webPreview.session.v1";
const DAILY_TASK_RESET_KEY = "dailyPulse.webPreview.dailyTasksCleared.v1";
const DAILY_TASK_SCHEDULE_RESET_KEY = "dailyPulse.webPreview.dailyTasksScheduleReset.v2";
const FULL_COMPLETION_BONUS_POINTS = 20;
const FULL_COMPLETION_SETTLEMENT_HOUR = 23;

const difficultyPoints = {
  easy: 5,
  medium: 10,
  challenge: 20
};

const difficultyLabel = {
  easy: "简单",
  medium: "中等",
  challenge: "挑战"
};

const modeLabels = {
  student: "学生模式",
  worker: "上班族模式",
  fitness: "健身模式",
  pregnancy: "孕妈模式",
  normal: "普通模式"
};

const initialState = {
  user: {
    name: "DailyPulsar",
    avatar: "🌿",
    mode: "normal",
    signature: "把日子过得有一点点向上，就很好。",
    totalPoints: 0,
    currentStreak: 0
  },
  habits: [],
  records: [],
  wishes: [
    { id: cryptoId(), title: "喝一杯喜欢的咖啡", description: "给努力出现的自己一点香气。", requiredPoints: 40, estimatedAmount: 20, isCustom: false, isRedeemed: false, redeemedAt: null, note: "" },
    { id: cryptoId(), title: "看一场电影", description: "把一个晚上完整地留给自己。", requiredPoints: 120, estimatedAmount: 60, isCustom: false, isRedeemed: false, redeemedAt: null, note: "" },
    { id: cryptoId(), title: "买一本书", description: "奖励一个新的入口。", requiredPoints: 60, estimatedAmount: 30, isCustom: false, isRedeemed: false, redeemedAt: null, note: "" },
    { id: cryptoId(), title: "周末睡到自然醒", description: "允许身体把节奏慢慢找回来。", requiredPoints: 100, estimatedAmount: null, isCustom: false, isRedeemed: false, redeemedAt: null, note: "" },
    { id: cryptoId(), title: "买一双新跑鞋", description: "为下一段路准备轻快的脚步。", requiredPoints: 600, estimatedAmount: 300, isCustom: false, isRedeemed: false, redeemedAt: null, note: "" }
  ],
  chatMessages: [
    { id: cryptoId(), role: "assistant", content: "我在这里。你可以告诉我今天的状态，我们一起把计划调得轻一点、舒服一点。", createdAt: new Date().toISOString() }
  ],
  awardedStreakMilestones: [],
  awardedFullCompletionDays: [],
  pendingFullCompletionDays: []
};

let authSession = loadAuthSession();
let state = null;
let activeTab = "today";
let displayedMonth = startOfMonth(new Date());
let interactionEffects = null;
let stopLiquidEther = null;
let stopLightfall = null;
let stopEditorialMotion = null;
let hasPlayedTodayOpening = false;

const app = document.querySelector("#app");
const toastEl = document.querySelector("#toast");
const modalRoot = document.querySelector("#modal-root");

initializeLivingBackground();
interactionEffects = initializeInteractionEffects();
initializeDock();

document.querySelectorAll(".tab-button").forEach(button => {
  button.addEventListener("click", () => {
    activeTab = button.dataset.tab;
    document.querySelectorAll(".tab-button").forEach(tab => tab.classList.toggle("active", tab === button));
    closeModal();
    render();
  });
});

boot();

function boot() {
  if (!authSession) {
    state = null;
    renderAuthGate();
    return;
  }

  state = loadState();
  clearDailyTasksForThisPreview();
  clearPreviousCalendarTasks();
  settleFullCompletionBonuses();
  document.querySelector(".tabbar")?.removeAttribute("hidden");
  activeTab = "today";
  document.querySelectorAll(".tab-button").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === activeTab));
  render();
}

function initializeLivingBackground() {
  const motion = {
    rawX: window.innerWidth * 0.56,
    rawY: window.innerHeight * 0.34,
    smoothX: window.innerWidth * 0.56,
    smoothY: window.innerHeight * 0.34
  };

  document.documentElement.style.setProperty("--spot-x", `${motion.smoothX}px`);
  document.documentElement.style.setProperty("--spot-y", `${motion.smoothY}px`);

  document.addEventListener("pointermove", event => {
    motion.rawX = event.clientX;
    motion.rawY = event.clientY;
  }, { passive: true });

  const animate = () => {
    motion.smoothX += (motion.rawX - motion.smoothX) * 0.1;
    motion.smoothY += (motion.rawY - motion.smoothY) * 0.1;
    document.documentElement.style.setProperty("--spot-x", `${motion.smoothX}px`);
    document.documentElement.style.setProperty("--spot-y", `${motion.smoothY}px`);
    requestAnimationFrame(animate);
  };

  requestAnimationFrame(animate);
}

function initializeDock() {
  const dock = document.querySelector(".tabbar");
  const items = Array.from(document.querySelectorAll(".tab-button"));
  if (!dock || !items.length || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const reset = () => {
    items.forEach(item => {
      item.style.setProperty("--dock-scale", "1");
      delete item.dataset.dockNear;
    });
  };

  const update = clientX => {
    let closestItem = null;
    let closestDistance = Infinity;
    items.forEach(item => {
      const rect = item.getBoundingClientRect();
      const distance = Math.abs(clientX - (rect.left + rect.width / 2));
      const proximity = Math.max(0, 1 - distance / 132);
      item.style.setProperty("--dock-scale", (1 + proximity * 0.24).toFixed(3));
      if (distance < closestDistance) {
        closestDistance = distance;
        closestItem = item;
      }
    });
    items.forEach(item => {
      if (item === closestItem && closestDistance < 38) item.dataset.dockNear = "true";
      else delete item.dataset.dockNear;
    });
  };

  dock.addEventListener("pointermove", event => update(event.clientX), { passive: true });
  dock.addEventListener("pointerleave", reset, { passive: true });
  dock.addEventListener("focusin", event => {
    const item = event.target.closest(".tab-button");
    if (!item) return;
    reset();
    item.style.setProperty("--dock-scale", "1.18");
    item.dataset.dockNear = "true";
  });
  dock.addEventListener("focusout", () => {
    requestAnimationFrame(() => {
      if (!dock.contains(document.activeElement)) reset();
    });
  });
}

function initializeInteractionEffects() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;

  const canvas = document.createElement("canvas");
  canvas.className = "interaction-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const context = canvas.getContext("2d");
  const particles = Array.from({ length: 42 }, (_, index) => ({
    angle: (Math.PI * 2 * index) / 42,
    phase: Math.random() * Math.PI * 2,
    x: 0,
    y: 0
  }));
  const sparks = [];
  const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let pixelRatio = 1;
  let swiping = false;
  let swipeIntensity = 0;

  const resize = () => {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * pixelRatio);
    canvas.height = Math.round(window.innerHeight * pixelRatio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  };

  const emitSparks = (x, y) => {
    const now = performance.now();
    const color = ["#dbff8b", "#8cf4df", "#ffe09a"][Math.floor(Math.random() * 3)];
    for (let index = 0; index < 9; index += 1) {
      sparks.push({
        x,
        y,
        angle: (Math.PI * 2 * index) / 9 + (Math.random() - 0.5) * 0.16,
        start: now,
        color
      });
    }
  };

  const draw = timestamp => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      const spark = sparks[index];
      const progress = Math.min((timestamp - spark.start) / 420, 1);
      if (progress === 1) {
        sparks.splice(index, 1);
        continue;
      }
      const eased = progress * (2 - progress);
      const distance = eased * 24;
      const length = 11 * (1 - eased);
      context.globalAlpha = 1 - progress;
      context.strokeStyle = spark.color;
      context.lineWidth = 2;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(spark.x + Math.cos(spark.angle) * distance, spark.y + Math.sin(spark.angle) * distance);
      context.lineTo(spark.x + Math.cos(spark.angle) * (distance + length), spark.y + Math.sin(spark.angle) * (distance + length));
      context.stroke();
    }

    if (swiping || swipeIntensity > 0.01) {
      swipeIntensity += ((swiping ? 1 : 0) - swipeIntensity) * 0.12;
      const time = timestamp / 1000;
      particles.forEach((particle, index) => {
        const radius = 28 + (index % 4) * 5 + Math.sin(time * 5 + particle.phase) * 3;
        const angle = particle.angle + time * 0.65;
        const targetX = pointer.x + Math.cos(angle) * radius;
        const targetY = pointer.y + Math.sin(angle) * radius;
        particle.x += (targetX - particle.x) * 0.14;
        particle.y += (targetY - particle.y) * 0.14;
        const tangent = angle + Math.PI / 2;
        const length = 4 + (index % 3) * 2;
        context.globalAlpha = swipeIntensity * (0.4 + (index % 5) * 0.1);
        context.strokeStyle = index % 2 ? "#a8f6c7" : "#8ee9e0";
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(particle.x - Math.cos(tangent) * length / 2, particle.y - Math.sin(tangent) * length / 2);
        context.lineTo(particle.x + Math.cos(tangent) * length / 2, particle.y + Math.sin(tangent) * length / 2);
        context.stroke();
      });
    }

    context.globalAlpha = 1;
    requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("click", event => {
    if (event.target.closest("button, .habit-card, .wish-card, .action-row")) {
      emitSparks(event.clientX, event.clientY);
    }
  });
  requestAnimationFrame(draw);

  return {
    startSwipe(x, y) {
      pointer.x = x;
      pointer.y = y;
      particles.forEach(particle => {
        particle.x = x;
        particle.y = y;
      });
      swiping = true;
    },
    moveSwipe(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    endSwipe() {
      swiping = false;
    }
  };
}

function render() {
  if (!authSession) {
    renderAuthGate();
    return;
  }
  stopLiquidEther?.();
  stopLiquidEther = null;
  stopLightfall?.();
  stopLightfall = null;
  stopEditorialMotion?.();
  stopEditorialMotion = null;
  document.body.dataset.scene = activeTab;
  settleFullCompletionBonuses();
  recomputeStreak();
  if (activeTab === "today") renderToday();
  if (activeTab === "calendar") renderCalendar();
  if (activeTab === "ai") renderAI();
  if (activeTab === "profile") renderProfile();
}

function renderAuthGate() {
  stopLiquidEther?.();
  stopLiquidEther = null;
  stopLightfall?.();
  stopLightfall = null;
  stopEditorialMotion?.();
  stopEditorialMotion = null;
  document.body.dataset.scene = "auth";
  document.querySelector(".tabbar")?.setAttribute("hidden", "");
  closeModal();

  app.innerHTML = `
    <section class="auth-screen">
      <div class="auth-panel">
        <div class="auth-brand">
          <span class="cartoon-sticker sticker-sprout" aria-hidden="true"></span>
          <span class="eyebrow">DAILYPULSE</span>
          <h1>先登录，再开始今天。</h1>
          <p>把打卡、积分和愿望留在自己的账号里。</p>
        </div>

        <form class="auth-form" id="auth-form">
          <label class="small-muted" for="auth-name">账号</label>
          <input class="field" id="auth-name" name="name" autocomplete="username" maxlength="24" placeholder="输入账号名" required>
          <label class="small-muted" for="auth-password">密码</label>
          <input class="field" id="auth-password" name="password" type="password" autocomplete="current-password" minlength="4" placeholder="至少 4 位" required>
          <button class="primary-btn" type="submit">登录</button>
          <button class="secondary-btn" data-auth-register type="button">创建账号</button>
        </form>
      </div>
    </section>
  `;

  const form = document.querySelector("#auth-form");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    await signInFromForm(form);
  });
  bind("[data-auth-register]", "click", async () => {
    await registerFromForm(form);
  });
}

function renderToday() {
  const rate = completionRate(todayKey());
  const todayHabits = activeHabits(todayKey());
  const completedCount = todayHabits.filter(habit => isCompleted(habit.id, todayKey())).length;
  const settlementNote = fullCompletionSettlementNote(todayKey());

  app.innerHTML = `
    <section class="screen today-screen today-editorial">
      <div class="screen-header today-opening">
        <div>
          <h1 class="screen-title"><span class="opening-title-clip"><span class="opening-title">今日</span></span></h1>
          <p class="screen-subtitle opening-subtitle">${formatReadableDate(new Date())}</p>
        </div>
        <button class="primary-btn botanical-action" data-action="open-add-habit" type="button"><span class="cartoon-sticker sticker-sprout" aria-hidden="true"></span>新增任务</button>
      </div>

      <section class="calendar-garden-panel today-garden-panel">
        <span class="corner-sticker calendar-corner sticker-hang" aria-hidden="true"></span>
        <section class="botanical-hero magic-bento-card opening-hero">
        <div class="hero-copy">
          <span class="eyebrow green-ink">ROOTED RHYTHM</span>
          <h2>让今天长出一点秩序。</h2>
          <p>${greeting()} ${encouragement(rate)}</p>
          <span class="hero-note">训练、补水、阅读和恢复，都是在给身体与生活补充养分。</span>
        </div>
        ${progressRing(rate)}
        </section>

        <section class="today-motion-module stats-motion-module">
          <span class="module-motion-title" aria-hidden="true">SCORE</span>
          <div class="grid-2 stats-grid today-bento-stats">
            ${statCard("今日积分", `+${dayPointsTotal(todayKey())}`, "✦", "orange", "today")}
            ${statCard("总积分", state.user.totalPoints, "★", "", "all")}
          </div>
          ${settlementNote ? `<div class="settlement-note">${settlementNote}</div>` : ""}
        </section>

        <section class="today-motion-module tasks-motion-module">
          <span class="module-motion-title" aria-hidden="true">RITUAL</span>
          <div class="section-title">
            <div><span class="section-kicker">一点一点长出来</span><h2>今日任务</h2></div>
            <span class="pill">${completedCount}/${todayHabits.length}</span>
          </div>

          <div class="habit-list">
            ${todayHabits.map(habitCard).join("")}
          </div>
        </section>
      </section>
    </section>
  `;

  bind("[data-action='open-add-habit']", "click", openAddHabitModal);
  bindAll("[data-toggle-habit]", "click", event => beginHabitCheckIn(event.currentTarget.dataset.toggleHabit, todayKey()));
  bindAll("[data-open-habit]", "click", event => openHabitDetail(event.currentTarget.dataset.openHabit, todayKey()));
  bindAll("[data-delete-habit]", "click", event => {
    event.stopPropagation();
    deleteHabit(event.currentTarget.dataset.deleteHabit);
  });
  bindAll("[data-open-points]", "click", event => openPointsDetail(event.currentTarget.dataset.openPoints));
  setupSwipeRows();
  initializeMagicBento();
  stopEditorialMotion = initializeTodayEditorialMotion();
}

function initializeTodayEditorialMotion() {
  const screen = document.querySelector(".today-editorial");
  if (!screen || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;

  screen.classList.add("motion-enabled");
  if (hasPlayedTodayOpening) {
    screen.classList.add("opening-complete");
  } else {
    requestAnimationFrame(() => {
      screen.classList.add("opening-play");
      hasPlayedTodayOpening = true;
    });
  }

  const modules = Array.from(screen.querySelectorAll(".today-motion-module"));
  modules.forEach(module => {
    module.querySelectorAll(".stat, .habit-card").forEach((card, index) => {
      card.style.setProperty("--module-stagger", `${160 + index * 130}ms`);
    });
  });

  const revealModule = module => module.classList.add("editorial-revealed");
  if (!("IntersectionObserver" in window)) {
    modules.forEach(revealModule);
  }
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      revealModule(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.18 }) : null;
  modules.forEach(module => observer?.observe(module));

  const hero = screen.querySelector(".opening-hero");
  let scrollFrame = 0;
  const updateParallax = () => {
    scrollFrame = 0;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const shift = Math.max(-22, Math.min(22, -rect.top * 0.06));
    hero.style.setProperty("--hero-parallax", `${shift}px`);
  };
  const onScroll = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateParallax);
  };
  updateParallax();
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    observer?.disconnect();
    window.removeEventListener("scroll", onScroll);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
  };
}

function initializeMagicBento() {
  if (window.matchMedia?.("(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
  const panel = document.querySelector(".today-garden-panel");
  if (!panel) return;

  panel.querySelectorAll(".botanical-hero, .stat, .habit-card").forEach(card => {
    const supportsTilt = !card.classList.contains("habit-card");
    card.classList.add("magic-bento-card");
    if (supportsTilt) card.classList.add("magic-bento-tilt");

    let frameId = 0;
    let pointer = null;
    const reset = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      pointer = null;
      card.classList.remove("magic-bento-active");
      card.style.setProperty("--bento-glow", "0");
      card.style.setProperty("--bento-tilt-x", "0deg");
      card.style.setProperty("--bento-tilt-y", "0deg");
      card.style.setProperty("--bento-shift-x", "0px");
      card.style.setProperty("--bento-shift-y", "0px");
    };

    card.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        if (!pointer) return;
        const rect = card.getBoundingClientRect();
        const offsetX = (pointer.x - rect.left) / rect.width - 0.5;
        const offsetY = (pointer.y - rect.top) / rect.height - 0.5;
        card.style.setProperty("--bento-x", `${((offsetX + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty("--bento-y", `${((offsetY + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty("--bento-glow", "1");
        if (supportsTilt) {
          card.style.setProperty("--bento-tilt-x", `${(-offsetY * 5).toFixed(2)}deg`);
          card.style.setProperty("--bento-tilt-y", `${(offsetX * 5).toFixed(2)}deg`);
          card.style.setProperty("--bento-shift-x", `${(offsetX * 4).toFixed(1)}px`);
          card.style.setProperty("--bento-shift-y", `${(offsetY * 3).toFixed(1)}px`);
        }
        card.classList.add("magic-bento-active");
      });
    });
    card.addEventListener("pointerleave", reset);
    card.addEventListener("blur", reset);
  });
}

function initializeLiquidEther() {
  const host = document.querySelector(".liquid-ether");
  if (!host || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  host.append(canvas);

  canvas.className = "liquid-ether-canvas";
  const palette = ["rgba(39, 255, 213, 0.72)", "rgba(177, 244, 103, 0.58)", "rgba(63, 183, 255, 0.54)", "rgba(255, 213, 116, 0.42)"];
  const pointer = { x: 0.5, y: 0.5, velocity: 0, activeAt: 0 };
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let frameId = 0;
  let lastPointerX = 0.5;
  let lastPointerY = 0.5;

  const resize = () => {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };

  const updatePointer = event => {
    const screen = event.target.closest?.(".today-screen");
    if (!screen) return;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const nextY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointer.velocity = Math.min(1, Math.hypot(nextX - lastPointerX, nextY - lastPointerY) * 16);
    pointer.x = nextX;
    pointer.y = nextY;
    lastPointerX = nextX;
    lastPointerY = nextY;
    pointer.activeAt = performance.now();
  };

  const drawBand = (time, index, focusX, focusY, force) => {
    const step = 20;
    const baseY = height * (0.18 + index * 0.23);
    const amplitude = height * (0.08 + index * 0.014);
    context.strokeStyle = palette[index];
    context.lineWidth = height * (0.18 + index * 0.015);
    context.beginPath();
    for (let x = -step; x <= width + step; x += step) {
      const normalizedX = x / width;
      const distance = normalizedX - focusX;
      const pull = Math.exp(-(distance * distance) / 0.018) * (focusY - 0.5) * height * (0.52 + force);
      const y = baseY
        + Math.sin(normalizedX * 6.2 + time * (1.08 + index * 0.13) + index * 1.8) * amplitude
        + Math.sin(normalizedX * 14 + time * 1.44 + index) * height * 0.025
        + pull;
      if (x === -step) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  };

  const draw = timestamp => {
    const time = timestamp / 1000;
    const idle = timestamp - pointer.activeAt > 1700;
    const autoX = 0.5 + Math.sin(time * 0.62) * 0.24;
    const autoY = 0.5 + Math.cos(time * 0.86) * 0.18;
    const focusX = idle ? autoX : pointer.x;
    const focusY = idle ? autoY : pointer.y;
    const force = idle ? 0.12 : pointer.velocity;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = "#023832";
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "screen";
    context.filter = "blur(20px)";
    palette.forEach((_, index) => drawBand(time, index, focusX, focusY, force));
    context.filter = "none";

    if (!idle) {
      const cursorX = focusX * width;
      const cursorY = focusY * height;
      const ripple = 22 + Math.sin(time * 8) * 3 + force * 18;
      context.strokeStyle = "rgba(225, 255, 166, 0.9)";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(cursorX, cursorY, ripple, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = "rgba(103, 255, 226, 0.52)";
      context.lineWidth = 5;
      context.beginPath();
      context.arc(cursorX, cursorY, ripple + 10, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "#e8ffb6";
      context.beginPath();
      context.arc(cursorX, cursorY, 3.5, 0, Math.PI * 2);
      context.fill();
    }
    context.globalCompositeOperation = "source-over";
    frameId = requestAnimationFrame(draw);
  };

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resize();
  observer?.observe(host);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("pointermove", updatePointer, { passive: true });
  document.addEventListener("pointerdown", updatePointer, { passive: true });
  frameId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frameId);
    observer?.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("pointermove", updatePointer);
    document.removeEventListener("pointerdown", updatePointer);
  };
}

function renderCalendar() {
  const monthLabel = `${displayedMonth.getFullYear()}年${displayedMonth.getMonth() + 1}月`;
  const cells = monthCells(displayedMonth);
  const monthRate = Math.round(monthCompletionRate(displayedMonth) * 100);

  app.innerHTML = `
    <section class="screen calendar-screen">
      <div class="lightfall" aria-hidden="true"></div>
      <div class="screen-header">
        <div>
          <h1 class="screen-title">日历</h1>
          <p class="screen-subtitle">用颜色记录每一次稳定出现。</p>
        </div>
      </div>

      <section class="calendar-visual">
        <div>
          <span class="eyebrow green-ink">GROW WITH RHYTHM</span>
          <h2>把连续出现，养成自己的生命力。</h2>
          <p>不追求每天都完美，把训练、恢复与每一次回来慢慢记下来。</p>
        </div>
        <span class="cartoon-sticker visual-sticker sticker-hang" aria-hidden="true"></span>
      </section>

      <section class="calendar-garden-panel">
        <span class="corner-sticker calendar-corner sticker-tree" aria-hidden="true"></span>
        <div class="calendar-header">
          <button class="icon-btn" data-action="prev-month" type="button">‹</button>
          <div class="calendar-month-title">
            <span class="cartoon-sticker calendar-sticker sticker-sunflower" aria-hidden="true"></span>
            <div><span>本月生长轨迹</span><strong>${monthLabel}</strong></div>
          </div>
          <button class="icon-btn" data-action="next-month" type="button">›</button>
        </div>
        <div class="calendar-summary-line"><span>本月完成率</span><strong>${monthRate}%</strong><span>每一次出现都算数</span></div>
        <div class="legend">
          ${legend("full", "全部完成")}
          ${legend("partial", "过半")}
          ${legend("missed", "未完成")}
          ${legend("future", "未来")}
        </div>
        <div class="calendar-grid">
          ${["日", "一", "二", "三", "四", "五", "六"].map(day => `<div class="weekday">${day}</div>`).join("")}
          ${cells.map(cell => {
            if (!cell) return `<button class="day-cell blank" type="button" disabled></button>`;
            const key = dateKey(cell);
            const status = dayStatus(key);
            const isToday = key === todayKey();
            return `<button class="day-cell ${status} ${isToday ? "today" : ""}" data-open-day="${key}" type="button"><span class="day-number">${cell.getDate()}</span></button>`;
          }).join("")}
        </div>
      </section>
    </section>
  `;

  bind("[data-action='prev-month']", "click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  bind("[data-action='next-month']", "click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  bindAll("[data-open-day]", "click", event => openDayDetail(event.currentTarget.dataset.openDay));
  initializeCalendarTilt();
  stopLightfall = initializeLightfall();
}

function initializeCalendarTilt() {
  if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;

  document.querySelectorAll(".day-cell:not(.blank)").forEach(cell => {
    let frameId = 0;
    let pointerPosition = null;
    const reset = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      pointerPosition = null;
      cell.style.setProperty("--tilt-x", "0deg");
      cell.style.setProperty("--tilt-y", "0deg");
      cell.style.setProperty("--tilt-glare", "0");
      cell.style.setProperty("--tilt-scale", "1");
      cell.classList.remove("tilting");
    };

    cell.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointerPosition = { x: event.clientX, y: event.clientY };
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        if (!pointerPosition) return;
        const rect = cell.getBoundingClientRect();
        const offsetX = (pointerPosition.x - rect.left) / rect.width - 0.5;
        const offsetY = (pointerPosition.y - rect.top) / rect.height - 0.5;
        cell.style.setProperty("--tilt-x", `${(-offsetY * 6).toFixed(2)}deg`);
        cell.style.setProperty("--tilt-y", `${(offsetX * 6).toFixed(2)}deg`);
        cell.style.setProperty("--tilt-glare", "0.24");
        cell.style.setProperty("--tilt-scale", "1.045");
        cell.classList.add("tilting");
      });
    });

    cell.addEventListener("pointerleave", reset);
    cell.addEventListener("blur", reset);
  });
}

function initializeLightfall() {
  const host = document.querySelector(".lightfall");
  if (!host || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;

  const canvas = document.createElement("canvas");
  canvas.className = "lightfall-canvas";
  const context = canvas.getContext("2d");
  host.append(canvas);

  const colors = ["#a6fff0", "#d7ff91", "#9bcaff", "#fff0a8"];
  const pointer = { x: 0.5, y: 0.5, activeAt: 0 };
  const streaks = Array.from({ length: 46 }, () => ({}));
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let frameId = 0;
  let previousTime = 0;

  const resetStreak = (streak, startAbove = false) => {
    streak.x = Math.random() * width;
    streak.y = startAbove ? -Math.random() * height : Math.random() * height;
    streak.speed = 34 + Math.random() * 92;
    streak.length = 20 + Math.random() * 62;
    streak.width = 0.7 + Math.random() * 1.6;
    streak.color = colors[Math.floor(Math.random() * colors.length)];
    streak.phase = Math.random() * Math.PI * 2;
  };

  const resize = () => {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    streaks.forEach(streak => resetStreak(streak));
  };

  const updatePointer = event => {
    if (!event.target.closest?.(".calendar-screen")) return;
    const rect = host.getBoundingClientRect();
    pointer.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    pointer.y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointer.activeAt = performance.now();
  };

  const draw = timestamp => {
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0.016;
    previousTime = timestamp;
    const pointerActive = timestamp - pointer.activeAt < 1200;
    const cursorX = pointer.x * width;
    const cursorY = pointer.y * height;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = "#062822";
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "screen";

    streaks.forEach(streak => {
      streak.y += streak.speed * delta;
      streak.x += Math.sin(timestamp / 1000 + streak.phase) * delta * 8;
      if (streak.y - streak.length > height) resetStreak(streak, true);
      const distance = Math.hypot(streak.x - cursorX, streak.y - cursorY);
      const flare = pointerActive ? Math.max(0, 1 - distance / Math.max(width, height) * 2.1) : 0;
      context.globalAlpha = 0.28 + Math.sin(timestamp / 520 + streak.phase) * 0.14 + flare * 0.6;
      context.strokeStyle = streak.color;
      context.lineWidth = streak.width + flare * 1.5;
      context.shadowBlur = 10 + flare * 18;
      context.shadowColor = streak.color;
      context.beginPath();
      context.moveTo(streak.x, streak.y - streak.length);
      context.lineTo(streak.x, streak.y);
      context.stroke();
    });

    context.shadowBlur = 0;
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
    frameId = requestAnimationFrame(draw);
  };

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resize();
  observer?.observe(host);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("pointermove", updatePointer, { passive: true });
  frameId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frameId);
    observer?.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("pointermove", updatePointer);
  };
}

function renderAI() {
  const quick = ["今天不想运动怎么办？", "我想减肥，怎么安排？", "最近睡不好怎么办？", "今天感冒了，还能健身吗？", "我压力有点大"];

  app.innerHTML = `
    <section class="screen">
      <div class="screen-header">
        <div class="ai-heading">
          <span class="cartoon-sticker ai-sticker sticker-succulent" aria-hidden="true"></span>
          <div>
            <span class="eyebrow green-ink">YOUR GROWTH COMPANION</span>
            <h1 class="screen-title">Pulse</h1>
            <p class="screen-subtitle">温和、客观、不制造焦虑的日常陪伴。</p>
          </div>
        </div>
      </div>

      <div class="chat-list">
        ${state.chatMessages.map(message => `<div class="bubble ${message.role === "user" ? "user" : ""}">${escapeHtml(message.content)}</div>`).join("")}
      </div>

      <div class="quick-row">
        ${quick.map((text, index) => `<button class="quick-card" data-quick="${escapeAttr(text)}" type="button"><span class="quick-card-index">0${index + 1}</span><span class="quick-card-text">${escapeHtml(text)}</span></button>`).join("")}
      </div>

      <form class="chat-input" id="chat-form">
        <input class="field" id="chat-text" placeholder="告诉 Pulse 你今天的状态">
        <button class="primary-btn" type="submit">发送</button>
      </form>
    </section>
  `;

  bindAll("[data-quick]", "click", event => sendChat(event.currentTarget.dataset.quick));
  document.querySelector("#chat-form").addEventListener("submit", event => {
    event.preventDefault();
    const input = document.querySelector("#chat-text");
    sendChat(input.value);
    input.value = "";
  });
}

function renderProfile() {
  app.innerHTML = `
    <section class="screen">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">个人中心</h1>
          <p class="screen-subtitle">积分、连续天数、愿望和生活模式都在这里。</p>
        </div>
      </div>

      <section class="profile-banner">
        <div class="profile-copy">
          <span class="eyebrow">PERSONAL GROWTH</span>
          <h2>${escapeHtml(state.user.name)}</h2>
          <div class="small-muted">${modeLabels[state.user.mode]}</div>
          <p>${escapeHtml(state.user.signature || "写下一句想陪伴自己的话。")}</p>
        </div>
        <button class="icon-btn profile-edit-btn" data-edit-profile type="button" aria-label="编辑个人资料" title="编辑个人资料">✎</button>
      </section>

      <div class="grid-2" style="margin-top: 14px">
        ${statCard("当前积分", state.user.totalPoints, "★", "")}
        ${statCard("连续天数", `${state.user.currentStreak}`, "🔥", "orange")}
        ${statCard("本月完成率", `${Math.round(monthCompletionRate() * 100)}%`, "◷", "")}
        ${statCard("已兑换愿望", redeemedWishes().length, "🎁", "orange")}
      </div>

      <div class="card" style="margin-top: 14px">
        <label class="small-muted" for="mode-select">生活模式</label>
        <select id="mode-select" class="select" style="margin-top: 8px">
          ${Object.entries(modeLabels).map(([value, label]) => `<option value="${value}" ${value === state.user.mode ? "selected" : ""}>${label}</option>`).join("")}
        </select>
      </div>

      <div class="row-list" style="margin-top: 14px">
        ${actionRow("🎁", "愿望库", "用积分兑换自己的奖励", "wishes")}
        ${actionRow("✦", "愿望墙", "看看已经点亮的时刻", "wall")}
        ${actionRow("📈", "数据统计", "查看完成率和积分变化", "stats")}
        ${actionRow("🎨", "主题设置", "P1：入口已预留", "theme")}
        ${actionRow("⇥", "退出登录", "回到账号入口", "logout")}
        ${actionRow("↺", "重置演示数据", "清空浏览器里的本地保存", "reset", true)}
      </div>
    </section>
  `;

  document.querySelector("#mode-select").addEventListener("change", event => {
    state.user.mode = event.target.value;
    saveState();
    renderProfile();
  });
  bind("[data-edit-profile]", "click", openProfileEditor);
  bindAll("[data-profile-action]", "click", event => {
    const action = event.currentTarget.dataset.profileAction;
    if (action === "wishes") openWishLibrary();
    if (action === "wall") openWishWall();
    if (action === "stats") openStats();
    if (action === "theme") showToast("主题设置已预留。");
    if (action === "logout") {
      signOut();
      return;
    }
    if (action === "reset") {
      if (confirm("确定重置演示数据？")) {
        clearStoredState();
        state = structuredCloneSafe(initialState);
        saveState();
        showToast("演示数据已重置。");
        render();
      }
    }
  });
}

function openProfileEditor() {
  openModal(`
    <div class="modal-head">
      <h2>编辑个人资料</h2>
      <button class="icon-btn" data-close-modal type="button" aria-label="关闭">×</button>
    </div>
    <form class="form-grid" id="profile-form">
      <label class="small-muted" for="profile-name">名称</label>
      <input class="field" id="profile-name" name="name" maxlength="24" value="${escapeAttr(state.user.name)}" required>
      <label class="small-muted" for="profile-signature">个人语录</label>
      <textarea class="textarea" id="profile-signature" name="signature" maxlength="100" placeholder="写下一句想陪伴自己的话。">${escapeHtml(state.user.signature || "")}</textarea>
      <button class="primary-btn" type="submit">保存</button>
    </form>
  `, { centered: true, modalClass: "profile-editor-modal" });

  document.querySelector("#profile-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim().slice(0, 24);
    if (!name) return;
    state.user.name = name;
    state.user.signature = String(data.get("signature") || "").trim().slice(0, 100);
    saveState();
    closeModal();
    showToast("个人资料已更新。");
    renderProfile();
  });
}

function habitCard(habit) {
  const done = isCompleted(habit.id, todayKey());
  const habitStickers = {
    easy: "sticker-sprout",
    medium: "sticker-hang",
    challenge: "sticker-tree"
  };
  const cornerSticker = habitStickers[habit.difficulty] || "sticker-succulent";
  return `
    <div class="swipe-row" data-swipe-row>
      <div class="swipe-actions">
        <button class="swipe-action complete-action" data-toggle-habit="${habit.id}" type="button">${done ? "撤销" : "完成"}</button>
        <button class="swipe-action delete-action" data-delete-habit="${habit.id}" type="button">删除</button>
      </div>
      <article class="habit-card swipe-content ${done ? "done" : ""}">
        <span class="corner-sticker ${cornerSticker}" aria-hidden="true"></span>
        <button class="habit-icon" data-open-habit="${habit.id}" type="button" aria-label="打开 ${escapeAttr(habit.title)}">${habit.icon}</button>
        <button class="unstyled" data-open-habit="${habit.id}" type="button" style="text-align:left;border:0;background:transparent;padding:0">
          <p class="habit-title">${escapeHtml(habit.title)}</p>
          <div class="habit-meta">${difficultyLabel[habit.difficulty]} · +${habit.points} 积分</div>
          <div class="habit-meta">计划：${formatSchedule(habit)}</div>
          <div class="habit-meta">${escapeHtml(habit.targetDescription || "今天轻轻完成一点就好。")}</div>
        </button>
      </article>
    </div>
  `;
}

function statCard(label, value, icon, extraClass, pointsScope = "") {
  const statStickers = {
    "今日积分": "sticker-sunflower",
    "总积分": "sticker-tree",
    "当前积分": "sticker-sprout",
    "可用积分": "sticker-cactus",
    "连续天数": "sticker-hang",
    "本周完成率": "sticker-succulent",
    "本月完成率": "sticker-sunflower",
    "已兑换愿望": "sticker-tree"
  };
  const cornerSticker = statStickers[label] || (extraClass === "orange" ? "sticker-sunflower" : "sticker-sprout");
  const tagName = pointsScope ? "button" : "div";
  const action = pointsScope ? ` data-open-points="${pointsScope}" type="button"` : "";
  return `
    <${tagName} class="stat ${extraClass} ${pointsScope ? "stat-button" : ""}"${action}>
      <span class="corner-sticker stat-corner ${cornerSticker}" aria-hidden="true"></span>
      <div class="stat-icon">${icon}</div>
      <div>
        <p class="stat-label">${label}</p>
        <p class="stat-value">${value}</p>
      </div>
    </${tagName}>
  `;
}

function openPointsDetail(scope) {
  const isToday = scope === "today";
  const records = state.records
    .filter(record => record.isCompleted && (!isToday || record.date === todayKey()))
    .map(record => {
      const habit = state.habits.find(item => item.id === record.habitId);
      return {
        title: habit?.title || "已删除任务",
        icon: habit?.icon || "✦",
        date: record.date,
        points: record.pointsEarned || 0,
        createdAt: record.createdAt || `${record.date}T00:00:00`
      };
    });

  const bonusRows = state.awardedFullCompletionDays
    .filter(date => !isToday || date === todayKey())
    .map(date => ({ title: "当日全部完成奖励", icon: "✦", date, points: FULL_COMPLETION_BONUS_POINTS, createdAt: `${date}T23:00:00` }));
  const pendingRows = state.pendingFullCompletionDays
    .filter(date => !isToday || date === todayKey())
    .map(date => ({ title: "当日全部完成奖励（23:00待结算）", icon: "◷", date, points: FULL_COMPLETION_BONUS_POINTS, createdAt: `${date}T23:00:00`, pending: true }));
  const streakBonusMap = { 3: 10, 7: 20, 15: 40, 30: 100 };
  const streakRows = isToday ? [] : state.awardedStreakMilestones.map(streak => ({
    title: `连续打卡 ${streak} 天奖励`,
    icon: "✦",
    date: "里程碑奖励",
    points: streakBonusMap[streak] || 0,
    createdAt: ""
  }));
  const entries = [...records, ...bonusRows, ...pendingRows, ...streakRows]
    .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)));
  const detailTotal = entries.reduce((sum, entry) => sum + (entry.pending ? 0 : entry.points), 0);
  const title = isToday ? "今日已完成事项" : "全部积分明细";
  const summary = isToday ? pointsEarned(todayKey()) + bonusRows.reduce((sum, row) => sum + row.points, 0) : state.user.totalPoints;

  openModal(`
    <div class="modal-head">
      <h2>${title}</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <div class="points-summary">
      <span>${isToday ? "今日获得" : "累计积分"}</span>
      <strong>+${summary}</strong>
      ${!isToday && detailTotal !== summary ? `<small>已显示 ${detailTotal} 积分记录</small>` : ""}
    </div>
    <div class="points-detail-list">
      ${entries.length ? entries.map(entry => `
        <div class="points-detail-row">
          <span class="points-detail-icon">${entry.icon}</span>
          <div class="points-detail-main">
            <strong>${escapeHtml(entry.title)}</strong>
            <span>${escapeHtml(entry.pending ? `${entry.date} · 23:00结算` : entry.date)}</span>
          </div>
          <strong class="points-detail-value">${entry.pending ? "待+" : "+"}${entry.points}</strong>
        </div>
      `).join("") : `<div class="empty">完成一项任务后，这里会记录对应积分。</div>`}
    </div>
  `, { centered: true, modalClass: "points-detail-modal" });
}

function progressRing(rate) {
  const percent = Math.round(rate * 100);
  return `<div class="ring" style="--progress:${percent * 3.6}deg"><span>${percent}%</span></div>`;
}

function legend(status, text) {
  return `<span class="pill"><span class="dot day-cell ${status}" style="aspect-ratio:auto"></span>${text}</span>`;
}

function actionRow(icon, title, subtitle, action, danger = false) {
  const stickers = {
    wishes: "sticker-sprout",
    wall: "sticker-hang",
    stats: "sticker-tree",
    theme: "sticker-sunflower",
    reset: "sticker-cactus"
  };
  return `
    <button class="action-row ${danger ? "danger-btn" : ""}" data-profile-action="${action}" type="button">
      <span class="row-icon">${icon}</span>
      <span class="row-main">
        <strong>${title}</strong>
        <span class="row-subtitle" style="display:block">${subtitle}</span>
      </span>
      <span class="cartoon-sticker mini-sticker ${stickers[action] || "sticker-sprout"}" aria-hidden="true"></span>
      <span>›</span>
    </button>
  `;
}

function openAddHabitModal() {
  openModal(`
    <div class="modal-head">
      <h2>新增习惯</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <form class="form-grid" id="habit-form">
      <input class="field" name="title" placeholder="例如：背单词 15 分钟" required>
      <select class="select" name="difficulty">
        <option value="easy">完成等级：简单 · 5 积分</option>
        <option value="medium">完成等级：中等 · 10 积分</option>
        <option value="challenge">完成等级：挑战 · 20 积分</option>
      </select>
      <textarea class="textarea" name="targetDescription" placeholder="写一句温柔的目标说明"></textarea>
      <div class="time-range">
        <label><span>开始日期与时间</span><input class="field" name="startAt" type="datetime-local" value="${dateTimeLocal(0, "10:00")}" required></label>
        <label><span>结束日期与时间</span><input class="field" name="endAt" type="datetime-local" value="${dateTimeLocal(0, "10:30")}" required></label>
      </div>
      <p class="small-muted">结束日期可设为次日或更晚，适合旅行、夜班、连续训练等跨天活动。</p>
      <label class="photo-option"><input type="checkbox" name="isDaily"> 每日需要打卡</label>
      <p class="small-muted">未勾选时，任务只在开始日期出现；勾选后会从开始日期起每天出现，直到你删除它。</p>
      <label class="photo-option"><input type="checkbox" name="requiresPhoto"> 完成时需要拍照打卡</label>
      <p class="small-muted">开启后，完成任务时可从手机相册选择照片或直接调用相机。</p>
      <button class="primary-btn" type="submit">保存</button>
    </form>
  `);

  document.querySelector("#habit-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const difficulty = data.get("difficulty");
    const startAt = String(data.get("startAt"));
    const endAt = String(data.get("endAt"));
    if (new Date(startAt) >= new Date(endAt)) {
      showToast("结束日期时间需要晚于开始日期时间。");
      return;
    }
    state.habits.push({
      id: cryptoId(),
      title: String(data.get("title")).trim(),
      icon: "📌",
      difficulty,
      points: difficultyPoints[difficulty],
      targetDescription: String(data.get("targetDescription") || ""),
      isActive: true,
      startAt,
      endAt,
      isDaily: Boolean(data.get("isDaily")),
      requiresPhoto: Boolean(data.get("requiresPhoto")),
      createdAt: todayKey()
    });
    saveState();
    closeModal();
    showToast("习惯已添加。");
    renderToday();
  });
}

function openHabitDetail(habitId, key) {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) return;
  const record = recordFor(habitId, key);

  openModal(`
    <div class="modal-head">
      <h2>打卡详情</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <div class="plain-card profile-row">
      <div class="habit-icon">${habit.icon}</div>
      <div>
        <strong>${escapeHtml(habit.title)}</strong>
        <div class="small-muted">${isCompleted(habit.id, key) ? "状态：已完成" : "状态：未完成"}</div>
        <div class="small-muted">计划时间：${formatSchedule(habit)}</div>
        <div class="small-muted">${escapeHtml(habit.targetDescription || "")}</div>
      </div>
    </div>
    <form class="form-grid" id="note-form" style="margin-top: 12px">
      <textarea class="textarea" name="note" placeholder="写下今天的一点记录">${escapeHtml(record?.note || "")}</textarea>
      ${photoSection(habit, record)}
      <div class="plain-card profile-row">
        <div class="row-icon">🎙️</div><div><strong>语音备注</strong><div class="row-subtitle">语音识别为 P2，当前保留入口。</div></div>
      </div>
      <button class="primary-btn" type="submit">保存备注</button>
    </form>
  `);

  document.querySelector("#note-form").addEventListener("submit", event => {
    event.preventDefault();
    updateNote(habit.id, key, new FormData(event.currentTarget).get("note"));
    closeModal();
    showToast("备注已保存。");
    render();
  });

  bind("#detail-photo-input", "change", event => {
    savePhotoForRecord(habit.id, key, event.currentTarget.files?.[0], () => openHabitDetail(habit.id, key));
  });
}

function openDayDetail(key) {
  const isFutureDay = key > todayKey();
  const summary = daySummary(key);
  const dateSticker = dayDetailSticker(key);
  openModal(`
    <div class="modal-head day-detail-modal-head">
      <div class="day-detail-title">
        <span class="cartoon-sticker date-detail-day-sticker ${dateSticker.plant}" style="--date-sticker-hue:${dateSticker.hue};--date-sticker-turn:${dateSticker.turn}deg" aria-hidden="true"></span>
        <h2>${key}</h2>
      </div>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <div class="card hero" style="box-shadow:none">
      <div>
        <h3 style="margin:0">当天完成率 ${Math.round(summary.rate * 100)}%</h3>
        <p class="screen-subtitle">当天获得 ${summary.points} 积分</p>
      </div>
      <div class="day-detail-progress">${progressRing(summary.rate)}</div>
    </div>
    <p class="plain-card small-muted">
      ${isFutureDay ? "未来日期暂不支持打卡。" : key === todayKey() ? "今天的打卡会计入连续天数与全部完成奖励。" : "过去日期允许补卡；补卡可获得任务基础积分，但不计入连续打卡奖励。"}
    </p>
    <div class="habit-list">
      ${activeHabits(key).map(habit => {
        const sticker = { easy: "sticker-sprout", medium: "sticker-hang", challenge: "sticker-tree" }[habit.difficulty] || "sticker-succulent";
        return `
        <article class="habit-card ${isCompleted(habit.id, key) ? "done" : ""}">
          <div class="habit-icon day-detail-habit-icon"><span class="cartoon-sticker day-detail-sticker ${sticker}" aria-hidden="true"></span></div>
          <div>
            <p class="habit-title">${escapeHtml(habit.title)}</p>
            <div class="habit-meta">${escapeHtml(recordFor(habit.id, key)?.note || "暂无备注")}</div>
          </div>
          <button class="secondary-btn" data-toggle-day-habit="${habit.id}" ${isFutureDay ? "disabled" : ""} type="button">${isCompleted(habit.id, key) ? "撤销" : "补卡"}</button>
        </article>
      `;
      }).join("")}
    </div>
  `);
  bindAll("[data-toggle-day-habit]", "click", event => {
    beginHabitCheckIn(event.currentTarget.dataset.toggleDayHabit, key, () => openDayDetail(key));
  });
}

function dayDetailSticker(key) {
  const date = new Date(`${key}T12:00:00`);
  const seed = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const plants = ["sticker-succulent", "sticker-cactus", "sticker-sprout", "sticker-sunflower", "sticker-tree", "sticker-hang"];
  return {
    plant: plants[(seed * 5) % plants.length],
    hue: 88 + (seed * 37) % 92,
    turn: (seed * 11) % 23 - 11
  };
}

function openWishLibrary() {
  const available = state.wishes.filter(wish => !wish.isRedeemed);
  openModal(`
    <div class="modal-head">
      <h2>愿望库</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    ${statCard("可用积分", state.user.totalPoints, "★", "")}
    <button class="primary-btn botanical-action" data-add-wish type="button" style="width:100%;margin:12px 0"><span class="cartoon-sticker sticker-hang" aria-hidden="true"></span>新增愿望</button>
    <div class="wish-list">
      ${available.length ? available.map(wish => `
        <div class="swipe-row" data-swipe-row>
          <div class="swipe-actions">
            <button class="swipe-action complete-action" data-redeem="${wish.id}" type="button">兑换</button>
            <button class="swipe-action delete-action" data-delete-wish="${wish.id}" type="button">删除</button>
          </div>
          <article class="wish-card swipe-content">
            <span class="corner-sticker ${wish.isCustom ? "sticker-hang" : "sticker-succulent"}" aria-hidden="true"></span>
            <div class="wish-top">
              <div>
                <strong>${escapeHtml(wish.title)}</strong>
                <div class="row-subtitle">${escapeHtml(wish.description)}</div>
              </div>
              <span class="pill">${wish.requiredPoints}</span>
            </div>
          </article>
        </div>
      `).join("") : `<div class="empty">愿望库暂时空了，可以新增一个想兑换的奖励。</div>`}
    </div>
  `);
  bind("[data-add-wish]", "click", openAddWishModal);
  bindAll("[data-redeem]", "click", event => redeemWish(event.currentTarget.dataset.redeem));
  bindAll("[data-delete-wish]", "click", event => deleteWish(event.currentTarget.dataset.deleteWish));
  setupSwipeRows(modalRoot);
}

function openAddWishModal() {
  openModal(`
    <div class="modal-head">
      <h2>新增愿望</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <form class="form-grid" id="wish-form">
      <input class="field" name="title" placeholder="愿望名称" required>
      <input class="field" name="amount" type="number" min="0" step="1" placeholder="预计金额">
      <input class="field" name="requiredPoints" type="number" min="1" step="1" placeholder="所需积分，可不填，默认按金额 x 2">
      <textarea class="textarea" name="description" placeholder="愿望描述"></textarea>
      <p class="small-muted">你可以直接填写所需积分；不填写时按预计金额 x 2 自动计算。</p>
      <button class="primary-btn" type="submit">保存</button>
    </form>
  `);
  document.querySelector("#wish-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get("amount") || 0);
    const manualPoints = Number(data.get("requiredPoints") || 0);
    state.wishes.push({
      id: cryptoId(),
      title: String(data.get("title")).trim(),
      description: String(data.get("description") || ""),
      requiredPoints: Math.max(1, Math.round(manualPoints || amount * 2 || 1)),
      estimatedAmount: amount,
      isCustom: true,
      isRedeemed: false,
      redeemedAt: null,
      note: ""
    });
    saveState();
    showToast("愿望已加入愿望库。");
    openWishLibrary();
  });
}

function openWishWall() {
  const redeemed = redeemedWishes();
  openModal(`
    <div class="modal-head">
      <h2>愿望墙</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    ${redeemed.length ? `
      <div class="wall-grid">
        ${redeemed.map(wish => `
          <article class="wish-card">
            <span class="corner-sticker ${wish.isCustom ? "sticker-tree" : "sticker-sunflower"}" aria-hidden="true"></span>
            <div style="font-size:24px">✦</div>
            <strong>${escapeHtml(wish.title)}</strong>
            <div class="row-subtitle">${wish.redeemedAt ? formatReadableDate(new Date(wish.redeemedAt)) : ""}</div>
            <div class="row-subtitle">${escapeHtml(wish.note || "这一刻值得被记住。")}</div>
          </article>
        `).join("")}
      </div>
    ` : `<div class="empty">愿望墙还在等待第一个被点亮的奖励。</div>`}
  `);
}

function openStats() {
  const days = lastDays(7);
  const maxPoints = Math.max(20, ...days.map(key => dayPointsTotal(key)));
  const completedCounts = activeHabits().map(habit => ({
    habit,
    count: state.records.filter(record => record.habitId === habit.id && record.isCompleted).length
  })).sort((a, b) => b.count - a.count);
  const top = completedCounts[0];

  openModal(`
    <div class="modal-head">
      <h2>数据统计</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <div class="grid-2">
      ${statCard("本周完成率", `${Math.round(weekCompletionRate() * 100)}%`, "◷", "")}
      ${statCard("本月完成率", `${Math.round(monthCompletionRate() * 100)}%`, "◷", "orange")}
      ${statCard("连续打卡", `${state.user.currentStreak} 天`, "🔥", "orange")}
      ${statCard("总积分", state.user.totalPoints, "★", "")}
    </div>
    <div class="card" style="margin-top: 14px; box-shadow:none">
      <h3 style="margin-top:0">近 7 天积分</h3>
      <div class="bar-chart">
        ${days.map(key => {
          const points = dayPointsTotal(key);
          return `<div class="bar-wrap"><div class="bar" style="height:${Math.max(8, points / maxPoints * 128)}px"></div><span class="small-muted">${Number(key.slice(-2))}</span></div>`;
        }).join("")}
      </div>
    </div>
    <div class="plain-card" style="margin-top: 14px">
      <strong>最常完成的习惯</strong>
      <div class="row-subtitle">${top && top.count ? `${escapeHtml(top.habit.title)} · ${top.count} 次` : "还没有完成记录"}</div>
    </div>
  `);
}

function toggleHabit(habitId, key) {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) return;

  const previousRate = completionRate(key);
  const existing = recordFor(habitId, key);
  const isMakeUp = key !== todayKey();

  if (existing?.isCompleted) {
    existing.isCompleted = false;
    state.user.totalPoints = Math.max(0, state.user.totalPoints - existing.pointsEarned);
    existing.pointsEarned = 0;
    if (state.pendingFullCompletionDays.includes(key)) {
      state.pendingFullCompletionDays = state.pendingFullCompletionDays.filter(day => day !== key);
    }
    if (state.awardedFullCompletionDays.includes(key)) {
      state.awardedFullCompletionDays = state.awardedFullCompletionDays.filter(day => day !== key);
      state.user.totalPoints = Math.max(0, state.user.totalPoints - FULL_COMPLETION_BONUS_POINTS);
    }
    showToast("已撤销这次打卡。");
  } else if (existing) {
    existing.isCompleted = true;
    existing.pointsEarned = habit.points;
    existing.isMakeUp = isMakeUp;
    state.user.totalPoints += habit.points;
    awardBonuses(key, previousRate, habit.points);
  } else {
    state.records.push({
      id: cryptoId(),
      habitId,
      date: key,
      isCompleted: true,
      note: "",
      pointsEarned: habit.points,
      isMakeUp,
      createdAt: new Date().toISOString()
    });
    state.user.totalPoints += habit.points;
    awardBonuses(key, previousRate, habit.points);
  }

  recomputeStreak();
  saveState();
  render();
}

function beginHabitCheckIn(habitId, key, onComplete) {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) return;

  if (isCompleted(habitId, key)) {
    toggleHabit(habitId, key);
    onComplete?.();
    return;
  }

  if (habit.requiresPhoto) {
    openPhotoCheckInModal(habit, key, onComplete);
    return;
  }

  toggleHabit(habitId, key);
  onComplete?.();
}

function openPhotoCheckInModal(habit, key, onComplete) {
  openModal(`
    <div class="modal-head">
      <h2>拍照打卡</h2>
      <button class="icon-btn" data-close-modal type="button">×</button>
    </div>
    <div class="plain-card profile-row">
      <div class="row-icon">📷</div>
      <div><strong>${escapeHtml(habit.title)}</strong><div class="row-subtitle">从手机相册选择一张照片，或直接调用相机完成打卡。</div></div>
    </div>
    <div class="form-grid" style="margin-top:12px">
      <label class="photo-picker">选择或拍摄照片<input id="checkin-photo-input" type="file" accept="image/*" capture="environment"></label>
      <img id="checkin-photo-preview" class="checkin-photo-preview" alt="打卡照片预览" hidden>
      <button id="confirm-photo-checkin" class="primary-btn" type="button" disabled>完成拍照打卡</button>
    </div>
  `);

  let selectedFile = null;
  const input = document.querySelector("#checkin-photo-input");
  const preview = document.querySelector("#checkin-photo-preview");
  const confirmButton = document.querySelector("#confirm-photo-checkin");

  input.addEventListener("change", event => {
    selectedFile = event.currentTarget.files?.[0] || null;
    if (!selectedFile) return;
    readImageData(selectedFile, imageData => {
      preview.src = imageData;
      preview.hidden = false;
      confirmButton.disabled = false;
    });
  });

  confirmButton.addEventListener("click", () => {
    if (!selectedFile) return;
    readImageData(selectedFile, imageData => {
      toggleHabit(habit.id, key);
      setRecordImage(habit.id, key, imageData);
      saveState();
      closeModal();
      showToast("已完成拍照打卡。");
      render();
      onComplete?.();
    });
  });
}

function photoSection(habit, record) {
  const image = record?.imageData
    ? `<img class="record-photo" src="${record.imageData}" alt="${escapeAttr(habit.title)} 的打卡照片">`
    : `<div class="row-subtitle">${habit.requiresPhoto ? "此任务需要照片才能完成打卡。" : "可选：为这次打卡附上一张照片。"}</div>`;

  return `
    <div class="plain-card photo-section">
      <div class="profile-row">
        <div class="row-icon">🖼️</div>
        <div><strong>打卡照片</strong>${image}</div>
      </div>
      <label class="photo-picker">从相册选择或拍摄<input id="detail-photo-input" type="file" accept="image/*" capture="environment"></label>
    </div>
  `;
}

function savePhotoForRecord(habitId, key, file, onSaved) {
  if (!file) return;
  readImageData(file, imageData => {
    setRecordImage(habitId, key, imageData);
    saveState();
    showToast("照片已保存。");
    onSaved?.();
  });
}

function setRecordImage(habitId, key, imageData) {
  let record = recordFor(habitId, key);
  if (!record) {
    record = {
      id: cryptoId(),
      habitId,
      date: key,
      isCompleted: false,
      note: "",
      pointsEarned: 0,
      isMakeUp: key !== todayKey(),
      createdAt: new Date().toISOString()
    };
    state.records.push(record);
  }
  record.imageData = imageData;
}

function readImageData(file, onLoaded) {
  const reader = new FileReader();
  reader.addEventListener("load", () => onLoaded(String(reader.result)));
  reader.readAsDataURL(file);
}

function deleteHabit(habitId) {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) return;
  if (!confirm(`确定删除每日任务「${habit.title}」吗？相关打卡记录也会从预览数据中移除。`)) return;

  const removedPoints = state.records
    .filter(record => record.habitId === habitId && record.isCompleted)
    .reduce((sum, record) => sum + record.pointsEarned, 0);

  state.habits = state.habits.filter(item => item.id !== habitId);
  state.records = state.records.filter(record => record.habitId !== habitId);
  state.user.totalPoints = Math.max(0, state.user.totalPoints - removedPoints);
  recomputeStreak();
  saveState();
  showToast("每日任务已删除。");
  render();
}

function awardBonuses(key, previousRate, basePoints) {
  const newRate = completionRate(key);
  if (key === todayKey() && previousRate < 1 && newRate === 1 && !state.awardedFullCompletionDays.includes(key)) {
    if (canSettleFullCompletionBonus(key)) {
      settleFullCompletionBonusForDay(key);
      showToast(`今天全部完成，额外 +${FULL_COMPLETION_BONUS_POINTS} 积分已结算。`);
    } else if (!state.pendingFullCompletionDays.includes(key)) {
      state.pendingFullCompletionDays.push(key);
      showToast(`今天全部完成，额外 +${FULL_COMPLETION_BONUS_POINTS} 积分将在 23:00 结算。`);
    }
    return;
  }

  recomputeStreak();
  const milestoneMap = { 3: 10, 7: 20, 15: 40, 30: 100 };
  const streakBonus = milestoneMap[state.user.currentStreak] || 0;
  if (key === todayKey() && streakBonus && !state.awardedStreakMilestones.includes(state.user.currentStreak)) {
    state.user.totalPoints += streakBonus;
    state.awardedStreakMilestones.push(state.user.currentStreak);
    showToast(`连续 ${state.user.currentStreak} 天，额外 +${streakBonus} 积分。`);
    return;
  }

  showToast(`已完成，+${basePoints} 积分。`);
}

function settleFullCompletionBonuses() {
  if (!state?.pendingFullCompletionDays?.length) return;
  let didSettle = false;
  state.pendingFullCompletionDays.slice().forEach(key => {
    if (!canSettleFullCompletionBonus(key)) return;
    if (!isFullCompletionEligible(key)) {
      state.pendingFullCompletionDays = state.pendingFullCompletionDays.filter(day => day !== key);
      didSettle = true;
      return;
    }
    settleFullCompletionBonusForDay(key);
    didSettle = true;
  });
  if (didSettle) saveState();
}

function settleFullCompletionBonusForDay(key) {
  if (state.awardedFullCompletionDays.includes(key)) return;
  state.pendingFullCompletionDays = state.pendingFullCompletionDays.filter(day => day !== key);
  state.awardedFullCompletionDays.push(key);
  state.user.totalPoints += FULL_COMPLETION_BONUS_POINTS;
}

function canSettleFullCompletionBonus(key) {
  if (key < todayKey()) return true;
  if (key > todayKey()) return false;
  return new Date().getHours() >= FULL_COMPLETION_SETTLEMENT_HOUR;
}

function isFullCompletionEligible(key) {
  const habits = activeHabits(key);
  return habits.length > 0 && habits.every(habit => isCompleted(habit.id, key));
}

function updateNote(habitId, key, note) {
  let record = recordFor(habitId, key);
  if (!record) {
    record = {
      id: cryptoId(),
      habitId,
      date: key,
      isCompleted: false,
      note: "",
      pointsEarned: 0,
      isMakeUp: key !== todayKey(),
      createdAt: new Date().toISOString()
    };
    state.records.push(record);
  }
  record.note = String(note || "");
  saveState();
}

function redeemWish(wishId) {
  const wish = state.wishes.find(item => item.id === wishId);
  if (!wish || wish.isRedeemed) return;
  if (state.user.totalPoints < wish.requiredPoints) {
    showToast(`还差 ${wish.requiredPoints - state.user.totalPoints} 积分，快到了。`);
    return;
  }
  state.user.totalPoints -= wish.requiredPoints;
  wish.isRedeemed = true;
  wish.redeemedAt = new Date().toISOString();
  saveState();
  showToast("愿望已点亮，记得好好享受它。");
  openWishLibrary();
}

function deleteWish(wishId) {
  const wish = state.wishes.find(item => item.id === wishId);
  if (!wish) return;
  if (wish.isRedeemed) {
    showToast("已兑换愿望会保留在愿望墙。");
    return;
  }
  if (!confirm(`确定删除愿望「${wish.title}」吗？`)) return;
  state.wishes = state.wishes.filter(item => item.id !== wishId);
  saveState();
  showToast("愿望已删除。");
  openWishLibrary();
  render();
}

function sendChat(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return;
  state.chatMessages.push({ id: cryptoId(), role: "user", content: text, createdAt: new Date().toISOString() });
  state.chatMessages.push({ id: cryptoId(), role: "assistant", content: mockAIReply(text), createdAt: new Date().toISOString() });
  saveState();
  renderAI();
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function mockAIReply(text) {
  const lower = text.toLowerCase();
  if (text.includes("减肥") || text.includes("减脂") || lower.includes("weight")) {
    return "减脂可以先从轻量调整开始，比如保证蛋白质摄入、减少含糖饮料、每天增加 20 分钟步行。我们不追求极端，先让身体舒服地进入节奏。";
  }
  if (text.includes("感冒") || text.includes("发烧") || text.includes("不舒服")) {
    return "身体不舒服时，优先休息比完成任务更重要。今天可以暂停高强度运动，换成补水、睡眠和轻柔拉伸。如果症状明显，请及时咨询医生。";
  }
  if (text.includes("孕") || state.user.mode === "pregnancy") {
    return "孕期计划需要更温和和安全。可以优先考虑散步、孕期瑜伽等低强度活动，同时避免高冲击动作。具体运动和营养建议请以医生意见为准。";
  }
  if (text.includes("压力") || text.includes("焦虑") || text.includes("累")) {
    return "今天可能有些累，没关系。我们可以先完成一个最轻松的小任务，让节奏慢慢回来。你不需要一下子把所有事都做好。";
  }
  if (text.includes("睡") || text.includes("失眠")) {
    return "睡眠这件事适合慢慢调。今晚可以先把目标缩小：提前 20 分钟放下屏幕，喝点温水，给身体一个准备休息的信号。";
  }
  return `${modeEncouragement(state.user.mode)} 你可以告诉我今天卡住的地方，我们一起把计划调得更容易开始。`;
}

function activeHabits(key = null) {
  const habits = state.habits.filter(habit => habit.isActive);
  return key ? habits.filter(habit => isHabitScheduledForDate(habit, key)) : habits;
}

function isHabitScheduledForDate(habit, key) {
  const startKey = String(habit.startAt || habit.createdAt || "").slice(0, 10);
  if (!startKey) return Boolean(habit.isDaily);
  return habit.isDaily ? key >= startKey : key === startKey;
}

function redeemedWishes() {
  return state.wishes.filter(wish => wish.isRedeemed);
}

function recordFor(habitId, key) {
  return state.records.find(record => record.habitId === habitId && record.date === key);
}

function isCompleted(habitId, key) {
  return Boolean(recordFor(habitId, key)?.isCompleted);
}

function completionRate(key) {
  const habits = activeHabits(key);
  if (!habits.length) return 0;
  return habits.filter(habit => isCompleted(habit.id, key)).length / habits.length;
}

function pointsEarned(key) {
  return state.records
    .filter(record => record.date === key && record.isCompleted)
    .reduce((sum, record) => sum + record.pointsEarned, 0);
}

function dayPointsTotal(key) {
  const settledFullCompletionBonus = state.awardedFullCompletionDays.includes(key) ? FULL_COMPLETION_BONUS_POINTS : 0;
  return pointsEarned(key) + settledFullCompletionBonus;
}

function fullCompletionSettlementNote(key) {
  if (state.pendingFullCompletionDays.includes(key)) {
    return `今日全部完成奖励 +${FULL_COMPLETION_BONUS_POINTS} 将在 23:00 结算。`;
  }
  if (state.awardedFullCompletionDays.includes(key)) {
    return `今日全部完成奖励 +${FULL_COMPLETION_BONUS_POINTS} 已在 23:00 结算。`;
  }
  return "";
}

function daySummary(key) {
  return {
    rate: completionRate(key),
    points: dayPointsTotal(key)
  };
}

function dayStatus(key) {
  if (key > todayKey()) return "future";
  const hasRecords = state.records.some(record => record.date === key);
  if (!hasRecords) return "none";
  const rate = completionRate(key);
  if (rate >= 1) return "full";
  if (rate >= 0.5) return "partial";
  return "missed";
}

function recomputeStreak() {
  let streak = 0;
  let cursor = new Date();
  while (true) {
    const key = dateKey(cursor);
    const habits = activeHabits(key);
    const full = habits.length > 0 && habits.every(habit => {
      const record = recordFor(habit.id, key);
      return record?.isCompleted && !record.isMakeUp;
    });
    if (!full) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  state.user.currentStreak = streak;
}

function weekCompletionRate() {
  const days = lastDays(7);
  return days.reduce((sum, key) => sum + completionRate(key), 0) / days.length;
}

function monthCompletionRate(monthDate = new Date()) {
  const now = new Date();
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const isFutureMonth = new Date(year, month, 1) > new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const maxDay = isFutureMonth ? 0 : (isCurrentMonth ? now.getDate() : daysInMonth);
  if (maxDay === 0) return 0;
  const keys = [];
  for (let day = 1; day <= maxDay; day += 1) {
    keys.push(dateKey(new Date(year, month, day)));
  }
  return keys.reduce((sum, key) => sum + completionRate(key), 0) / keys.length;
}

function lastDays(count) {
  const result = [];
  const cursor = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(cursor);
    day.setDate(cursor.getDate() - offset);
    result.push(dateKey(day));
  }
  return result;
}

function monthCells(monthDate) {
  const first = startOfMonth(monthDate);
  const leading = first.getDay();
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(first.getFullYear(), first.getMonth(), day));
  }
  return cells;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "早上好，今天也慢慢来。";
  if (hour >= 11 && hour < 18) return "午后好，给自己一点稳定节奏。";
  return "晚上好，今天已经很棒了。";
}

function encouragement(rate) {
  if (rate >= 1) return "今天全部完成了，记得把这份成就感收好。";
  if (rate >= 0.6) return `你已经完成了 ${Math.round(rate * 100)}%，很棒了。`;
  return "不是每天都要完美，持续出现就已经很好。";
}

function modeEncouragement(mode) {
  return {
    student: "今天先从一个最轻的小任务开始，节奏会慢慢回来。",
    worker: "忙碌里也可以留一点掌控感，完成一件就很好。",
    fitness: "训练不是惩罚，是照顾身体的一种方式。",
    pregnancy: "安全和舒服最重要，慢慢来已经很好。",
    normal: "不是每天都要完美，持续出现就已经很好。"
  }[mode] || "不是每天都要完美，持续出现就已经很好。";
}

function openModal(html, options = {}) {
  stopLightfall?.();
  stopLightfall = null;
  modalRoot.innerHTML = `
    <div class="modal-backdrop ${options.centered ? "centered" : ""}">
      <section class="modal ${options.modalClass || ""}">${html}</section>
    </div>
  `;
  bindAll("[data-close-modal]", "click", closeModal);
  modalRoot.querySelector(".modal-backdrop").addEventListener("click", event => {
    if (event.target.classList.contains("modal-backdrop")) closeModal();
  });
}

function closeModal() {
  modalRoot.innerHTML = "";
  if (activeTab === "calendar" && !stopLightfall) stopLightfall = initializeLightfall();
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 1700);
}

function setupSwipeRows(root = document) {
  const rows = root.querySelectorAll("[data-swipe-row]");
  rows.forEach(row => {
    const content = row.querySelector(".swipe-content");
    if (!content) return;

    let startX = 0;
    let startY = 0;
    let latestX = 0;
    let dragging = false;
    let hasSwipeEffect = false;

    content.addEventListener("pointerdown", event => {
      if (event.target.closest(".swipe-actions")) return;
      startX = event.clientX;
      startY = event.clientY;
      latestX = event.clientX;
      dragging = true;
      content.setPointerCapture?.(event.pointerId);
    });

    content.addEventListener("pointermove", event => {
      if (!dragging) return;
      latestX = event.clientX;
      const dx = latestX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        event.preventDefault();
        if (!hasSwipeEffect) {
          hasSwipeEffect = true;
          row.classList.add("is-dragging");
          interactionEffects?.startSwipe(event.clientX, event.clientY);
        }
        interactionEffects?.moveSwipe(event.clientX, event.clientY);
      }
    }, { passive: false });

    content.addEventListener("pointerup", event => {
      if (!dragging) return;
      dragging = false;
      row.classList.remove("is-dragging");
      if (hasSwipeEffect) interactionEffects?.endSwipe();
      hasSwipeEffect = false;
      const dx = latestX - startX;
      const dy = event.clientY - startY;

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 34) {
        row.dataset.swiped = "1";
        setTimeout(() => {
          delete row.dataset.swiped;
        }, 260);

        if (dx < 0) {
          closeSwipeRows(row);
          row.classList.add("open");
        } else {
          row.classList.remove("open");
        }
      }
    });

    content.addEventListener("pointercancel", () => {
      dragging = false;
      row.classList.remove("is-dragging");
      if (hasSwipeEffect) interactionEffects?.endSwipe();
      hasSwipeEffect = false;
    });

    content.addEventListener("click", event => {
      if (row.dataset.swiped === "1") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (row.classList.contains("open")) {
        row.classList.remove("open");
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  });

  root.querySelectorAll(".swipe-actions button").forEach(button => {
    button.addEventListener("click", event => {
      event.currentTarget.closest("[data-swipe-row]")?.classList.remove("open");
    });
  });
}

function closeSwipeRows(exceptRow = null) {
  document.querySelectorAll("[data-swipe-row].open").forEach(row => {
    if (row !== exceptRow) row.classList.remove("open");
  });
}

function bind(selector, eventName, handler) {
  const target = document.querySelector(selector);
  if (target) target.addEventListener(eventName, handler);
}

function bindAll(selector, eventName, handler) {
  document.querySelectorAll(selector).forEach(target => target.addEventListener(eventName, handler));
}

async function registerFromForm(form) {
  const data = new FormData(form);
  const displayName = String(data.get("name") || "").trim().slice(0, 24);
  const password = String(data.get("password") || "");
  const accountId = normalizeAccountId(displayName);

  if (!accountId || password.length < 4) {
    showToast("请输入账号和至少 4 位密码。");
    return;
  }

  const auth = loadAuthStore();
  if (auth.accounts[accountId]) {
    showToast("这个账号已经存在，请直接登录。");
    return;
  }

  auth.accounts[accountId] = {
    id: accountId,
    displayName,
    passwordHash: await hashPassword(accountId, password),
    createdAt: new Date().toISOString()
  };
  saveAuthStore(auth);
  authSession = { accountId, displayName, signedInAt: new Date().toISOString() };
  saveAuthSession(authSession);
  migrateAnonymousStateToAccount(displayName);
  showToast("账号已创建。");
  boot();
}

async function signInFromForm(form) {
  const data = new FormData(form);
  const displayName = String(data.get("name") || "").trim().slice(0, 24);
  const password = String(data.get("password") || "");
  const accountId = normalizeAccountId(displayName);
  const account = loadAuthStore().accounts[accountId];

  if (!account) {
    showToast("账号不存在，可以先创建账号。");
    return;
  }

  if (account.passwordHash !== await hashPassword(accountId, password)) {
    showToast("密码不正确。");
    return;
  }

  authSession = { accountId, displayName: account.displayName, signedInAt: new Date().toISOString() };
  saveAuthSession(authSession);
  showToast("欢迎回来。");
  boot();
}

function signOut() {
  authSession = null;
  state = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // The next render still returns to the login gate.
  }
  renderAuthGate();
}

function loadAuthStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (saved && typeof saved.accounts === "object" && saved.accounts) return saved;
  } catch {
    // Continue with an empty account store when localStorage is blocked.
  }
  return { accounts: {} };
}

function saveAuthStore(auth) {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  } catch {
    // Login remains available for the current page lifetime only.
  }
}

function loadAuthSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    const account = session?.accountId ? loadAuthStore().accounts[session.accountId] : null;
    if (account) return { accountId: account.id, displayName: account.displayName, signedInAt: session.signedInAt || "" };
  } catch {
    // Treat storage failures as signed out.
  }
  return null;
}

function saveAuthSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Session can still continue in memory.
  }
}

function normalizeAccountId(value) {
  const normalized = String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  return normalized ? encodeURIComponent(normalized) : "";
}

async function hashPassword(accountId, password) {
  const text = `${accountId}:${password}`;
  if (window.crypto?.subtle && window.TextEncoder) {
    const data = new TextEncoder().encode(text);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  }
  return `fallback:${btoa(unescape(encodeURIComponent(text)))}`;
}

function accountStorageSuffix() {
  return authSession?.accountId ? `.${authSession.accountId}` : "";
}

function stateStorageKey() {
  return `${STORAGE_KEY}${accountStorageSuffix()}`;
}

function resetFlagKey(baseKey) {
  return `${baseKey}${accountStorageSuffix()}`;
}

function migrateAnonymousStateToAccount(displayName) {
  try {
    const targetKey = stateStorageKey();
    if (localStorage.getItem(targetKey)) return;
    const anonymousState = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!anonymousState?.user || !Array.isArray(anonymousState.habits)) return;
    anonymousState.user = { ...anonymousState.user, name: anonymousState.user.name || displayName };
    localStorage.setItem(targetKey, JSON.stringify(anonymousState));
  } catch {
    // Migration is best-effort; a fresh account state is created if it fails.
  }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(stateStorageKey()));
    if (saved?.user && Array.isArray(saved.habits)) {
      return normalizeState(saved);
    }
  } catch {
    // Some embedded browsers block localStorage for file:// pages.
    // The preview still works with in-memory data in that case.
  }
  const fresh = structuredCloneSafe(initialState);
  if (authSession?.displayName) fresh.user.name = authSession.displayName;
  return fresh;
}

function saveState() {
  if (!state) return;
  try {
    localStorage.setItem(stateStorageKey(), JSON.stringify(state));
  } catch {
    // Keep the preview interactive when local persistence is unavailable.
  }
}

function clearStoredState() {
  try {
    localStorage.removeItem(stateStorageKey());
  } catch {
    // Nothing to clear in in-memory preview mode.
  }
}

function clearDailyTasksForThisPreview() {
  try {
    const key = resetFlagKey(DAILY_TASK_RESET_KEY);
    if (localStorage.getItem(key) === "1") return;
    state.habits = [];
    state.records = [];
    saveState();
    localStorage.setItem(key, "1");
  } catch {
    // file:// previews without localStorage already use the empty default task list.
  }
}

function clearPreviousCalendarTasks() {
  try {
    const key = resetFlagKey(DAILY_TASK_SCHEDULE_RESET_KEY);
    if (localStorage.getItem(key) === "1") return;
    state.habits = [];
    state.records = [];
    state.user.totalPoints = 0;
    state.user.currentStreak = 0;
    state.awardedFullCompletionDays = [];
    state.awardedStreakMilestones = [];
    state.pendingFullCompletionDays = [];
    saveState();
    localStorage.setItem(key, "1");
  } catch {
    // file:// previews without localStorage already start from an empty task list.
  }
}

function normalizeState(saved) {
  const defaults = structuredCloneSafe(initialState);
  return {
    ...defaults,
    ...saved,
    user: { ...defaults.user, ...saved.user },
    habits: Array.isArray(saved.habits)
      ? saved.habits.map(habit => ({
        ...habit,
        startAt: habit.startAt || (habit.completionStart ? dateTimeLocal(0, habit.completionStart) : ""),
        endAt: habit.endAt || (habit.completionEnd ? dateTimeLocal(0, habit.completionEnd) : ""),
        isDaily: Boolean(habit.isDaily),
        requiresPhoto: Boolean(habit.requiresPhoto)
      }))
      : defaults.habits,
    records: Array.isArray(saved.records) ? saved.records : [],
    wishes: Array.isArray(saved.wishes) ? saved.wishes : defaults.wishes,
    chatMessages: Array.isArray(saved.chatMessages) ? saved.chatMessages : defaults.chatMessages,
    awardedStreakMilestones: Array.isArray(saved.awardedStreakMilestones) ? saved.awardedStreakMilestones : [],
    awardedFullCompletionDays: Array.isArray(saved.awardedFullCompletionDays) ? saved.awardedFullCompletionDays : [],
    pendingFullCompletionDays: Array.isArray(saved.pendingFullCompletionDays) ? saved.pendingFullCompletionDays : []
  };
}

function structuredCloneSafe(value) {
  return JSON.parse(JSON.stringify(value));
}

function cryptoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function todayKey() {
  return dateKey(new Date());
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function dateTimeLocal(dayOffset, time) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  return `${dateKey(date)}T${time}`;
}

function formatReadableDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(date);
}

function formatSchedule(habit) {
  if (!habit.startAt || !habit.endAt) return "未设定时间";
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
  const cadence = habit.isDaily ? "每日打卡 · " : "单次任务 · ";
  return `${cadence}${formatter.format(new Date(habit.startAt))} 至 ${formatter.format(new Date(habit.endAt))}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}
