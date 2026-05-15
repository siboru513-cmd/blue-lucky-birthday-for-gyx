const SITE_PASSWORD = "0000";

const lockScreen = document.querySelector("#lockScreen");
const mainContent = document.querySelector("#mainContent");
const passwordForm = document.querySelector("#passwordForm");
const passwordInput = document.querySelector("#passwordInput");
const passwordMessage = document.querySelector("#passwordMessage");
const musicToggle = document.querySelector("#musicToggle");
const bgm = document.querySelector("#bgm");
const openHandwrite = document.querySelector("#openHandwrite");
const handwriteGallery = document.querySelector("#handwriteGallery");

function showMainSite() {
  lockScreen.classList.add("hidden");
  mainContent.classList.remove("hidden");
  document.querySelector("#opening").scrollIntoView({ behavior: "smooth" });
  revealVisibleBlocks();
}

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

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(button.dataset.next);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

function revealVisibleBlocks() {
  document.querySelectorAll(".fade-up").forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88) {
      item.classList.add("is-visible");
    }
  });
}

const observer = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        }
      });
    }, { threshold: 0.15 })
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

musicToggle.addEventListener("click", async () => {
  if (!bgm || !bgm.getAttribute("src")) {
    musicToggle.textContent = "×";
    return;
  }

  try {
    if (bgm.paused) {
      await bgm.play();
      musicToggle.classList.add("is-playing");
      musicToggle.textContent = "♫";
      musicToggle.setAttribute("aria-label", "暂停音乐");
    } else {
      bgm.pause();
      musicToggle.classList.remove("is-playing");
      musicToggle.textContent = "♪";
      musicToggle.setAttribute("aria-label", "播放音乐");
    }
  } catch (error) {
    musicToggle.classList.remove("is-playing");
    musicToggle.textContent = "♪";
    musicToggle.setAttribute("aria-label", "音乐暂时不可播放");
  }
});

openHandwrite.addEventListener("click", () => {
  handwriteGallery.classList.toggle("is-open");
  openHandwrite.textContent = handwriteGallery.classList.contains("is-open")
    ? "收起手写祝福"
    : "打开手写祝福";
});

window.addEventListener("scroll", revealVisibleBlocks, { passive: true });
window.addEventListener("load", revealVisibleBlocks);

/* ===== 图片查看器 Lightbox ===== */
const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxClose = document.querySelector("#lightboxClose");
const lightboxFullscreen = document.querySelector("#lightboxFullscreen");

function openLightbox(src, alt) {
  lightboxImage.src = src;
  lightboxImage.alt = alt || "";
  lightbox.classList.add("is-active");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.remove("is-active");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  exitLightboxFullscreen();
  lightboxImage.src = "";
}

function toggleLightboxFullscreen() {
  if (!document.fullscreenElement) {
    lightbox.requestFullscreen().then(() => {
      lightboxFullscreen.classList.add("is-fullscreen");
      lightboxFullscreen.setAttribute("aria-label", "退出全屏");
    }).catch(() => {});
  } else {
    document.exitFullscreen().then(() => {
      lightboxFullscreen.classList.remove("is-fullscreen");
      lightboxFullscreen.setAttribute("aria-label", "全屏查看");
    }).catch(() => {});
  }
}

function exitLightboxFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  lightboxFullscreen.classList.remove("is-fullscreen");
  lightboxFullscreen.setAttribute("aria-label", "全屏查看");
}

document.querySelectorAll(".lightbox-target").forEach((img) => {
  img.addEventListener("click", () => {
    openLightbox(img.src, img.alt);
  });
});

lightboxClose.addEventListener("click", closeLightbox);
lightboxFullscreen.addEventListener("click", toggleLightboxFullscreen);

lightboxImage.addEventListener("click", (e) => {
  e.stopPropagation();
  closeLightbox();
});

lightbox.querySelector(".lightbox-overlay").addEventListener("click", closeLightbox);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && lightbox.classList.contains("is-active")) {
    closeLightbox();
  }
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) {
    lightboxFullscreen.classList.remove("is-fullscreen");
    lightboxFullscreen.setAttribute("aria-label", "全屏查看");
  }
});
