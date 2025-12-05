import { 
  LLMAugmenter, 
  createSchema,
  type AugmentConfig,
  type ModelResponse,
  type ModelConfig
} from './llm-augment.mts';
import { getCountries, type CountryRow } from './db.mts';

const MODELS: ModelConfig[] = [
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' },
  { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5' },
  { id: 'google/gemini-3-pro-preview', name: 'Gemini 3 Pro' }
];

const GRADER_MODEL: ModelConfig = { id: 'openai/gpt-5.1', name: 'GPT-5.1 (Grader)' };

interface CountryOutput {
  local_country_name: string;
}

const config: AugmentConfig<CountryRow, CountryOutput> = {
  name: 'add-local-country-names',
  models: MODELS,
  grader: GRADER_MODEL,

  prompt: (country) => 
    `For the country "${country.name_english}" (ISO code: ${country.alpha2}), return back the name of that country in the local language/script.
If there are multiple official languages, strictly return ONLY the single most widely spoken local name. Do not provide multiple names. Do not use commas.
Example format: United States -> United States, Spain -> España, Germany -> Deutschland, Japan -> 日本.`,

  graderPrompt: (country, responses) => {
    const translationsText = responses.map(r => `${r.modelName}: ${r.response}`).join('\n');
    return `We asked 3 translators to translate the country name "${country.name_english}" into the local language/script of that country.

Results:
${translationsText}

Given these results, please return the single definitive name of the country in the local language/script. If multiple are shown, pick the most widely used one.`;
  },

  schema: createSchema('country_translation', {
    english_country_name: { type: 'string' },
    local_country_name: { type: 'string' }
  }, ['english_country_name', 'local_country_name']),

  graderSchema: createSchema('country_consensus', {
    local_country_name: { type: 'string' }
  }, ['local_country_name']),

  parseOutput: (response) => {
    const parsed = JSON.parse(response);
    return { local_country_name: parsed.local_country_name || '' };
  },

  parseGraderOutput: (response) => {
    const parsed = JSON.parse(response);
    return { local_country_name: parsed.local_country_name || '' };
  },

  csvHeader: 'id,name_english,name_local',
  formatCsvRow: (country, output) => {
    const escaped = output.local_country_name.replace(/"/g, '""');
    return `${country.id},"${country.name_english}","${escaped}"`;
  },

  logLevel: 'standard',
  throttleMs: 20
};

async function run() {
  const countries = getCountries();
  
  if (countries.length === 0) {
    console.log("No countries found. Exiting.");
    return;
  }

  const augmenter = new LLMAugmenter(config);
  await augmenter.run(countries, (country) => `${country.name_english}_${country.alpha2}`);
}

run().catch(console.error);
