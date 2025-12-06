#!/usr/bin/env tsx
/**
 * Script to flatten nested translation JSON files into dot-notation keys
 * 
 * Converts:
 *   { "calculator": { "mortgage": { "title": "..." } } }
 * To:
 *   { "calculator.mortgage.title": "..." }
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface TranslationObject {
  [key: string]: string | TranslationObject;
}

interface FlatTranslations {
  [key: string]: string;
}

/**
 * Recursively flatten a nested object into dot-notation keys
 */
function flattenObject(
  obj: TranslationObject,
  prefix: string = '',
  result: FlatTranslations = {}
): FlatTranslations {
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'string') {
      result[newKey] = value;
    } else if (typeof value === 'object' && value !== null) {
      flattenObject(value, newKey, result);
    }
  }

  return result;
}

/**
 * Convert flat object back to nested structure (for unflattening if needed)
 */
function unflattenObject(flat: FlatTranslations): TranslationObject {
  const result: TranslationObject = {};

  for (const [key, value] of Object.entries(flat)) {
    const keys = key.split('.');
    let current: TranslationObject = result;

    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in current) || typeof current[k] !== 'object') {
        current[k] = {};
      }
      current = current[k] as TranslationObject;
    }

    current[keys[keys.length - 1]] = value;
  }

  return result;
}

/**
 * Main function
 */
function main() {
  const translationsDir = path.join(__dirname, '..', 'translations');
  const enFile = path.join(translationsDir, 'en.json');

  if (!fs.existsSync(enFile)) {
    console.error(`Error: ${enFile} not found`);
    process.exit(1);
  }

  console.log('Reading translation file...');
  const content = fs.readFileSync(enFile, 'utf-8');
  const translations: TranslationObject = JSON.parse(content);

  console.log('Flattening translations...');
  const flattened = flattenObject(translations);

  // Create backup
  const backupFile = path.join(translationsDir, 'en.json.nested.backup');
  console.log(`Creating backup: ${backupFile}`);
  fs.writeFileSync(backupFile, content, 'utf-8');

  // Sort keys alphabetically for easier reading
  const sortedKeys = Object.keys(flattened).sort();
  const sortedFlattened: FlatTranslations = {};
  for (const key of sortedKeys) {
    sortedFlattened[key] = flattened[key];
  }

  // Write flattened file
  console.log('Writing flattened file...');
  fs.writeFileSync(
    enFile,
    JSON.stringify(sortedFlattened, null, 2) + '\n',
    'utf-8'
  );

  const originalKeys = countKeys(translations);
  const flattenedKeys = Object.keys(flattened).length;

  console.log('\n✅ Flattening complete!');
  console.log(`   Original nested keys: ${originalKeys}`);
  console.log(`   Flattened keys: ${flattenedKeys}`);
  console.log(`   Backup saved to: ${backupFile}`);
  console.log(`\n   Example keys:`);
  console.log(`   - ${sortedKeys.slice(0, 3).join('\n   - ')}`);
  if (sortedKeys.length > 3) {
    console.log(`   - ... and ${sortedKeys.length - 3} more`);
  }
}

/**
 * Count total keys in nested object
 */
function countKeys(obj: TranslationObject): number {
  let count = 0;
  for (const value of Object.values(obj)) {
    if (typeof value === 'string') {
      count++;
    } else if (typeof value === 'object' && value !== null) {
      count += countKeys(value);
    }
  }
  return count;
}

// Run the script
main();

