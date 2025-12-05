# **Work Request: Classification of Global Orthographic Spacing Systems**

## **Objective**

Create a clear, rigorous, and practical classification framework for how modern writing systems handle **word segmentation**, **spacing**, and **boundary marking**, suitable for linguistic analysis, NLP, database design, and orthographic standardization.

## **Problem Summary**

Modern languages differ drastically in how they visually mark boundaries between linguistic units.
ISO 639 (languages), ISO 15924 (scripts), and Unicode do **not** classify spacing systems.
This creates ambiguity for tasks such as tokenization, search, frequency analysis, text normalization, and rendering, because “word segmentation” behaves fundamentally differently across writing systems.

A unified classification must capture these differences **without relying on local conventions**, and must be grounded in **observable orthographic behavior**.

## **First-Principles Basis**

Spacing systems can be analyzed through three core primitives:

1. **Does the script explicitly mark word boundaries?**
   (space, separator, punctuation)

2. **What linguistic unit is visually segmented?**
   (word, phrase, clause, syllable, morpheme)

3. **How predictable is segmentation from the script itself?**
   (alphabetic cues, diacritics, mixed scripts, logographs)

All spacing systems emerge from combinations of these primitives.

## **Scope**

Include only **modern, living** writing systems.
Classify by **orthographic practice**, not linguistic theory.
Distinguish between **required** spacing and **optional** spacing.

## **Required Output**

Produce:

1. **A taxonomy** of spacing system types (4–7 categories).
2. **Definitions** for each category based on the primitives above.
3. **Examples** of languages/scripts in each category.
4. **Edge cases** and how they are resolved (e.g., Tibetan, Mongolian).
5. **Formal criteria** for assigning a new language/script to a category.
6. **Notes on segmentation difficulty** for computational systems.
7. **Optional: mapping to BCP 47 or a new subtag if appropriate.**

## **Complexities & Constraints**

* **Scriptio continua cases** (Thai, Lao, Khmer, Burmese) use spacing at phrase level, not word level.
* **Morphographic systems** (Chinese, Japanese) lack inherent word boundaries; segmentation is morphological.
* **Syllable-segmented systems** (Tibetan) create multi-syllable words with internal separators.
* **Agglutinative scripts** (Turkish, Finnish, Yupik) have extreme word lengths but normal spacing.
* **Mixed scripts** (Japanese) embed segmentation cues in script switching, not spacing.
* **Cursive abjads** (Arabic, Hebrew) use spaces normally, but internal vowels are unrepresented.
* **Orthographies with optional pedagogical spacing** (Chinese, Japanese, Khmer) complicate standardization.

The classification must handle these without ambiguity or circular logic.

## **Deliverables Format**

Return results as a structured specification containing:

* **Enumerated categories**
* **Clear definitions**
* **Decision tree for classification**
* **Table of languages/scripts by category**
* **Edge-case notes**
* **Limitations and assumptions**

---

If you want, I can now generate a **draft taxonomy** or a **decision tree** to accompany this work request.
