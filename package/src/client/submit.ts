/**
 * Getting a review request accepted, honestly, over a flaky link.
 *
 * `session.prompt` acknowledges **insertion, not completion** (see
 * `@deepseek-ai/dsh-api-session-controller`: "Acceptance acknowledges insertion,
 * not execution or completion"), so a pending call means the reply is missing —
 * usually a half-open connection through a tunnel or reverse proxy swallowing the
 * response after the Host already handled the request. The same document says
 * retries are keyed by request identity and "concurrent retries accept one input",
 * so re-sending the identical request is the safe recovery, not a duplicate send.
 *
 * Order of settlement:
 *  1. a real reply wins;
 *  2. a missing reply retries the same call (bounded);
 *  3. if the Session visibly took the request anyway, report delivery — claiming a
 *     failure there would push the user to send it a second time by hand.
 */

/** One prompt attempt, in the shape the Remote face returns (it never rejects). */
export interface PromptAttempt {
  ok: boolean
  error?: { code?: string; message?: string }
}

export type SubmitOutcome =
  | { kind: 'accepted' }
  /** No reply, but the Session shows the request: treat it as delivered. */
  | { kind: 'landed' }
  | { kind: 'error'; message: string }

/** Marks the branch where the attempt never answered. */
const NO_REPLY = Symbol('no-reply')

/** Marks the branch where the Session took the input before a reply arrived. */
const LANDED = Symbol('landed')

/**
 * Await one attempt under a deadline, while watching for delivery.
 * @param call - the prompt call.
 * @param timeoutMs - how long to wait for the reply.
 * @param landed - delivery observation, re-checked on `pollMs`.
 * @param pollMs - observation interval.
 * @returns the reply, LANDED, or NO_REPLY.
 */
async function attemptWithin(
  call: Promise<PromptAttempt>,
  timeoutMs: number,
  landed: () => boolean,
  pollMs: number,
): Promise<PromptAttempt | typeof NO_REPLY | typeof LANDED> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let poll: ReturnType<typeof setInterval> | undefined
  try {
    return await Promise.race([
      call,
      new Promise<typeof NO_REPLY>(resolve => { timer = setTimeout(() => resolve(NO_REPLY), timeoutMs) }),
      new Promise<typeof LANDED>(resolve => {
        poll = setInterval(() => { if (landed()) { clearInterval(poll); resolve(LANDED) } }, pollMs)
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (poll !== undefined) clearInterval(poll)
  }
}

/** Errors worth reporting at once instead of retrying the same request. */
const FINAL_CODES = new Set(['session/not-found', 'session/closed', 'gateway/cancelled', 'gateway/peer-disposed', 'remote-access/denied'])

/**
 * Send one prompt with bounded retries and live delivery observation.
 * @param options.send - starts one attempt; re-invoked per retry (the Host dedupes
 *                       by request identity, so an identical re-send lands once).
 * @param options.landed - observed continuously (and at each setback): has the
 *                       Session taken the input? A positive observation ends the
 *                       wait immediately — the reply is not needed to know the
 *                       request is in.
 * @param options.timeoutMs - reply deadline per attempt (default 8000).
 * @param options.attempts - how many attempts to make (default 3).
 * @param options.pollMs - how often `landed` is re-checked while waiting (default 250).
 * @param options.backoffMs - pause before each next attempt (default 400, then 1500):
 *                            a failed fetch usually means the socket itself is dead,
 *                            and an immediate retry can hit the same stale one.
 * @returns the settlement: accepted, landed-without-reply, or an error message.
 */
export async function submitWithRecovery(options: {
  send: () => Promise<PromptAttempt>
  landed: () => boolean
  timeoutMs?: number
  attempts?: number
  pollMs?: number
  backoffMs?: number[]
}): Promise<SubmitOutcome> {
  const timeoutMs = options.timeoutMs ?? 8000
  const attempts = Math.max(1, options.attempts ?? 3)
  const pollMs = Math.max(25, options.pollMs ?? 250)
  const backoff = options.backoffMs ?? [400, 1500]
  let lastError = ''
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) {
      const pause = backoff[Math.min(attempt - 2, backoff.length - 1)]
      if (pause > 0) await new Promise(resolve => setTimeout(resolve, pause))
      // The pause itself may be long enough for the Session to show the first
      // attempt's insertion — then this send is already over.
      if (options.landed()) return { kind: 'landed' }
    }
    const reply = await attemptWithin(options.send(), timeoutMs, options.landed, pollMs)
    if (reply === LANDED) return { kind: 'landed' }
    if (reply === NO_REPLY) {
      if (options.landed()) return { kind: 'landed' }
      continue
    }
    if (reply.ok) return { kind: 'accepted' }
    lastError = reply.error?.message ?? 'prompt failed'
    if (reply.error?.code !== undefined && FINAL_CODES.has(reply.error.code)) return { kind: 'error', message: lastError }
    if (options.landed()) return { kind: 'landed' }
  }
  if (options.landed()) return { kind: 'landed' }
  return { kind: 'error', message: lastError }
}
