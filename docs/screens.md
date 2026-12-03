# Screens

What each screen in the demo path shows. The fields named here come from the API contract in postharmonic's design spec; anything that needs a new field says so.

The map and the findings are the showpieces. Judges watch the map fill in live while the question is being asked, and the demo closes on a finished project's findings. The run screen stays plain cards.

## Rules

- State is UI, not prose. Status, price, verdicts and credits are chips, numbers and charts. A sentence in a log is never the only place one of them appears.
- Every experiment and agent step shows its status as visible text and colour, not only in an `aria-label`.
- Agent activity is grouped by experiment, one row per step, each row expandable. A summary row never hides which commands ran or which step failed.
- Credits are the one currency, with one meter in the header. The page never shows "out of credits" next to a positive balance.
- Citations are numbered chips. Clicking one opens the source in a side panel, so the reader keeps their place.
- Numbers go in tables and charts, and prose captions them.

## Ask

One input with two or three example questions. Submitting creates the project and goes straight to its page, where the map starts.

## Map (showpiece)

- While mapping, show the three search queries as chips, then a skeleton card per pending fetch.
- Source cards land one at a time as each Keenable fetch finishes (the page polls every 2 seconds). A card shows title, domain, the quoted claim, method, key numbers and the link.
- A counter ("5 of 8 sources") shows progress. The cards streaming in are this screen's one signature effect.
- On `failed`, show `failure {stage, service, message}` in place of the pending cards.

## Plan

- One block per hypothesis. Under it, one card per experiment: what it measures, estimated GPU minutes, price.
- Each hypothesis carries citation chips into the map sources it rests on.
- A sticky footer holds the total price, available credits and the Approve button. Mapping and planning were free, and the footer says so.

## Approve and checkout

- If available credits cover the reserve, Approve starts the run and the page moves to the run view.
- On 402, show the shortfall and the smallest pack that covers it, with one button into CREEM checkout.
- The return page shows "waiting for your credits" while it polls `/api/credits`, then approves again without another click.

## Run

- The header shows run status, elapsed time, GPU minutes used against `gpu_budget_seconds` as a bar, and credits reserved.
- One card per entry in `experiments[]`: a status chip, GPU minutes, and each metric's value against its baseline as it arrives. Metrics are single values, so there is no sparkline unless the API adds a history.
- When `stalled` is set, a banner says how long since `last_event_at`.
- The agent log sits in a side column, newest at the bottom, one row per step (Beautiful UI rows).

## Findings (showpiece)

- Each hypothesis gets a large verdict chip (supported, refuted, inconclusive) and one sentence.
- A bar chart per experiment compares each metric with its baseline. Drawing a pass threshold as a line needs a threshold field on the plan's experiments, which the contract does not have yet.
- The report's citation chips open map sources in the side panel.
- Next directions are cards. A watch hit offers "start follow-up", which creates a project in `mapping`.
- The ledger shows the hold, the charge and the release, each with its CREEM reference. Credits settling is this screen's signature effect.

## Header credits meter

Available credits, always visible. Clicking it opens the ledger and the packs.
