// Prints the INSERTs for case 42 from the same seeded generator the client uses.
import { SUSPECTS, THIEF_ID } from '../src/data/suspects.ts'
const q = (v) => (v === null ? 'null' : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const rows = SUSPECTS.map((s) => `(42, ${s.id}, ${q(s.name)}, ${q(s.hat)}, ${s.slippers}, ${s.glasses}, ${q(s.stall)}, ${q(s.shirt)})`)
console.log(`insert into public.kc_suspects (case_id, id, name, hat, slippers, glasses, stall, shirt) values\n${rows.join(',\n')}\non conflict (case_id, id) do update set name = excluded.name, hat = excluded.hat, slippers = excluded.slippers, glasses = excluded.glasses, stall = excluded.stall, shirt = excluded.shirt;`)
// culprit insert is printed to stderr so it stays out of the committed seed.sql
console.error(`insert into kc_private.culprits (case_id, suspect_id) values (42, ${THIEF_ID});`)
