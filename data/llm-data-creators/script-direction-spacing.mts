import { 
  LLMAugmenter, 
  createSchema,
  type AugmentConfig,
  type ModelConfig
} from './llm-augment.mts';
import { getLanguagesWithTerminologyCode, type LanguageRow } from './db.mts';

const MODELS: ModelConfig[] = [
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' }
];

interface ScriptInfoOutput {
  language_name: string;
  default_direction: "ltr" | "rtl" | "ttb" | "btt";
  spaces_separate_individual_words: boolean;
}

const config: AugmentConfig<LanguageRow, ScriptInfoOutput> = {
  name: 'script-direction-spacing',
  models: MODELS,

  prompt: (lang) => 
    `For the language "${lang.name}" (ISO code: ${lang.code}), provide:

1. default_direction: The primary writing direction of the script(s) used for this language.
   - "ltr" for left-to-right (e.g., English, Spanish, French)
   - "rtl" for right-to-left (e.g., Arabic, Hebrew, Persian)
   - "ttb" for top-to-bottom vertical (e.g., traditional Chinese, Japanese, Mongolian)
   - "btt" for bottom-to-top (rare, used in some traditional scripts)
   
   Note: If a language commonly uses multiple directions, choose the most common modern default.

2. spaces_separate_individual_words: Whether spaces in the written language separate complete semantic words.
   - true: Spaces separate whole words (English, Arabic, Russian, Hindi, etc.)
   - false: Either no spaces between words (Chinese, Japanese, Thai, Lao, Khmer, Burmese) OR spaces separate sub-word units like syllables (Vietnamese where spaces separate syllables not words)

Be precise about the spacing question - Vietnamese uses spaces but between syllables, not semantic word boundaries, so it should be false.`,

  schema: createSchema('script_info', {
    language_name: { type: 'string' },
    default_direction: { 
      type: 'string',
      enum: ['ltr', 'rtl', 'ttb', 'btt'],
      description: 'ltr = left-to-right, rtl = right-to-left, ttb = top-to-bottom, btt = bottom-to-top'
    },
    spaces_separate_individual_words: { 
      type: 'boolean',
      description: 'True if spaces separate complete semantic words. False if spaces separate subword units (like Vietnamese syllables) or if the script doesn\'t use spaces between words (like Chinese, Japanese, Thai, Burmese).'
    }
  }, ['language_name', 'default_direction', 'spaces_separate_individual_words']),

  parseOutput: (response) => JSON.parse(response),

  csvHeader: 'name,code,default_direction,spaces_separate_individual_words',
  formatCsvRow: (lang, output) => 
    `"${lang.name}","${lang.code}","${output.default_direction}",${output.spaces_separate_individual_words}`,

  logLevel: 'standard',
  throttleMs: 20
};

async function run() {
  const languages = getLanguagesWithTerminologyCode();
  
  if (languages.length === 0) {
    console.log("No languages found. Exiting.");
    return;
  }

  const augmenter = new LLMAugmenter(config);
  await augmenter.run(languages, (lang) => `${lang.name}_${lang.code}`);
}

run().catch(console.error);

