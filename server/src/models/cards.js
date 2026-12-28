const cards = [];
let nextId = 1;

export function findAll(subject) {
  if (!subject) return cards;

  return cards.filter(card =>
    card.subject.toLowerCase() === subject.toLowerCase()
  );
}

export function findById(id) {
  return cards.find(card => card.id === id);
}

export function create({ student, subject, score, receivedAt }) {
  const card = {
    id: nextId++,
    student: student.trim(),
    subject: subject.trim(),
    score,
    receivedAt,
    charges: 3
  };

  cards.push(card);
  return card;
}

export function update(id, { subject, score }) {
  const card = findById(id);

  if (!card) return null;

  if (subject !== undefined) card.subject = subject.trim();
  if (score !== undefined) card.score = score;

  return card;
}

export function remove(id) {
  const index = cards.findIndex(card => card.id === id);

  if (index === -1) return false;

  cards.splice(index, 1);
  return true;
}

export function play(first, second) {
  let left = 0;
  let right = 0;

  for (const card of first) {
    const rival = second.find(c =>
      c.subject.toLowerCase() === card.subject.toLowerCase()
    );

    if (card.score > rival.score) left++;
    if (card.score < rival.score) right++;

    card.charges--;
    rival.charges--;
  }

  let winner = null;

  if (left > right) winner = first[0].student;
  if (right > left) winner = second[0].student;

  return { left, right, winner };
}
