// Pure browser exercises. Never send drafts over the network or grade their meaning.
const normalize = (s) => s.normalize("NFKC").toLowerCase();
const tokenize = (s) => normalize(s).match(/[\p{L}\p{N}]+/gu) || [];
const stop = new Set(
  tokenize(
    "хэсгийн хэсгийг бодит ашиглах байна байвал хэрэгтэй шаардлага тусад өгүүлбэрээр тайлбарла жишээгээр өөрчлөх өөрчлөгдөх ямар бичих бичээд тэмдэглэ зорилго дараах тухай өгсөн гэсэн жишээ нэгийг шинэ тохиолдолд Монгол хэлээр тохиолдол оронд бэлтгэ шалга эхний сонгосноо ажилтанд",
  ),
);
export function markers(source) {
  const candidates = [...new Set(tokenize(source))];
  const words = candidates.filter(
    (w) => (w.length >= 4 && !stop.has(w)) || /^\d+$/.test(w),
  );
  const pool = words.length >= 3 ? words : candidates;
  const picks = [];
  for (let i = 0; i < 3; i++) {
    const part = pool.slice(
      Math.floor((i * pool.length) / 3),
      Math.floor(((i + 1) * pool.length) / 3),
    );
    const best =
      part.find((w) => /^\d+$/.test(w)) ||
      part.sort((a, b) => b.length - a.length)[0];
    if (best) picks.push(best);
  }
  return picks;
}
export function practiceCase(l, g) {
  if (l.guide?.scenario) return l.guide.scenario;
  const original = l.guide ? g.prompt : l.task;
  const keys = markers(original);
  if (!keys.length)
    return {
      keys: markers(g.prompt),
      question: "Жишээний эхний үйлдлийг ол.",
      right: l.steps[0],
      wrong: l.steps[1],
      why: l.body,
      task: l.task,
    };
  // Restore a missing word using only authorized lesson text, not the quiz key.
  const source = original.normalize("NFKC");
  const hidden = keys.find((k) => k.length >= 4) || keys[0];
  const index =
    [...normalize(source).matchAll(/[\p{L}\p{N}]+/gu)].find(
      (m) => m[0] === hidden,
    )?.index ?? 0;
  const nearby = tokenize(l.body + " " + l.example + " " + l.solution).find(
    (t) => t.length >= 4 && !stop.has(t) && !normalize(source).includes(t),
  );
  const right = source.slice(index, index + hidden.length);
  return {
    keys,
    question: "Жишиг хүсэлтийн орхисон үгийг сэргээгээрэй.",
    gap:
      source.slice(0, index) + " ______ " + source.slice(index + hidden.length),
    right,
    wrong: nearby || "өөрчлөлтгүй",
    why:
      "Жишээний яг энэ хэсэгт «" +
      right +
      "» гэж бичсэн. Өөр үг сонговол зорилго хэрхэн өөрчлөгдөхийг ажиглаарай.",
    task:
      "«" +
      l.title +
      "» сэдвээр нэг нөхцөл өөрчилж хүсэлтээ өөрөө бич. Боломжит хариуг төсөөлж, жишигтэй харьцуулан яаж шалгахаа тайлбарла.",
  };
}

export function inspectDraft(text, scenario) {
  const words = tokenize(text);
  const hits = scenario.keys.map((key) => {
    const terms = tokenize(key);
    const seen =
      terms.length === 1
        ? words.includes(terms[0])
        : terms.length > 1 &&
          words.some(
            (w, i) =>
              w === terms[0] && terms.every((t, j) => words[i + j] === t),
          );
    return { key, seen };
  });
  return {
    hits,
    count: hits.filter((x) => x.seen).length,
    length: words.length,
  };
}
export function pairFor(id, { right, wrong }) {
  const slot =
    Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0) % 2;
  return slot ? [wrong, right] : [right, wrong];
}
