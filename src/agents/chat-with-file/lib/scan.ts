// The scan (OCR) flow's reader, chosen by agent.json "scan". Docling's own OCR today; other readers plug in here later.
import { FatalError } from 'workflow'
import { getAgent } from '@/agents/registry'
import type { OcrOptions } from '../../pdf-to-doc/lib/docling'

export function scanOptions(agentId: string): OcrOptions {
    const agent = getAgent(agentId)
    const scan = agent?.type === 'internal' ? agent.scan : undefined
    if (!scan) throw new FatalError('Scanning is not set up for this agent')
    switch (scan.provider) {
        case 'docling':
            return { force: scan.forceOcr, languages: scan.languages, preset: scan.preset }
    }
}