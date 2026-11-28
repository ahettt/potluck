import { useEffect, useRef } from 'react'
import type { WireCall } from '../types'

/** Lane B — every real PayPal REST call, as it happens.
 *
 *  `origin` lets a reader see which calls the AGENT chose and which were mechanical polling, and can count
 *  the POSTs. Six refunds are six ITEMS inside one batch call — and this lane shows
 *  exactly one POST /v1/payments/payouts, which is what the section label says too.
 */
const ORIGIN: Record<string, string> = {
  agent: 'text-term-agent',
  settle: 'text-term-ok',
  ticker: 'text-term-dim',
  human: 'text-term-human',
}

export default function Wire({ calls }: { calls: WireCall[] }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Same reason as the trace column: scrollIntoView would scroll the document too.
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [calls.length])

  const posts = calls.filter((c) => c.method === 'POST').length
  return (
    <div className="overflow-hidden rounded-card bg-term">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
        <h2 className="text-[13px] font-medium text-white">
          PayPal API calls

        </h2>
        <span className="nums font-mono text-[11px] text-term-dim">
          {calls.length} calls, {posts} POST
        </span>
      </div>
      <div
        ref={box}
        className="h-[140px] overflow-y-auto px-3.5 py-2 font-mono text-[11px] leading-[1.6] text-term-text"
      >
        {calls.length === 0 ? (
          <p className="py-4 text-center text-term-dim">No calls yet.</p>
        ) : (
          calls.map((c) => (
            <div key={c.seq} className="flex gap-2 whitespace-nowrap">
              <span className={`w-11 shrink-0 ${c.method === 'POST' ? 'text-white' : 'text-term-dim'}`}>
                {c.method}
              </span>
              <span className="min-w-0 flex-1 truncate">{c.path}</span>
              <span className={`nums w-8 shrink-0 text-right ${c.status < 300 ? 'text-term-ok' : 'text-term-err'}`}>
                {c.status}
              </span>
              <span className="nums w-14 shrink-0 text-right text-term-dim">{c.ms}ms</span>
              <span className={`w-12 shrink-0 text-right ${ORIGIN[c.origin] || 'text-term-dim'}`}>
                {c.origin}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
