import Database from 'better-sqlite3';
import * as fs from 'fs';

export interface CountryRow {
  id: number;
  alpha2: string;
  alpha3: string;
  name_english: string;
  name_local: string;
}

export interface LanguageRow {
  name: string;
  code: string;
  terminology_code: string;
  bibliographic_code: string;
  two_letter_code: string;
  endonym: string;
}

export interface LanguageScriptRow {
  language: string;
  script_variant: string;
  script_name_local: string;
  language_in_script: string;
}

type DatabaseType = ReturnType<typeof Database>;

let dbInstance: DatabaseType | null = null;

function getDb(): DatabaseType {
  if (dbInstance) return dbInstance;

  const dbPath = process.env.DATABASE_PATH;
  if (!dbPath) {
    throw new Error('DATABASE_PATH environment variable is not set');
  }

  if (!fs.existsSync(dbPath)) {
    throw new Error(`Database file not found at ${dbPath}`);
  }

  dbInstance = new Database(dbPath, { fileMustExist: true });
  return dbInstance;
}

export function getCountries(): CountryRow[] {
  return getDb().prepare('SELECT * FROM country').all() as CountryRow[];
}

export function getLanguages(): LanguageRow[] {
  return getDb().prepare('SELECT * FROM language').all() as LanguageRow[];
}

export function getLanguagesWithTerminologyCode(): LanguageRow[] {
  return getDb().prepare(
    `SELECT * FROM language WHERE terminology_code IS NOT NULL AND terminology_code != ''`
  ).all() as LanguageRow[];
}

export function getLanguageScripts(): LanguageScriptRow[] {
  return getDb().prepare('SELECT * FROM language_script').all() as LanguageScriptRow[];
}

export interface LanguageScriptWithLangRow extends LanguageScriptRow {
  language_name: string;
  language_endonym: string;
}

export function getLanguageScriptsNeedingLocalNames(): LanguageScriptWithLangRow[] {
  return getDb().prepare(`
    SELECT 
      ls.language,
      ls.script_variant,
      ls.script_name_local,
      ls.language_in_script,
      l.name as language_name,
      l.endonym as language_endonym
    FROM language_script ls
    JOIN language l ON ls.language = l.code
    WHERE (ls.script_name_local IS NULL OR ls.script_name_local = '')
       OR (ls.language_in_script IS NULL OR ls.language_in_script = '')
  `).all() as LanguageScriptWithLangRow[];
}
