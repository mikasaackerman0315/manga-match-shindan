# Matching V2 hardening evaluation

Generated: 2026-07-12T19:17:20.900Z

## Calibrated pilot (12)

```json
{
  "label": "calibrated_pilot",
  "productionMeaning": "Pilot-only production-equivalent evaluation when pilot flag is explicitly enabled",
  "profileCount": 12,
  "userCount": 10,
  "combinations": 120,
  "evaluated": 111,
  "nullScores": 9,
  "excluded": 9,
  "confidence": {
    "low": 0,
    "medium": 120,
    "high": 0
  },
  "scores": {
    "minimum": 10,
    "maximum": 91,
    "average": 66.71,
    "median": 75,
    "above80": 33,
    "above90": 4
  }
}
```

## Review-only research (38)

This section is not a production-readiness metric.

```json
{
  "label": "review_only_research",
  "productionMeaning": "Research only; never production eligible",
  "profileCount": 38,
  "userCount": 10,
  "combinations": 380,
  "evaluated": 28,
  "nullScores": 352,
  "excluded": 0,
  "confidence": {
    "low": 341,
    "medium": 39,
    "high": 0
  },
  "scores": {
    "minimum": 10,
    "maximum": 92,
    "average": 64.79,
    "median": 81,
    "above80": 15,
    "above90": 3
  }
}
```

## All 50 reference

This is a development reference only.

```json
{
  "label": "all_fifty_reference",
  "productionMeaning": "Development reference only; not evidence that 50 profiles are production ready",
  "profileCount": 50,
  "userCount": 10,
  "combinations": 500,
  "evaluated": 139,
  "nullScores": 361,
  "excluded": 9,
  "confidence": {
    "low": 341,
    "medium": 159,
    "high": 0
  },
  "scores": {
    "minimum": 10,
    "maximum": 92,
    "average": 66.32,
    "median": 76,
    "above80": 48,
    "above90": 7
  }
}
```
