"use strict";

// Personalize the family puzzle here. The album and its photo captions are in index.html.
// This client-side password is part of the unwrapping experience. Source files are readable.
const FAMILY_PASSWORD = "christmas2026";

const byId = (id) => document.getElementById(id);
const gate = byId("gift-gate");
const album = byId("album");
const form = byId("unlock-form");
const password = byId("family-password");
const feedback = byId("password-feedback");
const visibilityButton = byId("password-visibility");
const scene = byId("unwrapping");
const skip = byId("skip-animation");
const masthead = document.querySelector(".masthead");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const paperTexture = new Image();
paperTexture.src = "assets/wrapping-paper.webp";
let cancelPaperTear = null;

function setIcon(button, id) {
  button.querySelector("use").setAttribute("href", "#" + id);
}

function setPasswordVisible(visible) {
  password.type = visible ? "text" : "password";
  visibilityButton.setAttribute("aria-pressed", String(visible));
  visibilityButton.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  setIcon(visibilityButton, visible ? "eye-off" : "eye");
}

visibilityButton.addEventListener("click", () => setPasswordVisible(password.type === "password"));
password.addEventListener("input", () => {
  password.removeAttribute("aria-invalid");
  feedback.textContent = "";
});

function showAlbum() {
  form.dispatchEvent(new Event("giftready"));
  cancelPaperTear?.();
  cancelPaperTear = null;
  scene.hidden = true;
  album.inert = false;
  masthead.inert = false;
  masthead.hidden = false;
  gate.hidden = true;
  gate.inert = false;
  album.hidden = false;
  document.body.style.overflow = "";
  window.scrollTo({top: 0, behavior: "instant"});
  byId("album-title").focus({preventScroll: true});
  updateChapter();
  startReveals();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!scene.hidden || gate.hidden) return;
  const answer = password.value.trim().toLowerCase();
  if (answer !== (form.dataset.key || FAMILY_PASSWORD).trim().toLowerCase()) {
    feedback.textContent = answer ? "That’s not quite it. Please try again." : "Enter the family password to open your gift.";
    password.setAttribute("aria-invalid", "true");
    password.focus();
    return;
  }
  setMusic(true);
  form.dispatchEvent(new Event("giftopen"));
  if (reducedMotion.matches) {
    showAlbum();
    return;
  }
  document.body.style.overflow = "hidden";
  scene.hidden = false;
  skip.focus({preventScroll: true});
  // Put the real first page beneath the intact sheet before the first tear.
  masthead.hidden = false;
  gate.hidden = true;
  album.hidden = false;
  album.inert = true;
  masthead.inert = true;
  window.scrollTo({top: 0, behavior: "instant"});
  const texture = paperTexture.complete && paperTexture.naturalWidth ? paperTexture : null;
  cancelPaperTear = playPaperTear(byId("wrapping-paper"), texture, showAlbum);
});

skip.addEventListener("click", showAlbum);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches && !scene.hidden) showAlbum();
});
scene.addEventListener("keydown", (event) => {
  if (event.key === "Escape") showAlbum();
  if (event.key === "Tab") {
    event.preventDefault();
    skip.focus();
  }
});

masthead.querySelector("[data-rewrap]").addEventListener("click", () => {
  album.hidden = true;
  setEditing(false);
  setMusic(false);
  album.querySelectorAll("details").forEach(letter => letter.open = false);
  stopReveals();
  form.reset();
  feedback.textContent = "";
  password.removeAttribute("aria-invalid");
  setPasswordVisible(false);
  masthead.hidden = true;
  gate.hidden = false;
  if (location.hash) {
    try { history.replaceState(null, "", location.href.split("#")[0]); } catch { location.hash = ""; }
  }
  window.scrollTo({top: 0, behavior: "instant"});
  password.focus({preventScroll: true});
});

// Each piece enters once per opening. Leave content readable without animation support.
const revealItems = album.querySelectorAll(
  "#dedication article, #tree-memories > div:first-child, .evergreen, #chapters > :is(p,h2), .contents a, .prints figure, .copy > *, blockquote, " +
  "#timeline > :is(p,h2), #timeline li, #letters > :is(p,h2), .letters details, footer > *"
);
let revealObserver;
function stopReveals() {
  revealObserver?.disconnect();
  revealObserver = null;
  album.classList.remove("reading");
  for (const item of revealItems) item.classList.remove("waiting", "arrived");
}

function startReveals() {
  if (album.hidden || reducedMotion.matches || album.classList.contains("editing") ||
      !("IntersectionObserver" in window) || revealObserver) return;

  album.classList.add("reading");
  revealObserver = new IntersectionObserver((entries, observer) => {
    if (observer !== revealObserver) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      observer.unobserve(item);
      item.classList.remove("waiting");
      item.classList.add("arrived");
    }
  }, {rootMargin: "0px 0px -5% 0px"});
  for (const item of revealItems) {
    if (item.getBoundingClientRect().top < window.innerHeight * .9) continue;
    item.classList.add("waiting");
    revealObserver.observe(item);
  }
}
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) stopReveals();
  else if (scene.hidden) startReveals();
});

const chapters = [...album.querySelectorAll(".chapter")];
function updateChapter() {
  if (album.hidden) return;
  const current = chapters.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .55);
  byId("position").textContent = current < 0 ? "" : " · Chapter 0" + (current + 1);
}
window.addEventListener("scroll", updateChapter, {passive:true});
window.addEventListener("resize", updateChapter);

const editor = byId("edit");
const upload = byId("upload");
const photographs = [...album.querySelectorAll("figure")];
const textFields = "h1 span, h1 em, h2, h3, p, blockquote, figcaption, summary span, summary small, a";
const editable = [...album.querySelectorAll(textFields)];
const contents = [...album.querySelectorAll(".contents a")];
for (const field of editable) {
  field.setAttribute("data-write", "");
  field.addEventListener("click", event => {
    if (field.isContentEditable && field.closest("a, summary")) event.preventDefault();
  });
  field.addEventListener("input", () => {
    if (field.matches(".copy h2")) {
      const index = chapters.indexOf(field.closest(".chapter"));
      contents[index].textContent = String(index + 1).padStart(2,"0") + " · " + field.textContent;
    }
    if (field.closest("h1")) {
      masthead.querySelector(".brand").firstChild.nodeValue = byId("album-title").innerText.replace(/\s+/g, " ") + " ";
    }
  });
}
const original = document.documentElement.cloneNode(true);
let selectedPhoto;
function setEditing(enabled) {
  album.classList.toggle("editing", enabled);
  album.dispatchEvent(new Event("editmode"));
  if (enabled) stopReveals();
  else startReveals();
  editor.setAttribute("aria-pressed", String(enabled));
  editor.textContent = enabled ? "Done" : "Editor";
  byId("editing").hidden = !enabled;
  for (const letter of album.querySelectorAll("details")) letter.open = enabled;
  for (const item of editable) {
    if (enabled) item.contentEditable = "plaintext-only";
    else item.removeAttribute("contenteditable");
  }
  for (const photo of photographs) {
    if (enabled) {
      photo.setAttribute("role","button");
      photo.tabIndex = 0;
    } else {
      photo.removeAttribute("role");
      photo.removeAttribute("tabindex");
    }
  }
}
editor.onclick = () => setEditing(byId("editing").hidden);
for (const photo of photographs) {
  photo.onclick = event => {
    if (byId("editing").hidden) {
      if (photo.querySelector(".back")) {
        photo.classList.toggle("flipped");
        photo.setAttribute("aria-pressed", String(photo.classList.contains("flipped")));
      }
      return;
    }
    if (event.target.closest("figcaption, .back")) return;
    selectedPhoto = photo;
    upload.click();
  };
  photo.onkeydown = event => {
    if (event.target !== photo) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      photo.click();
    }
  };
}
upload.onchange = async () => {
  const file = upload.files[0];
  if (!file) return;
  const target = selectedPhoto;
  const url = URL.createObjectURL(file);
  byId("save").disabled = true;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1800 / Math.max(image.width,image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
    image.src = canvas.toDataURL("image/jpeg", .9);
    image.alt = target.getAttribute("aria-label");
    const caption = target.querySelector("figcaption");
    if (caption && (caption.textContent === "Your family photograph here" ||
        caption.textContent === target.getAttribute("aria-label"))) caption.textContent = "";
    const frame = target.querySelector(".front") || target;
    frame.replaceChildren(image, caption || document.createElement("figcaption"));
  } catch {
    alert("This photo could not be opened. Try a JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
    upload.value = "";
    byId("save").disabled = false;
  }
};
byId("save").onclick = () => {
  // Export a locked, clean copy containing only the personalizations.
  const copy = original.cloneNode(true);
  copy.querySelector(".brand").firstChild.nodeValue = masthead.querySelector(".brand").firstChild.nodeValue;
  copy.querySelectorAll("#album [data-write]").forEach((item,index) => {
    const field = editable[index];
    // Use the source text to preserve capitalization in uppercased labels.
    const text = field.childElementCount ? field.innerText : field.textContent;
    item.textContent = text.replace(/\n{3,}/g, "\n\n");
  });
  copy.querySelectorAll("figure").forEach((item,index) => {
    const image = photographs[index].querySelector("img");
    if (image) {
      const frame = item.querySelector(".front") || item;
      frame.replaceChildren(image.cloneNode(), item.querySelector("figcaption") || document.createElement("figcaption"));
    }
  });
  document.dispatchEvent(new CustomEvent("giftcopy", {detail:copy}));
  const file = new Blob(["<!doctype html>\n",copy.outerHTML], {type:"text/html"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = form.dataset.key ? "Our Christmas Gift.html" : "The Story of Us.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
};

// Slow, overlapping chords with a quiet bell melody. All notes are generated offline.
const music = byId("sound-toggle");
let audio;
let musicOutput;
let timer;
let playing = false;
let bar = 0;
const harmony = [
  [48,55,64,71,76,79], [43,55,62,71,74,79],
  [45,52,60,67,76,72], [41,53,60,69,72,76],
  [48,55,64,67,79,83], [40,52,59,67,76,74],
  [41,48,60,69,72,69], [43,50,62,69,71,74]
];
function note(pitch,start,length,volume,attack) {
  const wave = audio.createOscillator();
  wave.frequency.value = 440 * 2 ** ((pitch - 69)/12);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(volume,start + attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start + length);
  wave.connect(gain).connect(musicOutput || audio.destination);
  wave.start(start);
  wave.stop(start + length);
}
function piano(pitch, start, duration, level) {
  // A fast hammer attack and progressively shorter upper partials.
  note(pitch,start,duration,level,.012);
  note(pitch+12,start,duration*.52,level*.27,.009);
  note(pitch+19,start,duration*.22,level*.09,.006);
}
function playBar() {
  const chord = harmony[bar];
  const now = audio.currentTime;
  chord.slice(0,4).forEach((pitch,i) => {
    note(pitch,now+i*.17,10,.024,1.65);
    piano(pitch,now+i*.45,5.5,.043);
  });
  chord.slice(4).forEach((pitch,i) => {
    const start = now + 1 + i*2.55;
    piano(pitch,start,4.8,.044);
    note(pitch+12,start,2,.008,.015);
    note(pitch,start+.46,3,.009,.03);
  });
  bar = (bar+1)%harmony.length;
  timer = setTimeout(playBar,5400);
}
async function syncMusic() {
  clearTimeout(timer);
  try {
    if (playing && !document.hidden) {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (!musicOutput) {
        musicOutput = audio.createGain();
        musicOutput.gain.value = Number(form.dataset.volume || 55) / 55;
        musicOutput.connect(audio.destination);
      }
      await audio.resume();
      clearTimeout(timer);
      if (playing && !document.hidden && audio.state === "running") playBar();
      else playing = false;
    } else if (audio) await audio.suspend();
  } catch { playing = false; }
  music.textContent = playing ? "Ⅱ Pause music" : "Play music";
}
function setMusic(value) {
  playing = value;
  syncMusic();
}
music.onclick = () => setMusic(!playing);
document.addEventListener("visibilitychange",syncMusic);

// Draw the wrapping onto a transparent canvas placed above the open album.
// The returned function stops the animation without firing its completion callback.
function playPaperTear(canvas, image, onComplete) {
  const context = canvas.getContext("2d");
  let frame = 0;
  let active = true;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let sheet;
  let edge;
  const duration = 3960;
  const start = performance.now();
  const limit = (n) => Math.min(1, Math.max(0, n));
  const smooth = (n) => {
    const t = limit(n);
    return t * t * (3 - 2 * t);
  };
  const noise = (index) => {
    const seed = Math.sin(index * 127.1 + 311.7) * 43758.5453;
    return seed - Math.floor(seed);
  };
  const drift = (n) => {
    const i = Math.floor(n);
    return noise(i) + (noise(i + 1) - noise(i)) * smooth(n - i);
  };

  function cancel() {
    active = false;
    cancelAnimationFrame(frame);
  }
  if (!context) {
    frame = requestAnimationFrame(() => { if (active) onComplete(); });
    return cancel;
  }

  // A printed evergreen sprig for browsers that could not load the paper photo.
  function fallbackPaper(painter) {
    painter.fillStyle = "#132638";
    painter.fillRect(0, 0, width, height);
    const tile = document.createElement("canvas");
    tile.width = 166;
    tile.height = 184;
    const ink = tile.getContext("2d");
    if (!ink) return;
    function sprig(x, y, angle, size) {
      ink.save();
      ink.translate(x, y);
      ink.rotate(angle);
      ink.scale(size, size);
      ink.strokeStyle = "#b09b65";
      ink.lineWidth = .9;
      ink.beginPath();
      ink.moveTo(0, 19);
      ink.quadraticCurveTo(2, 0, 0, -25);
      for (let i = 0; i < 7; i++) {
        const base = 11 - i * 4.5;
        const length = 13.4 - i * 1.5;
        ink.moveTo(1, base);
        ink.quadraticCurveTo(-length * .63, base - 2, -length, base - 11);
        ink.moveTo(1, base - 1.7);
        ink.quadraticCurveTo(length * .75, base - 4.5, length + 2, base - 12);
      }
      ink.stroke();
      ink.restore();
    }
    sprig(39, 51, -.6, 1.05);
    sprig(120, 140, .56, .94);
    ink.fillStyle = "#b59b69";
    for (const [x, y] of [[113,43], [31,136]]) {
      ink.beginPath();
      ink.moveTo(x, y - 4);
      ink.lineTo(x + 2.2, y);
      ink.lineTo(x, y + 4);
      ink.lineTo(x - 2.2, y);
      ink.closePath();
      ink.fill();
    }
    const print = painter.createPattern(tile, "repeat");
    if (print) {
      painter.fillStyle = print;
      painter.fillRect(0, 0, width, height);
    }
    const light = painter.createLinearGradient(0, 0, width, height);
    light.addColorStop(0, "#ffefd811");
    light.addColorStop(.44, "#00000000");
    light.addColorStop(1, "#000b1d46");
    painter.fillStyle = light;
    painter.fillRect(0, 0, width, height);
  }

  function sizeCanvas(w, h) {
    width = w;
    height = h;
    ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    context.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    sheet = document.createElement("canvas");
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    const painter = sheet.getContext("2d");
    if (!painter) return;
    painter.scale(sheet.width / w, sheet.height / h);
    if (image && image.naturalWidth && image.naturalHeight) {
      const s = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * s;
      const ih = image.naturalHeight * s;
      painter.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    } else {
      fallbackPaper(painter);
    }
    // Five scales of torn grain keep a recognizable, irregular edge at every size.
    const count = Math.min(530, Math.max(80, Math.ceil(h / 2.3)));
    const grain = Math.min(w * .007, 6);
    edge = Array.from({ length: count + 1 }, (_, i) => {
      const u = i / count;
      const x = w * (.502 + .039 * (drift(14 + u * 6) - .5) + .031 * Math.sin(u * 8.5 - .8))
        + grain * (2.1 * drift(u * 30) + 1.6 * drift(u * 94) + noise(i + 329) - 2.25);
      return { x, y: h * u, fiber: noise(i + 83) };
    });
  }

  function render(time) {
    if (!active) return;
    const w = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
    if (w !== width || h !== height) sizeCanvas(w, h);
    const elapsed = time - start;
    context.clearRect(0, 0, width, height);
    if (elapsed >= duration) {
      active = false;
      onComplete();
      return;
    }
    if (elapsed <= 500) {
      context.drawImage(sheet, 0, 0, width, height);
    } else {
      const rip = limit((elapsed - 500) / 1830);
      const advance = rip + .008 * Math.sin(rip * Math.PI * 8) + .006 * Math.sin(rip * Math.PI * 4);
      const front = height * (advance * 1.04 + .76 * smooth((elapsed - 2330) / 740));
      const release = limit((elapsed - 2320) / 1600);
      const travel = release * release * (2.25 - 1.25 * release);

      // A continuous backing below the crack avoids an antialiased hairline
      // between two touching edges in the portion that has not been torn.
      if (front < height) {
        const top = Math.max(0, front - .5);
        const sy = top * sheet.height / height;
        context.drawImage(sheet, 0, sy, sheet.width, sheet.height - sy, 0, top, width, height - top);
      }

      function flap(side) {
        const left = side < 0;
        const outer = left ? 0 : width;
        const near = left ? 1 : -1;
        const pull = left ? 1.03 : .94;
        const bendLength = Math.max(height * .69, 120);
        const peel = (y) => smooth((front - y) / bendLength);
        function deformation(a) {
          // The unbroken portion stays registered; the opened end gradually bows.
          const scale = 1 - (.103 + .025 * Math.sin(a * Math.PI)) * a;
          const offset = side * width * .128 * a * pull + outer * (1 - scale);
          return { scale, offset };
        }
        const points = edge.map(({ x, y, fiber }) => {
          const a = peel(y);
          const warp = deformation(a);
          const curl = a * (.86 + .16 * Math.sin(y / height * 9 + side));
          return { x: x * warp.scale + warp.offset, y, a, fiber, curl };
        });
        const outline = new Path2D();
        const far = left ? -width * .16 : width * 1.16;
        outline.moveTo(far, 0);
        for (const p of points) outline.lineTo(p.x, p.y);
        outline.lineTo(far, height);
        outline.closePath();

        context.save();
        const hingeX = width * (left ? .18 : .83);
        const hingeY = height * (left ? .65 : .58);
        context.translate(hingeX + side * width * .97 * travel, hingeY + height * (left ? -.11 : .08) * travel);
        context.rotate(side * (left ? .25 : .21) * smooth(release));
        context.translate(-hingeX, -hingeY);

        // Only the torn portion casts a shadow into the live page beneath it.
        const cast = Math.min(1, front / (height * .23));
        context.save();
        const shadow = new Path2D();
        for (let i = 0; i < points.length && points[i].y < front; i++) {
          const p = points[i];
          if (i === 0) shadow.moveTo(p.x, p.y);
          else shadow.lineTo(p.x, p.y);
        }
        context.strokeStyle = "rgba(26,20,14,.25)";
        context.lineWidth = 3;
        context.shadowColor = "rgba(1,9,16,.7)";
        context.shadowBlur = 14 * ratio * cast;
        context.shadowOffsetX = near * 3 * ratio;
        context.shadowOffsetY = 4 * ratio;
        context.stroke(shadow);
        context.restore();

        context.save();
        context.clip(outline);
        // Horizontal texture strips smoothly bend the printed motif along with
        // the sheet. Broad quiet areas use one draw, keeping mobile rendering cheap.
        const strip = Math.max(4, Math.ceil(height / 190));
        let y = 0;
        while (y < height) {
          let next = Math.min(y + strip, height);
          if (y < front - bendLength) next = Math.min(height, front - bendLength);
          if (y >= front) next = height;
          const a = peel((y + next) * .5);
          const warp = deformation(a);
          const end = Math.min(height, next + .65 / ratio);
          const sh = (end - y) * sheet.height / height;
          context.drawImage(sheet, 0, y * sheet.height / height, sheet.width, sh,
            warp.offset, y, width * warp.scale, end - y);
          y = next;
        }

        // Curving bands describe the raised crease, the unprinted reverse, and
        // the thin core of paper. Each band collapses at the moving tear tip.
        const breadth = Math.min(58, Math.max(25, width * .044));
        function inset(p, depth) {
          return p.x - near * depth * breadth * p.curl;
        }
        function band(inner, outerDepth, fill) {
          context.beginPath();
          context.moveTo(inset(points[0], inner), 0);
          for (const p of points) context.lineTo(inset(p, inner), p.y);
          for (let i = points.length - 1; i >= 0; i--) {
            const p = points[i];
            context.lineTo(inset(p, outerDepth), p.y);
          }
          context.closePath();
          context.fillStyle = fill;
          context.fill();
        }
        band(0, 1.2, "rgba(4,12,20,.055)");
        band(0, .89, "rgba(2,8,14,.08)");
        band(0, .64, "rgba(1,7,13,.13)");
        band(0, .43, "rgba(1,6,12,.19)");
        band(0, .31, "rgba(1,7,12,.28)");
        band(.15, .23, "rgba(238,218,174,.17)");
        band(0, .15, "#a78c67");
        band(0, .102, "#cbb494");
        band(0, .062, "#eee0c8");
        context.restore();

        // Tiny, sparsely spaced paper fibers extend beyond the cut.
        context.beginPath();
        for (let i = 1; i < points.length; i += 2) {
          const p = points[i];
          if (p.a <= .025 || p.fiber < .56) continue;
          const length = (.65 + 2.4 * p.fiber) * p.a;
          context.moveTo(p.x - near * .45, p.y);
          context.lineTo(p.x + near * length, p.y - length * (.6 + p.fiber));
        }
        context.lineWidth = .7;
        context.strokeStyle = "#edddbc";
        context.stroke();
        context.restore();
      }
      flap(-1);
      flap(1);
    }
    frame = requestAnimationFrame(render);
  }
  render(start);
  return cancel;
}
