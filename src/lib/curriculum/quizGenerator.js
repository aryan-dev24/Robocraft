// Deterministic quiz generator — builds a 10-question quiz for ANY lesson from
// that lesson's own content (theory sections, key concepts, examples, summary).
// Zero AI credits. Hand-written quizzes (curriculum.quizzes) always win;
// this fills the gaps so no lesson shows "0 Qs".

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const firstSentences = (text, max = 2) => {
  const sents = clean(text).split(/(?<=[.!?])\s+/).filter(s => s.length > 15);
  return sents.slice(0, max).join(' ');
};
const shorten = (s, n = 130) => {
  const t = clean(s);
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
};
const normKey = (q) => clean(q).toLowerCase();
// Small deterministic helpers (same lesson → same quiz, no randomness in PDFs)
const seed = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); };
const rotate = (arr, n) => (arr.length ? [...arr.slice(n % arr.length), ...arr.slice(0, n % arr.length)] : arr);

// Split theory into {heading, body, bullets} blocks
function theoryBlocks(lesson) {
  // Split the raw theory first: clean() collapses newlines, which used to
  // leave one giant block and silently disable the heading/mapping
  // question builders below.
  return String(lesson.theory || '')
    .split(/\n\n+/)
    .map(raw => {
      const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
      if (!lines.length) return null;
      let heading = null;
      let rest = lines;
      const first = lines[0];
      if ((first.endsWith(':') && first.length < 80) || (first.length <= 60 && !/[.!?]$/.test(first))) {
        heading = clean(first.replace(/:$/, ''));
        rest = lines.slice(1);
      }
      const bullets = [];
      const body = [];
      rest.forEach(l => {
        if (/^[•\-\d]/.test(l)) bullets.push(clean(l.replace(/^[•\-\d]+[.)]?\s*/, '')));
        else if (!l.endsWith(':')) body.push(l);
      });
      return { heading, body: body.join(' '), bullets };
    })
    .filter(Boolean);
}

function pickDistractors(correct, pool, count) {
  const out = [];
  const seen = new Set([normKey(correct)]);
  for (const cand of pool) {
    if (out.length >= count) break;
    const k = normKey(cand);
    if (!k || seen.has(k) || cand.length < 12 || cand.length > 140) continue;
    seen.add(k);
    out.push(cand);
  }
  return out;
}

export function generateQuizForLesson(lesson, allLessons = []) {
  const questions = [];
  const blocks = theoryBlocks(lesson);

  // ── 1. Definition MCQs from question-style headings ("What is a robot?") ──
  const answerPool = blocks.map(b => shorten(firstSentences(b.body || b.bullets.join(' '), 2))).filter(s => s.length > 20);
  const crossPool = allLessons
    .filter(l => l.id !== lesson.id && l.subject === lesson.subject)
    .map(l => shorten(l.summary || '', 1));

  let defQs = 0;
  for (const b of blocks) {
    if (defQs >= 4) break;
    if (!b.heading || !/\?$/.test(b.heading)) continue;
    const answer = shorten(firstSentences(b.body || b.bullets.join(' '), 2));
    if (!answer || answer.length < 20) continue;
    const distractors = pickDistractors(answer, [...answerPool, ...crossPool], 3);
    if (distractors.length < 3) continue;
    questions.push({
      q: clean(b.heading),
      type: 'mcq',
      options: [answer, ...distractors],
      answer: 0,
      explanation: `From the lesson "${lesson.title}": ${answer}`,
    });
    defQs++;
  }

  // ── 2. Example MCQ: which of these is an example from this lesson ──
  if ((lesson.examples || []).length > 0) {
    const correct = clean(lesson.examples[0]);
    const others = rotate(allLessons
      .filter(l => l.id !== lesson.id)
      .flatMap(l => l.examples || []), seed(lesson.id)).slice(0, 12);
    const distractors = pickDistractors(correct, others, 3);
    if (distractors.length >= 3) {
      questions.push({
        q: `Which of these is a real-world example of ${lesson.title}?`,
        type: 'mcq',
        options: [correct, ...distractors],
        answer: 0,
        explanation: `${correct} — an example of ${lesson.title}.`,
      });
    }
  }

  // ── 4. Fill-in-the-blank from key concepts appearing in the theory ──
  const theoryText = clean(lesson.theory || '');
  const fillUsed = new Set();
  for (const concept of (lesson.keyConcepts || [])) {
    if (questions.filter(q => q.type === 'fill').length >= 4) break;
    const term = clean(concept);
    if (!term || term.length < 4 || term.length > 24 || fillUsed.has(normKey(term))) continue;
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    const sent = theoryText.split(/(?<=[.!?])\s+/).find(s => re.test(s) && s.length > 25 && s.length < 200);
    if (!sent) continue;
    fillUsed.add(normKey(term));
    questions.push({
      q: `Complete: ${shorten(sent).replace(re, '_____')}`,
      type: 'fill',
      answer: term,
      explanation: `The lesson "${lesson.title}" covers: ${term}.`,
    });
  }

  // ── 5. True/False from "X → Y" mapping bullets ──
  const pairBullets = [];
  blocks.forEach(b => b.bullets.forEach(bl => {
    const m = bl.match(/^(.{2,40}?)\s*→\s*(.{2,60})$/);
    if (m) pairBullets.push([clean(m[1]), clean(m[2])]);
  }));
  // One true mapping and (below) one swapped false mapping. Emitting
  // every mapping as true made the answer predictable without reading.
  pairBullets.slice(0, 1).forEach(([l, r]) => {
    questions.push({
      q: `True or false: in "${lesson.title}", ${l} → ${r}.`,
      type: 'tf',
      answer: true,
      explanation: `Correct — the lesson maps ${l} to ${r}.`,
    });
  });
  if (pairBullets.length >= 2) {
    const [[l1, r1], [l2, r2]] = pairBullets;
    questions.push({
      q: `True or false: in "${lesson.title}", ${l1} → ${r2}.`,
      type: 'tf',
      answer: false,
      explanation: `Not quite — ${l1} → ${r1}, and ${l2} → ${r2}.`,
    });
  }

  // ── 6. True/False from explicit "is NOT" facts ──
  const notSent = theoryText.split(/(?<=[.!?])\s+/).find(s =>
    /\bis not\b|\bare not a part of\b|\bis NOT\b/i.test(s) && s.length > 30 && s.length < 150);
  if (notSent) {
    const positive = shorten(notSent.replace(/\bare not\b/i, 'are').replace(/\bis not\b/i, 'is').replace(/\bNOT\b/g, ''));
    if (positive.length > 25) {
      questions.push({
        q: `True or false: ${positive}`,
        type: 'tf',
        answer: false,
        explanation: `This is stated the opposite way in the lesson: ${shorten(notSent)}`,
      });
    }
  }

  // (No meta questions about the lesson's own packaging — key-concept
  // lists or learning objectives — only questions about its content.)


  // ── 7b. Definition MCQs: what a key term means, from the lesson text ──
  // Options are sentences from this same lesson about other terms, so only
  // the sentence that actually defines the term is correct.
  {
    const sentences = theoryText.split(/(?<=[.!?])\s+|•/).map(x => clean(x).replace(/^[-–]\s*/, ''))
      .filter(x => x.length > 25 && x.length < 170);
    let defs = 0;
    for (const concept of (lesson.keyConcepts || [])) {
      if (defs >= 3) break;
      const term = clean(concept);
      if (!term || term.length < 3 || term.length > 40) continue;
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
      const answer = sentences.find(x => re.test(x));
      if (!answer) continue;
      // Options often start "Term: definition" — and distractors are
      // chosen for NOT mentioning the term, so the label alone gave the
      // answer away. Strip leading labels from every option.
      const unlabel = (x) => shorten(x.replace(/^[^:]{2,60}:\s*/, ''));
      const correct = unlabel(answer);
      if (correct.length < 15) continue;
      const distractors = pickDistractors(correct, sentences.filter(x => !re.test(x)).map(unlabel), 3);
      if (distractors.length < 3) continue;
      questions.push({
        q: `Which statement describes "${term}"?`,
        type: 'mcq',
        options: [correct, ...distractors],
        answer: 0,
        explanation: shorten(answer),
      });
      defs++;
    }
  }

  // ── 7. Summary statements ──
  if (lesson.summary) {
    clean(lesson.summary).split(/(?<=[.!?])\s+/).filter(x => x.length > 25).slice(0, 2).forEach(sent => {
      const distractors = pickDistractors(sent, rotate([...crossPool, ...answerPool], seed(sent)), 3);
      if (distractors.length < 3) return;
      questions.push({ q: `Which statement about ${lesson.title} is correct?`, type: 'mcq',
        options: [shorten(sent), ...distractors], answer: 0, explanation: shorten(sent) });
    });
  }

  // Shuffle each MCQ's options (deterministically per question) so the correct
  // answer isn't always option A — matters for the printed PDF answer key.
  questions.forEach((q, i) => {
    if (q.type !== 'mcq' || !Array.isArray(q.options)) return;
    const order = rotate(q.options.map((_, k) => k), seed(lesson.id + i) ).sort((x, y) => ((seed(lesson.id + i + ':' + x) % 97) - (seed(lesson.id + i + ':' + y) % 97)));
    const correctText = q.options[q.answer];
    q.options = order.map(k => q.options[k]);
    q.answer = q.options.indexOf(correctText);
  });

  // Deduplicate by question text, then take the first 10 (definitions and
  // content questions first — they are the highest quality).
  const seen = new Set();
  return questions.filter(q => {
    const k = normKey(q.q);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 12);
}