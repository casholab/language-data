/**
 * Orthographic Spacing System Type Definitions
 * 
 * TypeScript types for classifying writing system spacing behavior.
 */

export type SpacingType =
  | 'SPACE_DELIMITED'
  | 'SEPARATOR_DELIMITED'
  | 'PHRASE_SPACED'
  | 'SCRIPTIO_CONTINUA'
  | 'HYBRID_SEGMENTED'
  | 'SYLLABLE_MARKED';

export type BoundaryMarking =
  | 'EXPLICIT_SPACE'
  | 'EXPLICIT_SEPARATOR'
  | 'PHRASE_SPACE'
  | 'NO_BOUNDARY'
  | 'HYBRID';

export type SegmentationUnit =
  | 'WORD'
  | 'PHRASE'
  | 'CLAUSE'
  | 'SYLLABLE'
  | 'MORPHEME'
  | 'NONE';

export type SegmentationPredictability =
  | 'DETERMINISTIC'
  | 'RULE_BASED'
  | 'STATISTICAL'
  | 'AMBIGUOUS';

export type SpaceSemantics =
  | 'WORD_DELIMITER'
  | 'PHRASE_DELIMITER'
  | 'SYLLABLE_DELIMITER'
  | 'OPTIONAL_AID'
  | 'NOT_USED';

export type VowelRepresentation =
  | 'FULL'
  | 'PARTIAL'
  | 'DIACRITIC'
  | 'INHERENT';

export type LineBreakRules =
  | 'SPACE_ONLY'
  | 'ANY_CHARACTER'
  | 'SYLLABLE_BOUNDARY'
  | 'CLUSTER_AWARE';

export type TokenizationApproach =
  | 'WHITESPACE_SPLIT'
  | 'SEPARATOR_SPLIT'
  | 'DICTIONARY_LOOKUP'
  | 'STATISTICAL_MODEL'
  | 'HYBRID_RULES_MODEL';

export type SeparatorFunction =
  | 'WORD_SEPARATOR'
  | 'SYLLABLE_SEPARATOR'
  | 'PHRASE_SEPARATOR';

export interface PrimaryAttributes {
  boundary_marking: BoundaryMarking;
  segmentation_unit: SegmentationUnit;
  segmentation_predictability: SegmentationPredictability;
  space_semantics: SpaceSemantics;
  internal_separators?: boolean;
}

export interface SecondaryAttributes {
  script_mixing_cues?: boolean;
  cursive_joining?: boolean;
  vowel_representation?: VowelRepresentation;
  pedagogical_spacing?: boolean;
  line_break_rules?: LineBreakRules;
}

export interface SeparatorCharacter {
  codepoint: string;
  name: string;
  glyph: string;
  function: SeparatorFunction;
}

export interface ComputationalInfo {
  tokenization_difficulty: 1 | 2 | 3 | 4 | 5;
  recommended_approach: TokenizationApproach;
  common_tokenizers?: string[];
  ambiguity_notes?: string;
}

export interface TextExample {
  text: string;
  segmented: string;
  translation?: string;
}

export interface SpacingDefinition {
  language_code: string;
  script_code: string;
  spacing_type: SpacingType;
  primary_attributes: PrimaryAttributes;
  secondary_attributes?: SecondaryAttributes;
  separator_character?: SeparatorCharacter;
  computational?: ComputationalInfo;
  notes?: string;
  examples?: TextExample[];
}

export const SPACING_TYPE_PROFILES: Record<SpacingType, PrimaryAttributes> = {
  SPACE_DELIMITED: {
    boundary_marking: 'EXPLICIT_SPACE',
    segmentation_unit: 'WORD',
    segmentation_predictability: 'DETERMINISTIC',
    space_semantics: 'WORD_DELIMITER',
  },
  SEPARATOR_DELIMITED: {
    boundary_marking: 'EXPLICIT_SEPARATOR',
    segmentation_unit: 'WORD',
    segmentation_predictability: 'DETERMINISTIC',
    space_semantics: 'NOT_USED',
    internal_separators: true,
  },
  PHRASE_SPACED: {
    boundary_marking: 'PHRASE_SPACE',
    segmentation_unit: 'PHRASE',
    segmentation_predictability: 'STATISTICAL',
    space_semantics: 'PHRASE_DELIMITER',
  },
  SCRIPTIO_CONTINUA: {
    boundary_marking: 'NO_BOUNDARY',
    segmentation_unit: 'MORPHEME',
    segmentation_predictability: 'STATISTICAL',
    space_semantics: 'NOT_USED',
  },
  HYBRID_SEGMENTED: {
    boundary_marking: 'HYBRID',
    segmentation_unit: 'WORD',
    segmentation_predictability: 'RULE_BASED',
    space_semantics: 'OPTIONAL_AID',
  },
  SYLLABLE_MARKED: {
    boundary_marking: 'EXPLICIT_SEPARATOR',
    segmentation_unit: 'SYLLABLE',
    segmentation_predictability: 'RULE_BASED',
    space_semantics: 'PHRASE_DELIMITER',
    internal_separators: true,
  },
};

