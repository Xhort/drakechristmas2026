"use strict";

const settings = byId("preferences");
const fields = settings.querySelectorAll("[data-target]");
const voice = byId("voice").querySelector("audio");
const switches = ["snow", "lights", "rip"];
const heart = byId("heart");
const ornaments = [...album.querySelectorAll(".evergreen button")];
const editingNow = () => album.classList.contains("editing");
let pendingAudio;
let paperNoise;

function setSurprise(open) {
  byId("childhood").hidden = !open;
  heart.setAttribute("aria-expanded", String(open));
}
heart.onclick = () => setSurprise(byId("childhood").hidden);

function showMemory(selected) {
  for (const ornament of ornaments) {
    const active = selected === ornament;
    ornament.setAttribute("aria-pressed", String(active));
    byId(ornament.getAttribute("aria-controls")).hidden = !active;
  }
}
for (const ornament of ornaments) {
  ornament.onclick = () => {
    showMemory(ornament);
    if (window.matchMedia("(max-width: 760px)").matches) {
      byId(ornament.getAttribute("aria-controls")).scrollIntoView({block:"center"});
    }
  };
}
function resetCards() {
  for (const card of album.querySelectorAll(".chapter figure")) {
    card.classList.remove("flipped");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("role", "button");
    card.tabIndex = 0;
  }
}
function resetMemories() {
  resetCards();
  setSurprise(editingNow());
  showMemory(ornaments[0]);
  if (editingNow()) {
    for (const page of album.querySelectorAll(".tree-pages article")) page.hidden = false;
  }
}
album.addEventListener("editmode", () => {
  // Let the shared photo editor finish restoring its keyboard controls first.
  queueMicrotask(resetMemories);
});
resetMemories();

const effects = document.createElement("div");
effects.className = "atmosphere";
effects.setAttribute("aria-hidden", "true");
for (let i = 0; i < 52; i++) {
  const flake = document.createElement("i");
  flake.style.left = (i * 61.8 % 100) + "%";
  flake.style.animationDuration = (12 + i % 11) + "s";
  flake.style.animationDelay = -(i * 3.41 % 22) + "s";
  const crystal = i % 4 === 0;
  flake.style.width = (crystal ? 11 + i % 5 : 2.5 + i % 3) + "px";
  flake.style.setProperty("--breeze", (i % 2 ? -1 : 1) * (16 + i % 29) + "px");
  if (crystal) flake.className = "crystal";
  effects.append(flake);
}
album.append(effects);
function refreshGift() {
  for (const key of switches) document.body.classList.toggle("no-" + key, form.dataset[key] === "off");
  byId("voice").hidden = !voice.hasAttribute("src");
  if (musicOutput) musicOutput.gain.setTargetAtTime(Number(form.dataset.volume || 55) / 55, audio.currentTime, .05);
}
refreshGift();

byId("customize").onclick = () => {
  for (const field of fields) field.value = byId(field.dataset.target).textContent;
  byId("new-key").value = form.dataset.key;
  byId("volume").value = form.dataset.volume || 55;
  for (const key of switches) byId(key).checked = form.dataset[key] !== "off";
  pendingAudio = voice.getAttribute("src");
  byId("audio-status").textContent = pendingAudio ? "Voice message attached" : "No voice message yet";
  byId("recording").value = "";
  settings.showModal();
};
byId("cancel-settings").onclick = () => settings.close();
byId("remove-audio").onclick = () => {
  pendingAudio = null;
  byId("recording").value = "";
  byId("audio-status").textContent = "Recording removed. Apply to confirm.";
};
byId("recording").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  const check = new Audio();
  const source = URL.createObjectURL(file);
  byId("apply").disabled = true;
  byId("remove-audio").disabled = true;
  byId("audio-status").textContent = "Checking recording…";
  try {
    await new Promise((resolve,reject) => {
      check.onloadedmetadata = resolve;
      check.onerror = reject;
      check.src = source;
    });
    await new Promise((resolve,reject) => {
      reader.onload = resolve;
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    if (event.target.files[0] === file) {
      pendingAudio = reader.result;
      byId("audio-status").textContent = "Ready to use " + file.name;
    }
  } catch {
    byId("audio-status").textContent = "Couldn’t play that recording. Try an MP3 or WAV file.";
  } finally {
    URL.revokeObjectURL(source);
    byId("apply").disabled = false;
    byId("remove-audio").disabled = false;
  }
};
settings.querySelector("form").onsubmit = event => {
  event.preventDefault();
  for (const field of fields) byId(field.dataset.target).textContent = field.value;
  form.dataset.key = byId("new-key").value.trim();
  form.dataset.volume = byId("volume").value;
  for (const key of switches) form.dataset[key] = byId(key).checked ? "on" : "off";
  if (pendingAudio !== voice.getAttribute("src")) {
    voice.pause();
    if (pendingAudio) voice.src = pendingAudio;
    else voice.removeAttribute("src");
    voice.load();
  }
  refreshGift();
  settings.close();
};
document.addEventListener("giftcopy", event => {
  const copy = event.detail;
  Object.assign(copy.querySelector("#unlock-form").dataset, form.dataset);
  for (const field of fields) {
    const id = field.dataset.target;
    copy.querySelector("#" + id).textContent = byId(id).textContent;
  }
  copy.querySelector("#voice").replaceWith(byId("voice").cloneNode(true));
  const message = copy.querySelector("#voice p");
  message.removeAttribute("contenteditable");
  message.textContent = byId("voice").querySelector("p").textContent;
});

let restoreMusic = false;
voice.onplay = () => {
  restoreMusic = playing;
  setMusic(false);
};
voice.onpause = () => {
  if (restoreMusic && !album.hidden) setMusic(true);
  restoreMusic = false;
};
masthead.querySelector("[data-rewrap]").addEventListener("click", () => {
  restoreMusic = false;
  voice.pause();
  if (voice.readyState) voice.currentTime = 0;
  byId("progress").style.transform = "scaleX(0)";
});
function progress() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  byId("progress").style.transform = "scaleX(" + Math.max(0,Math.min(1,scrollY / Math.max(1,distance))) + ")";
}
window.addEventListener("scroll", progress, {passive:true});
window.addEventListener("resize", progress);
album.addEventListener("toggle",progress,true);

byId("replay").onclick = event => {
  event.preventDefault();
  if (editingNow()) return;
  voice.pause();
  resetMemories();
  album.querySelectorAll("details").forEach(letter => letter.open = false);
  stopReveals();
  window.scrollTo({top:0,behavior:"instant"});
  byId("album-title").focus({preventScroll:true});
  bar = 0;
  if (playing) syncMusic();
  startReveals();
};

// A filtered burst of irregular paper crackles follows the advancing tear.
form.addEventListener("giftopen", () => {
  if (!audio || reducedMotion.matches || form.dataset.rip === "off") return;
  const buffer = audio.createBuffer(1,Math.ceil(audio.sampleRate*2.1),audio.sampleRate);
  const data = buffer.getChannelData(0);
  let intensity = 0;
  for (let i=0; i<data.length; i++) {
    if (i % 450 === 0) intensity = .012 + Math.random() ** 3 * .16;
    data[i] = (Math.random()*2-1) * intensity * Math.sin(Math.PI*i/data.length);
    intensity *= .997;
  }
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2600;
  filter.Q.value = .55;
  paperNoise = audio.createBufferSource();
  paperNoise.buffer = buffer;
  paperNoise.connect(filter).connect(audio.destination);
  paperNoise.start(audio.currentTime + .47);
});
form.addEventListener("giftready", () => {
  paperNoise?.stop();
  paperNoise = null;
});
