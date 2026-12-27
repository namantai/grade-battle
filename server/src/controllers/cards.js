import * as model from "../models/cards.js";

function today() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Almaty"
  });
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(value);

  return !isNaN(date) &&
    date.toISOString().slice(0, 10) === value &&
    value <= today();
}

function validate(body, editing = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Expected a JSON object";
  }

  const fields = editing
    ? ["subject", "score"]
    : ["student", "subject", "score", "receivedAt"];

  const keys = Object.keys(body);

  if (!keys.length || keys.some(key => !fields.includes(key))) {
    return "Invalid fields";
  }

  if (!editing && (typeof body.student !== "string" || !body.student.trim())) {
    return "Student is required";
  }

  if (!editing && !validDate(body.receivedAt)) {
    return "Invalid date";
  }

  if (!editing || "subject" in body) {
    if (typeof body.subject !== "string" || !body.subject.trim()) {
      return "Subject is required";
    }
  }

  if (!editing || "score" in body) {
    if (!Number.isFinite(body.score) || body.score < 0 || body.score > 100) {
      return "Score must be a number from 0 to 100";
    }
  }
}

export function list(req, res) {
  const { subject } = req.query;

  if (subject !== undefined && typeof subject !== "string") {
    return res.status(400).json({ error: "Invalid subject filter" });
  }

  res.json(model.findAll(subject?.trim()));
}

export function get(req, res) {
  const card = model.findById(req.cardId);

  if (!card) {
    return res.status(404).json({ error: "Card not found" });
  }

  res.json(card);
}

export function create(req, res) {
  const error = validate(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  res.status(201).json(model.create(req.body));
}

export function update(req, res) {
  const error = validate(req.body, true);

  if (error) {
    return res.status(400).json({ error });
  }

  const card = model.update(req.cardId, req.body);

  if (!card) {
    return res.status(404).json({ error: "Card not found" });
  }

  res.json(card);
}

export function remove(req, res) {
  if (!model.remove(req.cardId)) {
    return res.status(404).json({ error: "Card not found" });
  }

  res.status(204).end();
}

function validTeam(ids) {
  return Array.isArray(ids) &&
    ids.length === 3 &&
    ids.every(id => Number.isSafeInteger(id) && id > 0);
}

export function battle(req, res) {
  const { first, second } = req.body || {};

  if (!validTeam(first) || !validTeam(second)) {
    return res.status(400).json({
      error: "Send three card ids per player"
    });
  }

  const a = first.map(model.findById);
  const b = second.map(model.findById);
  const all = [...a, ...b];

  if (all.some(card => !card)) {
    return res.status(404).json({ error: "Card not found" });
  }

  const owner = card => card.student.toLowerCase();
  const subject = card => card.subject.toLowerCase();

  if (
    a.some(c => owner(c) !== owner(a[0])) ||
    b.some(c => owner(c) !== owner(b[0])) ||
    owner(a[0]) === owner(b[0])
  ) {
    return res.status(400).json({
      error: "Choose two different students"
    });
  }

  const subjects = new Set(a.map(subject));

  if (
    subjects.size !== 3 ||
    new Set(b.map(subject)).size !== 3 ||
    b.some(c => !subjects.has(subject(c)))
  ) {
    return res.status(400).json({
      error: "Choose the same three different subjects"
    });
  }

  const now = Date.parse(today());

  if (all.some(c =>
    c.charges < 1 ||
    now - Date.parse(c.receivedAt) >= 7 * 86400000
  )) {
    return res.status(400).json({
      error: "Card expired or out of charges"
    });
  }

  res.json(model.play(a, b));
}
