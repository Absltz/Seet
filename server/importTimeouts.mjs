// The outer deadline covers fallback attempts and the remaining tool steps.
export function importTimeouts(characters) {
  const large = characters >= 300_000;
  return {
    modelMs: large ? 120_000 : 30_000,
    totalMs: large ? 480_000 : 180_000,
  };
}
