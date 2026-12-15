# Automatic tests

They open the app in a hidden Chrome (or Edge), do what a person would do
(create reactions, share notebooks, synchronise, search in Discover…) and
check the result of every step. **Nothing real is touched**: the app talks to
a fake Supabase (`mock-supabase.js`) and uses its own temporary browser.

Run them after every change, before uploading it (commit + push).

## How to run them

In the terminal of VS Code (PowerShell 7), in the folder of the project:

```powershell
pwsh tests/run.ps1                    # all the suites (about 20 minutes)
pwsh tests/run.ps1 -Suite discover    # only the suites with "discover" in the name
pwsh tests/run.ps1 -Screenshots       # also a picture of each step, in tests/output
```

Each step shows ✔ (passed) or ✖ (failed, with what was missing and the
result). At the end: `N passed, M failed`.

## The files

| File | What it is |
| ---- | ---------- |
| `run.ps1` | Runs the suites and checks the results |
| `server.ps1` | Small web server for the app during the tests |
| `mock-supabase.js` | Fake Supabase: imitates the rules of `supabase-sharing.sql` |
| `suites/*.txt` | The suites: one file per topic |
| `output/` | Pictures and temporary files (not uploaded to GitHub) |

## Writing a step

Each suite has two "devices", **A** and **B** (two separate browsers, like
two phones; they share the fake cloud). Steps are separated by `----`:

```text
A
# Ana shares the notebook with Ben
# expect "invitations":1
# expect-not "error":"x"
(async () => {
  openShareDialog(findNotebook('nb-grupo'));
  ...
  return JSON.stringify({ invitations: cloud.invitations.length });
})()
----
B
...
```

- The first line says which device runs the step (`A` or `B`).
- `# text`: what the step does (it is shown in the results).
- `# expect text`: the result must contain this text (as many lines as needed).
- `# expect-not text`: the result must NOT contain it.
- Then the JavaScript, run inside the app: it can use the app's functions and
  variables (`experiments`, `openEditor`, `synchronise`…) and returns a text.
- `# width 390` at the very top of a file: phone-sized screen for that suite.

A window of the page that nobody expected (alert, confirm…) is closed and makes
the step fail. In a step that needs one, replace it first:
`window.confirm = () => true;`

If you change a rule in `supabase-sharing.sql`, change it in
`mock-supabase.js` too: the tests only know the rules of the fake one.
