import { 
  LLMAugmenter, 
  createSchema,
  type AugmentConfig,
  type ModelResponse,
  type ModelConfig
} from './llm-augment.mts';
import { getLanguageScriptsNeedingLocalNames, type LanguageScriptWithLangRow } from './db.mts';

const MODELS: ModelConfig[] = [
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' },
  { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5' },
  { id: 'google/gemini-3-pro-preview', name: 'Gemini 3 Pro' }
];

const GRADER_MODEL: ModelConfig = { id: 'openai/gpt-5.1', name: 'GPT-5.1 (Grader)' };

interface ScriptLocalNamesOutput {
  script_name_local: string;
  language_in_script: string;
}

const config: AugmentConfig<LanguageScriptWithLangRow, ScriptLocalNamesOutput> = {
  name: 'script-local-names',
  models: MODELS,
  grader: GRADER_MODEL,

  prompt: (row) => 
    `Language: ${row.language_name}${row.language_endonym ? ` (${row.language_endonym})` : ''} [${row.language}]
Script: ${row.script_variant}

1. script_name_local: What is "${row.script_variant}" called in ${row.language_name}, written in ${row.script_variant}?
   Example: Cyrillic in Russian → Кириллица

2. language_in_script: What is "${row.language_name}" called, written in ${row.script_variant}?
   Example: Serbian in Cyrillic → Српски`,

  graderPrompt: (row, responses) => {
    const responsesText = responses.map(r => {
      try {
        const parsed = JSON.parse(r.response);
        return `${r.modelName}:
  script_name_local: ${parsed.script_name_local}
  language_in_script: ${parsed.language_in_script}`;
      } catch {
        return `${r.modelName}: [parse error]`;
      }
    }).join('\n\n');

    return `We asked 3 models to provide script/language names for:
- Language: ${row.language_name} (${row.language})
- Endonym: ${row.language_endonym || 'not available'}
- Script variant: ${row.script_variant}

Results:
${responsesText}

Please determine the single best answer for:
1. script_name_local: The name of the ${row.script_variant} script written in that script itself
2. language_in_script: The name of "${row.language_name}" written in ${row.script_variant} script

Pick the most accurate responses. If models disagree, prefer the one that correctly uses the specified script's characters.`;
  },

  schema: createSchema('script_local_names', {
    script_name_local: { 
      type: 'string',
      description: 'The name of the script written in that script itself'
    },
    language_in_script: { 
      type: 'string',
      description: 'The name of the language written in the specified script'
    }
  }, ['script_name_local', 'language_in_script']),

  graderSchema: createSchema('script_local_names_consensus', {
    script_name_local: { type: 'string' },
    language_in_script: { type: 'string' }
  }, ['script_name_local', 'language_in_script']),

  parseOutput: (response) => {
    const parsed = JSON.parse(response);
    return { 
      script_name_local: parsed.script_name_local || '',
      language_in_script: parsed.language_in_script || ''
    };
  },

  parseGraderOutput: (response) => {
    const parsed = JSON.parse(response);
    return { 
      script_name_local: parsed.script_name_local || '',
      language_in_script: parsed.language_in_script || ''
    };
  },

  csvHeader: 'language,script_variant,script_name_local,language_in_script',
  formatCsvRow: (row, output) => {
    const escScriptName = output.script_name_local.replace(/"/g, '""');
    const escLangInScript = output.language_in_script.replace(/"/g, '""');
    return `"${row.language}","${row.script_variant}","${escScriptName}","${escLangInScript}"`;
  },

  logLevel: 'standard',
  throttleMs: 20
};

async function run() {
  const items = getLanguageScriptsNeedingLocalNames();
  
  console.log(`Found ${items.length} language_script rows needing local names.`);
  
  if (items.length === 0) {
    console.log("No items to process. Exiting.");
    return;
  }

  const augmenter = new LLMAugmenter(config);
  await augmenter.run(items, (row) => `${row.language}_${row.script_variant}`);
}

run().catch(console.error);

