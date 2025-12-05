import { 
  LLMAugmenter, 
  createSchema,
  type AugmentConfig,
  type ModelConfig
} from './llm-augment.mts';
import { getLanguagesWithTerminologyCode, type LanguageRow } from './db.mts';

const MODEL: ModelConfig = { id: 'openai/gpt-5.1', name: 'GPT-5.1' };

interface FlagOutput {
  language_name: string;
  country_codes: string[];
}

const config: AugmentConfig<LanguageRow, FlagOutput> = {
  name: 'flag-order-for-languages',
  models: [MODEL],

  prompt: (lang) => 
    `For the language "${lang.name}" (ISO code: ${lang.code}), return a list of 2-letter country codes (ISO 3166-1 alpha-2) whose flags most represent this language. Order them from most relevant to least relevant. Only include countries where this language is significantly spoken or has official status.`,

  schema: createSchema('flag_order', {
    language_name: { type: 'string' },
    country_codes: {
      type: 'array',
      items: { type: 'string' }
    }
  }, ['language_name', 'country_codes']),

  parseOutput: (response) => JSON.parse(response),

  csvHeader: 'id,name,code,country_codes',
  formatCsvRow: (lang, output) => {
    const codesStr = output.country_codes.join('|');
    return `${lang.id},"${lang.name}","${lang.code}","${codesStr}"`;
  },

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
