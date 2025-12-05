# Edge Cases & Special Handling

This document addresses writing systems that don't fit neatly into the primary classification or require special consideration.

---

## 1. Vietnamese: Syllable-Spaced Latin Script

### The Problem

Vietnamese uses Latin script with spaces, but spaces appear between **syllables**, not semantic words.

```
Vietnamese: "Việt Nam" = one word (country name), two syllables
English equivalent: "Viet-nam" written as "Viet nam"
```

### Classification

| Attribute | Value | Rationale |
|-----------|-------|-----------|
| `spacing_type` | SPACE_DELIMITED | Spaces exist at predictable positions |
| `segmentation_unit` | SYLLABLE | Spaces delimit syllables, not words |
| `segmentation_predictability` | DETERMINISTIC | Orthographic segmentation is clear |

### Computational Implications

- **Basic tokenization**: Split on spaces → syllables, not words
- **Word-level processing**: Requires compound detection / dictionary lookup
- **Search/frequency**: Over-counts unless syllables are rejoined
- **Example**: "học sinh" (student) = 2 tokens but 1 word

### Recommendation

```json
{
  "spacing_type": "SPACE_DELIMITED",
  "notes": "Syllable-based orthography; spaces mark syllables not words",
  "computational": {
    "tokenization_difficulty": 2,
    "recommended_approach": "WHITESPACE_SPLIT",
    "ambiguity_notes": "Compound words require dictionary for semantic grouping"
  }
}
```

---

## 2. Korean: Optional Spacing

### The Problem

Modern Korean uses spaces, but:
- Historical texts (pre-1900s) had no spaces
- Informal digital communication often omits spaces
- Official style guides mandate spacing, but rules are complex

### Classification

| Context | Classification |
|---------|----------------|
| Modern standard | SPACE_DELIMITED |
| Historical texts | SCRIPTIO_CONTINUA |
| Informal/texting | HYBRID (user-dependent) |

### The Eojeol Complication

Korean spacing creates "eojeol" (어절) — spacing units that may contain:
- Content word + particles
- Verb stem + endings

```
가다 (ga-da) = "to go"
가고 싶다 (ga-go sip-da) = "want to go" (2 spacing units)
```

### Recommendation

Classify modern Korean as **SPACE_DELIMITED** with notes:

```json
{
  "spacing_type": "SPACE_DELIMITED",
  "notes": "Modern standard uses spaces; historical/informal may omit. Spacing units (eojeol) contain morphological compounds.",
  "computational": {
    "tokenization_difficulty": 2,
    "recommended_approach": "WHITESPACE_SPLIT",
    "common_tokenizers": ["KoNLPy", "Mecab-ko", "Okt"],
    "ambiguity_notes": "Morphological analysis needed for particle separation"
  }
}
```

---

## 3. Hindi/Devanagari: Inconsistent Compound Spacing

### The Problem

Hindi uses spaces, but compound word spacing is inconsistent:

```
समाचार पत्र = "news paper" (two words)
समाचारपत्र = "newspaper" (one word)
Both are acceptable!
```

### Classification

**SPACE_DELIMITED** — spaces are the norm, compounds are edge cases.

### Recommendation

```json
{
  "spacing_type": "SPACE_DELIMITED",
  "notes": "Standard space-delimited. Compound spacing varies by publication/author.",
  "computational": {
    "ambiguity_notes": "Compound boundaries inconsistent; normalization may help"
  }
}
```

---

## 4. Arabic/Hebrew: Clitic Attachment

### The Problem

Space-delimited at the orthographic level, but clitics attach:

**Arabic:**
```
وكتابها = و + كتاب + ها = "and her book"
```

**Hebrew:**
```
והספר = ו + ה + ספר = "and the book"
```

### Classification

**SPACE_DELIMITED** for orthographic tokenization, but morphological tokenization requires additional processing.

### Two Tokenization Levels

| Level | Arabic Example | Tokens |
|-------|---------------|--------|
| Orthographic | وكتابها | 1 |
| Morphological | وكتابها | 3 (و + كتاب + ها) |

### Recommendation

```json
{
  "spacing_type": "SPACE_DELIMITED",
  "notes": "Orthographically space-delimited. Proclitics/enclitics attach without spaces.",
  "computational": {
    "tokenization_difficulty": 2,
    "ambiguity_notes": "Orthographic vs morphological tokenization distinction important"
  }
}
```

---

## 5. German: Extreme Compounds

### The Problem

German compounds are single orthographic words with no internal spaces:

```
Donaudampfschifffahrtsgesellschaftskapitän
= Donau + dampf + schiff + fahrts + gesellschafts + kapitän
= "Danube steamship company captain"
```

### Classification

**SPACE_DELIMITED** — the compounds are single words.

### Computational Note

- Whitespace tokenization is correct
- Compound splitting is a separate NLP task (not tokenization)
- Search may need compound-aware indexing

---

## 6. Traditional Mongolian Script

### The Problem

Traditional Mongolian (vertical script) has complex spacing:
- Written vertically
- Spacing conventions differ from Cyrillic Mongolian
- Word boundaries marked inconsistently

### Classification

**HYBRID_SEGMENTED** — boundaries partially marked, requires rules.

Modern Cyrillic Mongolian: **SPACE_DELIMITED**

### Recommendation

```json
{
  "language_code": "mn",
  "script_code": "Mong",
  "spacing_type": "HYBRID_SEGMENTED",
  "notes": "Traditional vertical script. Word boundaries less explicit than Cyrillic form.",
  "computational": {
    "tokenization_difficulty": 3,
    "recommended_approach": "HYBRID_RULES_MODEL"
  }
}
```

---

## 7. Burmese/Myanmar: Phrase-Spaced with Complexities

### The Problem

Similar to Thai but with additional complications:
- Spaces at phrase boundaries
- Some texts use spaces more liberally (influence of English)
- Zero-width space used as optional hint

### Classification

**PHRASE_SPACED**

### Special Characters

| Character | Name | Function |
|-----------|------|----------|
| U+200B | ZERO WIDTH SPACE | Optional word hint |
| U+104A | MYANMAR SIGN LITTLE SECTION | Clause pause |
| U+104B | MYANMAR SIGN SECTION | Sentence end |

---

## 8. Tamil/Brahmic: Complex Clusters

### The Problem

Tamil and other Brahmic scripts use:
- Spaces between words ✓
- Complex consonant clusters that affect rendering
- Vowel signs that precede consonants visually

### Classification

**SPACE_DELIMITED** — spacing is standard.

### Line Breaking Note

Line breaks must respect aksara (syllable) boundaries and not split:
- Consonant + vowel sign
- Consonant + virama + consonant sequences

---

## 9. Javanese/Balinese: Scriptio Continua Tendencies

### The Problem

Traditional Javanese and Balinese scripts historically had no word spacing (scriptio continua), but modern usage varies.

### Classification

| Form | Classification |
|------|----------------|
| Traditional texts | SCRIPTIO_CONTINUA |
| Modern romanized | SPACE_DELIMITED |
| Modern script (influenced) | Often SPACE_DELIMITED now |

---

## 10. Mixed-Script Documents

### The Problem

Documents mixing scripts (English + Japanese, Chinese + English):

```
今日のmeetingは3時からです。
(Today's meeting is from 3 o'clock.)
```

### Handling Rules

1. **Dominant script** determines primary classification
2. **Embedded Latin** typically surrounded by spaces in CJK
3. **Numbers** follow similar rules to Latin
4. **Tokenizers** should handle script transitions

### Recommendation

Document the mixing behavior in the `notes` field:

```json
{
  "notes": "Mixed Chinese-English text inserts spaces around Latin sequences"
}
```

---

## Summary: Edge Case Resolution Principles

1. **Modern standard wins** over historical forms
2. **Orthographic behavior** over linguistic analysis
3. **Pragmatic classification** — choose the type that best serves tokenization needs
4. **Document exceptions** in the `notes` field
5. **Use `computational.ambiguity_notes`** for NLP-specific warnings
6. **Distinguish tokenization levels** (orthographic vs morphological) when relevant

---

## Edge Case Quick Reference

| Case | Resolution | Type |
|------|------------|------|
| Vietnamese | Space-delimited (syllables) | SPACE_DELIMITED |
| Korean modern | Space-delimited | SPACE_DELIMITED |
| Korean historical | Scriptio continua | SCRIPTIO_CONTINUA |
| Arabic/Hebrew clitics | Space-delimited + morph note | SPACE_DELIMITED |
| German compounds | Space-delimited | SPACE_DELIMITED |
| Mongolian traditional | Hybrid | HYBRID_SEGMENTED |
| Mongolian Cyrillic | Space-delimited | SPACE_DELIMITED |
| Mixed CJK+Latin | Follow dominant script | varies |


