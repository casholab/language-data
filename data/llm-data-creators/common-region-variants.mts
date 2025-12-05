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

const PROMPT = `List ALL common language region variants in the world. These are languages spoken in multiple countries/regions where each regional variant needs to be treated as distinct for localization.

Examples:
- English: US (en-US) vs UK (en-GB) vs Australia (en-AU)
- Portuguese: Brazil (pt-BR) vs Portugal (pt-PT)
- Spanish: Spain (es-ES) vs Mexico (es-MX) vs Argentina (es-AR)
- French: France (fr-FR) vs Canada (fr-CA)
- Chinese: China (zh-CN) vs Taiwan (zh-TW) vs Hong Kong (zh-HK)

For each variant, provide:
- locale_code: The BCP 47 locale code (e.g. "en-US")
- language: The base language name in English (e.g. "English")
- region_name_english: The region/country name in English (e.g. "United States")
- region_name_native: The region/country name in the native language of that region (e.g. "Estados Unidos" for es-MX)
- language_name_in_region: What native speakers in that region actually call their language (e.g. "English" for en-US, "Português" for pt-BR, "Français" for fr-FR)

Return ALL regional variants commonly used in software localization.`;

const SCHEMA = {
  name: 'region_variants_list',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      variants: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            locale_code: { type: 'string' },
            language: { type: 'string' },
            region_name_english: { type: 'string' },
            region_name_native: { type: 'string' },
            language_name_in_region: { type: 'string' }
          },
          required: ['locale_code', 'language', 'region_name_english', 'region_name_native', 'language_name_in_region'],
          additionalProperties: false
        }
      }
    },
    required: ['variants'],
    additionalProperties: false
  }
};

interface RegionVariant {
  locale_code: string;
  language: string;
  region_name_english: string;
  region_name_native: string;
  language_name_in_region: string;
}

interface ModelResponse {
  model: string;
  name: string;
  variants: RegionVariant[];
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

async function callModel(modelId: string, modelName: string, prompt: string, schema: object, maxTokens: number): Promise<ModelResponse> {
  console.log(`\n📡 Calling ${modelName}...`);
  
  const completion = await openrouter.chat.send({
    model: modelId,
    messages: [{ role: 'user', content: prompt }],
    maxTokens,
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
  let prompt = `You are judging responses from 3 AI models about common language region variants.

Compile a definitive, deduplicated list of ALL common/important language region variants for localization.

Here are the responses from each model:

`;

  for (const r of responses) {
    prompt += `=== ${r.name} ===\n`;
    for (const v of r.variants) {
      prompt += `- ${v.locale_code}: ${v.language} | ${v.region_name_english} (${v.region_name_native}) | ${v.language_name_in_region}\n`;
    }
    prompt += '\n';
  }

  prompt += `Compile the final list. Include variants if multiple models agree OR if clearly valid.
Order by importance for global localization.`;

  return prompt;
}

async function run() {
  console.log('🚀 Common Region Variants Generator');
  console.log('====================================\n');
  console.log('Making 4 API calls:');
  console.log('  - 3 models for initial lists');
  console.log('  - 1 grader to compile final list\n');

  const responses: ModelResponse[] = [];
  let totalCost = 0;

  for (const model of MODELS) {
    const response = await callModel(model.id, model.name, PROMPT, SCHEMA, 30_000);
    responses.push(response);
    totalCost += response.cost;
  }

  console.log('\n📊 Calling grader to compile final list...');
  const graderPrompt = buildGraderPrompt(responses);
  const graderResponse = await callModel(GRADER.id, GRADER.name, graderPrompt, SCHEMA, 120_000);
  totalCost += graderResponse.cost;

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outputDir = path.join(OUTPUT_PATH!, `common-region-variants_${timestamp}`);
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

  const finalListPath = path.join(outputDir, 'region_variants.csv');
  const csvLines = ['locale_code,language,region_name_english,region_name_native,language_name_in_region'];
  for (const v of graderResponse.variants) {
    csvLines.push(`"${v.locale_code}","${v.language}","${v.region_name_english}","${v.region_name_native}","${v.language_name_in_region}"`);
  }
  fs.writeFileSync(finalListPath, csvLines.join('\n'));

  console.log('\n====================================');
  console.log('📋 FINAL COMPILED LIST:');
  console.log('====================================\n');

  for (const v of graderResponse.variants) {
    console.log(`  ${v.locale_code.padEnd(10)} ${v.language.padEnd(12)} ${v.region_name_english.padEnd(20)} ${v.language_name_in_region}`);
  }

  console.log('\n====================================');
  console.log(`💰 Total cost: $${totalCost.toFixed(6)}`);
  console.log(`📁 Output saved to: ${outputDir}`);
  console.log('====================================\n');
}

run().catch(console.error);

