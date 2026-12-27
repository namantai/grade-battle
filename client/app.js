const $ = id => document.getElementById(id);

const form = $("editor");
const modal = $("modal");
const a = $("first");
const b = $("second");

let cards = [];
let subjects = [];
let hand = [];
let rivals = [];
let editing;
let result;
let busy = false;

const day = () => new Date().toLocaleDateString("en-CA", {
  timeZone: "Asia/Almaty"
});

const subject = c => c.subject.toLowerCase();
const owner = c => c.student.toLowerCase();

const active = c =>
  c.charges > 0 &&
  Date.parse(day()) - Date.parse(c.receivedAt) < 7 * 86400000;

function el(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

async function api(path = "", method = "GET", body) {
  const url = path === "battle"
    ? "/api/battles"
    : "/api/cards" + path;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (res.status === 204) return;

  const data = await res.json();

  if (!res.ok) {
    throw Error(res.status + " · " + data.error);
  }

  return data;
}

async function run(fn) {
  if (busy) return;

  busy = true;

  document.querySelector("main").inert = true;
  document.querySelector("header").inert = true;

  $("notice").textContent = "";
  $("error").textContent = "";

  try {
    await fn();
  } catch (e) {
    $(modal.open ? "error" : "notice").textContent = e.message;
  } finally {
    busy = false;

    document.querySelector("main").inert = false;
    document.querySelector("header").inert = false;
  }
}

function card(c, parent, click, hidden = false) {
  const box = el(click ? "button" : "div", "", parent);

  box.className = "card";

  if (click) box.onclick = click;

  if (!c || hidden) {
    box.classList.add("back");

    el("b", c ? "?" : "–", box);

    box.setAttribute(
      "aria-label",
      c ? "Карта соперника" : "Нет подходящей карты"
    );

    return box;
  }

  const colors = [
    "#c6acff",
    "#75e0ce",
    "#ffbf74",
    "#93cafa",
    "#ffa2ac"
  ];

  const color = subjects.indexOf(subject(c)) % colors.length;

  box.style.setProperty("--t", colors[color]);

  box.title = `${c.subject} · ${c.student} · ${c.receivedAt} · ${c.score}`;

  el("small", "#" + c.id, box);

  const value = String(c.score);
  const score = el("b", value, box);

  if (value.length > 3) {
    score.style.fontSize = "clamp(20px,5vw,36px)";
  }

  el("span", c.subject, box);

  const power = el("em", active(c) ? "" : "Недоступна", box);

  if (active(c)) {
    for (let i = 0; i < 3; i++) {
      el("i", "", power).style.opacity = i < c.charges ? 1 : 0.2;
    }
  }

  box.setAttribute(
    "aria-label",
    box.title + " · Заряды " + c.charges
  );

  return box;
}

function show(title, edit = false) {
  $("title").textContent = title;
  $("error").textContent = "";
  $("options").replaceChildren();

  form.hidden = !edit;

  modal.showModal();
}

function edit(c) {
  editing = c;

  show(c ? "Карта #" + c.id : "Новая карта", true);

  form.reset();

  for (const key of ["student", "subject", "score", "receivedAt"]) {
    const input = form.elements[key];

    input.value = c ? c[key] : key === "receivedAt" ? day() : "";

    input.disabled = !!c && ["student", "receivedAt"].includes(key);
  }

  form.elements.receivedAt.max = day();

  $("remove").hidden = !c;

  form.querySelector("input:enabled").focus();
}

function collection(items) {
  const list = $("list");

  list.replaceChildren();

  if (!items.length) {
    list.textContent = "Нет карт";
  }

  for (const c of items) {
    const item = el("article", "", list);

    card(c, item, () => edit(c));

    el("p", c.student, item);
    el("small", c.receivedAt, item);
  }
}

function pairs() {
  return cards
    .filter(c => active(c) && owner(c) === a.value)
    .map(c => [
      c,
      cards.find(d =>
        active(d) &&
        owner(d) === b.value &&
        subject(d) === subject(c)
      )
    ])
    .filter(pair => pair[1]);
}

function choose(i) {
  show("Выбери карту");

  for (const [c, d] of pairs()) {
    const j = hand.findIndex(x => subject(x) === subject(c));

    const btn = el(
      "button",
      `${c.subject} · ${c.score} · #${c.id}`,
      $("options")
    );

    btn.onclick = () => {
      if (j !== -1 && j !== i) {
        hand[j] = hand[i];
        rivals[j] = rivals[i];
      }

      hand[i] = c;
      rivals[i] = d;

      modal.close();
      draw();
    };
  }
}

function draw() {
  $("left").replaceChildren();
  $("right").replaceChildren();

  for (let i = 0; i < 3; i++) {
    const x = hand[i];
    const y = rivals[i];

    const one = card(
      x,
      $("left"),
      x && !result ? () => choose(i) : null
    );

    const two = card(y, $("right"), null, !result);

    if (result && x.score !== y.score) {
      const winner = x.score > y.score ? one : two;
      winner.classList.add("win");
    }
  }

  $("vs").textContent = result
    ? result.left + ":" + result.right
    : "VS";

  $("fight").hidden = !cards.length;
  $("demo").hidden = !!cards.length;
  $("fight").disabled = hand.length !== 3;

  $("fight").textContent = result
    ? "Новый бой"
    : "Могнуть";

  if (result) {
    $("hint").textContent = result.winner
      ? "Победа · " + result.winner
      : "Ничья";
  } else if (!cards.length) {
    $("hint").textContent =
      "Добавь карты двух игроков или попробуй пример.";
  } else if (!b.value) {
    $("hint").textContent =
      "Нужен второй игрок. Добавь его карты.";
  } else if (hand.length < 3) {
    $("hint").textContent =
      `Общих активных предметов ${hand.length} из 3. Добавь недостающие карты.`;
  } else {
    $("hint").textContent =
      "Нажми на свою карту, чтобы заменить её";
  }
}

function deal() {
  result = null;
  hand = [];
  rivals = [];

  for (const [c, d] of pairs()) {
    if (hand.some(x => subject(x) === subject(c))) {
      continue;
    }

    hand.push(c);
    rivals.push(d);

    if (hand.length === 3) break;
  }

  draw();
}

function opponent() {
  const old = b.value;

  b.replaceChildren();

  for (const option of a.options) {
    if (option.value !== a.value) {
      b.add(new Option(option.text, option.value));
    }
  }

  if ([...b.options].some(o => o.value === old)) {
    b.value = old;
  }

  if (!b.length) {
    b.add(new Option("Соперник", ""));
  }

  deal();
}

async function load() {
  cards = await api();

  subjects = [...new Set(cards.map(subject))];

  const old = a.value;

  a.replaceChildren();

  const players = new Map(
    cards.map(c => [owner(c), c.student])
  );

  for (const [key, name] of players) {
    a.add(new Option(name, key));
  }

  if ([...a.options].some(o => o.value === old)) {
    a.value = old;
  }

  if (!a.length) {
    a.add(new Option("Игрок", ""));
  }

  opponent();

  $("query").value = "";

  collection(cards);
}

function page(arena) {
  $("arena").hidden = !arena;
  $("collection").hidden = arena;

  $("play").classList.toggle("on", arena);
  $("library").classList.toggle("on", !arena);

  run(load);
}

$("play").onclick = () => page(true);
$("library").onclick = () => page(false);
$("add").onclick = () => edit();
$("close").onclick = () => modal.close();

a.onchange = opponent;
b.onchange = deal;

$("rules").onclick = () => {
  show("Как играть?");

  $("options").textContent =
    "Выбери двух игроков с картами по трём общим предметам. " +
    "Слева твои карты, справа карты соперника. " +
    "На телефоне твои карты сверху. " +
    "По каждому предмету побеждает больший балл. " +
    "При равенстве очко не получает никто. " +
    "У карты три заряда и семь дней с даты оценки. " +
    "Бой тратит один заряд каждой карты.";
};

$("fight").onclick = () => run(async () => {
  if (result) {
    return load();
  }

  const ids = team => team.map(c => c.id);

  result = await api("battle", "POST", {
    first: ids(hand),
    second: ids(rivals)
  });

  for (const c of [...hand, ...rivals]) {
    c.charges--;
  }

  draw();
});

$("search").onsubmit = e => {
  e.preventDefault();

  const q = $("query").value.trim();

  run(async () => {
    if (q.startsWith("#") || /^\d+$/.test(q)) {
      const id = q.replace("#", "") || "invalid";

      collection([
        await api("/" + encodeURIComponent(id))
      ]);
    } else {
      collection(
        await api("?subject=" + encodeURIComponent(q))
      );
    }
  });
};

$("search").onreset = () => run(load);

form.onsubmit = e => {
  e.preventDefault();

  run(async () => {
    const data = Object.fromEntries(new FormData(form));

    data.score = Number(data.score);

    await api(
      editing ? "/" + editing.id : "",
      editing ? "PATCH" : "POST",
      data
    );

    modal.close();

    await load();
  });
};

$("remove").onclick = () => run(async () => {
  if (!confirm("Удалить карту #" + editing.id + "?")) {
    return;
  }

  await api("/" + editing.id, "DELETE");

  modal.close();

  await load();
});

$("demo").onclick = () => run(async () => {
  if ((await api()).length) {
    return load();
  }

  const scores = [85, 100, 100, 90, 80, 90];
  const names = ["Mathematics", "Web", "ITP"];

  for (const [i, score] of scores.entries()) {
    await api("", "POST", {
      student: i < 3 ? "Nurtas" : "Dauren",
      subject: names[i % 3],
      score,
      receivedAt: day()
    });
  }

  await load();
});

function scenery() {
  const canvas = el("canvas", "", document.body);

  canvas.id = "sky";
  canvas.width = 480;
  canvas.height = 300;

  const ctx = canvas.getContext("2d");

  let seed = 33;

  const rand = () =>
    (seed = seed * 16807 % 2147483647) / 2147483647;

  for (let i = 0; i < 250; i++) {
    const x = rand() * 480;
    const y = rand() * 185;

    ctx.fillStyle = i % 9 ? "#fff9" : "#fff";

    ctx.fillRect(x, y, 1, 1);

    if (i % 17 === 0) {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }

  const colors = [
    "#533973",
    "#352854",
    "#201b40",
    "#100f28"
  ];

  for (const [i, color] of colors.entries()) {
    ctx.fillStyle = color;

    let h = 0;

    for (let x = 0; x < 480; x += 2) {
      h = h * 0.95 + rand() * 7 - 3.5;

      const y =
        192 + i * 20 -
        Math.abs(x - 240) * 0.31 +
        h + 12 * Math.sin(x / 22 + i * 8);

      ctx.fillRect(x, Math.floor(y), 2, 300);
    }
  }
}

function alien(id, color) {
  const rows = [
    "020000000000020",
    "212000000000212",
    "211222222222112",
    "211111111111112",
    "211133333331112",
    "211331333133112",
    "211333333333112",
    "021111121111120",
    "002222222222200",
    "044444444444440",
    "440021111120000",
    "000022202220000"
  ];

  const canvas = document.createElement("canvas");

  canvas.width = 15;
  canvas.height = 12;

  const ctx = canvas.getContext("2d");

  rows.forEach((row, y) => {
    [...row].forEach((p, x) => {
      if (p !== "0") {
        ctx.fillStyle = [
          "",
          ...color,
          "#18162c",
          "#ffda64"
        ][p];

        ctx.fillRect(
          id === "red" ? 14 - x : x,
          y,
          1,
          1
        );
      }
    });
  });

  $(id).prepend(canvas);
}

scenery();

alien("blue", ["#77f5db", "#2bc5c5"]);
alien("red", ["#ff958c", "#fc5e76"]);

run(load);