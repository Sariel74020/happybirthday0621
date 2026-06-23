document.addEventListener("DOMContentLoaded", () => {
  // Merge custom cities saved via admin panel
  const extraCities = JSON.parse(localStorage.getItem("manman_extra") || "[]");
  if (extraCities.length > 0) {
    CITIES.push(...extraCities);
    CITIES.sort((a, b) => a.order - b.order);
  }

  initLoading();
  initCountdown();
  initMap();
  initTimeline();
  initStats();
  initLetter();
  initFireworks();
  initScrollAnimations();
  initNav();
  initGlobalAudio();

  // Admin: open via ?admin in URL
  if (location.search.includes("admin")) openAdminGate();
});

// ===== Loading =====
function initLoading() {
  window.addEventListener("load", () => {
    setTimeout(() => {
      document.getElementById("loading-screen").classList.add("hidden");
    }, 1500);
  });
}

// ===== Countdown =====
function initCountdown() {
  function update() {
    const now = new Date();
    const year = now.getFullYear();
    const month = parseInt(SITE_CONFIG.birthday.split("-")[0]) - 1;
    const day = parseInt(SITE_CONFIG.birthday.split("-")[1]);
    let target = new Date(year, month, day);
    if (now > new Date(year, month, day + 1)) target = new Date(year + 1, month, day);
    const diff = target - now;
    if (diff <= 0 && diff > -86400000) {
      document.querySelector(".countdown-label").textContent = "✨ today is the day ✨";
      ["cd-days","cd-hours","cd-mins","cd-secs"].forEach(id => document.getElementById(id).textContent = "00");
      // trigger birthday mode
      document.body.classList.add("birthday-mode");
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    document.getElementById("cd-days").textContent = String(d).padStart(2, "0");
    document.getElementById("cd-hours").textContent = String(h).padStart(2, "0");
    document.getElementById("cd-mins").textContent = String(m).padStart(2, "0");
    document.getElementById("cd-secs").textContent = String(s).padStart(2, "0");
  }
  update();
  setInterval(update, 1000);
}

// ===== Map =====
let map;
function initMap() {
  map = L.map("map", { center: [35.5, 108], zoom: 4, minZoom: 3, maxZoom: 12, zoomControl: true, attributionControl: false });
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19 }).addTo(map);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19, opacity: 0.4 }).addTo(map);

  // Draw travel route (visited cities only)
  const visited = CITIES.filter(c => !c.upcoming).sort((a,b) => a.order - b.order);
  if (visited.length > 1) {
    const latlngs = visited.map(c => [c.lat, c.lng]);
    L.polyline(latlngs, { color: '#c9a87c', weight: 1.5, opacity: 0.4, dashArray: '6,8' }).addTo(map);
  }

  // City markers
  CITIES.forEach(city => {
    const markerHtml = `<div class="city-marker ${city.upcoming ? 'upcoming' : ''}"><div class="marker-pulse"></div><div class="marker-dot"></div><div class="marker-label">${city.fullName}</div></div>`;
    const icon = L.divIcon({ html: markerHtml, className: "", iconSize: [18,18], iconAnchor: [9,9] });
    L.marker([city.lat, city.lng], { icon }).addTo(map).on("click", () => openCityModal(city));
  });

  // Wishlist markers
  if (typeof WISHLIST !== 'undefined') {
    WISHLIST.forEach(wish => {
      const markerHtml = `<div class="city-marker wishlist"><div class="marker-dot"></div><div class="marker-label">${wish.name}</div></div>`;
      const icon = L.divIcon({ html: markerHtml, className: "", iconSize: [18,18], iconAnchor: [9,9] });
      L.marker([wish.lat, wish.lng], { icon }).addTo(map).on("click", () => openWishModal(wish));
    });
  }

  updateMapStats();
}

function updateMapStats() {
  const visited = CITIES.filter(c => !c.upcoming).length;
  const provinces = new Set(CITIES.filter(c => !c.upcoming).map(c => c.province)).size;
  document.getElementById("stat-cities").textContent = visited;
  document.getElementById("stat-provinces").textContent = provinces;
}

// ===== Timeline =====
function initTimeline() {
  const container = document.getElementById("timeline-list");
  CITIES.forEach(city => {
    const item = document.createElement("div");
    item.className = `timeline-item ${city.upcoming ? "upcoming" : ""}`;
    item.innerHTML = `<div class="timeline-dot"></div><div class="timeline-content"><span class="timeline-order">${String(city.order).padStart(2, "0")}</span><div class="timeline-city">${city.fullName}</div><div class="timeline-date">${city.date}</div><div class="timeline-poem">${city.poem}</div></div>`;
    item.addEventListener("click", () => openCityModal(city));
    container.appendChild(item);
  });
}

// ===== Stats =====
function initStats() {
  const visited = CITIES.filter(c => !c.upcoming);
  const provinces = new Set(visited.map(c => c.province)).size;
  const totalCities = visited.length;
  const wishCount = typeof WISHLIST !== 'undefined' ? WISHLIST.length : 0;

  // Calculate north-south span
  const lats = visited.map(c => c.lat);
  const northmost = Math.max(...lats);
  const southmost = Math.min(...lats);
  const kmSpan = Math.round((northmost - southmost) * 111);

  document.getElementById("stat-total-cities").dataset.target = totalCities;
  document.getElementById("stat-total-provinces").dataset.target = provinces;
  document.getElementById("stat-northsouth").textContent = kmSpan + "km";
  document.getElementById("stat-wishlist").dataset.target = wishCount;

  // Animate counters when visible
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounters();
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });
  const statsSection = document.getElementById("stats-section");
  if (statsSection) observer.observe(statsSection);
}

function animateCounters() {
  document.querySelectorAll(".stat-big-number[data-target]").forEach(el => {
    const target = parseInt(el.dataset.target);
    if (isNaN(target) || target === 0) return;
    let current = 0;
    const step = Math.max(1, Math.floor(target / 30));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) { current = target; clearInterval(timer); }
      el.textContent = current;
    }, 50);
  });
}

// ===== Letter =====
function initLetter() {
  const envelope = document.getElementById("envelope");
  const letterPaper = document.getElementById("letter-paper");
  const letterContent = document.getElementById("letter-content");
  const closeBtn = document.getElementById("letter-close-btn");

  envelope.addEventListener("click", () => {
    envelope.classList.add("opened");
    setTimeout(() => {
      envelope.style.display = "none";
      letterPaper.classList.add("visible");
      typewriterEffect(letterContent, LETTER);
    }, 800);
  });

  closeBtn.addEventListener("click", () => {
    letterPaper.classList.remove("visible");
    setTimeout(() => {
      envelope.style.display = "";
      envelope.classList.remove("opened");
      letterContent.innerHTML = "";
    }, 500);
  });
}

function typewriterEffect(container, text) {
  container.innerHTML = "";
  const paragraphs = text.split("\n\n");
  let pIndex = 0;
  let charIndex = 0;
  let currentP = null;

  function type() {
    if (pIndex >= paragraphs.length) return;

    if (!currentP) {
      currentP = document.createElement("p");
      if (pIndex === 0) currentP.className = "letter-greeting";
      if (pIndex === paragraphs.length - 1) currentP.className = "letter-signature";
      container.appendChild(currentP);
    }

    const para = paragraphs[pIndex];
    if (charIndex < para.length) {
      currentP.textContent += para[charIndex];
      charIndex++;
      // Auto scroll
      container.scrollTop = container.scrollHeight;
      setTimeout(type, 25 + Math.random() * 15);
    } else {
      pIndex++;
      charIndex = 0;
      currentP = null;
      setTimeout(type, 200);
    }
  }
  type();
}

// ===== Fireworks =====
let fireworksActive = false;
let particles = [];
let fireworksCtx, fireworksCanvas;

function initFireworks() {
  fireworksCanvas = document.getElementById("fireworks-canvas");
  fireworksCtx = fireworksCanvas.getContext("2d");

  function resize() {
    fireworksCanvas.width = window.innerWidth;
    fireworksCanvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const btn = document.getElementById("fireworks-btn");
  btn.addEventListener("click", () => {
    fireworksActive = true;
    fireworksCanvas.style.pointerEvents = "auto";
    fireworksCanvas.style.opacity = "1";
    launchFireworks();
    setTimeout(() => {
      fireworksActive = false;
      setTimeout(() => {
        fireworksCanvas.style.opacity = "0";
        fireworksCanvas.style.pointerEvents = "none";
      }, 2000);
    }, 6000);
  });

  // Auto-trigger on birthday
  if (document.body.classList.contains("birthday-mode")) {
    setTimeout(() => btn.click(), 2000);
  }
}

function launchFireworks() {
  const colors = ['#ff6b6b','#ffd93d','#6bcb77','#4d96ff','#ff8fb1','#a66cff','#f2a365','#00d2d3'];

  function burst(x, y) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 60; i++) {
      const angle = (Math.PI * 2 / 60) * i + Math.random() * 0.3;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.01 + Math.random() * 0.015,
        color,
        size: 2 + Math.random() * 2,
      });
    }
  }

  let launchCount = 0;
  const launchInterval = setInterval(() => {
    burst(
      fireworksCanvas.width * (0.2 + Math.random() * 0.6),
      fireworksCanvas.height * (0.2 + Math.random() * 0.4)
    );
    launchCount++;
    if (launchCount > 12) clearInterval(launchInterval);
  }, 400);

  function animate() {
    fireworksCtx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04; // gravity
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); return; }
      fireworksCtx.globalAlpha = p.life;
      fireworksCtx.fillStyle = p.color;
      fireworksCtx.beginPath();
      fireworksCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      fireworksCtx.fill();
    });
    fireworksCtx.globalAlpha = 1;
    if (particles.length > 0 || fireworksActive) requestAnimationFrame(animate);
  }
  animate();
}

// ===== City Modal =====
let currentAudio = null;
let currentCity = null;
function openCityModal(city) {
  currentCity = city;
  const overlay = document.getElementById("city-modal");
  const modal = overlay.querySelector(".modal");
  modal.querySelector(".modal-city-name").textContent = city.fullName;
  modal.querySelector(".modal-city-date").textContent = city.date;
  modal.querySelector(".modal-memory").textContent = city.memory;
  const poetryText = modal.querySelector(".poetry-text");
  const poetryAuthor = modal.querySelector(".poetry-author");
  poetryText.innerHTML = "";
  poetryAuthor.textContent = "";
  setTimeout(() => {
    animateFallingText(poetryText, city.poem);
    setTimeout(() => {
      poetryAuthor.textContent = "— " + city.poemAuthor;
      poetryAuthor.style.animation = "fadeIn 0.8s ease forwards";
    }, city.poem.length * 80 + 300);
  }, 400);
  buildPhotoCarousel(modal, city);
  modal.querySelector(".audio-title").textContent = city.fullName + " · ambient";
  overlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCityModal() {
  document.getElementById("city-modal").classList.remove("active");
  document.body.style.overflow = "";
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  currentCity = null;
  const btn = document.querySelector(".audio-btn");
  if (btn) btn.textContent = "▶";
}

function toggleModalAudio() {
  if (!currentCity) return;
  const btn = document.querySelector(".audio-btn");
  if (!currentAudio) {
    currentAudio = new Audio(currentCity.music);
    currentAudio.loop = true;
    currentAudio.volume = 0.5;
    // pause global audio if playing
    if (isPlaying && globalAudio) { globalAudio.pause(); isPlaying = false; document.querySelector(".audio-bars").classList.remove("playing"); }
  }
  if (currentAudio.paused) {
    currentAudio.play().catch(() => {});
    btn.textContent = "⏸";
  } else {
    currentAudio.pause();
    btn.textContent = "▶";
  }
}

// ===== Wish Modal =====
function openWishModal(wish) {
  const overlay = document.getElementById("wish-modal");
  overlay.querySelector(".modal-city-name").textContent = wish.name;
  overlay.querySelector(".modal-memory").textContent = wish.dream;
  overlay.classList.add("active");
  document.body.style.overflow = "hidden";
}
function closeWishModal() {
  document.getElementById("wish-modal").classList.remove("active");
  document.body.style.overflow = "";
}

function animateFallingText(container, text) {
  container.innerHTML = "";
  text.split("").forEach((char, i) => {
    const span = document.createElement("span");
    span.className = "falling-char";
    span.textContent = char === " " ? "\u00A0" : char;
    span.style.animationDelay = i * 0.07 + "s";
    container.appendChild(span);
  });
}

// ===== Photo Carousel =====
function buildPhotoCarousel(modal, city) {
  const track = modal.querySelector(".photo-track");
  const navDots = modal.querySelector(".photo-nav");
  track.innerHTML = ""; navDots.innerHTML = "";
  const photos = city.photos && city.photos.length > 0 ? city.photos : [null, null, null];
  photos.forEach((photo, i) => {
    const slide = document.createElement("div");
    slide.className = "photo-slide";
    if (photo) {
      slide.style.backgroundImage = `url('${photo}')`;
      slide.style.cursor = "zoom-in";
      slide.addEventListener("click", () => openLightbox(photo));
    } else {
      slide.innerHTML = `<span class="photo-placeholder">将照片放入 photos/ 文件夹<br>${city.id}-${i+1}.jpg</span>`;
    }
    track.appendChild(slide);
    const dot = document.createElement("button");
    dot.className = "photo-nav-dot" + (i === 0 ? " active" : "");
    dot.addEventListener("click", () => goToSlide(track, navDots, i));
    navDots.appendChild(dot);
  });
  track.dataset.current = "0";
}

function openLightbox(src) {
  const lb = document.getElementById("lightbox");
  lb.querySelector(".lightbox-img").src = src;
  lb.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  document.getElementById("lightbox").classList.remove("active");
  document.body.style.overflow = "hidden"; // modal is still open
}
function goToSlide(track, navDots, index) {
  track.style.transform = `translateX(-${index * 100}%)`;
  track.dataset.current = index;
  navDots.querySelectorAll(".photo-nav-dot").forEach((d,i) => d.classList.toggle("active", i === index));
}
function nextSlide() { const m=document.querySelector(".modal"),t=m.querySelector(".photo-track"),n=m.querySelector(".photo-nav"); goToSlide(t,n,(parseInt(t.dataset.current||0)+1)%t.children.length); }
function prevSlide() { const m=document.querySelector(".modal"),t=m.querySelector(".photo-track"),n=m.querySelector(".photo-nav"),l=t.children.length; goToSlide(t,n,(parseInt(t.dataset.current||0)-1+l)%l); }

// ===== Scroll Animations =====
function initScrollAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("visible"); });
  }, { threshold: 0.15 });
  document.querySelectorAll(".fade-in-section, .timeline-item, .birthday-message, .birthday-sub, .stat-card").forEach(el => observer.observe(el));
}

// ===== Navigation =====
function initNav() {
  const nav = document.querySelector("nav");
  window.addEventListener("scroll", () => nav.classList.toggle("scrolled", window.scrollY > 80));
  document.getElementById("city-modal").addEventListener("click", e => { if (e.target.classList.contains("modal-overlay")) closeCityModal(); });
  document.querySelector("#city-modal .modal-close").addEventListener("click", closeCityModal);
  document.getElementById("wish-modal").addEventListener("click", e => { if (e.target.classList.contains("modal-overlay")) closeWishModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCityModal(); closeWishModal(); } });
}

// ===== Global Audio =====
let globalAudio = null, isPlaying = false;
function initGlobalAudio() {
  const btn = document.querySelector(".global-audio-btn");
  const bars = btn.querySelector(".audio-bars");
  btn.addEventListener("click", () => {
    if (!globalAudio) { globalAudio = new Audio(); globalAudio.loop = true; globalAudio.volume = 0.3; globalAudio.src = "music/allmusic.mp3"; }
    if (isPlaying) { globalAudio.pause(); bars.classList.remove("playing"); }
    else {
      if (currentAudio && !currentAudio.paused) { currentAudio.pause(); document.querySelector(".audio-btn").textContent = "▶"; }
      globalAudio.play().catch(()=>{});
      bars.classList.add("playing");
    }
    isPlaying = !isPlaying;
  });
}

// ===== Smooth scroll =====
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", e => { e.preventDefault(); const t = document.querySelector(link.getAttribute("href")); if (t) t.scrollIntoView({ behavior: "smooth" }); });
});

// ===== Admin Panel =====
let heartClicks = 0, heartTimer = null;
function handleFooterHeartClick() {
  heartClicks++;
  clearTimeout(heartTimer);
  heartTimer = setTimeout(() => { heartClicks = 0; }, 2000);
  if (heartClicks >= 5) { heartClicks = 0; openAdminGate(); }
}

function openAdminGate() {
  document.getElementById("admin-gate").classList.add("active");
  document.body.style.overflow = "hidden";
  setTimeout(() => document.getElementById("admin-pin").focus(), 300);
}

function checkAdminPin() {
  const pin = document.getElementById("admin-pin").value;
  if (pin === "0621") {
    document.getElementById("admin-gate").classList.remove("active");
    openAdminPanel();
  } else {
    document.getElementById("admin-pin-error").style.display = "block";
    document.getElementById("admin-pin").value = "";
  }
}

function openAdminPanel() {
  renderAdminList();
  document.getElementById("admin-list-view").style.display = "block";
  document.getElementById("admin-form-view").style.display = "none";
  document.getElementById("admin-panel").classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeAdminAll() {
  document.getElementById("admin-gate").classList.remove("active");
  document.getElementById("admin-panel").classList.remove("active");
  document.getElementById("admin-pin").value = "";
  document.getElementById("admin-pin-error").style.display = "none";
  document.body.style.overflow = "";
}

function renderAdminList() {
  const extras = JSON.parse(localStorage.getItem("manman_extra") || "[]");
  const list = document.getElementById("admin-city-list");
  list.innerHTML = "";
  if (extras.length === 0) {
    list.innerHTML = '<p class="admin-empty">还没有自定义地点<br>点下面的按钮添加吧</p>';
    return;
  }
  extras.forEach((city, i) => {
    const item = document.createElement("div");
    item.className = "admin-city-item";
    item.innerHTML = `<span>${city.fullName || city.name}  <small style="color:var(--text-muted);font-size:0.75em">${city.date || ""}</small></span><span class="adm-btns"><button onclick="showAddForm(${i})">编辑</button><button onclick="deleteCity(${i})">删除</button></span>`;
    list.appendChild(item);
  });
}

function showAddForm(editIndex) {
  document.getElementById("admin-list-view").style.display = "none";
  document.getElementById("admin-form-view").style.display = "block";
  const form = document.getElementById("admin-form");
  form.dataset.editIndex = editIndex !== undefined ? String(editIndex) : "";
  if (editIndex !== undefined) {
    const city = JSON.parse(localStorage.getItem("manman_extra") || "[]")[editIndex];
    if (!city) return;
    document.getElementById("adm-name").value = city.name || "";
    document.getElementById("adm-province").value = city.province || "";
    document.getElementById("adm-fullname").value = city.fullName || "";
    document.getElementById("adm-lat").value = city.lat || "";
    document.getElementById("adm-lng").value = city.lng || "";
    document.getElementById("adm-date").value = city.date || "";
    document.getElementById("adm-poem").value = city.poem || "";
    document.getElementById("adm-poemauthor").value = city.poemAuthor || "";
    document.getElementById("adm-memory").value = city.memory || "";
    document.getElementById("adm-photos").value = (city.photos || []).map(p => p.replace("photos/", "")).join(", ");
    document.getElementById("adm-music").value = (city.music || "").replace("music/", "");
  } else {
    form.reset();
  }
}

function backToList() {
  document.getElementById("admin-list-view").style.display = "block";
  document.getElementById("admin-form-view").style.display = "none";
}

function saveCity() {
  const name = document.getElementById("adm-name").value.trim();
  const province = document.getElementById("adm-province").value.trim();
  const lat = parseFloat(document.getElementById("adm-lat").value);
  const lng = parseFloat(document.getElementById("adm-lng").value);
  if (!name || !province || isNaN(lat) || isNaN(lng)) {
    alert("城市名、省份、坐标（纬度/经度）是必填的哦");
    return;
  }
  const photosRaw = document.getElementById("adm-photos").value;
  const photos = photosRaw
    ? photosRaw.split(",").map(p => "photos/" + p.trim()).filter(p => p !== "photos/")
    : [];
  const musicRaw = document.getElementById("adm-music").value.trim();
  const music = musicRaw ? "music/" + musicRaw : "music/allmusic.mp3";

  const extras = JSON.parse(localStorage.getItem("manman_extra") || "[]");
  const maxOrder = Math.max(...CITIES.map(c => c.order), ...extras.map(c => c.order || 0), 0);
  const editIndex = document.getElementById("admin-form").dataset.editIndex;
  const isEdit = editIndex !== "";

  const city = {
    id: isEdit ? extras[parseInt(editIndex)].id : (name + "-" + Date.now()),
    name,
    province,
    fullName: document.getElementById("adm-fullname").value.trim() || name,
    lat, lng,
    order: isEdit ? extras[parseInt(editIndex)].order : maxOrder + 1,
    date: document.getElementById("adm-date").value.trim() || "旅途中",
    poem: document.getElementById("adm-poem").value.trim() || "走过的路，都有意义",
    poemAuthor: document.getElementById("adm-poemauthor").value.trim() || "",
    memory: document.getElementById("adm-memory").value.trim() || "",
    photos, music,
  };

  if (isEdit) extras[parseInt(editIndex)] = city;
  else extras.push(city);

  localStorage.setItem("manman_extra", JSON.stringify(extras));
  closeAdminAll();
  location.reload();
}

function deleteCity(index) {
  if (!confirm("确定要删除这个地点吗？")) return;
  const extras = JSON.parse(localStorage.getItem("manman_extra") || "[]");
  extras.splice(index, 1);
  localStorage.setItem("manman_extra", JSON.stringify(extras));
  closeAdminAll();
  location.reload();
}
