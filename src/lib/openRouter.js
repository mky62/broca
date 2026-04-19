import { analyzeNote } from './notesEngine';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = process.env.EXPO_PUBLIC_OPENROUTER_MODEL || 'openai/gpt-4o-mini';

const systemPrompt = `You turn messy notes into concise structured notes.

Return only valid JSON with this shape:
{
  "summary": "One or two sentence summary",
  "actionItems": [
    {
      "title": "Short action title",
      "description": "What needs to happen",
      "priority": "high|medium|low",
      "deadline": "deadline if present, otherwise null",
      "owner": "owner if present, otherwise null"
    }
  ]
}

Rules:
- Extract concrete tasks, commitments, follow-ups, and decisions.
- Keep action titles short.
- Preserve deadlines and owners exactly when mentioned.
- Use high priority only for urgent, blocked, or same-day work.
- Use an empty actionItems array if there are no tasks.`;

export async function generateAiNote({ text, mode, apiKey }) {
  const key = apiKey.trim();
  if (!key) {
    return withStats(analyzeNote(text));
  }

  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://broca.local',
      'X-Title': 'Broca AI Notes',
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      temperature: 0.2,
      max_tokens: 900,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Mode: ${mode}\n\nNote:\n${text}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(message);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('The AI response was empty.');
  }

  return normalizeAiResult(JSON.parse(content), text);
}

async function readErrorMessage(response) {
  try {
    const body = await response.json();
    return body?.error?.message || body?.message || `AI request failed with ${response.status}.`;
  } catch {
    return `AI request failed with ${response.status}.`;
  }
}

function normalizeAiResult(result, sourceText) {
  const local = analyzeNote(sourceText);
  const actionItems = Array.isArray(result.actionItems) ? result.actionItems : [];

  return withStats({
    summary: typeof result.summary === 'string' && result.summary.trim()
      ? result.summary.trim()
      : local.summary,
    actionItems: actionItems.map((item, index) => ({
      id: `${Date.now()}-${index}`,
      title: item.title || 'Untitled action',
      description: item.description || item.title || 'No description provided.',
      priority: normalizePriority(item.priority),
      deadline: item.deadline || null,
      owner: item.owner || item.assignee || null,
    })),
  }, sourceText);
}

function withStats(result, sourceText = '') {
  const actionItems = Array.isArray(result.actionItems) ? result.actionItems : [];
  return {
    ...result,
    actionItems,
    stats: {
      words: sourceText.trim() ? sourceText.trim().split(/\s+/).length : result.stats?.words || 0,
      characters: sourceText.length || result.stats?.characters || 0,
      highPriority: actionItems.filter(item => item.priority === 'high').length,
    },
  };
}

function normalizePriority(priority) {
  const value = String(priority || 'medium').toLowerCase();
  return ['high', 'medium', 'low'].includes(value) ? value : 'medium';
}
