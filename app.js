import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, runTransaction, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { NAMES, firebaseConfig } from "./config.js";

const $ = id => document.getElementById(id);
const db = getDatabase(initializeApp(firebaseConfig));
const ids = NAMES.map((_, i) => "p" + i);
const nameOf = id => NAMES[+id.slice(1)];
const test = new URLSearchParams(location.search).has("test");
const root = test ? "exchange/test" : "exchange";
const key = test ? "me-test" : "me";
$("testbar").hidden = !test;
let users = null, draws = null, me = localStorage.getItem(key);

ids.forEach(id => $("who").add(new Option(nameOf(id), id)));

const fail = () => { $("status").hidden = false; $("status").textContent = "Can't reach the database. Check config.js and your Firebase rules."; };
onValue(ref(db, root + "/users"), s => { users = s.val() || {}; render(); }, fail);
onValue(ref(db, root + "/draws"), s => { draws = s.val() || {}; render(); }, fail);

function render() {
  if (!users || !draws) return;
  if (me && !users[me]) me = null;
  $("status").hidden = true;
  $("join").hidden = !!me;
  $("room").hidden = !me;
  if (!me) return;
  const got = draws[me];
  $("mine").hidden = !got;
  $("mine").textContent = got ? `${nameOf(me)}, your recipient is ${nameOf(got)}. Their wishlist is highlighted below.` : "";
  $("draw").hidden = !!got;
  $("list").replaceChildren(...ids.filter(id => users[id]).map(id => {
    const card = document.createElement("article");
    card.className = "card" + (id === got ? " picked" : "");
    const h = document.createElement("h3"), p = document.createElement("p");
    h.textContent = nameOf(id) + (id === me ? " (you)" : "");
    p.textContent = users[id].wish;
    card.append(h, p);
    return card;
  }));
}

$("enter").onclick = async () => {
  const id = $("who").value, pin = $("pin").value, wish = $("wish").value.trim();
  if (!/^\d{4}$/.test(pin)) return alert("Enter a 4-digit PIN.");
  if (!users[id] && !wish) return alert("Write your wishlist first.");
  const res = await runTransaction(ref(db, root + "/users/" + id), cur => {
    if (cur && cur.pin !== pin) return;          // wrong PIN: stop
    return { pin, wish: wish || cur?.wish || "" };
  });
  if (!res.committed) return alert("Wrong PIN for that name.");
  me = id; localStorage.setItem(key, id);
  $("pin").value = $("wish").value = "";
  render();
};

// The transaction is atomic, so two people can never get the same name.
$("draw").onclick = async () => {
  $("draw").disabled = true;
  try {
    const res = await runTransaction(ref(db, root + "/draws"), cur => {
      const d = cur || {};
      if (d[me]) return d;
      const taken = new Set(Object.values(d));
      let options = ids.filter(id => id !== me && !taken.has(id));
      // Stop the last person from being left with only their own name.
      const others = ids.filter(id => id !== me && !d[id]);
      if (others.length === 1 && options.includes(others[0])) options = others;
      if (!options.length) return;
      d[me] = options[Math.floor(Math.random() * options.length)];
      return d;
    });
    if (!res.committed) return alert("No names left to draw.");
    $("got").textContent = nameOf(res.snapshot.val()[me]);
    $("pop").showModal();
  } finally { $("draw").disabled = false; }
};

$("close").onclick = () => $("pop").close();
$("edit").onclick = () => {
  const w = prompt("Your wishlist:", users[me].wish);
  if (w?.trim()) set(ref(db, `${root}/users/${me}/wish`), w.trim().slice(0, 500));
};
$("out").onclick = () => { localStorage.removeItem(key); me = null; render(); };
