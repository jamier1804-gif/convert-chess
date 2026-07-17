# Explanation Pipeline — Failure Notebook

Tracks observed reasoning failures during real-position testing.
Each entry captures the observed issue, likely cause, and a snapshot.

Tune against **repeated failure classes**, not isolated weird positions.

---

## Failure Classes

| Class | Description | Predicted frequency |
|-------|-------------|---------------------|
| `tactical_overlinking` | Graph overconnected in open/forcing positions | High |
| `structural_abstraction` | Events correct, semantic compression too shallow | Medium |
| `counterfactual_collapse` | Symmetrical lines produce generic comparison | Medium |
| `salience_misrank` | Factually correct, humanly wrong emphasis | High |
| `wrong_root_cause` | Downstream symptom chosen as primary cause | Medium |
| `cluster_label_weak` | Cluster label is technically true but semantically hollow | Medium |
| `missing_motif` | Expected tactical pattern not detected at all | Unknown |

---

## Entries

<!-- Template:

## Position N — [Short description]

**Date:** YYYY-MM-DD
**Class:** `failure_class`
**Blunder:** [SAN] ([UCI])  vs  best [SAN]  | Eval: +X → -Y

### Observed issue
-

### Likely cause
-

### Candidate fix
-

### Snapshot
```json
{ ... }
```

---
-->

<!-- Add entries below this line -->
