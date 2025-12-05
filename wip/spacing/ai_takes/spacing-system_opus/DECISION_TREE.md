# Spacing System Classification Decision Tree

Use this flowchart to classify any modern writing system.

---

## Visual Decision Tree

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              START                                          │
│                                │                                            │
│                                ▼                                            │
│  ┌─────────────────────────────────────────────────────────────┐           │
│  │  Q1: Does the script use SPACES between lexical words?      │           │
│  └─────────────────────────────────────────────────────────────┘           │
│                    │                        │                               │
│                   YES                       NO                              │
│                    │                        │                               │
│                    ▼                        ▼                               │
│     ┌──────────────────────┐    ┌──────────────────────────────┐           │
│     │  TYPE 1:             │    │  Q2: Does the script use a   │           │
│     │  SPACE_DELIMITED     │    │  NON-SPACE separator char?   │           │
│     │                      │    └──────────────────────────────┘           │
│     │  Examples:           │              │              │                  │
│     │  • English           │             YES             NO                 │
│     │  • Arabic            │              │              │                  │
│     │  • Hindi             │              ▼              ▼                  │
│     │  • Russian           │    ┌─────────────┐  ┌──────────────────┐      │
│     └──────────────────────┘    │ Q3: What    │  │ Q4: Are spaces   │      │
│                                 │ does it     │  │ used at PHRASE   │      │
│                                 │ delimit?    │  │ or clause level? │      │
│                                 └─────────────┘  └──────────────────┘      │
│                                   │       │            │        │          │
│                                WORDS   SYLLABLES      YES       NO         │
│                                   │       │            │        │          │
│                                   ▼       ▼            ▼        ▼          │
│                        ┌──────────────┐ ┌──────────┐ ┌──────┐ ┌─────────┐  │
│                        │ TYPE 2:      │ │ TYPE 6:  │ │TYPE 3│ │ Q5:     │  │
│                        │ SEPARATOR_   │ │ SYLLABLE_│ │PHRASE│ │ Script  │  │
│                        │ DELIMITED    │ │ MARKED   │ │SPACED│ │ mixing  │  │
│                        │              │ │          │ │      │ │ cues?   │  │
│                        │ Ex: Amharic  │ │Ex:Tibetan│ │Ex:   │ └─────────┘  │
│                        └──────────────┘ └──────────┘ │Thai  │   │    │     │
│                                                      │Lao   │  YES   NO    │
│                                                      │Khmer │   │    │     │
│                                                      └──────┘   ▼    ▼     │
│                                              ┌─────────────┐ ┌──────────┐  │
│                                              │ TYPE 5:     │ │ TYPE 4:  │  │
│                                              │ HYBRID_     │ │SCRIPTIO_ │  │
│                                              │ SEGMENTED   │ │CONTINUA  │  │
│                                              │             │ │          │  │
│                                              │ Ex: Japanese│ │Ex:Chinese│  │
│                                              └─────────────┘ └──────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Step-by-Step Classification Algorithm

### Step 1: Check for word-level spaces

**Question:** In standard, non-pedagogical text (newspapers, official documents), are spaces (U+0020) used consistently between lexical words?

- **YES** → **TYPE 1: SPACE_DELIMITED** (done)
- **NO** → Continue to Step 2

### Step 2: Check for non-space separator

**Question:** Does the orthography use a dedicated separator character (not a space) to mark boundaries?

| If you find... | Examples | Continue to... |
|----------------|----------|----------------|
| Word separator | Ethiopic ፡ | Step 3a |
| Syllable separator | Tibetan ་ | Step 3b |
| Neither | Thai, Chinese | Step 4 |

### Step 3a: Separator delimits words

**Classification:** **TYPE 2: SEPARATOR_DELIMITED**

### Step 3b: Separator delimits syllables

**Classification:** **TYPE 6: SYLLABLE_MARKED**

### Step 4: Check for phrase-level spacing

**Question:** Does the script use spaces at phrase or clause boundaries (but not between words)?

- **YES** → **TYPE 3: PHRASE_SPACED** (Thai, Lao, Khmer, Burmese)
- **NO** → Continue to Step 5

### Step 5: Check for script-mixing cues

**Question:** Does the writing system use multiple scripts, where transitions between scripts indicate word boundaries?

- **YES** → **TYPE 5: HYBRID_SEGMENTED** (Japanese, Korean)
- **NO** → **TYPE 4: SCRIPTIO_CONTINUA** (Chinese)

---

## Quick Reference Card

| Type | Key Indicator | Test |
|------|---------------|------|
| SPACE_DELIMITED | `word word word` | Split on `\s+` works |
| SEPARATOR_DELIMITED | `word፡word፡word` | Split on specific char |
| PHRASE_SPACED | `wordwordword wordwordword` | Spaces = breath groups |
| SCRIPTIO_CONTINUA | `wordwordwordword` | No spaces, no cues |
| HYBRID_SEGMENTED | `漢字ひらがなカタカナ` | Script switches = hints |
| SYLLABLE_MARKED | `syl་la་ble་syl་la་ble` | Separator ≠ word boundary |

---

## Classification Examples with Reasoning

### Example 1: German

1. Q1: Spaces between words? → **YES** ("Das Buch ist gut")
2. **Result: SPACE_DELIMITED** ✓

*Note: Long compounds like "Krankenversicherung" are single orthographic words*

### Example 2: Thai

1. Q1: Spaces between words? → **NO** (words run together)
2. Q2: Non-space separator? → **NO**
3. Q4: Phrase-level spacing? → **YES** (spaces after sentences/clauses)
4. **Result: PHRASE_SPACED** ✓

### Example 3: Japanese

1. Q1: Spaces between words? → **NO** (generally)
2. Q2: Non-space separator? → **NO**
3. Q4: Phrase-level spacing? → **NOT REALLY** (not consistent)
4. Q5: Script-mixing cues? → **YES** (kanji/kana transitions)
5. **Result: HYBRID_SEGMENTED** ✓

### Example 4: Tibetan

1. Q1: Spaces between words? → **NO**
2. Q2: Non-space separator? → **YES** (tsheg ་)
3. Q3: What does it delimit? → **SYLLABLES** (not words)
4. **Result: SYLLABLE_MARKED** ✓

### Example 5: Modern Korean

1. Q1: Spaces between words? → **YES** (in modern standard)
2. **Result: SPACE_DELIMITED** ✓

*Note: Historical Korean and informal texting may omit spaces*

### Example 6: Chinese

1. Q1: Spaces between words? → **NO**
2. Q2: Non-space separator? → **NO**
3. Q4: Phrase-level spacing? → **NO**
4. Q5: Script-mixing cues? → **NO** (all characters same script)
5. **Result: SCRIPTIO_CONTINUA** ✓

---

## Handling Ambiguous Cases

If classification is unclear:

1. **Prioritize contemporary standard usage** over historical or informal
2. **Use official/formal text samples** (news, government) as reference
3. **Check Unicode Technical Report #29** for that script's segmentation rules
4. **If mixed**: Use HYBRID_SEGMENTED and document the mixture

| Ambiguous Case | Resolution | Rationale |
|----------------|------------|-----------|
| Korean (spaces optional) | SPACE_DELIMITED | Modern standard uses spaces |
| Vietnamese (syllable spaces) | SPACE_DELIMITED | Orthographic words ≠ semantic words |
| Ethiopic (mixed space/፡) | SEPARATOR_DELIMITED | Traditional form defines type |
| Hindi (inconsistent compounds) | SPACE_DELIMITED | Spaces are standard |


