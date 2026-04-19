const ACTION_PATTERNS = [
  /\bneed to\b/i,
  /\bneeds to\b/i,
  /\bshould\b/i,
  /\bmust\b/i,
  /\bwill\b/i,
  /\bfollow up\b/i,
  /\bremind\b/i,
  /\bschedule\b/i,
  /\bbook\b/i,
  /\bsend\b/i,
  /\breview\b/i,
  /\bask\b/i,
  /\bprepare\b/i,
  /\bfinish\b/i,
  /\bcreate\b/i,
  /\bupdate\b/i,
  /\bdecide\b/i,
  /\bemail\b/i,
  /\bcall\b/i,
];

const DEADLINE_PATTERNS = [
  /\b(today|tomorrow|tonight|this week|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\bby\s+([a-z]+day|today|tomorrow|tonight|next week|this week|end of week|eod)\b/i,
  /\b(on|before)\s+([a-z]+day|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2})\b/i,
];

const HIGH_PRIORITY = /\b(urgent|asap|blocked|blocker|critical|today|tonight|eod|must)\b/i;
const MEDIUM_PRIORITY = /\b(tomorrow|this week|friday|monday|deadline|follow up|review|send|update)\b/i;

export function analyzeNote(rawText) {
  const text = rawText.trim();
  const sentences = splitSentences(text);
  const actionItems = sentences
    .filter(sentence => ACTION_PATTERNS.some(pattern => pattern.test(sentence)))
    .map((sentence, index) => buildActionItem(sentence, index))
    .slice(0, 8);

  return {
    summary: buildSummary(sentences, text),
    actionItems,
    stats: {
      words: countWords(text),
      characters: text.length,
      highPriority: actionItems.filter(item => item.priority === 'high').length,
    },
  };
}

function splitSentences(text) {
  return text
    .replace(/\n+/g, '. ')
    .split(/(?<=[.!?])\s+|;\s+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);
}

function buildSummary(sentences, text) {
  if (!text) {
    return 'Add a note to generate a summary.';
  }

  const useful = sentences.filter(sentence => sentence.length > 24);
  const selected = useful.slice(0, 2).join(' ');
  return trimWords(selected || text, 34);
}

function buildActionItem(sentence, index) {
  const cleaned = sentence.replace(/\s+/g, ' ').trim();
  return {
    id: `${Date.now()}-${index}`,
    title: titleFromSentence(cleaned),
    description: cleaned,
    priority: getPriority(cleaned),
    deadline: getDeadline(cleaned),
    owner: getOwner(cleaned),
  };
}

function titleFromSentence(sentence) {
  const withoutLead = sentence
    .replace(/^(also|and|then|next|finally),?\s+/i, '')
    .replace(/\.$/, '');
  return trimWords(withoutLead, 9);
}

function getPriority(sentence) {
  if (HIGH_PRIORITY.test(sentence)) return 'high';
  if (MEDIUM_PRIORITY.test(sentence)) return 'medium';
  return 'low';
}

function getDeadline(sentence) {
  for (const pattern of DEADLINE_PATTERNS) {
    const match = sentence.match(pattern);
    if (match) {
      return match[2] || match[1] || match[0];
    }
  }
  return null;
}

function getOwner(sentence) {
  const explicit = sentence.match(/\b([A-Z][a-z]+)\s+(will|should|can|needs to|must)\b/);
  if (explicit) return explicit[1];
  if (/\bI\s+(need|will|should|must|can)\b/i.test(sentence)) return 'Me';
  return null;
}

export function countWords(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function trimWords(text, limit) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= limit) return text;
  return `${words.slice(0, limit).join(' ')}...`;
}
