import { OpenRouter } from '@openrouter/sdk';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import * as crypto from 'crypto';

const OUTPUT_PATH = process.env.OUTPUT_PATH;
if (!OUTPUT_PATH) {
  throw new Error('OUTPUT_PATH environment variable is not set');
}

export interface ModelConfig {
  id: string;
  name: string;
}

export interface AugmentConfig<TInput, TOutput> {
  name: string;
  models: ModelConfig[];
  grader?: ModelConfig;
  prompt: (input: TInput) => string;
  graderPrompt?: (input: TInput, responses: ModelResponse[]) => string;
  schema: object;
  graderSchema?: object;
  parseOutput: (response: string) => TOutput;
  parseGraderOutput?: (response: string) => TOutput;
  formatCsvRow: (input: TInput, output: TOutput) => string;
  csvHeader: string;
  logLevel?: LogLevel;
  throttleMs?: number;
  maxTokens?: number;
  costRetryAttempts?: number;
  costRetryDelayMs?: number;
}

export interface ModelResponse {
  model: string;
  modelName: string;
  response: string;
  raw: any;
  cost: number;
  inputTokens: number;
  outputTokens: number;
  generationId: string;
  error?: string;
}

export interface ProcessResult<TInput, TOutput> {
  input: TInput;
  responses: ModelResponse[];
  graderResponse: ModelResponse | undefined;
  finalOutput: TOutput;
  totalCost: number;
  error?: string;
}

export type LogLevel = 'minimal' | 'standard' | 'verbose';

interface LogStreams {
  requests: fs.WriteStream;
  results: fs.WriteStream;
}

export class LLMAugmenter<TInput, TOutput> {
  private config: Required<Omit<AugmentConfig<TInput, TOutput>, 'grader' | 'graderPrompt' | 'graderSchema' | 'parseGraderOutput'>> & 
    Pick<AugmentConfig<TInput, TOutput>, 'grader' | 'graderPrompt' | 'graderSchema' | 'parseGraderOutput'>;
  private openrouter: OpenRouter;
  private runDir: string;
  private logStreams?: LogStreams;
  private promptHash: string;
  private processedCount = 0;

  constructor(config: AugmentConfig<TInput, TOutput>) {
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey) {
      throw new Error("OPENROUTER_API_KEY environment variable is not set.");
    }

    this.openrouter = new OpenRouter({ apiKey: openRouterApiKey });
    
    this.config = {
      logLevel: 'standard',
      throttleMs: 20,
      maxTokens: 3000,
      costRetryAttempts: 5,
      costRetryDelayMs: 400,
      ...config,
    };

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.runDir = path.join(OUTPUT_PATH!, `${config.name}_${timestamp}`);

    this.promptHash = this.computePromptHash();
  }

  private computePromptHash(): string {
    const testInput = {} as TInput;
    const promptTemplate = this.config.prompt.toString();
    const schemaStr = JSON.stringify(this.config.schema);
    const modelsStr = this.config.models.map(m => m.id).join(',');
    const graderStr = this.config.grader?.id || '';
    return crypto.createHash('sha256')
      .update(promptTemplate + schemaStr + modelsStr + graderStr)
      .digest('hex')
      .substring(0, 16);
  }

  private initLogging(): void {
    if (!fs.existsSync(this.runDir)) {
      fs.mkdirSync(this.runDir, { recursive: true });
    }

    const requestsPath = path.join(this.runDir, 'requests.csv');
    const resultsPath = path.join(this.runDir, 'results.csv');
    const metadataPath = path.join(this.runDir, 'metadata.json');

    this.logStreams = {
      requests: fs.createWriteStream(requestsPath, { flags: 'a' }),
      results: fs.createWriteStream(resultsPath, { flags: 'a' }),
    };

    const metadata = {
      name: this.config.name,
      promptHash: this.promptHash,
      startedAt: new Date().toISOString(),
      models: this.config.models.map(m => ({ id: m.id, name: m.name })),
      grader: this.config.grader ? { id: this.config.grader.id, name: this.config.grader.name } : null,
      settings: {
        logLevel: this.config.logLevel,
        throttleMs: this.config.throttleMs,
        maxTokens: this.config.maxTokens,
      },
      prompts: {
        main: this.config.prompt.toString(),
        grader: this.config.graderPrompt?.toString() || null,
      },
      schemas: {
        main: this.config.schema,
        grader: this.config.graderSchema || null,
      },
      csvHeader: this.config.csvHeader,
    };
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    this.logStreams.requests.write('timestamp,model,input_vars,response,cost,error\n');
    this.logStreams.results.write(this.config.csvHeader + '\n');
  }

  private escCsv(val: any): string {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  private logRequest(model: string, inputVars: string, response: string, cost: number, error?: string): void {
    if (!this.logStreams) return;
    
    const timestamp = new Date().toISOString();
    const row = [
      timestamp,
      model,
      this.escCsv(inputVars),
      this.escCsv(response),
      cost.toFixed(8),
      error || ''
    ].join(',');
    
    this.logStreams.requests.write(row + '\n');
  }

  private logResult(row: string): void {
    if (!this.logStreams) return;
    this.logStreams.results.write(row + '\n');
  }

  private log(message: string, level: LogLevel = 'standard'): void {
    const levels: LogLevel[] = ['minimal', 'standard', 'verbose'];
    if (levels.indexOf(level) <= levels.indexOf(this.config.logLevel)) {
      console.log(`[${new Date().toISOString()}] ${message}`);
    }
  }

  private async fetchCost(generationId: string): Promise<number> {
    if (!generationId) return 0;

    for (let attempt = 0; attempt < this.config.costRetryAttempts; attempt++) {
      try {
        await new Promise(resolve => setTimeout(resolve, this.config.costRetryDelayMs));
        const genStats = await this.openrouter.generations.getGeneration({ id: generationId });
        if (genStats?.data?.totalCost !== undefined) {
          return genStats.data.totalCost;
        }
      } catch {
        // Silent retry
      }
    }
    return 0;
  }

  private async callModel(modelConfig: ModelConfig, prompt: string, schema: object, inputVars: string): Promise<ModelResponse> {
    try {
      const completion = await this.openrouter.chat.send({
        model: modelConfig.id,
        messages: [{ role: 'user', content: prompt }],
        maxTokens: this.config.maxTokens,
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
      const usage: any = completion.usage;
      const inputTokens = usage?.promptTokens || usage?.prompt_tokens || 0;
      const outputTokens = usage?.completionTokens || usage?.completion_tokens || 0;
      
      // @ts-ignore
      const generationId = completion.id || '';
      const cost = await this.fetchCost(generationId);

      this.logRequest(modelConfig.id, inputVars, content, cost);

      return {
        model: modelConfig.id,
        modelName: modelConfig.name,
        response: content,
        raw: completion,
        cost,
        inputTokens,
        outputTokens,
        generationId
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.logRequest(modelConfig.id, inputVars, '', 0, errorMsg);
      
      return {
        model: modelConfig.id,
        modelName: modelConfig.name,
        response: JSON.stringify({ error: "Failed to fetch" }),
        raw: error,
        cost: 0,
        inputTokens: 0,
        outputTokens: 0,
        generationId: '',
        error: errorMsg
      };
    }
  }

  async processItem(input: TInput, inputIdentifier: string): Promise<ProcessResult<TInput, TOutput>> {
    const prompt = this.config.prompt(input);
    const responses: ModelResponse[] = [];

    for (let i = 0; i < this.config.models.length; i++) {
      const model = this.config.models[i];
      if (!model) continue;

      this.log(`  Model ${i + 1}/${this.config.models.length}: ${model.name}`, 'verbose');
      
      const result = await this.callModel(model, prompt, this.config.schema, inputIdentifier);
      responses.push(result);
      
      this.log(`    Response: ${result.response.substring(0, 100)}...`, 'verbose');
      this.log(`    Cost: $${result.cost.toFixed(6)}`, 'verbose');
    }

    let graderResponse: ModelResponse | undefined;
    let finalOutput: TOutput;

    if (this.config.grader && this.config.graderPrompt && this.config.graderSchema && this.config.parseGraderOutput) {
      const graderPrompt = this.config.graderPrompt(input, responses);
      
      this.log(`  Running grader: ${this.config.grader.name}`, 'verbose');
      
      graderResponse = await this.callModel(
        this.config.grader, 
        graderPrompt, 
        this.config.graderSchema, 
        inputIdentifier + '_grader'
      );

      try {
        finalOutput = this.config.parseGraderOutput(graderResponse.response);
      } catch (e) {
        finalOutput = this.config.parseOutput(responses[0]?.response || '{}');
      }
    } else {
      try {
        finalOutput = this.config.parseOutput(responses[0]?.response || '{}');
      } catch (e) {
        finalOutput = {} as TOutput;
      }
    }

    const totalCost = responses.reduce((sum, r) => sum + r.cost, 0) + (graderResponse?.cost || 0);

    return {
      input,
      responses,
      graderResponse,
      finalOutput,
      totalCost
    };
  }

  async runTest(testInput: TInput, testIdentifier: string): Promise<ProcessResult<TInput, TOutput>> {
    this.log(`Running test on: ${testIdentifier}`);
    return this.processItem(testInput, testIdentifier);
  }

  printTestSummary(result: ProcessResult<TInput, TOutput>, totalItems: number): void {
    console.log('\n' + '='.repeat(60));
    console.log('TEST RUN SUMMARY');
    console.log('='.repeat(60));
    
    result.responses.forEach((r, i) => {
      console.log(`\nModel ${i + 1}: ${r.modelName}`);
      console.log(`  Response: ${r.response}`);
      console.log(`  Cost: $${r.cost.toFixed(6)}`);
    });

    if (result.graderResponse) {
      console.log(`\nGrader: ${result.graderResponse.modelName}`);
      console.log(`  Response: ${result.graderResponse.response}`);
      console.log(`  Cost: $${result.graderResponse.cost.toFixed(6)}`);
    }

    console.log('\n' + '-'.repeat(60));
    console.log(`Final Output: ${JSON.stringify(result.finalOutput)}`);
    console.log(`Total Cost for 1 item: $${result.totalCost.toFixed(6)}`);
    console.log(`Estimated Total Cost for ${totalItems} items: $${(result.totalCost * totalItems).toFixed(4)}`);
    console.log('='.repeat(60) + '\n');
  }

  async confirmProceed(): Promise<boolean> {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise<string>(resolve => {
      rl.question('Do you want to proceed with all items? (yes/no): ', resolve);
    });
    rl.close();

    return answer.trim().toLowerCase() === 'yes';
  }

  async run(items: TInput[], getIdentifier: (item: TInput) => string): Promise<void> {
    this.log(`Starting ${this.config.name}...`);
    this.log(`Found ${items.length} items to process.`);
    this.log(`Models: ${this.config.models.map(m => m.name).join(', ')}`);
    if (this.config.grader) {
      this.log(`Grader: ${this.config.grader.name}`);
    }
    this.log(`Prompt hash: ${this.promptHash}`);

    if (items.length === 0) {
      this.log("No items to process. Exiting.");
      return;
    }

    const testItem = items[Math.floor(Math.random() * items.length)];
    if (!testItem) {
      this.log("Error: No test item available.");
      return;
    }

    const testResult = await this.runTest(testItem, getIdentifier(testItem));
    this.printTestSummary(testResult, items.length);

    if (!await this.confirmProceed()) {
      this.log("User aborted.");
      return;
    }

    this.initLogging();
    this.log("Proceeding with all items...");
    this.log(`Output directory: ${this.runDir}`);

    const promises: Promise<void>[] = [];
    let completedCount = 0;
    let totalCost = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;

      await new Promise(resolve => setTimeout(resolve, this.config.throttleMs));

      const identifier = getIdentifier(item);
      this.log(`Firing ${i + 1}/${items.length}: ${identifier}`, 'verbose');

      const p = this.processItem(item, identifier)
        .then(result => {
          completedCount++;
          totalCost += result.totalCost;
          
          const csvRow = this.config.formatCsvRow(result.input, result.finalOutput);
          this.logResult(csvRow);

          if (this.config.logLevel !== 'minimal' && completedCount % 10 === 0) {
            process.stdout.write(`\r  Progress: ${completedCount}/${items.length} | Cost: $${totalCost.toFixed(4)}`);
          }
        })
        .catch(err => {
          completedCount++;
          console.error(`\nError processing ${identifier}:`, err);
        });

      promises.push(p);
    }

    this.log("\nAll requests fired. Waiting for completion...");
    await Promise.all(promises);

    if (this.logStreams) {
      this.logStreams.requests.end();
      this.logStreams.results.end();
    }

    console.log('\n');
    this.log("Done!");
    this.log(`Total items processed: ${completedCount}`);
    this.log(`Total cost: $${totalCost.toFixed(4)}`);
    this.log(`Results saved to: ${this.runDir}`);
  }
}

export const DEFAULT_MODELS: ModelConfig[] = [
  { id: 'openai/gpt-5.1', name: 'GPT-5.1' },
  { id: 'anthropic/claude-opus-4.5', name: 'Claude Opus 4.5' },
  { id: 'google/gemini-3-pro-preview', name: 'Gemini 3 Pro' }
];

export const GRADER_MODEL: ModelConfig = { 
  id: 'openai/gpt-5.1', 
  name: 'GPT-5.1 (Grader)' 
};

export function createSchema(
  name: string, 
  properties: Record<string, object>, 
  required: string[]
): object {
  return {
    name,
    strict: true,
    schema: {
      type: "object",
      properties,
      required,
      additionalProperties: false
    }
  };
}

