import { setTimeout as sleep } from 'node:timers/promises';

const AGENT = 'donor-service/1.0';

// Official servers kabhi-kabhi 429 / 5xx dete hain: ruk kar dobara koshish
export async function request(url, { tries = 6, timeout = 120_000, ...options } = {}) {
  for (let i = 1; ; i++) {
    let problem;
    try {
      const res = await fetch(url, {
        ...options,
        headers: { 'User-Agent': AGENT, ...options.headers },
        signal: AbortSignal.timeout(timeout),
      });
      if (res.ok) return res;
      problem = new Error(`HTTP ${res.status} ${url}: ${(await res.text()).slice(0, 200)}`);
      problem.status = res.status;
      if (res.status < 500 && res.status !== 429 && res.status !== 408) throw Object.assign(problem, { final: true });
    } catch (e) {
      if (e.final) throw e;
      problem = e;
    }
    if (i >= tries) throw problem;    
    await sleep(Math.min(60_000, 1000 * 2 ** i));
  }
}

export async function json(url, body, options = {}) {
  const res = await request(url, {
    ...options,
    ...(body && {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...options.headers },
    }),
  });
  return res.json();
}

export async function bytes(url, from, to) {
  const res = await request(url, { headers: { Range: `bytes=${from}-${to}` } });
  if (res.status !== 206) throw new Error(`Range request not supported: ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

// Ek saath sirf "limit" kaam
export async function pool(items, limit, work) {
  const queue = items[Symbol.iterator]();
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (const item of queue) await work(item);
    }),
  );
}
