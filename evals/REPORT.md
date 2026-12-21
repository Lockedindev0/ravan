# Ravan Evaluation Benchmark Report

Generated deterministically by `npm run bench` from `evals/cases.json`.

## Summary

| Metric | Measured Value |
| --- | --- |
| Suite Version | `1.1.0` |
| Total Cases | 15 |
| Modes Covered | 7 (casual, commercial, conversational, educational, news, pro, storytelling) |
| Average Raw Input Readiness | 43.7/100 |
| Average After-Ravan Readiness | 100/100 (+56.3) |
| Deterministic Ready Rate | 15/15 |
| Reference Target Ready Rate | 15/15 |
| Overall Pass Rate | 100% |

## Per-Case Breakdown

| Case ID | Mode | Raw Score | Prepared Score | Target Score | Changes | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `casual-01-reels-ai-hook` | `casual` | 36 | 100 | 100 | 6 | PASS |
| `casual-02-youtube-homographs` | `casual` | 70 | 100 | 100 | 2 | PASS |
| `casual-03-saas-pricing-short` | `casual` | 32 | 100 | 100 | 6 | PASS |
| `pro-01-documentary-date-metrics` | `pro` | 2 | 100 | 100 | 8 | PASS |
| `pro-02-explainer-homographs-ezafe` | `pro` | 92 | 100 | 100 | 1 | PASS |
| `conversational-01-podcast-intro` | `conversational` | 62 | 100 | 100 | 4 | PASS |
| `conversational-02-dialogue-tech-story` | `conversational` | 20 | 100 | 100 | 6 | PASS |
| `storytelling-01-dramatic-scene` | `storytelling` | 82 | 100 | 100 | 2 | PASS |
| `storytelling-02-audiobook-homographs` | `storytelling` | 92 | 100 | 100 | 1 | PASS |
| `educational-01-api-tutorial` | `educational` | 0 | 100 | 100 | 10 | PASS |
| `commercial-01-product-promo` | `commercial` | 50 | 100 | 100 | 5 | PASS |
| `news-01-tech-bulletin` | `news` | 4 | 100 | 100 | 9 | PASS |
| `news-02-agriculture-brief` | `news` | 50 | 100 | 100 | 3 | PASS |
| `educational-02-units-ratios-fractions` | `educational` | 24 | 100 | 100 | 6 | PASS |
| `commercial-02-date-range-phone` | `commercial` | 40 | 100 | 100 | 4 | PASS |
