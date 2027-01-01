import config from "./firebase-config.js";
const F = "https://www.gstatic.com/firebasejs/10.14.1/firebase-";
const { initializeApp } = await import(F + "app.js");
const A = await import(F + "auth.js");
const S = await import(F + "firestore.js");
const app = initializeApp(config), auth = A.getAuth(app), db = S.getFirestore(app);
const $ = id => document.getElementById(id);

const ROLES = {
  "Yazılımcı": ["🧑‍💻", "#5b8def", "Çalışan, temiz kod yaz; nasıl çalıştırılacağını basitçe anlat."],
  "Menajer": ["📋", "#8e6bd1", "Plan yap, işi adımlara böl, öncelik belirle."],
  "Tasarımcı": ["🎨", "#e0679a", "Arayüz, renk ve kullanıcı deneyimi önerileri ver."],
  "Yazar": ["✍️", "#3fa58a", "Akıcı metinler yaz ve düzelt."],
  "Araştırmacı": ["🔎", "#d98a2b", "Konuyu analiz et; emin olmadığın yeri belirt."]
};
for (const r in ROLES) $("role").add(new Option(r));

document.documentElement.dataset.theme = localStorage.theme || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
$("theme").onclick = () => {
  const d = document.documentElement.dataset;
  localStorage.theme = d.theme = d.theme === "dark" ? "light" : "dark";
};

$("auth").onsubmit = async e => {
  e.preventDefault();
  const fn = e.submitter?.value === "signup" ? A.createUserWithEmailAndPassword : A.signInWithEmailAndPassword;
  try { await fn(auth, $("email").value, $("pass").value); $("authErr").textContent = ""; }
  catch (err) { $("authErr").textContent = "Olmadı, bilgileri kontrol et: " + err.code; }
};
$("logout").onclick = () => A.signOut(auth).then(() => location.reload());
$("key").onclick = askKey;
function askKey() {
  const k = prompt("OpenRouter API anahtarın (sadece bu tarayıcıda saklanır):");
  if (k) localStorage.orKey = k.trim();
}

const agents = new Map();
const col = () => S.collection(db, "users", auth.currentUser.uid, "agents");

A.onAuthStateChanged(auth, async user => {
  $("auth").hidden = !!user;
  $("app").hidden = $("logout").hidden = $("key").hidden = !user;
  $("floor").replaceChildren(); agents.clear();
  if (!user) return;
  try { (await S.getDocs(col())).forEach(d => draw(d.id, d.data())); }
  catch (e) { say("Agentlar yüklenemedi: " + e.message); }
});

$("add").onclick = () => { $("newAgent").reset(); $("dlg").returnValue = ""; $("dlg").showModal(); };
$("dlg").onclose = async () => {
  const name = $("name").value.trim(), role = $("role").value;
  if ($("dlg").returnValue !== "ok" || !name) return;
  try { const ref = await S.addDoc(col(), { name, role }); draw(ref.id, { name, role }); }
  catch (e) { say("Kaydedilemedi: " + e.message); }
};

function draw(id, { name, role }) {
  const [icon, color] = ROLES[role];
  const el = document.createElement("div");
  el.className = "spot";
  el.style.setProperty("--hair", color);
  el.innerHTML = `<button class="bot" aria-label="Gezdir"><span class="head"></span><span class="body">${icon}</span></button><div class="desk"></div><div class="tag"><span></span><small></small><button class="ghost">Sil</button></div>`;
  el.querySelector(".tag span").textContent = name;
  el.querySelector("small").textContent = role;
  const a = { id, name, role, el, bot: el.querySelector(".bot"), history: [], timers: [], busy: false };
  a.bot.onclick = () => wander(a);
  el.querySelector(".tag button").onclick = async () => {
    await S.deleteDoc(S.doc(col(), id)); sit(a); el.remove(); agents.delete(id);
  };
  agents.set(id, a);
  $("floor").append(el);
}

function sit(a) {
  a.timers.forEach(clearTimeout); a.timers = [];
  a.bot.style.transform = ""; a.bot.classList.remove("walking");
}
function wander(a) {
  if (a.busy) return;
  sit(a); a.bot.classList.add("walking");
  const step = () => {
    const f = $("floor");
    const x = Math.random() * (f.clientWidth - 80) - a.el.offsetLeft - 40;
    const y = Math.random() * (f.clientHeight - 110) - a.el.offsetTop - 20;
    a.bot.style.transform = `translate(${x}px,${y}px)`;
  };
  step();
  for (let t = 2500; t < 13000; t += 2500) a.timers.push(setTimeout(step, t));
  a.timers.push(setTimeout(() => sit(a), 15000));
}

function say(text, cls = "") {
  const p = document.createElement("p");
  p.className = cls; p.textContent = text;
  $("log").append(p); $("log").scrollTop = $("log").scrollHeight;
  return p;
}

async function ask(messages) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + localStorage.orKey, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "openrouter/free", messages })
  });
  const data = await res.json();
  if (!res.ok || !data.choices) throw new Error(data.error?.message || res.status);
  return data.choices[0].message.content;
}

// Görevi en uygun role sahip agent'a verir.
async function pick(task) {
  const list = [...agents.values()];
  const named = list.find(a => task.toLocaleLowerCase("tr").startsWith(a.name.toLocaleLowerCase("tr")));
  if (named || list.length === 1) return named || list[0];
  const roles = [...new Set(list.map(a => a.role))];
  const answer = await ask([{ role: "user", content: `Görev: "${task}"\nBu görevi hangi rol yapmalı? Kod işleri Yazılımcı'nındır. Sadece şunlardan birini yaz: ${roles.join(", ")}` }]);
  const role = roles.find(r => answer.includes(r)) || roles[0];
  return list.find(a => a.role === role && !a.busy) || list.find(a => a.role === role);
}

$("chat").onsubmit = async e => {
  e.preventDefault();
  if (!localStorage.orKey) askKey();
  if (!localStorage.orKey) return;
  if (!agents.size) return say("Önce bir agent ekle.");
  const task = $("msg").value.trim();
  if (!task) return;
  $("msg").value = ""; say(task, "me");
  const button = $("chat").querySelector("button");
  button.disabled = true;
  let a;
  try {
    a = await pick(task);
    sit(a); a.busy = true; a.el.classList.add("working");
    const messages = [...a.history.slice(-10), { role: "user", content: task }];
    const reply = await ask([{ role: "system", content: `Adın ${a.name}, rolün ${a.role}. ${ROLES[a.role][2]} Türkçe ve samimi konuş.` }, ...messages]);
    a.history = [...messages, { role: "assistant", content: reply }];
    say(`${a.name} (${a.role}):\n${reply}`);
  } catch (err) { say("Hata: " + err.message); }
  finally { button.disabled = false; if (a) { a.busy = false; a.el.classList.remove("working"); } }
};
