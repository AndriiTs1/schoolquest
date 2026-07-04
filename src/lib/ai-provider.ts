import type { LearningPackage, AIExercise } from '@/types'

type AIProvider = 'ollama' | 'claude'

const PROVIDER: AIProvider = (process.env.AI_PROVIDER as AIProvider) || 'ollama'

// ── Prompt ────────────────────────────────────────────────────────────────────

function buildPrompt(text: string, subject: string, grade: number, strict = false): string {
  const strictNote = strict
    ? `\nIMPORTANTE: devi creare ESATTAMENTE 5 quiz, 3 flashcard, 2 typing. Niente di meno.\n`
    : ''

  return `Sei un insegnante di ${grade}a elementare in Canton Ticino, Svizzera.
Analizza il materiale seguente e crea un Learning Package educativo per una bambina di 8 anni.

MATERIA: ${subject}
MATERIALE:
${text}
${strictNote}
Rispondi SOLO con JSON valido, nessun testo extra, nessun markdown:
{
  "title": "titolo breve motivante max 5 parole",
  "topic": "argomento specifico",
  "objective": "cosa imparerà in una frase",
  "exercises": [
    {
      "type": "quiz",
      "question": "domanda chiara e semplice",
      "options": ["opzione A", "opzione B", "opzione C", "opzione D"],
      "answer": "opzione corretta esatta"
    },
    {
      "type": "flashcard",
      "front": "termine o concetto",
      "back": "spiegazione semplice"
    },
    {
      "type": "typing",
      "question": "completa o scrivi",
      "answer": "risposta esatta",
      "hint": "prime lettere o suggerimento"
    }
  ],
  "reward_stars": 10,
  "estimated_minutes": 10
}

Crea esattamente: 5 quiz, 3 flashcard, 2 typing.
Lingua: italiano. Livello: ${grade}a elementare. Semplice, chiaro, motivante.

ATTENZIONE: il JSON deve contenere esattamente 10 elementi nell'array exercises:
elementi 1-5 di tipo quiz,
elementi 6-8 di tipo flashcard,
elementi 9-10 di tipo typing.
Non fermarti prima.`
}

// ── Exercise auto-fill ────────────────────────────────────────────────────────

function fillMissingExercises(exercises: AIExercise[], topic: string): AIExercise[] {
  const result = [...exercises]

  const quizCount  = result.filter(e => e.type === 'quiz').length
  const fcCount    = result.filter(e => e.type === 'flashcard').length
  const typCount   = result.filter(e => e.type === 'typing').length

  // Fill missing quiz (need 5)
  for (let i = quizCount; i < 5; i++) {
    result.push({
      type: 'quiz',
      question: `Quale affermazione riguarda "${topic}"?`,
      options: ['È un concetto importante', 'Non esiste in italiano', 'Si usa solo in matematica', 'Non è studiato in 3a'],
      answer: 'È un concetto importante',
    })
  }

  // Fill missing flashcard (need 3)
  for (let i = fcCount; i < 3; i++) {
    result.push({
      type: 'flashcard',
      front: `Concetto chiave ${i + 1} di "${topic}"`,
      back: `Elemento fondamentale da ricordare sull'argomento ${topic}.`,
    })
  }

  // Fill missing typing (need 2)
  for (let i = typCount; i < 2; i++) {
    const hint = topic.slice(0, Math.min(4, topic.length)) + '...'
    result.push({
      type: 'typing',
      question: `Scrivi la parola chiave di questo argomento:`,
      answer: topic,
      hint,
    })
  }

  return result
}

// ── Parse Ollama raw response ─────────────────────────────────────────────────

function parseOllamaResponse(raw: string, subject: string): Partial<LearningPackage> {
  let str = raw.trim()
  const fence = str.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) str = fence[1].trim()
  const jsonMatch = str.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Ollama returned invalid JSON')
  const parsed = JSON.parse(jsonMatch[0]) as Partial<LearningPackage>
  parsed.subject = parsed.subject ?? subject
  return parsed
}

// ── Ollama ────────────────────────────────────────────────────────────────────

async function callOllama(prompt: string): Promise<string> {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3.2',
      prompt,
      stream: false,
      format: 'json',
      options: { temperature: 0.7, num_predict: 4000 },
    }),
  })
  if (!res.ok) throw new Error(`Ollama error: ${res.status}`)
  const data = await res.json() as { response: string }
  return data.response
}

async function generateWithOllama(text: string, subject: string, grade: number): Promise<LearningPackage> {
  let parsed: Partial<LearningPackage> | null = null

  // Attempt 1 — normal prompt
  const raw1 = await callOllama(buildPrompt(text, subject, grade, false))
  parsed = parseOllamaResponse(raw1, subject)

  // Retry if too few exercises
  if (!parsed.exercises || parsed.exercises.length < 5) {
    const raw2 = await callOllama(buildPrompt(text, subject, grade, true))
    const parsed2 = parseOllamaResponse(raw2, subject)
    // Use retry result if it's better
    if ((parsed2.exercises?.length ?? 0) >= (parsed.exercises?.length ?? 0)) {
      parsed = parsed2
    }
  }

  // Auto-fill any still-missing exercises
  const topic = parsed.topic ?? subject
  const filled = fillMissingExercises(parsed.exercises ?? [], topic)

  return {
    ...parsed,
    exercises: filled,
    id: crypto.randomUUID(),
    subject: parsed.subject ?? subject,
    source: 'ai',
    ai_generated: true,
    status: 'draft',
    created_at: new Date().toISOString(),
  } as LearningPackage
}

// ── Claude ────────────────────────────────────────────────────────────────────

async function generateWithClaude(text: string, subject: string, grade: number): Promise<LearningPackage> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      messages: [{ role: 'user', content: buildPrompt(text, subject, grade) }],
    }),
  })

  const data = await res.json() as { content: Array<{ text: string }> }
  let raw = data.content[0].text.trim()
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) raw = fence[1].trim()
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Claude returned invalid JSON')

  const parsed = JSON.parse(jsonMatch[0]) as Partial<LearningPackage>
  const filled = fillMissingExercises(parsed.exercises ?? [], parsed.topic ?? subject)

  return {
    ...parsed,
    exercises: filled,
    id: crypto.randomUUID(),
    subject: parsed.subject ?? subject,
    source: 'ai',
    ai_generated: true,
    status: 'draft',
    created_at: new Date().toISOString(),
  } as LearningPackage
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function generateLearningPackage(
  text: string,
  subject: string,
  grade = 3,
): Promise<LearningPackage> {
  if (PROVIDER === 'claude') return generateWithClaude(text, subject, grade)
  return generateWithOllama(text, subject, grade)
}
