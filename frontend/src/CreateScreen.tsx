import { useEffect, useState } from 'react'
import { createPool, getCast } from './api'
import type { CastMember } from './types'

/** Three presets. The first two use the same numbers with a different condition, so the
 *  same four payments lead to opposite decisions. */
const PRESETS: { label: string; hint: string; goal: string; policy: string }[] = [
  {
    label: "Dana's leaving gift",
    hint: 'go ahead only at $180',
    goal:
      "We're getting Dana a leaving present. Five of us, $45 each, so $180 in total. " +
      'I need it by Friday morning because the party is Friday lunchtime.',
    policy:
      'Only buy the gift if we actually reach $180 by Friday. If we fall short, give ' +
      "everyone their money back — I'd rather no gift than a half-paid one.",
  },
  {
    label: 'Everyone or no one',
    hint: 'all five must pay',
    goal:
      "We're getting Dana a leaving present. Five of us, $45 each, so $180 in total. " +
      'I need it by Friday morning because the party is Friday lunchtime.',
    // Deliberately a condition the arithmetic cannot satisfy on its own. "At least 4 of
    // 5" was useless as a proof: with four payers at $45 the head-count and the total
    // are met together, so both presets release and the comparison shows nothing.
    // Requiring ALL five makes four payers reach $180 and still fail — same numbers,
    // opposite branch. Verified against the live agent twice.
    policy:
      'This only works if the whole team is in it, so refund everyone unless all five ' +
      'of us actually chip in. Even if the money adds up to $180 with four payers, give ' +
      "it all back — I don't want a gift that one person skipped.",
  },
  {
    label: 'Close enough',
    hint: 'organizer covers up to $20',
    goal:
      'Ski cabin deposit for the trip — $36 each from the five of us, $180 to the owner, ' +
      'needed before the weekend or we lose the booking.',
    policy:
      "Release it if we're within $20 of the total — I'll cover the rest myself. Below " +
      'that, refund everyone and I will find another cabin.',
  },
]

export default function CreateScreen({ onStart }: { onStart: (poolId: string) => void }) {
  const [cast, setCast] = useState<CastMember[]>([])
  const [goal, setGoal] = useState(PRESETS[0].goal)
  const [policy, setPolicy] = useState(PRESETS[0].policy)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    getCast()
      .then(setCast)
      .catch((e) => setErr((e as Error).message))
  }, [])

  const start = async () => {
    setBusy(true)
    setErr(null)
    try {
      onStart(await createPool({ goal_text: goal.trim(), policy_text: policy.trim() }))
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  const field =
    'mt-2 w-full resize-y rounded-ctl border border-border bg-surface-2 px-3.5 py-3 text-[15px] leading-relaxed text-text-hi outline-none transition focus:border-text-dim focus:bg-surface-1'

  return (
    <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-10 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <header className="lg:pt-2">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="text-[15px] font-semibold tracking-tight text-text-hi">Potluck</span>
        </div>
        <h1 className="mt-8 text-[34px] leading-[1.1] font-medium tracking-[-0.02em] text-text-hi sm:text-[44px]">
          A group money pool that an AI agent runs for you.
        </h1>
        <p className="mt-4 max-w-md text-[16px] leading-relaxed text-text-dim">
          Describe what you're collecting for and when it should go ahead. The agent handles
          the invoices, the reminders and the final call.
        </p>

        <ol className="mt-8 max-w-md divide-y divide-border border-y border-border">
          {[
            ['Invoices', 'It splits the amount and sends a PayPal invoice to each person.'],
            ['Reminders', "It writes to whoever hasn't paid, in its own words."],
            ['Decision', 'At the deadline it pays the recipient or refunds everyone.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4 py-3.5">
              <span className="nums w-5 shrink-0 font-mono text-[12px] leading-6 text-text-faint">
                0{i + 1}
              </span>
              <span className="text-[14px] leading-6">
                <span className="font-medium text-text-hi">{t}. </span>
                <span className="text-text-dim">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </header>

      <section className="rounded-hero border border-border bg-surface-1 p-5 sm:p-7">
        <div className="text-[13px] font-medium text-text-hi">Start from an example</div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const on = goal === p.goal && policy === p.policy
            return (
              <button
                key={p.label}
                onClick={() => {
                  setGoal(p.goal)
                  setPolicy(p.policy)
                }}
                aria-pressed={on}
                className={`rounded-ctl border px-3 py-2 text-left transition ${
                  on
                    ? 'border-text-hi bg-text-hi text-white'
                    : 'border-border bg-surface-1 hover:border-border-strong'
                }`}
              >
                <span className={`block text-[13px] font-medium ${on ? 'text-white' : 'text-text-hi'}`}>
                  {p.label}
                </span>
                <span className={`block text-[12px] ${on ? 'text-white/70' : 'text-text-faint'}`}>
                  {p.hint}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-7 space-y-5">
          <label className="block">
            <span className="text-[13px] font-medium text-text-hi">What are you collecting for?</span>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={4}
              maxLength={600}
              className={field}
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-medium text-text-hi">
              When should it go ahead, and what if it doesn't?
            </span>
            <textarea
              value={policy}
              onChange={(e) => setPolicy(e.target.value)}
              rows={4}
              maxLength={400}
              className={field}
            />
            <span className="mt-1.5 block text-[12px] leading-relaxed text-text-faint">
              Write it the way you'd tell a friend: a head count, an amount you'd cover
              yourself, an exception for one person. The agent decides based on these words.
            </span>
          </label>
        </div>

        {cast.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-medium text-text-hi">Who's in</span>
              <span className="text-[12px] text-text-faint">PayPal sandbox accounts</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {cast.map((c) => (
                <span
                  key={c.cid}
                  className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[13px] text-text"
                  title={c.email_masked}
                >
                  {c.name}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-text-faint">
              The agent can only invoice people on this list.
            </p>
          </div>
        )}

        {err && (
          <p className="mt-5 rounded-ctl border border-danger/30 bg-danger-dim px-3 py-2 text-[13px] text-danger">
            {err}
          </p>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <button
            onClick={start}
            disabled={busy || goal.trim().length < 10 || policy.trim().length < 5}
            className="shrink-0 rounded-full bg-text-hi px-7 py-3 text-[15px] font-medium whitespace-nowrap text-white transition hover:bg-black disabled:opacity-40"
          >
            {busy ? 'Starting…' : 'Start the pool'}
          </button>
          <p className="text-[12px] leading-relaxed text-text-faint">
            PayPal sandbox, no real money. A demo pool's three days take about 90 seconds.
          </p>
        </div>
      </section>
    </div>
  )
}
