# Spacing Definition Specification

## 1. Purpose

Establish a reusable attribute schema and taxonomy that capture how modern scripts mark, omit, or imply word-level boundaries. The framework is grounded in three primitives: whether boundaries are marked, which linguistic unit is segmented, and how predictable the segmentation is from orthography alone. It supports NLP tokenization pipelines, lexicography, and standards work.

## 2. Attribute Schema (Spacing Definition Record)

Every language–script pair is described by the following concise attribute set. Values may be multi-select where noted.

| Attribute | Allowed values | Description | Notes |
| --- | --- | --- | --- |
| `boundary_marking` | `explicit-space`, `explicit-separator`, `mixed`, `implicit` | Whether mandatory glyphs (space, tsheg, danda, etc.) mark unit breaks. | `mixed` covers systems that rely on both separators and implicit cues. |
| `segmented_unit` | `word`, `phrase`, `syllable`, `morpheme`, `mixed` | Smallest linguistic unit obligatorily delimited. | Distinguishes phrase-spaced scripts (Thai) from word-spaced ones. |
| `predictability_basis` | `orthographic`, `phonological`, `morphological`, `syntactic`, `mixed` | How easily a boundary can be recovered purely from graphemic evidence. | Guides computational segmentation difficulty. |
| `marker_inventory` | free text list (Unicode code points, punctuation names) | Canonical boundary marks, including zero-width marks. | Enables rendering/normalization tables. |
| `internal_delimiters` | `none`, `syllabic`, `morphemic`, `stacking`, `script-switch`, `other` | Non-space delimiters that appear inside multi-unit words. | Captures Tibetan tsheg, Japanese okurigana, etc. |
| `optional_spacing` | `forbidden`, `pedagogical`, `stylistic`, `orthographic-alternation` | Whether extra spaces are permitted and in what contexts. | Critical for describing Chinese pinyin-style teaching texts. |
| `script_mix_role` | `monoscript`, `cueing`, `decorative`, `functional` | Whether switching scripts (e.g., Kana vs Kanji) signals segmentation. | `functional` implies segmentation cues depend on script mix. |
| `token_length_profile` | `polysynthetic`, `agglutinative-long`, `fusional-moderate`, `isolating-short` | Typical word length characteristics that stress spacing heuristics. | Derived from typological data; informs NLP heuristics. |
| `segmentation_support` | `dictionary-required`, `statistical`, `rule-based`, `simple-split` | Minimal computational strategy needed for reliable tokenization. | Provides downstream implementation guidance. |
| `legacy_variants` | list | Known historical or minority spacing conventions that coexist. | Enables backward compatibility (e.g., Mongolian dotted/undotted). |

The full spacing definition for a script is the tuple of the ten attributes plus metadata (language, script, ISO/BCP 47 tags).

## 3. Taxonomy of Spacing System Types

1. **Type A – Explicit Word-Spaced Alphabets**
   * Attributes: `boundary_marking=explicit-space`, `segmented_unit=word`, `predictability_basis=orthographic`.
   * Languages: English (Latin), Modern Greek, Turkish, Finnish, Russian.
   * Notes: Works with simple whitespace tokenization; agglutinative languages fall here despite long tokens.

2. **Type B – Phrase-Spaced Continua**
   * Attributes: `boundary_marking=implicit/mixed`, `segmented_unit=phrase`, `predictability_basis=syntactic`.
   * Languages: Thai, Lao, Khmer, Burmese.
   * Notes: Spaces are clause/phrase delimiters; word boundaries require lexical or statistical inference.

3. **Type C – Syllable-Demarcated Aggregates**
   * Attributes: `boundary_marking=explicit-separator`, `segmented_unit=syllable`, `internal_delimiters=syllabic`.
   * Languages: Tibetan, Dzongkha, Lepcha.
   * Notes: The tsheg partitions syllables; multi-syllable words often lack dedicated spacing.

4. **Type D – Morphographic Continuous Systems**
   * Attributes: `boundary_marking=implicit`, `segmented_unit=morpheme`, `predictability_basis=morphological`.
   * Languages: Modern Standard Chinese (Han), Traditional Chinese, Classical Vietnamese texts.
   * Notes: Character boundaries rarely align with lexical words; segmentation is morphological/statistical.

5. **Type E – Mixed-Script Cueing Systems**
   * Attributes: `boundary_marking=mixed`, `script_mix_role=functional`, `internal_delimiters=script-switch`.
   * Languages: Japanese (Kanji + Kana), Modern Mongolian (Cyrillic+Latin), Korean when mixing Hanja.
   * Notes: Word cues arise from script shifts or okurigana rather than consistent spacing.

6. **Type F – Optional or Contextual Spacing Orthographies**
   * Attributes: `optional_spacing=pedagogical/orthographic-alternation`, `boundary_marking=mixed`.
   * Languages: Chinese with pinyin spacing in textbooks, Khmer in children’s material, Arabic Qur’anic prints with additional separators.
   * Notes: Standard publications may omit spaces; specific domains insert them for clarity.

## 4. Decision Tree for Classification

1. **Are mandatory word-level spaces or separators present in normative orthography?**
   * Yes → Type A (if they target words) or Type C (if separators target syllables).
   * No → proceed.
2. **Does the script rely on syllable markers inside words?**
   * Yes → Type C.
   * No → proceed.
3. **Are spaces reserved for phrases/clauses rather than words?**
   * Yes → Type B.
   * No → proceed.
4. **Is segmentation primarily signaled by script switching or mixed orthographies?**
   * Yes → Type E.
   * No → proceed.
5. **Is spacing generally absent but sometimes added in restricted contexts (pedagogy, typography)?**
   * Yes → Type F.
   * No → Type D (fully continuous morphographic).

## 5. Language/Script Reference Table

| Category | Languages (ISO 639) | Script (ISO 15924) | Key attributes |
| --- | --- | --- | --- |
| Type A | English (`eng`), Turkish (`tur`), Finnish (`fin`), Russian (`rus`) | Latin (`Latn`), Cyrillic (`Cyrl`) | `boundary_marking=explicit-space`, `segmented_unit=word`, `segmentation_support=simple-split`. |
| Type B | Thai (`tha`), Lao (`lao`), Khmer (`khm`), Burmese (`mya`) | Thai (`Thai`), Lao (`Laoo`), Khmer (`Khmr`), Myanmar (`Mymr`) | `segmented_unit=phrase`, `segmentation_support=dictionary-required`. |
| Type C | Tibetan (`bod`), Dzongkha (`dzo`), Lepcha (`lep`) | Tibetan (`Tibt`), Lepcha (`Lepc`) | `internal_delimiters=syllabic`, `segmented_unit=syllable`. |
| Type D | Mandarin Chinese (`cmn`), Cantonese (`yue`), Hokkien (`nan`) | Han (`Hani`, `Hans`, `Hant`) | `boundary_marking=implicit`, `predictability_basis=morphological`. |
| Type E | Japanese (`jpn`), Korean with Hanja (`kor`), Mongolian (`mon`) | Han+Kana (`Hrkt`), Hangul+Hani (`Kore`), Mongolian (`Mong`/`Cyrl`) | `script_mix_role=functional`, `internal_delimiters=script-switch`. |
| Type F | Chinese (pedagogical), Khmer primers, Qur’anic Arabic | Multiple | `optional_spacing=pedagogical`, `legacy_variants` list required. |

## 6. Edge Case Guidance

- **Tibetan**: Although tsheg behaves like a space, it segments syllables, not lexical words, placing it in Type C. Multi-syllable words are detected via lexical rules.
- **Mongolian (Traditional vertical)**: Exhibits mixed cues—inter-syllabic dots plus occasional spaces; classify as Type E with `legacy_variants` referencing dotted vs undotted styles.
- **Japanese**: Standard prose lacks word spaces but alternates Kanji/Kana; treat as Type E. When fully kana-ized with spaces (children’s books), mark `optional_spacing=pedagogical`.
- **Arabic & Hebrew**: Despite missing vowels, they are Type A because spaces target words consistently; vowel omission is captured via `predictability_basis=orthographic`.
- **Agglutinative Latin scripts (Turkish, Yupik)**: Remain Type A; set `token_length_profile=polysynthetic/agglutinative-long` to flag extreme token length without altering taxonomy.

## 7. Formal Assignment Criteria

1. Gather corpora of contemporary, authoritative publications.
2. Populate the ten attributes via descriptive analysis (Unicode inventory, orthography manuals, NLP corpora).
3. Apply the decision tree (Section 4) using the populated attributes.
4. Record any `legacy_variants` that diverge from the majority practice and tag them with provenance (region, era, domain).
5. Validate with at least one native orthography reference or standards body citation.

## 8. Segmentation Difficulty Notes

- **Type A**: Trivial whitespace tokenization; complexity arises only from clitics or punctuation normalization.
- **Type B**: Requires hybrid dictionary + statistical models; errors cluster at noun–verb boundaries and reduplication.
- **Type C**: Need morphological parsing to merge syllables into lexical words; segmentation is challenging but deterministic once lexicon available.
- **Type D**: Highest ambiguity; statistical or neural segmenters are mandatory, often needing domain adaptation.
- **Type E**: Combine script-type detection with morphological rules; segmentation improves when script tagging precedes tokenization.
- **Type F**: Systems must handle both spaced and unspaced inputs; normalization stage should detect optional spacing metadata.

## 9. Optional BCP 47 Mapping

To encode spacing behavior, add a private extension such as `-x-spcA`, `-x-spcB`, … corresponding to the taxonomy. Example: `zh-Hans-x-spcD` (Chinese, simplified script, Type D). Alternatively, request a registered `u` extension key (e.g., `u-spc-typeA`) once consensus is reached.

## 10. Limitations & Assumptions

- Scope covers only modern, living orthographies; historical forms need separate tagging via `legacy_variants`.
- Attribute values assume standard print orthography; handwritten and digital shorthand practices may diverge.
- Token length profiles borrow from typological generalizations and should be refined with corpus statistics.
- Mixed-script systems can shift category when orthographic reforms change the default script distribution (e.g., Korean post-20th century). Periodic re-evaluation is required.


