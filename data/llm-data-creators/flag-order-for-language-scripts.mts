import { 
  LLMAugmenter, 
  createSchema,
  type AugmentConfig,
  type ModelConfig
} from './llm-augment.mts';
import { getLanguageScripts, type LanguageScriptRow } from './db.mts';

const MODEL: ModelConfig = { id: 'openai/gpt-5.1', name: 'GPT-5.1' };

interface FlagOutput {
  language: string;
  script_variant: string;
  country_codes: string[];
}

const config: AugmentConfig<LanguageScriptRow, FlagOutput> = {
  name: 'flag-order-for-language-scripts',
  models: [MODEL],

  prompt: (ls) => 
    `For the language-script variant "${ls.language_in_script}" (language code: ${ls.language}-${ls.script_variant}), return a list of 2-letter country codes (ISO 3166-1 alpha-2) whose flag would represent this language-script for instance zh-Hant would be TW | MO | HK and zh-Hans would be CN | SG`,

  schema: createSchema('flag_order_script', {
    language: { type: 'string' },
    script_variant: { type: 'string' },
    country_codes: {
      type: 'array',
      items: { type: 'string' }
    }
  }, ['language', 'script_variant', 'country_codes']),

  parseOutput: (response) => JSON.parse(response),

  csvHeader: 'language,script_variant,country_codes',
  formatCsvRow: (ls, output) => {
    const codesStr = output.country_codes.join('|');
    return `"${ls.language}","${ls.script_variant}","${codesStr}"`;
  },

  logLevel: 'standard',
  throttleMs: 20
};

async function run() {
  const languageScripts = getLanguageScripts();
  
  if (languageScripts.length === 0) {
    console.log("No language scripts found. Exiting.");
    return;
  }

  const augmenter = new LLMAugmenter(config);
  await augmenter.run(languageScripts, (ls) => `${ls.language}_${ls.script_variant}`);
}

run().catch(console.error);

