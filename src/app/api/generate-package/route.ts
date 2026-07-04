import { NextRequest, NextResponse } from 'next/server'
import { generateLearningPackage } from '@/lib/ai-provider'

export async function POST(req: NextRequest) {
  try {
    const { text, subject, grade } = await req.json() as {
      text: string; subject?: string; grade?: number
    }

    if (!text || text.trim().length < 10) {
      return NextResponse.json(
        { error: 'Testo troppo corto. Aggiungi più materiale.' },
        { status: 400 },
      )
    }

    const pkg = await generateLearningPackage(text, subject ?? 'italiano', grade ?? 3)
    return NextResponse.json({ ok: true, package: pkg })

  } catch (err) {
    console.error('[generate-package]', err)
    const msg = err instanceof Error ? err.message : 'Errore interno'

    if (msg.includes('Ollama')) {
      return NextResponse.json(
        { error: 'Ollama non è attivo. Avvia il server con: ollama serve' },
        { status: 503 },
      )
    }

    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
