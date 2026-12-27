const API = "/api/cards";
const cardForm = document.querySelector("#card-form");
const filterForm = document.querySelector("#filter-form");
const findForm = document.querySelector("#find-form");
const list = document.querySelector("#cards");
const message = document.querySelector("#message");
let editId = null;
 
async function request(url, method = "GET", body) {
  const options = { method };
  if (body) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(`${res.status}: ${data.error}`);
  return data;
}
 
function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "error" : "";
  message.hidden = !text;
}
 
async function run(action) {
  try {
    showMessage("");
    await action();
  } catch (err) {
    showMessage(err.message, true);
  }
}
 
function addText(parent, className, text) {
  const item = document.createElement("div");
  item.className = className;
  item.textContent = text;
  parent.append(item);
}
 
function addButton(parent, text, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.addEventListener("click", onClick);
  parent.append(button);
}
 
function render(cards) {
  list.replaceChildren();
  if (cards.length === 0) {
    list.textContent = "Карт пока нет";
    return;
  }
  for (const card of cards) {
    const box = document.createElement("article");
    const actions = document.createElement("div");
    box.className = "card";
    actions.className = "actions";
    addText(box, "name", card.subject);
    addText(box, "score", card.score);
    addText(box, "info", `id ${card.id}, ${card.student}`);
    addText(box, "info", `Получена: ${card.receivedAt}`);
    addText(box, "info", `Заряды: ${card.charges} из 3`);
    addButton(actions, "Изменить", () => startEdit(card));
    addButton(actions, "Удалить", () => run(() => removeCard(card.id)));
    box.append(actions);
    list.append(box);
  }
}
 
async function loadCards() {
  const subject = filterForm.subject.value.trim();
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  render(await request(API + query));
}
 
function startEdit(card) {
  editId = card.id;
  cardForm.student.value = card.student;
  cardForm.subject.value = card.subject;
  cardForm.score.value = card.score;
  cardForm.receivedAt.value = card.receivedAt.slice(0, 10);
  cardForm.student.disabled = true;
  cardForm.receivedAt.disabled = true;
  document.querySelector("#form-title").textContent = `Изменить карту ${card.id}`;
  document.querySelector("#save").textContent = "Сохранить";
  document.querySelector("#cancel").hidden = false;
  cardForm.subject.focus();
}
 
function resetForm() {
  editId = null;
  cardForm.reset();
  cardForm.student.disabled = false;
  cardForm.receivedAt.disabled = false;
  document.querySelector("#form-title").textContent = "Новая карта";
  document.querySelector("#save").textContent = "Добавить";
  document.querySelector("#cancel").hidden = true;
}
 
async function removeCard(id) {
  if (!confirm("Удалить карту?")) return;
  await request(`${API}/${id}`, "DELETE");
  if (editId === id) resetForm();
  await loadCards();
  showMessage("Карта удалена");
}
 
async function saveCard() {
  const score = cardForm.score.value.trim();
  const body = { subject: cardForm.subject.value.trim() };
  if (score !== "") body.score = Number(score);
  if (editId) {
    await request(`${API}/${editId}`, "PATCH", body);
  } else {
    body.student = cardForm.student.value.trim();
    body.receivedAt = cardForm.receivedAt.value;
    await request(API, "POST", body);
  }
  resetForm();
  await loadCards();
  showMessage("Карта сохранена");
}
 
cardForm.addEventListener("submit", (event) => {
  event.preventDefault();
  run(saveCard);
});
 
filterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  run(loadCards);
});
 
findForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = findForm.elements.id.value.trim();
  if (!id) return showMessage("Введите id", true);
  run(async () => render([await request(`${API}/${encodeURIComponent(id)}`)]));
});
 
document.querySelector("#cancel").addEventListener("click", resetForm);
document.querySelector("#show-all").addEventListener("click", () => {
  filterForm.reset();
  findForm.reset();
  run(loadCards);
});
 
run(loadCards);
 