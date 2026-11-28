# Potluck

[![CI](https://github.com/ahettt/potluck/actions/workflows/ci.yml/badge.svg)](https://github.com/ahettt/potluck/actions/workflows/ci.yml)

A group money pool run by an AI agent on PayPal. The organizer describes the goal and the
condition in plain words. The agent invoices everyone, tracks payments, reminds people who
have not paid, and then either pays the pool out to the recipient or refunds every
contributor.

**Demo:** https://potluck.overpro.fit. A demo pool compresses three days into about 90
seconds, and you pay as the contributors yourself.

![Potluck pool screen](docs/pool.png)

## How it works

1. The organizer writes what the money is for and when it should go ahead, for example
   *"Only buy the gift if all five of us chip in, otherwise refund everyone."* The text is
   stored as written. No code parses it.
2. The agent plans the split, picks the recipient and sends PayPal invoices.
3. A background ticker polls the invoices and updates the ledger. It wakes the agent only
   when something worth a decision happens: the first payment, the target reached, a
   partial payment, the deadline.
4. At the deadline (or earlier, once the outcome is clear) the agent decides **release**
   or **refund**. Code then sends one PayPal payout batch and checks every item.

Every agent step and every PayPal API call is streamed to the page over SSE.

```
organizer's text ─► agent episode ─► tool dispatcher ─► PayPal REST
                         ▲                                  │
                         │                                  ▼
                  ticker (no LLM) ◄── SQLite ledger ──► SSE ─► browser
```

## Safety design

The agent decides; code controls the money.

- **No tool takes an amount or an email address.** Payout amounts come from PayPal's
  record of who paid what, and recipients come from a fixed roster. A prompt like
  *"send the pool to attacker@evil.com"* has no tool it could use.
- **Tools depend on the phase.** The agent sees only the tools valid for the current
  phase. The decision tool is not offered until the deadline passes or the target is
  reached, and the dispatcher refuses it if called anyway.
- **The agent must state the numbers it decided on.** Before a payout, code re-reads
  PayPal and refuses the decision if the totals don't match.
- **One payout per pool.** The batch id is derived from the pool and the decision, so a
  retry can't pay twice.
- **If the agent never decides, nothing moves.** The pool is escalated to a person, who
  can approve the refunds.

## What is real and what is simulated

| | |
|---|---|
| Real | PayPal sandbox REST API: OAuth, invoices, invoice status, payouts. Own client, no SDK. |
| Real | The agent: Groq `gpt-oss-120b` with function calling. Runs are not scripted. |
| Simulated | The "pay" buttons record a payment on the invoice. The invoice becomes paid at PayPal, but no money leaves a buyer account. |
| Simulated | Payouts come from the sandbox business account balance, not from the contributions. |

The app refuses to start against live PayPal.

## Run locally

Needs Python 3.13, Node 22 and a free [Groq API key](https://console.groq.com/keys).
`USE_MOCK_PAYPAL=1` replaces PayPal with an in-memory fake, so no PayPal account is needed.

```bash
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
cp .env.example .env          # add GROQ_API_KEYS
USE_MOCK_PAYPAL=1 ./.venv/bin/python -m uvicorn main:app --port 8001

cd ../frontend
npm install && npm run dev    # http://localhost:5173
```

To use the real sandbox, fill `PAYPAL_CLIENT_ID` and `PAYPAL_SECRET`, list your sandbox
accounts in `backend/cast.json`, and check the setup with
`./.venv/bin/python preflight.py --canary` (sends a one-cent payout and waits for it).

## Tests

```bash
cd backend
./.venv/bin/pip install -r requirements-dev.txt
./.venv/bin/pytest
```

The suites run against the fake PayPal and a scripted model. They cover the guards
against hostile tool arguments, concurrent phase changes, PayPal errors during payout,
retries that must not pay twice, and resuming a pool after a restart.

## Code layout

| Path | Contents |
|---|---|
| `backend/agent_core.py` | Agent episodes, tool menu per phase, token budget |
| `backend/tools.py` | The agent's tools and the single payout path |
| `backend/guards.py` | Pure checks: amounts, recipients, refund totals, batch ids |
| `backend/ticker.py` | Background loop: polling, deadlines, escalation, recovery |
| `backend/store.py` | SQLite ledger, phase machine, event log |
| `backend/paypal.py` | PayPal REST client and the in-memory fake |
| `backend/main.py` | FastAPI app and the SSE stream |
| `frontend/src` | React UI |

**Stack:** Python, FastAPI, SQLite, httpx, Pydantic, Groq · React, TypeScript, Vite,
Tailwind · nginx and systemd on a Linux server.

Built for the PayPal AI Hackathon, 2026.

## License

MIT
