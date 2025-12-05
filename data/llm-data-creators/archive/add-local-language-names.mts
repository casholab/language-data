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
const scriptName = "add-local-language-names";
const runDir = path.join(__dirname, 'runs', `${scriptName}_${timestamp}`);
const dbLocation = path.join(__dirname, "../partial.db");
const tableName = "language";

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

interface LanguageRow {
  id: number;
  name: string;
  code: string;
  terminology_code: string;
  bibliographic_code: string;
  two_letter_code: string;
  endonym: string;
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
  language: LanguageRow;
  translations: ModelResponse[];
  consensus: ModelResponse | null;
  totalCost: number;
  finalEndonym: string;
}

async function callModel(modelId: string, prompt: string, schema?: any): Promise<ModelResponse> {
  const start = Date.now();
  try {
    const completion = await openrouter.chat.send({
      model: modelId,
      messages: [{ role: 'user', content: prompt }],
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

async function processLanguage(lang: LanguageRow): Promise<ProcessResult> {
  const prompt = `For the language "${lang.name}" (ISO code: ${lang.code}), return back the name of that language in the local language/script of the country that it is most spoken in.
  Example format: English -> English, Spanish -> Español, French -> Français, German -> Deutsch.`;

  // Schema for translation response
  const translationSchema = {
    name: "language_translation",
    strict: true,
    schema: {
      type: "object",
      properties: {
        english_language_name: { type: "string" },
        local_language_name: { type: "string" }
      },
      required: ["english_language_name", "local_language_name"],
      additionalProperties: false
    }
  };

  // Run 3 translators
  const translationResults: ModelResponse[] = [];
  
  for (let i = 0; i < MODELS.length; i++) {
    const m = MODELS[i];
    console.log(`\nRunning ${i + 1}/${MODELS.length} for ${lang.name} (ISO: ${lang.code})`);
    console.log(`-----------`);
    console.log(`Model: ${m.name}`);
    console.log(`Prompt: ${prompt}`);
    
    const result = await callModel(m.id, prompt, translationSchema);
    translationResults.push(result);
    
    console.log(`Response: ${result.response}`);
    console.log(`Cost: $${result.cost.toFixed(6)}`);
  }

  // Grading/Consensus
  const translationsText = translationResults.map(r => `${r.model}: ${r.response}`).join('\n');
  
  const graderPrompt = `We asked 3 translators to translate the language name "${lang.name}" into the local language/script of the country that it is most spoken in.
  
  Results:
  ${translationsText}
  
  Given these results, please return the definitive name of the language in the local language/script of the country that it is most spoken in.`;

  const graderSchema = {
    name: "language_consensus",
    strict: true,
    schema: {
      type: "object",
      properties: {
        local_language_name: { type: "string" }
      },
      required: ["local_language_name"],
      additionalProperties: false
    }
  };

  console.log(`\nRunning Grader ${GRADER_MODEL.name} for ${lang.name}`);
  console.log(`Model: ${GRADER_MODEL.name}`);
  console.log(`Prompt: ${graderPrompt}`);

  const graderResult = await callModel(GRADER_MODEL.id, graderPrompt, graderSchema);
  
  console.log(`Response: ${graderResult.response}`);
  console.log(`Cost: $${graderResult.cost.toFixed(6)}`);
  
  let finalEndonym = "";
  try {
    const parsed = JSON.parse(graderResult.response);
    finalEndonym = parsed.local_language_name || "";
  } catch (e) {
    console.error(`Failed to parse grader response for ${lang.name}`, e);
    finalEndonym = "ERROR";
  }

  const totalCost = translationResults.reduce((sum, r) => sum + r.cost, 0) + graderResult.cost;

  return {
    language: lang,
    translations: translationResults,
    consensus: graderResult,
    totalCost,
    finalEndonym
  };
}

async function run() {
  logToConsole("Starting script...");
  
  // Get languages
  const languages = db.prepare(`SELECT * FROM ${tableName} WHERE terminology_code IS NOT NULL AND terminology_code != ''`).all() as LanguageRow[];
  logToConsole(`Found ${languages.length} languages to process.`);

  if (languages.length === 0) {
    logToConsole("No languages found. Exiting.");
    return;
  }

  // 1. Run Test
  const testLang = languages[Math.floor(Math.random() * languages.length)]; // Take a random language to test
  if (!testLang) {
    logToConsole("Error: No languages available for test.");
    return;
  }
  logToConsole(`Running test on language: ${testLang.name}...`);
  
  const testResult = await processLanguage(testLang);
  
  logToConsole("Test Run Complete.");
  console.log("---------------------------------------------------");
  console.log(`Language: ${testResult.language.name}`);
  
  testResult.translations.forEach((t, i) => {
    console.log(`Req${i+1}`);
    console.log(`Model: ${t.model}`);
    console.log(`Cost: $${t.cost.toFixed(6)}`);
  });
  
  console.log(`Req4 (Grader)`);
  console.log(`Model: ${testResult.consensus?.model}`);
  console.log(`Cost: $${testResult.consensus?.cost.toFixed(6)}`);
  
  console.log(`\nTotal cost for 1 ${testResult.language.name}: $${testResult.totalCost.toFixed(6)}`);
  
  const estimatedTotalCost = testResult.totalCost * languages.length;
  console.log(`Estimated total cost for ${languages.length} languages: $${estimatedTotalCost.toFixed(4)}`);
  console.log("---------------------------------------------------");

  // Ask for confirmation
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await new Promise<string>(resolve => {
    rl.question('Do you want to proceed with all languages? (yes/no): ', resolve);
  });
  rl.close();

  if (answer.trim().toLowerCase() !== 'yes') {
    logToConsole("User aborted.");
    process.exit(0);
  }

  logToConsole("Proceeding with all languages...");

  // 2. Run All with throttling
  const results: ProcessResult[] = [];
  const promises: Promise<void>[] = [];

  // Prepare CSV Writer
  const csvStream = fs.createWriteStream(finalCsvPath);
  csvStream.write("id,name,endonym\n");

  for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    if (!lang) continue;
    
    // Throttle: wait 10ms before firing next request
    await new Promise(resolve => setTimeout(resolve, 20));

    const p = processLanguage(lang).then(result => {
      organizedResults.push({
        language: result.language.name,
        code: result.language.code,
        final_endonym: result.finalEndonym,
        cost: result.totalCost,
        details: {
          translations: result.translations.map(t => ({ model: t.model, response: t.response })),
          grader: result.consensus?.response
        }
      });
      
      // Write to CSV immediately
      const csvLine = `${result.language.id},"${result.language.name}","${result.finalEndonym.replace(/"/g, '""')}"\n`;
      csvStream.write(csvLine);
      
      // Progress log every 10
      if ((organizedResults.length) % 10 === 0) {
        process.stdout.write('.');
      }
    }).catch(err => {
        console.error(`Error processing ${lang.name}:`, err);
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
