# Local research API v1

Start from a trusted checkout with Node 22.24.0 on Linux. Use `npm run platform`, open `http://127.0.0.1:3217/lab/index.html` and paste the contents of `~/.meddelta5/operator.token` into the local password field. Create a workspace, store its developer token privately and dismiss the displayed copy. Reconnect with that workspace token. A role token opens only that role. The operator credential cannot list or read workspaces. Protect tokens like passwords. Use separate private sessions for simulation. For a fresh install, MEDDELTA_HOME can designate a new private directory outside the checkout. `npm start` on port 3000 retains the original in-memory mode without API or persistence.

## Transport and schemas

Same-origin POST to `/api/v1/{operation}`. Headers `Origin: http://127.0.0.1:3217`, `Authorization: Bearer <64 lowercase hexadecimal characters>`, `Content-Type: application/json`. Known fields only. No credentials in URLs. Response is JSON with status 200 or a generic error object. 400 invalid request or authentication failure opening a backup, 401 invalid token format, 403 access, 404 path, 405 method, 409 stale revision or lock, 413 capacity, 415 media, 421 invalid authority, 429 rate. Re-read before resolving concurrency conflicts. Avoid automatic resubmission of mutations. Wire limits 400000 bytes and 6300000 for restore.

The [browser adapter](../../dist/lab/sdk.js) has no build step. The following runs inside a trusted same-origin module with an in-memory developer token.

```js
import {client} from './sdk.js';
const api = client(token);
const {revision} = await api('view');
await api('append', {revision, docs: [
  {id:'a', date:'2030-01', text:'Start Meravo.'},
  {id:'b', date:'2030-02-12', text:'Hold Meravo.'},
  {id:'c', date:'2030-03-04', text:'Restart Meravo.'}
]});
const graph = await api('query', {filter:{medication:'Meravo'}});
```

| Operation | Authorized request object | Response |
|---|---|---|
| create | operator `{}` | `{id,token,revision:1}` |
| restore | operator `{pass,backup}` with MDB1 string | New workspace as above |
| view | workspace grant `{}` | `{role,revision}` and projection below |
| backup | developer `{pass}`, 16–512 characters | `{backup}` authenticated installation backup |
| remove | developer `{revision}` | `{deleted:true}`, cascades grants and audit |
| append | developer `{revision,docs}` | Mutation returning added and retired link IDs and new event IDs |
| query | developer `{filter}` | `{explicit,relationships,matched}` |
| decision | developer `{revision,id,decision}` | Mutation returning link snapshot, decision, timestamp |
| experiment | developer `{revision,split,selection,seed}` | Mutation returning run ID |
| grant | developer `{revision,role}` | Mutation returning a new role and token |
| author | author `{revision,docs}` | Mutation returning authored count |
| lock | left, right, adjudicator, vote below | Mutation returning `{locked:true}` |
| adjudicate | adjudicator after third lock, same vote schema | Mutation returning `{locked:true}` |

A mutation returns `{revision,result}`. Use the exact current integer revision. Source arrays are the plaintext interchange format. Paste an exported array into a new workspace. Documents require `id` matching `^[-a-zA-Z0-9_]{1,80}$` and nonblank `text`, optional `date` null or ISO year/month/day precision, `kind` text (default), ocr, table or columns. No graph imports. Maximum 15,000 UTF-16 units per document and 90,000 total. Author submissions contain 2–8 fictional documents, each up to 2,000 units. Supplied IDs are replaced. No labels allowed. A custodian must still screen text manually for clues.

Developer view returns docs, issues, reviews, runs, audit, changes and aggregate agreement. Filter fields are optional `medication,source,start,end,dependency,status` strings and `contradictions,identity` booleans. Identity true filters for missing catalogue suggestions. Exact written name ignoring case. Date intersection uses course or order bounds. Missing dates are excluded when filtering by date. Dependency is a stable node or link ID. Matched IDs correspond to the source selection. Explicit includes related context, so check matched IDs for strict filter membership. Each event has `id,fields,time,reasons,support,identity` and method metadata. Field spans use UTF-16 half-open offsets into the identified source. Links include `from,to,type,order,support,assumptions,uncertainty,reasons,dependencies,confirmation,id`. Decisions are checked or rejected. Pending is the default. Only derived links can be checked. A check is never a verified clinical conclusion.

Experiment split is development or challenge for chains-1. Select inherited, history, neural, hybrid or all. Integer seed 0–2147483647. Runs persist `id,at,report,profile`. The [scorer](../../research/phase5/evaluate.mjs) defines report fields, [reference output](../../research/phase5/results.json) is reproducible. Profile contains hardware and timing and varies. The comparison table for all methods uses a shared accepted count. A single-method run has no comparator.

## Simulation protocol

Grant author first. Submit independently written fictional cases. The first left, right or adjudicator grant freezes authoring. Assignment order and task UUIDs are generated separately per role. Reissuing rotates the capability and preserves locks. Author sees only the count. Independent judges see `simulated:true` and tasks with opaque id, docs, locked. No model, developer references, keys, scores or other judgments. Each vote covers a single ordered span pair per case. Use separate cases for separate questions.

```json
{"revision":6,"id":"assignment-uuid","spans":[{"doc":"D1","start":0,"end":5},{"doc":"D2","start":0,"end":4}],"relation":"before","identity":"uncertain","confidence":"low","reason":"Different written routes","effort":20}
```

Use two different document IDs. The server slices quotes. Relation is before, after, overlap, contradiction or withhold. Identity is same, different or uncertain. Confidence low, medium or high. Reason 1–500 characters. Effort is self-recorded correction seconds 0–86400. Adjudicator tasks appear after both independent votes. Lock a third judgment before seeing independent answers. Record a separate final adjudication, including unresolved cases. No overwrites. Observed agreement and unweighted Cohen’s κ are computed for identity and relation on doubly locked cases only. Undefined κ is null. Record missingness, disagreements, exclusions, exposure and adjudication separately. No real judgments were collected.

The public benchmark is unsuitable for blind review. Future institutional use requires an independent custodian, separate access environments, approved protocol and consent, randomized authorship separation, approved deletion and withdrawal handling. See the [protocol](../phase4/PROTOCOL.md). No SDK or server distribution authorized.
