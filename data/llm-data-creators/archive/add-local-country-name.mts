import { OpenRouter } from '@openrouter/sdk';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { fileURLToPath } from 'url';

// Setup directory and file paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const scriptName = "add-local-country-names";
const runDir = path.join(__dirname, 'runs', `${scriptName}_${timestamp}`);
const dbLocation = path.join(__dirname, "../partial.db");
const tableName = "country";

// Ensure run directory exists
if (!fs.existsSync(runDir)) {
  fs.mkdirSync(runDir, { recursive: true });
}

// Initialize Logging
const rawLogsPath = path.join(runDir, 'raw_logs.csv');
const organizedResultsPath = path.join(runDir, 'organized_results.json');
const finalCsvPath = path.join(runDir, 'final_output.csv');
const rawLogsStream = fs.createWriteStream(rawLogsPath, { flags: 'a' });
// Write CSV header for raw logs
rawLogsStream.write('timestamp,model,response,cost,generation_id\n');

// Initialize organized results array (will write at end)
const organizedResults: any[] = [];

function logToConsole(message: string) {
  console.log(`[${new Date().toISOString()}] ${message}`);
}

// Initialize DB
const dbPath = path.resolve(dbLocation);
logToConsole(`Loading database from: ${dbPath}`);

if (!fs.existsSync(dbPath)) {
  console.error(`Error: Database file not found at ${dbPath}`);
  process.exit(1);
}

const db = new Database(dbPath, { fileMustExist: true });

// Verify DB connection by listing tables
try {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  logToConsole(`Database loaded successfully. Found tables: ${tables.map((t: any) => t.name).join(', ')}`);
} catch (e) {
  console.error("Error querying database tables:", e);
  process.exit(1);
}

// Initialize OpenRouter
const openRouterApiKey = process.env.OPENROUTER_API_KEY;
if (!openRouterApiKey) {
  console.error("Error: OPENROUTER_API_KEY environment variable is not set.");
  process.exit(1);
}
const openrouter = new OpenRouter({
  apiKey: openRouterApiKey,
});

// Models Configuration
const MODELS = [
  { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5' },
  { id: 'google/gemini-3-pro-preview', name: 'Gemini 3 Pro Preview' },
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' }
];
const GRADER_MODEL = { id: 'openai/gpt-5.1', name: 'Grader (GPT-5.1)' };

interface CountryRow {
  id: number;
  alpha2: string;
  alpha3: string;
  name_english: string;
  name_local: string;
}

interface ModelResponse {
  model: string;
  response: string; // Parsed JSON string or raw text
  raw: any;
  cost: number;
  inputTokens: number;
  outputTokens: number;
}

interface ProcessResult {
  country: CountryRow;
  translations: ModelResponse[];
  consensus: ModelResponse | null;
  totalCost: number;
  finalLocalName: string;
}

async function callModel(modelId: string, prompt: string, schema?: any): Promise<ModelResponse> {
  const start = Date.now();
  try {
    const completion = await openrouter.chat.send({
      model: modelId,
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 3000,
      responseFormat: schema ? {
        type: 'json_schema',
        jsonSchema: schema
      } : { type: 'json_object' }
    });

    // @ts-ignore - SDK types might be in flux or strict
    const messageContent = completion.choices?.[0]?.message?.content || "{}";
    let content = "";
    if (typeof messageContent === 'string') {
        content = messageContent;
    } else if (Array.isArray(messageContent)) {
        // Handle array of content blocks
        content = messageContent.map((part: any) => part.text || "").join("");
    }

    // @ts-ignore
    const usage: any = completion.usage;
    // SDK uses camelCase for usage
    const inputTokens = usage?.promptTokens || usage?.prompt_tokens || 0;
    const outputTokens = usage?.completionTokens || usage?.completion_tokens || 0;
    
    // Fetch accurate cost using generation ID
    let cost = 0;
    
    // @ts-ignore - SDK might return id in top level or response object
    const generationId = completion.id || completion.choices?.[0]?.id; 

    if (generationId) {
      let attempts = 0;
      const maxAttempts = 5;
      let fetched = false;

      while (!fetched && attempts < maxAttempts) {
        attempts++;
        try {
          // Wait for OpenRouter to process stats
          await new Promise(resolve => setTimeout(resolve, 400)); 
          const genStats = await openrouter.generations.getGeneration({ id: generationId });
          
          if (genStats && genStats.data && typeof genStats.data.totalCost === 'number') {
               cost = genStats.data.totalCost;
               fetched = true;
          } else {
             // Stats might not be ready yet
             if (attempts < maxAttempts) {
                // Silent retry
             } else {
               console.warn(`Generation stats not ready for ${generationId} after ${maxAttempts} attempts.`);
             }
          }
        } catch (statsErr) {
           if (attempts < maxAttempts) {
              // Silent retry
           } else {
             console.warn(`Failed to get generation stats for ${generationId}`, statsErr);
           }
        }
      }
    } else {
        console.warn(`No generation ID found for model ${modelId}.`);
    }
    
    // Log raw input/output
    // Use CSV format for raw logs
  
    
    const readableResponse = content.replace(/"/g, "'");
    const logEntry = `"${new Date().toISOString()}","${modelId}","${readableResponse}",${cost},"${generationId || ''}"`;
    rawLogsStream.write(logEntry + '\n');

    return {
      model: modelId,
      response: content,
      raw: completion,
      cost,
      inputTokens,
      outputTokens
    };

  } catch (error) {
    console.error(`Error calling model ${modelId}:`, error);
    return {
      model: modelId,
      response: JSON.stringify({ error: "Failed to fetch" }),
      raw: error,
      cost: 0,
      inputTokens: 0,
      outputTokens: 0
    };
  }
}

async function processCountry(country: CountryRow): Promise<ProcessResult> {
  const prompt = `For the country "${country.name_english}" (ISO code: ${country.alpha2}), return back the name of that country in the local language/script.
  If there are multiple official languages, strictly return ONLY the single most widely spoken local name. Do not provide multiple names. Do not use commas.
  Example format: United States -> United States, Spain -> España, Germany -> Deutschland, Japan -> 日本.`;

  // Schema for translation response
  const translationSchema = {
    name: "country_translation",
    strict: true,
    schema: {
      type: "object",
      properties: {
        english_country_name: { type: "string" },
        local_country_name: { type: "string" }
      },
      required: ["english_country_name", "local_country_name"],
      additionalProperties: false
    }
  };

  // Run 3 translators
  const translationResults: ModelResponse[] = [];
  
  for (let i = 0; i < MODELS.length; i++) {
    const m = MODELS[i];
    console.log(`\nRunning ${i + 1}/${MODELS.length} for ${country.name_english} (ISO: ${country.alpha2})`);
    console.log(`-----------`);
    // @ts-ignore
    console.log(`Model: ${m.name}`);
    console.log(`Prompt: ${prompt}`);
    
    // @ts-ignore
    const result = await callModel(m.id, prompt, translationSchema);
    translationResults.push(result);
    console.log(`Response: ${result.response}`);
    console.log(`Cost: $${result.cost.toFixed(6)}`);
  }

  // Grading/Consensus
  const translationsText = translationResults.map(r => `${r.model}: ${r.response}`).join('\n');
  
  const graderPrompt = `We asked 3 translators to translate the country name "${country.name_english}" into the local language/script of that country.
  
  Results:
  ${translationsText}
  
  Given these results, please return the single definitive name of the country in the local language/script. If multiple are shown, pick the most widely used one.`;

  const graderSchema = {
    name: "country_consensus",
    strict: true,
    schema: {
      type: "object",
      properties: {
        local_country_name: { type: "string" }
      },
      required: ["local_country_name"],
      additionalProperties: false
    }
  };

  console.log(`\nRunning Grader ${GRADER_MODEL.name} for ${country.name_english}`);
  console.log(`Model: ${GRADER_MODEL.name}`);
  console.log(`Prompt: ${graderPrompt}`);

  const graderResult = await callModel(GRADER_MODEL.id, graderPrompt, graderSchema);
  
  console.log(`Response: ${graderResult.response}`);
  console.log(`Cost: $${graderResult.cost.toFixed(6)}`);
  
  let finalLocalName = "";
  try {
    const parsed = JSON.parse(graderResult.response);
    finalLocalName = parsed.local_country_name || "";
  } catch (e) {
    console.error(`Failed to parse grader response for ${country.name_english}`, e);
    finalLocalName = "ERROR";
  }

  const totalCost = translationResults.reduce((sum, r) => sum + r.cost, 0) + graderResult.cost;

  return {
    country: country,
    translations: translationResults,
    consensus: graderResult,
    totalCost,
    finalLocalName
  };
}

async function run() {
  logToConsole("Starting script...");
  
  // Get countries
  const countries = db.prepare(`SELECT * FROM ${tableName}`).all() as CountryRow[];
  logToConsole(`Found ${countries.length} countries to process.`);

  if (countries.length === 0) {
    logToConsole("No countries found. Exiting.");
    return;
  }

  // 1. Run Test
  const testCountry = countries[Math.floor(Math.random() * countries.length)]; // Take a random country to test
  if (!testCountry) {
    logToConsole("Error: No countries available for test.");
    return;
  }
  logToConsole(`Running test on country: ${testCountry.name_english}...`);
  
  const testResult = await processCountry(testCountry);
  
  logToConsole("Test Run Complete.");
  console.log("---------------------------------------------------");
  console.log(`Country: ${testResult.country.name_english}`);
  
  testResult.translations.forEach((t, i) => {
    console.log(`Req${i+1}`);
    console.log(`Model: ${t.model}`);
    console.log(`Cost: $${t.cost.toFixed(6)}`);
  });
  
  console.log(`Req4 (Grader)`);
  console.log(`Model: ${testResult.consensus?.model}`);
  console.log(`Cost: $${testResult.consensus?.cost.toFixed(6)}`);
  
  console.log(`\nTotal cost for 1 ${testResult.country.name_english}: $${testResult.totalCost.toFixed(6)}`);
  
  const estimatedTotalCost = testResult.totalCost * countries.length;
  console.log(`Estimated total cost for ${countries.length} countries: $${estimatedTotalCost.toFixed(4)}`);
  console.log("---------------------------------------------------");

  // Ask for confirmation
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await new Promise<string>(resolve => {
    rl.question('Do you want to proceed with all countries? (yes/no): ', resolve);
  });
  rl.close();

  if (answer.trim().toLowerCase() !== 'yes') {
    logToConsole("User aborted.");
    process.exit(0);
  }

  logToConsole("Proceeding with all countries...");

  // 2. Run All with throttling
  const promises: Promise<void>[] = [];

  // Prepare CSV Writer
  const csvStream = fs.createWriteStream(finalCsvPath);
  csvStream.write("id,name_english,name_local\n");

  for (let i = 0; i < countries.length; i++) {
    const country = countries[i];
    if (!country) continue;
    
    // Throttle: wait 20ms before firing next request
    await new Promise(resolve => setTimeout(resolve, 20));

    const p = processCountry(country).then(result => {
      organizedResults.push({
        country_english: result.country.name_english,
        alpha2: result.country.alpha2,
        final_local_name: result.finalLocalName,
        cost: result.totalCost,
        details: {
          translations: result.translations.map(t => ({ model: t.model, response: t.response })),
          grader: result.consensus?.response
        }
      });
      
      // Write to CSV immediately
      const csvLine = `${result.country.id},"${result.country.name_english}","${result.finalLocalName.replace(/"/g, '""')}"\n`;
      csvStream.write(csvLine);
      
      // Progress log every 10
      if ((organizedResults.length) % 10 === 0) {
        process.stdout.write('.');
      }
    }).catch(err => {
        console.error(`Error processing ${country.name_english}:`, err);
    });

    promises.push(p);
  }

  logToConsole("\nAll requests fired. Waiting for completion...");
  await Promise.all(promises);

  // Write organized results
  fs.writeFileSync(organizedResultsPath, JSON.stringify(organizedResults, null, 2));
  
  logToConsole("Done!");
  logToConsole(`Results saved to: ${runDir}`);
}

run().catch(console.error);
