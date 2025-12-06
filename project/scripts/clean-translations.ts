#!/usr/bin/env tsx
/**
 * Script to clean translation files by removing:
 * - Tailwind CSS classes
 * - Code snippets and expressions
 * - TypeScript/JavaScript type annotations
 * - Variable names and identifiers
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface TranslationObject {
  [key: string]: string | TranslationObject;
}

/**
 * Check if a string value is a Tailwind CSS class
 */
function isTailwindClass(value: string): boolean {
  // Must contain multiple Tailwind-like patterns to be considered a class string
  // Single words like "flex" or "grid" alone might be legitimate text
  const tailwindPatterns = [
    // Sizing patterns (very specific)
    /\b(h-\d+|w-\d+|min-h-|min-w-|max-h-|max-w-|size-\d+)/,
    // Spacing patterns (very specific)
    /\b(p-\d+|px-\d+|py-\d+|pt-\d+|pb-\d+|pl-\d+|pr-\d+|m-\d+|mx-\d+|my-\d+|mt-\d+|mb-\d+|ml-\d+|mr-\d+|gap-\d+|space-[xy]-\d+)/,
    // Color patterns (very specific)
    /\b(bg-\w+(-\d+)?(\/\d+)?|text-\w+(-\d+)?|border-\w+(-\d+)?)/,
    // Typography patterns
    /\b(text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl)|font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)|leading-\w+|tracking-\w+)/,
    // Border patterns
    /\b(rounded(-(sm|md|lg|xl|2xl|full))?|border(-\d+)?)/,
    // Effects patterns
    /\b(shadow-|opacity-\d+|blur-|brightness-|contrast-)/,
    // Transition patterns
    /\b(transition-|duration-\d+|ease-\w+|delay-\d+)/,
    // Transform patterns
    /\b(scale-|rotate-|translate-[xy]-\d+|skew-)/,
    // Positioning patterns
    /\b(top-\d+|right-\d+|bottom-\d+|left-\d+|inset-\d+|z-\d+)/,
    // Display patterns
    /\b(overflow-|overflow-x-|overflow-y-)/,
    // Flexbox/Grid patterns
    /\b(items-|justify-|content-|self-|place-)/,
    // Common utility combinations
    /\b(flex-\d+|flex-col|flex-row|flex-wrap|flex-nowrap)/,
    /\b(grid-cols-\d+|grid-rows-\d+|col-span-\d+|row-span-\d+)/,
  ];

  // Count how many Tailwind patterns are found
  const patternCount = tailwindPatterns.filter(pattern => pattern.test(value)).length;
  
  // If it contains 2+ Tailwind patterns, it's likely a class string
  // OR if it's a single standalone Tailwind utility word at the start
  if (patternCount >= 2) {
    return true;
  }
  
  // Check for standalone Tailwind utilities that are clearly classes
  const standaloneClasses = /^(absolute|relative|fixed|sticky|flex|grid|block|inline|hidden|container|mx-auto|my-auto|w-full|h-full|antialiased|subpixel-antialiased)$/;
  if (standaloneClasses.test(value.trim())) {
    return true;
  }
  
  return false;
}

/**
 * Check if a string value is code (not translatable text)
 */
function isCode(value: string): boolean {
  // Code patterns
  const codePatterns = [
    // Operators and expressions
    /[&|?!=<>:;(){}[\]]/,
    // TypeScript/JavaScript types
    /\b(Array|Boolean|String|Number|Object|Function|Promise|void|any|unknown|never)\b/,
    // Variable declarations
    /\b(const|let|var|function|class|interface|type|enum)\b/,
    // Common code patterns
    /\.(map|filter|reduce|forEach|find|some|every)/,
    // Template literals or code snippets
    /\$\{|`|'|"|\\/,
    // Function calls
    /\(\)|=>/,
    // Type annotations
    /:\s*(string|number|boolean|object|array)/i,
    // Prisma/TypeScript patterns
    /\b(Prisma|React|ComponentProps|VariantProps|ExtArgs|Utils|GetLogType|DefaultSelection|SelectField)\b/,
    // Common code identifiers
    /\b(createdAt|startTime|confirmPassword|allmodelstostringindex)\b/i,
  ];

  return codePatterns.some(pattern => pattern.test(value));
}

/**
 * Check if a string looks like a CSS class string (multiple space-separated classes)
 */
function isClassString(value: string): boolean {
  // If it contains multiple space-separated words that look like classes
  const parts = value.trim().split(/\s+/);
  if (parts.length >= 3) {
    // Count how many parts look like Tailwind classes
    const classLikeParts = parts.filter(part => {
      // Check for Tailwind patterns
      return /^(h-\d+|w-\d+|p-\d+|m-\d+|flex|grid|absolute|relative|bg-|text-|border-|rounded|shadow|opacity-|transition|scale-|rotate-|translate-|top-|right-|bottom-|left-|z-\d+|items-|justify-|gap-\d+|space-|container|mx-auto|my-auto|w-full|h-full)/.test(part);
    }).length;
    
    // If at least 2 parts look like classes, it's likely a class string
    return classLikeParts >= 2;
  }
  return false;
}

/**
 * Check if a value should be removed
 */
function shouldRemove(value: string): boolean {
  // Empty or whitespace only
  if (!value || !value.trim()) {
    return false; // Keep empty strings, let user decide
  }

  // Check if it's a Tailwind class
  if (isTailwindClass(value)) {
    return true;
  }

  // Check if it's a class string
  if (isClassString(value)) {
    return true;
  }

  // Check if it's code
  if (isCode(value)) {
    return true;
  }

  // Check for common non-translatable patterns (but be more careful)
  if (
    // Looks like a file path or URL
    /^(\/|\.\/|\.\.\/|http|www\.)/.test(value) ||
    // Looks like a number with units (CSS) - but only if it's just the number+unit
    /^\d+(px|em|rem|%|vh|vw)$/.test(value.trim())
  ) {
    return true;
  }
  
  // Don't remove single words that could be legitimate text
  // Only remove if they're clearly part of a class string context

  return false;
}

/**
 * Recursively clean translation object
 */
function cleanTranslations(obj: TranslationObject, path: string[] = []): TranslationObject {
  const cleaned: TranslationObject = {};

  for (const [key, value] of Object.entries(obj)) {
    const currentPath = [...path, key];

    if (typeof value === 'string') {
      if (!shouldRemove(value)) {
        cleaned[key] = value;
      } else {
        console.log(`Removed: ${currentPath.join('.')} = "${value}"`);
      }
    } else if (typeof value === 'object' && value !== null) {
      const cleanedNested = cleanTranslations(value, currentPath);
      // Only keep the nested object if it has at least one property
      if (Object.keys(cleanedNested).length > 0) {
        cleaned[key] = cleanedNested;
      } else {
        console.log(`Removed empty object: ${currentPath.join('.')}`);
      }
    }
  }

  return cleaned;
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

  console.log('Cleaning translations...');
  const cleaned = cleanTranslations(translations);

  // Create backup
  const backupFile = path.join(translationsDir, 'en.json.backup');
  console.log(`Creating backup: ${backupFile}`);
  fs.writeFileSync(backupFile, content, 'utf-8');

  // Write cleaned file
  console.log('Writing cleaned file...');
  fs.writeFileSync(
    enFile,
    JSON.stringify(cleaned, null, 2) + '\n',
    'utf-8'
  );

  const originalKeys = countKeys(translations);
  const cleanedKeys = countKeys(cleaned);
  const removed = originalKeys - cleanedKeys;

  console.log('\n✅ Cleaning complete!');
  console.log(`   Original keys: ${originalKeys}`);
  console.log(`   Remaining keys: ${cleanedKeys}`);
  console.log(`   Removed: ${removed}`);
  console.log(`   Backup saved to: ${backupFile}`);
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

