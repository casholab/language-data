# Language/Script Spacing Reference Table

This document maps languages and scripts to their spacing system classification.

---

## Classification Summary

| Type | Count | Description |
|------|-------|-------------|
| `SPACE_DELIMITED` | ~150+ | Majority of world's writing systems |
| `SEPARATOR_DELIMITED` | 2-3 | Rare; Ethiopic primary example |
| `PHRASE_SPACED` | 4 | Southeast Asian mainland scripts |
| `SCRIPTIO_CONTINUA` | 2 | Chinese, Classical texts |
| `HYBRID_SEGMENTED` | 3-4 | Japanese, Korean, Mongolian |
| `SYLLABLE_MARKED` | 1-2 | Tibetan primary example |

---

## Type 1: SPACE_DELIMITED

### Latin Script Languages

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| English | en | Latn | Standard space-delimited |
| Spanish | es | Latn | |
| French | fr | Latn | Non-breaking space before certain punctuation |
| German | de | Latn | Compound words single tokens |
| Portuguese | pt | Latn | |
| Italian | it | Latn | |
| Dutch | nl | Latn | |
| Polish | pl | Latn | |
| Swedish | sv | Latn | |
| Norwegian | no | Latn | |
| Danish | da | Latn | |
| Finnish | fi | Latn | Highly agglutinative; long words |
| Hungarian | hu | Latn | Agglutinative |
| Turkish | tr | Latn | Agglutinative |
| Indonesian | id | Latn | |
| Malay | ms | Latn | |
| Vietnamese | vi | Latn | Syllable-based orthography but spaces between syllables |
| Swahili | sw | Latn | |
| Tagalog | tl | Latn | |
| Romanian | ro | Latn | |
| Czech | cs | Latn | |
| Slovak | sk | Latn | |

### Cyrillic Script Languages

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Russian | ru | Cyrl | Standard space-delimited |
| Ukrainian | uk | Cyrl | |
| Bulgarian | bg | Cyrl | |
| Serbian | sr | Cyrl | Also uses Latin |
| Macedonian | mk | Cyrl | |
| Kazakh | kk | Cyrl | Transitioning to Latin |
| Uzbek | uz | Cyrl | Also uses Latin |
| Mongolian | mn | Cyrl | Modern Cyrillic is space-delimited |

### Arabic Script Languages

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Arabic | ar | Arab | Space-delimited; abjad (partial vowels) |
| Persian/Farsi | fa | Arab | |
| Urdu | ur | Arab | |
| Pashto | ps | Arab | |
| Kurdish | ku | Arab | Also uses Latin |
| Uyghur | ug | Arab | Also uses Cyrillic, Latin |
| Sindhi | sd | Arab | |

### Hebrew Script

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Hebrew | he | Hebr | Space-delimited; abjad |
| Yiddish | yi | Hebr | |

### Greek Script

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Greek | el | Grek | Standard space-delimited |

### Brahmic/Indic Scripts

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Hindi | hi | Deva | Space-delimited; abugida |
| Marathi | mr | Deva | |
| Nepali | ne | Deva | |
| Sanskrit | sa | Deva | Classical uses different conventions |
| Bengali | bn | Beng | |
| Gujarati | gu | Gujr | |
| Punjabi | pa | Guru | Gurmukhi script |
| Tamil | ta | Taml | |
| Telugu | te | Telu | |
| Kannada | kn | Knda | |
| Malayalam | ml | Mlym | |
| Sinhala | si | Sinh | |
| Odia | or | Orya | |

### Armenian & Georgian

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Armenian | hy | Armn | Space-delimited |
| Georgian | ka | Geor | Space-delimited |

---

## Type 2: SEPARATOR_DELIMITED

| Language | ISO 639-1 | Script | Separator | Notes |
|----------|-----------|--------|-----------|-------|
| Amharic | am | Ethi | ፡ (wordspace) | Also uses ። (full stop) |
| Tigrinya | ti | Ethi | ፡ | |
| Ge'ez | gez | Ethi | ፡ | Classical/liturgical |

**Note:** Modern Ethiopic texts increasingly use standard spaces alongside or instead of the traditional wordspace character.

---

## Type 3: PHRASE_SPACED

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Thai | th | Thai | No word spaces; phrase/clause spacing |
| Lao | lo | Laoo | Similar to Thai |
| Khmer | km | Khmr | No word spaces; uses zero-width space optionally |
| Burmese | my | Mymr | Spaces at phrase level |

### Segmentation Characteristics

- **Word boundaries** must be inferred from dictionary lookup or statistical models
- **Phrase boundaries** marked by spaces, punctuation, or particles
- **Line breaking** can occur at any syllable boundary (with rules)
- **Pedagogical texts** may insert spaces for learners

---

## Type 4: SCRIPTIO_CONTINUA

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Chinese (Mandarin) | zh | Hans/Hant | No word spaces; character-based |
| Chinese (Cantonese) | yue | Hans/Hant | Same orthography as Mandarin |
| Classical Chinese | lzh | Hant | Pure scriptio continua |

### Segmentation Characteristics

- **Characters** represent morphemes, not words
- **Word boundaries** are linguistic constructs, not orthographic
- **Tokenization** requires trained segmenters (jieba, Stanford, etc.)
- **Ambiguity** is inherent and context-dependent
- **Spaces** may appear in mixed Chinese-English text around Latin words

---

## Type 5: HYBRID_SEGMENTED

| Language | ISO 639-1 | Script | Notes |
|----------|-----------|--------|-------|
| Japanese | ja | Jpan | Kanji/hiragana/katakana mixing provides cues |
| Korean | ko | Kore | Hangul + optional spacing (varies by style) |
| Traditional Mongolian | mn | Mong | Vertical script; spacing conventions complex |

### Japanese Specifics

- **Script transitions** (kanji→kana, kana→kanji) often indicate boundaries
- **Katakana** used for loanwords, providing clear word units
- **Particles** (は, を, に) are separate tokens but not space-delimited
- **Children's texts** use full word spacing
- **Technical texts** may space around numbers/Latin

### Korean Specifics

- **Standard orthography** uses spaces between words
- **Informal writing** (texting) may omit spaces
- **Older texts** had no spacing
- **Classification:** Closer to SPACE_DELIMITED in modern practice

---

## Type 6: SYLLABLE_MARKED

| Language | ISO 639-1 | Script | Separator | Notes |
|----------|-----------|--------|-----------|-------|
| Tibetan | bo | Tibt | ་ (tsheg) | Syllables separated; words span syllables |
| Dzongkha | dz | Tibt | ་ | |

### Segmentation Characteristics

- **Tsheg (་)** appears after every syllable
- **Words** are multi-syllable units not explicitly marked
- **Shad (།)** marks phrase/sentence boundaries
- **Word segmentation** requires morphological analysis
- **Syllable segmentation** is trivial (split on tsheg)

---

## Edge Cases & Special Handling

### Vietnamese
- **Script:** Latin (with extensive diacritics)
- **Type:** SPACE_DELIMITED
- **Quirk:** Spaces between syllables, not semantic words
- **Example:** "Việt Nam" = two syllables of one word
- **Implication:** Tokenizing on spaces over-segments; compound detection needed

### Hindi/Devanagari
- **Type:** SPACE_DELIMITED
- **Quirk:** No strict rules on compound spacing
- **Example:** समाचार पत्र vs समाचारपत्र (newspaper)

### German
- **Type:** SPACE_DELIMITED
- **Quirk:** Compound words are single tokens
- **Example:** Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz
- **Implication:** Compound splitting may be needed for some NLP tasks

### Arabic
- **Type:** SPACE_DELIMITED
- **Quirk:** Clitics attach to words
- **Example:** وكتابها (wa-kitābu-hā = "and her book")
- **Implication:** Morphological tokenization needed for true word units

### Japanese (Modern)
- **Type:** HYBRID_SEGMENTED
- **Modern practice:** Increasingly uses spaces around Latin/numbers
- **MeCab/Sudachi** segmenters are standard

### Korean (Modern)
- **Reclassification consideration:** Modern Korean is effectively SPACE_DELIMITED
- **Exception:** Older/historical texts, informal messaging

---

## Computational Difficulty Ratings

| Type | Tokenization Difficulty | Recommended Approach |
|------|------------------------|---------------------|
| SPACE_DELIMITED | ★☆☆☆☆ | Whitespace split + punctuation handling |
| SEPARATOR_DELIMITED | ★☆☆☆☆ | Character split on separator |
| PHRASE_SPACED | ★★★★☆ | Dictionary + statistical model |
| SCRIPTIO_CONTINUA | ★★★★★ | Trained segmentation model |
| HYBRID_SEGMENTED | ★★★☆☆ | Heuristics + model for ambiguous cases |
| SYLLABLE_MARKED | ★★☆☆☆ | Syllable split trivial; word segmentation harder |


