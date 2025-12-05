# Orthographic Spacing & Segmentation Specification

## 1. Overview
This specification defines a rigorous classification framework for orthographic spacing systems in modern writing systems. It isolates the **observable mechanics** of text segmentation—how a script visually indicates where one linguistic unit ends and another begins—independent of linguistic theory.

## 2. Core Attributes
To classify a language/script pair, we define it by the following four orthogonal attributes. These are the "primitive" values that determine the spacing type.

### 2.1. Boundary Marker (`boundary_marker`)
What physical visual cue signals a boundary?
*   **`whitespace`**: Standard U+0020 space or similar whitespace characters.
*   **`symbol`**: A visible non-whitespace mark (e.g., Tibetan *tsheg*).
*   **`script_switch`**: A change in script type signals a boundary (e.g., Kanji to Hiragana transitions).
*   **`none`**: No visual boundary marker exists between basic units.

### 2.2. Segmentation Unit (`segmentation_unit`)
What linguistic unit is enclosed by the `boundary_marker`?
*   **`lexical_word`**: The marker separates individual dictionary words (e.g., English, Arabic).
*   **`syllable`**: The marker separates syllables (e.g., Tibetan).
*   **`phrase_clause`**: The marker separates phrases, clauses, or sentences; words run together (e.g., Thai).
*   **`morpheme_char`**: The visual unit is the character/morpheme itself; no higher grouping is visually marked (e.g., Classical Chinese).

### 2.3. Line Breaking Basis (`breaking_basis`)
Where is it legally permissible to break a line of text?
*   **`boundary`**: Only at the `boundary_marker` (typical for word-spaced scripts).
*   **`syllable`**: At syllable boundaries, even if there is no space (e.g., Thai).
*   **`character`**: After any character (e.g., Chinese, though rules exist for punctuation).
*   **`morphological`**: Requires dictionary lookup to break at word boundaries (rare in pure form, implies hybrid).

### 2.4. Spacing Necessity (`necessity`)
Is the spacing required for legibility or optional?
*   **`mandatory`**: Omission renders text illegible or ambiguous.
*   **`contextual`**: Used for disambiguation or phrasing but not strictly required between every unit.
*   **`pedagogical`**: Used only for learning/children (e.g., *wakichigaki* in Japanese), otherwise omitted.

---

## 3. Taxonomy of Spacing Systems
Based on the attributes above, we classify global writing systems into **5 Types**.

### Type I: Explicit Word-Separated
The dominant global standard. Words are visual islands separated by whitespace.
*   **Attributes**: `marker: whitespace`, `unit: lexical_word`, `breaking: boundary`.
*   **Subtype I-A (Discrete)**: Letters are separate (Latin, Cyrillic, Greek, Hangul).
*   **Subtype I-B (Cursive)**: Letters connect within words (Arabic, Hebrew, Syriac).
*   **Examples**: English, Russian, Arabic, Korean (Hangul uses spaces).

### Type II: Explicit Syllable-Separated
Units are visually separated, but the unit is the *syllable*, not the word. Words are composed of multiple separated units.
*   **Attributes**: `marker: symbol` (usually), `unit: syllable`, `breaking: boundary`.
*   **Examples**: Tibetan (uses *tsheg* dot), Dzongkha.
*   **Challenge**: "Word count" operations require heuristics to group syllables.

### Type III: Phrase-Separated (Scriptio Continua)
No spaces between words. Spaces act as commas or full stops (separating phrases/sentences).
*   **Attributes**: `marker: whitespace`, `unit: phrase_clause`, `breaking: syllable`.
*   **Examples**: Thai, Lao, Khmer, Burmese, Javanese.
*   **Challenge**: Computational segmentation (tokenization) requires dictionary lookups to find word boundaries.

### Type IV: Morphographic / Character-Based
No spaces between words or phrases (except punctuation). The character is the fundamental visual unit.
*   **Attributes**: `marker: none`, `unit: morpheme_char`, `breaking: character`.
*   **Examples**: Chinese (Hanzi).
*   **Challenge**: Ambiguity in segmentation; context dependence is high.

### Type V: Mixed-Script Cued
No spaces, but word boundaries are often visually distinct due to alternating script types (e.g., Logograms for roots, Syllabaries for particles).
*   **Attributes**: `marker: script_switch` (implicit), `unit: lexical_word` (implicit), `breaking: character` (loosely).
*   **Examples**: Japanese (Kanji + Hiragana + Katakana).
*   **Note**: While technically unspaced, the *visual texture* provides segmentation cues absent in Type IV.

---

## 4. Decision Tree (Classification Logic)

1.  **Does the script use a visible marker (space or symbol) frequently?**
    *   **YES** → Go to 2.
    *   **NO** → Go to 3.

2.  **What does the marker separate?**
    *   **Words** → **Type I (Explicit Word-Separated)**
    *   **Syllables** → **Type II (Explicit Syllable-Separated)**
    *   **Phrases / Sentences** → **Type III (Phrase-Separated)**

3.  **Does the script rely on multiple sub-scripts (alphabets/syllabaries) mixed together?**
    *   **YES** → **Type V (Mixed-Script Cued)**
    *   **NO** → **Type IV (Morphographic / Character-Based)**

---

## 5. Edge Cases & Nuances

| Language/Script | Classification Issue | Resolution |
| :--- | :--- | :--- |
| **Vietnamese** | Looks like Type I (spaces), but spaces separate *syllables*, not necessarily words (polysyllabic words exist). | Classified as **Type I (Syllabic Variant)**. Orthographically it behaves like English (space delimited), but linguistically the "word" unit spans spaces. |
| **Mongolian** | Vertical script. Suffixes often have specific spacing rules (connected or separated by narrow gaps). | **Type I**. It uses visual separators for words, despite complex suffix morphology. |
| **Ethiopic (Ge'ez)** | Historically used a word separator (::), modern usage often uses space. | **Type I**. Functionally identical to word-spaced systems. |
| **German** | Excessive compound words (agglutinative). | **Type I**. Orthographically standard, though "words" are extremely long. |
| **Japanese** | Can use spaces (*wakichigaki*) in children's books or UI. | **Type V (Standard)** vs **Type I (Pedagogical)**. Classification depends on context/mode. |

## 6. Technical Implementation Notes

For database design and NLP pipelines, map these types to the following flags:

| Type | `tokenizer_model` | `css_word_break` | `search_segmentation` |
| :--- | :--- | :--- | :--- |
| **Type I** | `whitespace_split` | `normal` | `exact_match` |
| **Type II** | `symbol_split` + `grouping` | `normal` | `syllable_match` |
| **Type III** | `dictionary_based` | `break-word` / `break-all` | `substring_match` |
| **Type IV** | `character_based` / `bigram` | `break-all` | `substring_match` |
| **Type V** | `morphological_analysis` | `break-all` | `morphological` |

## 7. Metadata & Standardization (Optional)
Current standards (BCP 47) do not specify spacing behavior. To encode this in metadata for layout engines or font selection, we recommend a custom extension or a dedicated property object.

### Proposed JSON Structure
```json
{
  "lang": "th",
  "spacing_type": "phrase_separated",
  "attributes": {
    "boundary_marker": "whitespace",
    "segmentation_unit": "phrase_clause",
    "line_breaking": "syllable"
  }
}
```

