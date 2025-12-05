import { OpenRouter } from '@openrouter/sdk';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbLocation = path.join(__dirname, "../complete_v1.db");
const tableName = "language";
const outputPath = path.join(__dirname, 'flag_order_output.csv');

const dbPath = path.resolve(dbLocation);
console.log(`Loading database from: ${dbPath}`);

if (!fs.existsSync(dbPath)) {
  console.error(`Error: Database file not found at ${dbPath}`);
  process.exit(1);
}

const db = new Database(dbPath, { fileMustExist: true });

const openRouterApiKey = process.env.OPENROUTER_API_KEY;
if (!openRouterApiKey) {
  console.error("Error: OPENROUTER_API_KEY environment variable is not set.");
  process.exit(1);
}

const openrouter = new OpenRouter({ apiKey: openRouterApiKey });

const MODEL = 'openai/gpt-5.1';

interface LanguageRow {
  id: number;
  name: string;
  code: string;
  terminology_code: string;
  bibliographic_code: string;
  two_letter_code: string;
  endonym: string;
}

interface FlagResult {
  language_name: string;
  country_codes: string[];
}

const flagSchema = {
  name: "flag_order",
  strict: true,
  schema: {
    type: "object",
    properties: {
      language_name: { type: "string" },
      country_codes: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: ["language_name", "country_codes"],
    additionalProperties: false
  }
};

async function getFlags(lang: LanguageRow): Promise<{ result: FlagResult; cost: number }> {
  const prompt = `For the language "${lang.name}" (ISO code: ${lang.code}), return a list of 2-letter country codes (ISO 3166-1 alpha-2) whose flags most represent this language. Order them from most relevant to least relevant. Only include countries where this language is significantly spoken or has official status.`;

  const completion = await openrouter.chat.send({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    responseFormat: {
      type: 'json_schema',
      jsonSchema: flagSchema
    }
  });

  // @ts-ignore
  const messageContent = completion.choices?.[0]?.message?.content || "{}";
  let content = typeof messageContent === 'string' 
    ? messageContent 
    : messageContent.map((part: any) => part.text || "").join("");

  // @ts-ignore
  const generationId = completion.id;
  let cost = 0;

  if (generationId) {
    await new Promise(resolve => setTimeout(resolve, 400));
    try {
      const genStats = await openrouter.generations.getGeneration({ id: generationId });
      if (genStats?.data?.totalCost) {
        cost = genStats.data.totalCost;
      }
    } catch (e) {
      // Cost fetch failed, continue anyway
    }
  }

  const parsed: FlagResult = JSON.parse(content);
  return { result: parsed, cost };
}

async function run() {
  const languages = db.prepare(`SELECT * FROM ${tableName} WHERE terminology_code IS NOT NULL AND terminology_code != ''`).all() as LanguageRow[];
  console.log(`Found ${languages.length} languages to process.\n`);

  if (languages.length === 0) {
    console.log("No languages found. Exiting.");
    return;
  }

  // Test run
  const testLang = languages[Math.floor(Math.random() * languages.length)];
  if (!testLang) {
    console.log("Error: No test language found.");
    return;
  }
  console.log(`Running test on: ${testLang.name} (${testLang.code})`);
  
  const testResult = await getFlags(testLang);
  
  console.log(`\n--- Test Result ---`);
  console.log(`Language: ${testResult.result.language_name}`);
  console.log(`Country codes: ${testResult.result.country_codes.join(', ')}`);
  console.log(`Cost: $${testResult.cost.toFixed(6)}`);
  console.log(`Estimated total cost: $${(testResult.cost * languages.length).toFixed(4)}`);
  console.log(`-------------------\n`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise<string>(resolve => {
    rl.question('Proceed with all languages? (yes/no): ', resolve);
  });
  rl.close();

  if (answer.trim().toLowerCase() !== 'yes') {
    console.log("Aborted.");
    process.exit(0);
  }

  console.log("\nProcessing all languages...");

  const csvStream = fs.createWriteStream(outputPath);
  csvStream.write("id,name,code,country_codes\n");

  let totalCost = 0;
  let completed = 0;
  const promises: Promise<void>[] = [];

  for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    if (!lang) continue;

    await new Promise(resolve => setTimeout(resolve, 20));

    const requestNum = i + 1;
    console.log(`Firing ${requestNum}/${languages.length} for ${lang.name}...`);

    const p = getFlags(lang).then(({ result, cost }) => {
      totalCost += cost;
      const codesStr = result.country_codes.join('|');
      csvStream.write(`${lang.id},"${lang.name}","${lang.code}","${codesStr}"\n`);
      
      completed++;
      console.log(`${completed}/${languages.length} returned [${codesStr}] for ${lang.name} - $${cost.toFixed(6)}`);
    }).catch(err => {
      console.error(`Error processing ${lang.name}:`, err);
      csvStream.write(`${lang.id},"${lang.name}","${lang.code}","ERROR"\n`);
      completed++;
    });

    promises.push(p);
  }

  console.log("All requests fired. Waiting for completion...");
  await Promise.all(promises);

  csvStream.end();
  
  console.log(`\nDone! Total cost: $${totalCost.toFixed(4)}`);
  console.log(`Output saved to: ${outputPath}`);
}

run().catch(console.error);
