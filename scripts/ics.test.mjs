// node --experimental-strip-types --test scripts/ics.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { buildIcs } from '../app/src/lib/ics.ts'

for (const [label, title] of [
  ['ASCII boundary', 'a'.repeat(67)],
  ['continuation spaces', 'b'.repeat(216)],
  ['Chinese text', '骑行路线'.repeat(20)],
  ['emoji at a fold', 'x'.repeat(64) + '🚲'.repeat(30)],
]) {
  test(label, () => {
    const ics = buildIcs({ title, start: '2025-06-10T09:00' })
    for (const line of ics.split('\r\n')) {
      assert.ok(Buffer.byteLength(line) <= 75, line)
    }
    const unfolded = Buffer.from(ics).toString().replaceAll('\r\n ', '')
    assert.ok(unfolded.split('\r\n').includes('SUMMARY:' + title))
  })
}
