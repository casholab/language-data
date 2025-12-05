import { OpenRouter } from '@openrouter/sdk';
import * as fs from 'fs';
import * as path from 'path';

const OUTPUT_PATH = process.env.OUTPUT_PATH;
if (!OUTPUT_PATH) {
  throw new Error('OUTPUT_PATH environment variable is not set');
}

const openRouterApiKey = process.env.OPENROUTER_API_KEY;
if (!openRouterApiKey) {
  throw new Error("OPENROUTER_API_KEY environment variable is not set.");
}

const openrouter = new OpenRouter({ apiKey: openRouterApiKey });

const MODELS = [
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' },
  { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5' },
  { id: 'google/gemini-3-pro-preview', name: 'Gemini 3 Pro' }
];

const GRADER = { id: 'openai/gpt-5.1', name: 'GPT-5.1 (Grader)' };

const PROMPT = `List ALL common language script variants in the world. These are languages that use multiple writing systems where each variant needs to be treated as distinct for localization.

Examples:
- Chinese: Simplified (zh-Hans) vs Traditional (zh-Hant)
- Serbian: Cyrillic (sr-Cyrl) vs Latin (sr-Latn)

Return ALL variants you know of. Order by importance/prevalence.`;

const SCHEMA = {
  name: 'script_variants_list',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      variants: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            language: { type: 'string' },
            script_code: { type: 'string' },
            locale_code: { type: 'string' }
          },
          required: ['language', 'script_code', 'locale_code'],
          additionalProperties: false
        }
      }
    },
    required: ['variants'],
    additionalProperties: false
  }
};

interface ScriptVariant {
  language: string;
  script_code: string;
  locale_code: string;
}

interface ModelResponse {
  model: string;
  name: string;
  variants: ScriptVariant[];
  cost: number;
}

async function fetchCost(generationId: string): Promise<number> {
  if (!generationId) return 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await new Promise(resolve => setTimeout(resolve, 400));
      const genStats = await openrouter.generations.getGeneration({ id: generationId });
      if (genStats?.data?.totalCost !== undefined) {
        return genStats.data.totalCost;
      }
    } catch {}
  }
  return 0;
}

async function callModel(modelId: string, modelName: string, prompt: string, schema: object): Promise<ModelResponse> {
  console.log(`\n📡 Calling ${modelName}...`);
  
  const completion = await openrouter.chat.send({
    model: modelId,
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 10000,
    responseFormat: {
      type: 'json_schema',
      jsonSchema: schema as { name: string; strict?: boolean; schema: object }
    }
  });

  // @ts-ignore
  const messageContent = completion.choices?.[0]?.message?.content || "{}";
  let content = "";
  if (typeof messageContent === 'string') {
    content = messageContent;
  } else if (Array.isArray(messageContent)) {
    content = messageContent.map((part: any) => part.text || "").join("");
  }

  // @ts-ignore
  const generationId = completion.id || '';
  const cost = await fetchCost(generationId);

  const parsed = JSON.parse(content);
  console.log(`  ✅ Got ${parsed.variants?.length || 0} variants (cost: $${cost.toFixed(6)})`);

  return {
    model: modelId,
    name: modelName,
    variants: parsed.variants || [],
    cost
  };
}

function buildGraderPrompt(responses: ModelResponse[]): string {
  let prompt = `You are judging responses from 3 AI models about common language script variants.

Compile a definitive, deduplicated list of ALL language script variants for localization.

Here are the responses from each model:

`;

  for (const r of responses) {
    prompt += `=== ${r.name} ===\n`;
    for (const v of r.variants) {
      prompt += `- ${v.locale_code}: ${v.language} (${v.script_code})\n`;
    }
    prompt += '\n';
  }

  prompt += `Compile the final list. Include variants if multiple models agree OR if clearly valid.
Order by importance for global localization.`;

  return prompt;
}

async function run() {
  console.log('🚀 Common Script Variants Generator');
  console.log('====================================\n');
  console.log('Making 4 API calls:');
  console.log('  - 3 models for initial lists');
  console.log('  - 1 grader to compile final list\n');

  const responses: ModelResponse[] = [];
  let totalCost = 0;

  for (const model of MODELS) {
    const response = await callModel(model.id, model.name, PROMPT, SCHEMA);
    responses.push(response);
    totalCost += response.cost;
  }

  console.log('\n📊 Calling grader to compile final list...');
  const graderPrompt = buildGraderPrompt(responses);
  const graderResponse = await callModel(GRADER.id, GRADER.name, graderPrompt, SCHEMA);
  totalCost += graderResponse.cost;

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outputDir = path.join(OUTPUT_PATH!, `common-script-variants_${timestamp}`);
  fs.mkdirSync(outputDir, { recursive: true });

  const rawResponsesPath = path.join(outputDir, 'raw_responses.json');
  fs.writeFileSync(rawResponsesPath, JSON.stringify({
    models: responses.map(r => ({
      name: r.name,
      model: r.model,
      cost: r.cost,
      variants: r.variants
    })),
    grader: {
      name: graderResponse.name,
      model: graderResponse.model,
      cost: graderResponse.cost,
      variants: graderResponse.variants
    },
    totalCost
  }, null, 2));

  const finalListPath = path.join(outputDir, 'script_variants.csv');
  const csvLines = ['language,script_code,locale_code'];
  for (const v of graderResponse.variants) {
    csvLines.push(`"${v.language}","${v.script_code}","${v.locale_code}"`);
  }
  fs.writeFileSync(finalListPath, csvLines.join('\n'));

  console.log('\n====================================');
  console.log('📋 FINAL COMPILED LIST:');
  console.log('====================================\n');

  for (const v of graderResponse.variants) {
    console.log(`  ${v.locale_code.padEnd(12)} ${v.language} (${v.script_code})`);
  }

  console.log('\n====================================');
  console.log(`💰 Total cost: $${totalCost.toFixed(6)}`);
  console.log(`📁 Output saved to: ${outputDir}`);
  console.log('====================================\n');
}

run().catch(console.error);

