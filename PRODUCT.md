# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Researchers without a lab:** engineers and researchers who have a frontier ML question but no cluster or team to run it. They want an answer with numbers they can trust, not a chat transcript.
- **Audience of the demo:** hackathon judges and sponsor representatives. Round 1 gives each team 5 minutes (pitch 1:30, live demo 1:30, Q&A 2:00); round 2 puts 8 to 10 finalists on stage for 3 minutes with no questions.

## Product Purpose

The user asks a research question. postharmonic maps what is already known, with a quote and link per source, and proposes a plan of experiments with a price. Once the user approves the plan, an agent runs the experiments on real machines, including GPU post-training runs. The user gets findings with numbers and citations, and a watch on the literature offers follow-up projects when relevant new work appears. The flow and every screen are in `docs/screens.md`; the API contract is in the postharmonic repo.

## Positioning

Research as a product, not a chat. Every literature claim traces to a source the user saw on the map, and every number traces to the job that produced it: its command, inputs, exit code and log.

## Operating Context

- Coding agents write most of the screens, against fixtures served by the API for each project state.
- The work ends in a live demo and a short video, so every screen must read clearly in a screen recording.
- Judges score five criteria at 20 points each: technicality, creativity, usefulness, demo quality, and fit to the sponsor's challenge. CREEM (credits and checkout), Keenable (search, fetch and monitors), Boat (the agent's VM) and Verda (GPU and inference) each have to be visibly central.
- The venue network may be poor, so fonts and components are self-hosted or vendored.

## Capabilities and Constraints

- Screens: ask, map, plan, approve and checkout, run, findings, and the credits meter.
- Every screen has loading, empty and error states.
- At most one signature effect per screen, tied to a moment that matters: sources streaming in, credits settling, a run finishing.
- The repo is public, so every component comes from a licence that allows redistribution. React Bits is not used.
- Prices and credit packs come from the API, never from the web code.

## Brand Commitments

- The default look is quiet and dense: the Quiet skin, Linear-like in density, hierarchy and keyboard use, with nothing copied from Linear.
- Beautiful UI for agent surfaces, Panelo UI for data surfaces, libraries.dev for effects.
- The product may get its own skin, made from `src/skins/quiet.css` as `DESIGN.md` describes.

## Evidence on Hand

- Real data comes only from real runs through the real path. Fixtures stand in during development and are never shown as results.
- No customers, testimonials or benchmarks exist. Placeholder content is labelled as such.

## Product Principles

1. Show state; do not narrate it. Status, price, verdicts and credits are UI elements, not sentences in a log.
2. Every number on screen has a citation chip to the source or job behind it.
3. Product feel and UX outrank technical depth.
4. Few effects, each one excellent.
5. No screen ships without its loading, empty and error states.
