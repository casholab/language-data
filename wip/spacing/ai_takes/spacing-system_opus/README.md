# Orthographic Spacing System Classification

A rigorous framework for classifying how modern writing systems handle word segmentation, spacing, and boundary marking.

---

## Why This Exists

ISO 639 (languages) and ISO 15924 (scripts) don't classify spacing systems. This creates ambiguity for:

- **Tokenization** — How to split text into words
- **Search** — What constitutes a word match
- **Frequency analysis** — What units to count
- **Text rendering** — Where line breaks can occur
- **NLP pipelines** — What preprocessing is needed

This framework fills that gap with observable, orthographic criteria.

---

## The Six Spacing Types

| Type | Description | Examples |
|------|-------------|----------|
| **SPACE_DELIMITED** | Spaces required between words | English, Arabic, Hindi |
| **SEPARATOR_DELIMITED** | Non-space character marks boundaries | Amharic (፡) |
| **PHRASE_SPACED** | Spaces at phrase level, not words | Thai, Lao, Khmer |
| **SCRIPTIO_CONTINUA** | No explicit boundaries | Chinese |
| **HYBRID_SEGMENTED** | Mixed cues from script changes | Japanese |
| **SYLLABLE_MARKED** | Syllables marked, words span them | Tibetan (་) |

---

## Repository Structure

```
spacing-system/
├── README.md                    # This file
├── work-order.md                # Original requirements
├── SPECIFICATION.md             # Core taxonomy & attribute schema
├── LANGUAGE_REFERENCE.md        # Language/script classification table
├── DECISION_TREE.md             # How to classify a writing system
├── EDGE_CASES.md                # Special handling & ambiguous cases
├── schema/
│   ├── spacing-attributes.schema.json   # JSON Schema for validation
│   └── spacing-types.ts                 # TypeScript type definitions
└── data/
    └── examples/
        ├── english.json         # Type 1: SPACE_DELIMITED
        ├── arabic.json          # Type 1: SPACE_DELIMITED (with clitics)
        ├── amharic.json         # Type 2: SEPARATOR_DELIMITED
        ├── thai.json            # Type 3: PHRASE_SPACED
        ├── chinese.json         # Type 4: SCRIPTIO_CONTINUA
        ├── japanese.json        # Type 5: HYBRID_SEGMENTED
        └── tibetan.json         # Type 6: SYLLABLE_MARKED
```

---

## Core Attributes

Every writing system is described by:

### Primary Attributes

| Attribute | What It Captures |
|-----------|------------------|
| `boundary_marking` | How boundaries are visually marked |
| `segmentation_unit` | What linguistic unit spacing delimits |
| `segmentation_predictability` | How reliably boundaries can be inferred |
| `space_semantics` | What a space character means |

### Secondary Attributes

| Attribute | What It Captures |
|-----------|------------------|
| `script_mixing_cues` | Do script changes indicate boundaries? |
| `cursive_joining` | Do letters connect within words? |
| `vowel_representation` | Full, partial, diacritic, or inherent? |
| `pedagogical_spacing` | Do learner texts use different spacing? |
| `line_break_rules` | Where can text wrap? |

---

## Quick Start

### Classify a Writing System

1. Open [DECISION_TREE.md](./DECISION_TREE.md)
2. Follow the questions
3. Arrive at a spacing type

### Create a Spacing Definition

1. Copy an example from `data/examples/`
2. Modify attributes based on [SPECIFICATION.md](./SPECIFICATION.md)
3. Validate against `schema/spacing-attributes.schema.json`

### Use in Code

```typescript
import type { SpacingDefinition, SpacingType } from './schema/spacing-types';

const thai: SpacingDefinition = {
  language_code: 'th',
  script_code: 'Thai',
  spacing_type: 'PHRASE_SPACED',
  primary_attributes: {
    boundary_marking: 'PHRASE_SPACE',
    segmentation_unit: 'PHRASE',
    segmentation_predictability: 'STATISTICAL',
    space_semantics: 'PHRASE_DELIMITER',
  },
};
```

---

## Computational Difficulty by Type

| Type | Difficulty | Tokenization Approach |
|------|------------|----------------------|
| SPACE_DELIMITED | ★☆☆☆☆ | `text.split(/\s+/)` |
| SEPARATOR_DELIMITED | ★☆☆☆☆ | `text.split('፡')` |
| SYLLABLE_MARKED | ★★☆☆☆ | Split on tsheg; word segmentation harder |
| HYBRID_SEGMENTED | ★★★☆☆ | Heuristics + ML |
| PHRASE_SPACED | ★★★★☆ | Dictionary + statistical model |
| SCRIPTIO_CONTINUA | ★★★★★ | Trained segmentation model |

---

## Key Design Decisions

1. **Orthographic, not linguistic** — Classification based on visible text behavior
2. **Modern only** — Historical systems (scriptio continua Latin) excluded
3. **Standard text** — Pedagogical modes don't change classification
4. **Script-level** — Same language in different scripts may have different types
5. **Pragmatic** — Types optimized for computational utility

---

## References

- [Unicode TR#29: Text Segmentation](https://unicode.org/reports/tr29/)
- [Unicode UAX#14: Line Breaking](https://unicode.org/reports/tr14/)
- [ISO 15924: Script Codes](https://www.unicode.org/iso15924/)
- Daniels & Bright (1996): *The World's Writing Systems*

---

## License

CC BY 4.0 — Attribution required for derivative works.

