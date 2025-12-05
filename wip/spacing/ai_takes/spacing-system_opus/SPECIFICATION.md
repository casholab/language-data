# Orthographic Spacing System Classification Specification

**Version:** 1.0.0  
**Status:** Draft  
**Scope:** Modern living writing systems

---

## 1. Core Attribute Schema

Every writing system can be described by a set of **spacing attributes** that determine how linguistic units are visually segmented.

### 1.1 Primary Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `boundary_marking` | enum | How word boundaries are explicitly marked |
| `segmentation_unit` | enum | The linguistic unit that spacing primarily delimits |
| `segmentation_predictability` | enum | How reliably boundaries can be inferred from text |
| `space_semantics` | enum | What a space character represents |
| `internal_separators` | boolean | Whether non-space separators exist within words |

### 1.2 Secondary Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `script_mixing_cues` | boolean | Whether script changes provide segmentation hints |
| `cursive_joining` | boolean | Whether letters connect within words |
| `vowel_representation` | enum | How vowels are encoded (affects parsing) |
| `pedagogical_spacing` | boolean | Whether learner texts use alternate spacing |
| `line_break_rules` | enum | How text wraps at line boundaries |

---

## 2. Attribute Enumerations

### 2.1 `boundary_marking`

| Value | Definition | Examples |
|-------|------------|----------|
| `EXPLICIT_SPACE` | Space character required between words | English, Spanish, Russian |
| `EXPLICIT_SEPARATOR` | Non-space character marks boundaries | Ethiopic (፡), historical Tibetan |
| `PHRASE_SPACE` | Spaces mark phrase/clause boundaries, not words | Thai, Lao, Khmer |
| `NO_BOUNDARY` | No explicit boundary marking | Chinese, Japanese, Classical Mongolian |
| `HYBRID` | Mixed explicit and implicit boundaries | Japanese (partial), Korean (optional) |

### 2.2 `segmentation_unit`

| Value | Definition | Examples |
|-------|------------|----------|
| `WORD` | Spaces delimit lexical words | Most alphabetic scripts |
| `PHRASE` | Spaces delimit phrases or breath groups | Thai, Lao, Burmese |
| `CLAUSE` | Spaces delimit clauses or sentences | Some historical systems |
| `SYLLABLE` | Separators delimit syllables | Tibetan (tsheg) |
| `MORPHEME` | Writing reflects morpheme structure | Chinese characters |
| `NONE` | No consistent segmentation unit | Scriptio continua |

### 2.3 `segmentation_predictability`

| Value | Definition | Computational Implication |
|-------|------------|---------------------------|
| `DETERMINISTIC` | Boundaries fully specified by orthography | Trivial tokenization |
| `RULE_BASED` | Boundaries inferrable from spelling rules | Regex/rule-based tokenization |
| `STATISTICAL` | Boundaries require dictionary/ML | Requires trained models |
| `AMBIGUOUS` | Boundaries inherently context-dependent | Requires disambiguation |

### 2.4 `space_semantics`

| Value | Definition |
|-------|------------|
| `WORD_DELIMITER` | Space = word boundary |
| `PHRASE_DELIMITER` | Space = phrase/clause boundary |
| `SYLLABLE_DELIMITER` | Space = syllable boundary |
| `OPTIONAL_AID` | Space = optional reading aid |
| `NOT_USED` | Spaces not part of standard orthography |

### 2.5 `vowel_representation`

| Value | Definition | Examples |
|-------|------------|----------|
| `FULL` | All vowels written | Latin, Cyrillic, Greek |
| `PARTIAL` | Some vowels omitted or optional | Arabic, Hebrew (abjads) |
| `DIACRITIC` | Vowels as diacritics on consonants | Devanagari, Thai (abugidas) |
| `INHERENT` | Consonants carry inherent vowel | Most Brahmic scripts |

### 2.6 `line_break_rules`

| Value | Definition |
|-------|------------|
| `SPACE_ONLY` | Break only at spaces |
| `ANY_CHARACTER` | Break between any characters |
| `SYLLABLE_BOUNDARY` | Break at syllable boundaries |
| `CLUSTER_AWARE` | Break respecting consonant clusters |

---

## 3. Spacing System Types (Taxonomy)

Based on attribute combinations, writing systems fall into **six canonical types**:

### Type 1: `SPACE_DELIMITED`
> Explicit spaces required between words; segmentation is deterministic.

**Attributes:**
```yaml
boundary_marking: EXPLICIT_SPACE
segmentation_unit: WORD
segmentation_predictability: DETERMINISTIC
space_semantics: WORD_DELIMITER
```

**Examples:** English, Spanish, French, German, Russian, Arabic, Hebrew, Hindi, Greek

**Computational Notes:** Tokenization by whitespace splitting. Handle punctuation attachment.

---

### Type 2: `SEPARATOR_DELIMITED`
> Non-space separator character marks boundaries.

**Attributes:**
```yaml
boundary_marking: EXPLICIT_SEPARATOR
segmentation_unit: WORD | SYLLABLE
segmentation_predictability: DETERMINISTIC
space_semantics: NOT_USED | PHRASE_DELIMITER
internal_separators: true
```

**Examples:** Ethiopic/Ge'ez (wordspace ፡ or ። ), Classical Tibetan

**Computational Notes:** Tokenize on separator character. May coexist with spaces.

---

### Type 3: `PHRASE_SPACED`
> Spaces mark phrase or clause boundaries; words run together within phrases.

**Attributes:**
```yaml
boundary_marking: PHRASE_SPACE
segmentation_unit: PHRASE
segmentation_predictability: STATISTICAL
space_semantics: PHRASE_DELIMITER
```

**Examples:** Thai, Lao, Khmer, Burmese/Myanmar

**Computational Notes:** Requires dictionary-based or ML word segmentation. Spaces indicate major breaks only.

---

### Type 4: `SCRIPTIO_CONTINUA`
> No word boundaries marked; text is continuous.

**Attributes:**
```yaml
boundary_marking: NO_BOUNDARY
segmentation_unit: MORPHEME | NONE
segmentation_predictability: STATISTICAL | AMBIGUOUS
space_semantics: NOT_USED
```

**Examples:** Chinese, Classical Japanese, Vietnamese (historical)

**Computational Notes:** Requires sophisticated segmentation models. Ambiguity common.

---

### Type 5: `HYBRID_SEGMENTED`
> Mixed cues from spacing, script changes, and/or optional conventions.

**Attributes:**
```yaml
boundary_marking: HYBRID
segmentation_unit: WORD | MORPHEME
segmentation_predictability: RULE_BASED | STATISTICAL
script_mixing_cues: true
```

**Examples:** Japanese (kanji/kana mixing), Korean (optional spacing), Mongolian (traditional)

**Computational Notes:** Script transitions provide partial cues. May need multiple strategies.

---

### Type 6: `SYLLABLE_MARKED`
> Syllables explicitly marked; words may span multiple marked units.

**Attributes:**
```yaml
boundary_marking: EXPLICIT_SEPARATOR
segmentation_unit: SYLLABLE
segmentation_predictability: RULE_BASED
space_semantics: PHRASE_DELIMITER | NOT_USED
internal_separators: true
```

**Examples:** Tibetan (tsheg ་ marks syllables), some Brahmic scripts

**Computational Notes:** Syllable tokenization trivial; word boundaries require morphological analysis.

---

## 4. Decision Tree for Classification

```
START
  │
  ├─► Does the script use spaces between words?
  │     │
  │     ├─► YES → boundary_marking = EXPLICIT_SPACE
  │     │         └─► TYPE 1: SPACE_DELIMITED
  │     │
  │     └─► NO ─► Does the script use a non-space separator?
  │                 │
  │                 ├─► YES → What does the separator delimit?
  │                 │           │
  │                 │           ├─► Words → TYPE 2: SEPARATOR_DELIMITED
  │                 │           └─► Syllables → TYPE 6: SYLLABLE_MARKED
  │                 │
  │                 └─► NO ─► Are spaces used at phrase/clause level?
  │                             │
  │                             ├─► YES → TYPE 3: PHRASE_SPACED
  │                             │
  │                             └─► NO ─► Are there script-mixing cues?
  │                                         │
  │                                         ├─► YES → TYPE 5: HYBRID_SEGMENTED
  │                                         └─► NO → TYPE 4: SCRIPTIO_CONTINUA
```

---

## 5. Formal Classification Criteria

To assign a writing system to a type:

1. **Observe standard, non-pedagogical texts** (newspapers, official documents)
2. **Identify the role of U+0020 SPACE** in that orthography
3. **Check for non-space separator characters** (e.g., Ethiopic wordspace, Tibetan tsheg)
4. **Determine the smallest visually delimited unit** (word, phrase, syllable, none)
5. **Assess computational segmentation requirements** (whitespace split vs. dictionary vs. ML)
6. **Note any script-mixing conventions** that aid segmentation

---

## 6. Limitations & Assumptions

1. **Diachronic variation excluded** — Historical forms (e.g., scriptio continua Latin) not covered
2. **Regional variants collapsed** — Simplified/Traditional Chinese treated as one system
3. **Romanization ignored** — Classification applies to native script only
4. **Pedagogical modes not primary** — Children's books with extra spacing don't change classification
5. **Digital orthography assumed** — Handwriting conventions may differ
6. **Code-switching excluded** — Mixed-language text follows dominant script rules

---

## 7. References

- Unicode Technical Report #29: Unicode Text Segmentation
- ISO 15924: Codes for the representation of names of scripts
- Unicode Standard Annex #14: Unicode Line Breaking Algorithm
- Daniels & Bright (1996): The World's Writing Systems


