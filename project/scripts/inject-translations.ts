#!/usr/bin/env tsx
/**
 * Script to replace hardcoded text strings in source files with translation keys
 * 
 * Scans .tsx and .ts files for hardcoded strings that exist in the translation file
 * and replaces them with t('translation.key') calls
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { glob } from 'glob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface TranslationFile {
  [key: string]: string;
}

interface Replacement {
  original: string;
  replacement: string;
  key: string;
  file: string;
  line: number;
}

/**
 * Create a reverse map: text -> translation key (with normalization)
 */
function createTextToKeyMap(translations: TranslationFile): Map<string, string> {
  const map = new Map<string, string>();
  
  for (const [key, text] of Object.entries(translations)) {
    if (!text || typeof text !== 'string') continue;
    
    // Store exact match
    const normalized = text.trim();
    if (normalized && normalized.length >= 2) {
      map.set(text, key);
      map.set(normalized, key);
      // Also store without trailing periods/spaces
      const trimmed = normalized.replace(/[.\s]+$/, '');
      if (trimmed !== normalized) {
        map.set(trimmed, key);
      }
    }
  }
  
  return map;
}

/**
 * Check if a string should be replaced (not technical/configuration)
 */
function shouldReplace(text: string): boolean {
  if (!text || text.trim().length < 2) return false;

  const trimmed = text.trim();
  
  // Skip technical strings
  const technicalPatterns = [
    /^(className|id|href|src|alt|aria-|data-|on[A-Z])/i,
    /^(http|https|www\.|\/|\.\/|\.\.\/)/,
    /^(Access-Control|Content-Type|Authorization)/i,
    /^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)$/i,
    /^(Mobile|Desktop)\s+(Chrome|Firefox|Safari|Edge)$/i,
    /^(Pixel|iPhone|iPad|Android)/i,
    /^[a-z]+(-[a-z]+)*$/, // CSS classes
    /^\d+(px|em|rem|%|vh|vw)$/,
    /^[A-Z][a-zA-Z]*$/, // Single PascalCase (component names)
    /^[a-z][a-zA-Z0-9]*$/, // Single camelCase (variables)
  ];

  for (const pattern of technicalPatterns) {
    if (pattern.test(trimmed)) {
      return false;
    }
  }

  // Must contain at least one letter
  if (!/[a-zA-Z]/.test(trimmed)) return false;

  return true;
}

/**
 * Find and replace strings in a file
 */
function processFile(
  filePath: string,
  textToKeyMap: Map<string, string>,
  isDryRun: boolean = false
): Replacement[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const replacements: Replacement[] = [];
  let modifiedContent = content;

  // Check if file already uses translations
  const hasTranslations = 
    content.includes('useTranslations') || 
    content.includes('getTranslations') ||
    content.includes("from 'next-intl'") ||
    content.includes('from "next-intl"');

  // Determine if it's a server component
  const isServerComponent = 
    content.includes('export default async function') ||
    content.includes('export async function');

  // Find all string literals in the file (both single and double quotes)
  // Handle both single-line and multi-line strings
  const stringPattern = /(["'])((?:(?=(\\?))\3.)*?)\1/gs;
  const matches: Array<{
    fullMatch: string;
    quote: string;
    text: string;
    index: number;
    context: string;
  }> = [];

  let match;
  while ((match = stringPattern.exec(content)) !== null) {
    const quote = match[1];
    const text = match[2];
    const index = match.index;
    
    // Get context (100 chars before for better detection)
    const contextStart = Math.max(0, index - 100);
    const context = content.substring(contextStart, index);
    
    // Skip if it's in a comment
    const beforeMatch = content.substring(Math.max(0, index - 200), index);
    const linesBefore = beforeMatch.split('\n');
    const lastLine = linesBefore[linesBefore.length - 1];
    if (lastLine.trim().startsWith('//') || lastLine.includes('/*')) {
      continue;
    }
    
    // Skip if it's already a translation call
    if (context.includes("t('") || context.includes('t("') || context.includes('t(`') || 
        context.includes("=t('") || context.includes('=t("')) {
      continue;
    }
    
    // Skip if it's an import/require
    if (context.match(/from\s+["']|require\s*\(["']|import\s+.*from\s+["']/)) {
      continue;
    }
    
    // Skip if it's a URL or path
    if (/^(http|https|www\.|\/|\.\/|\.\.\/|mailto:|tel:)/.test(text.trim())) {
      continue;
    }
    
    // Skip if it's a CSS class or technical string
    if (!shouldReplace(text)) {
      continue;
    }
    
    matches.push({
      fullMatch: match[0],
      quote,
      text,
      index,
      context,
    });
  }
  
  // Also find multi-line text in JSX paragraphs
  // Match: <p>...text across multiple lines...</p>
  const paragraphPattern = /<p[^>]*>\s*([^<{]+(?:[^<{]*\n[^<{]*)*?)\s*<\/p>/gs;
  while ((match = paragraphPattern.exec(content)) !== null) {
    const text = match[1].trim();
    // Normalize whitespace (collapse multiple spaces/newlines to single space)
    const normalized = text.replace(/\s+/g, ' ').trim();
    
    if (normalized && normalized.length > 20 && !text.includes('{') && shouldReplace(normalized)) {
      // Check if already translated
      const beforeText = content.substring(Math.max(0, match.index - 50), match.index);
      if (!beforeText.includes('t(') && !beforeText.includes('{t(')) {
        matches.push({
          fullMatch: match[0],
          quote: '"',
          text: normalized,
          index: match.index,
          context: beforeText,
        });
      }
    }
  }

  // Process matches in reverse order to preserve indices
  for (let i = matches.length - 1; i >= 0; i--) {
    const match = matches[i];
    const text = match.text.trim();
    
    // Try to find in translation map
    let key = textToKeyMap.get(text);
    if (!key) {
      // Try normalized versions
      const normalized = text.replace(/\s+/g, ' ').trim();
      key = textToKeyMap.get(normalized);
    }
    
    if (key) {
      const line = content.substring(0, match.index).split('\n').length;
      
      // Determine replacement based on context
      let replacement: string;
      const beforeText = content.substring(Math.max(0, match.index - 100), match.index);
      
      // Check if it's in a JSX attribute
      if (beforeText.match(/\w+\s*=\s*$/)) {
        // JSX attribute: description="text" -> description={t('key')}
        replacement = `{t('${key}')}`;
      } else if (beforeText.match(/>\s*$/)) {
        // JSX text content: >text< -> {t('key')}
        replacement = `{t('${key}')}`;
      } else if (beforeText.match(/:\s*$/)) {
        // Object property: title: "text" -> title: t('key')
        replacement = `t('${key}')`;
      } else {
        // Default: just replace the string
        replacement = `t('${key}')`;
      }
      
      replacements.push({
        original: text.substring(0, 60) + (text.length > 60 ? '...' : ''),
        replacement,
        key,
        file: filePath,
        line,
      });

      if (!isDryRun) {
        // Replace the match
        modifiedContent = modifiedContent.substring(0, match.index) +
          replacement +
          modifiedContent.substring(match.index + match.fullMatch.length);
      }
    }
  }

  // Add translation import and hook if needed
  if (!isDryRun && replacements.length > 0 && !hasTranslations) {
    // Add import
    const importStatement = isServerComponent
      ? "import { getTranslations } from 'next-intl/server';"
      : "import { useTranslations } from 'next-intl';";
    
    // Find last import statement
    const importLines = modifiedContent.match(/^import .+ from ['"].+['"];?$/gm);
    if (importLines && importLines.length > 0) {
      const lastImport = importLines[importLines.length - 1];
      const lastImportIndex = modifiedContent.lastIndexOf(lastImport);
      const insertIndex = lastImportIndex + lastImport.length;
      modifiedContent = modifiedContent.slice(0, insertIndex) + 
        '\n' + importStatement + 
        modifiedContent.slice(insertIndex);
    } else {
      // No imports, add at top
      modifiedContent = importStatement + '\n' + modifiedContent;
    }

    // Add translation hook call
    const hookCall = isServerComponent
      ? '  const t = await getTranslations();'
      : '  const t = useTranslations();';
    
    // Find function body start
    const functionMatch = modifiedContent.match(/(export\s+default\s+)?(async\s+)?function\s+\w+\s*\([^)]*\)\s*{/);
    if (functionMatch) {
      const functionIndex = modifiedContent.indexOf(functionMatch[0]) + functionMatch[0].length;
      const afterFunction = modifiedContent.substring(functionIndex);
      const firstLineMatch = afterFunction.match(/^\s*\n(\s*)/);
      if (firstLineMatch) {
        const insertIndex = functionIndex + firstLineMatch[0].length;
        modifiedContent = modifiedContent.slice(0, insertIndex) +
          hookCall + '\n' +
          modifiedContent.slice(insertIndex);
      }
    }
  }

  // Write modified content if not dry run
  if (!isDryRun && replacements.length > 0) {
    fs.writeFileSync(filePath, modifiedContent, 'utf-8');
  }

  return replacements;
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run') || args.includes('-d');
  const specificFile = args.find(arg => !arg.startsWith('--') && !arg.startsWith('-'));

  const projectRoot = path.join(__dirname, '..');
  const translationsDir = path.join(projectRoot, 'translations');
  const enFile = path.join(translationsDir, 'en.json');

  // Load translations
  console.log('Loading translations...');
  const translations: TranslationFile = JSON.parse(
    fs.readFileSync(enFile, 'utf-8')
  );
  const textToKeyMap = createTextToKeyMap(translations);
  console.log(`Loaded ${Object.keys(translations).length} translation keys`);

  // Find source files
  console.log('Scanning source files...');
  const sourceFiles = specificFile
    ? [path.join(projectRoot, specificFile)]
    : await glob('**/*.{ts,tsx}', {
        cwd: projectRoot,
        ignore: [
          '**/node_modules/**',
          '**/.next/**',
          '**/dist/**',
          '**/build/**',
          '**/*.test.ts',
          '**/*.test.tsx',
          '**/*.spec.ts',
          '**/*.spec.tsx',
          '**/scripts/**',
          '**/__tests__/**',
          '**/infrastructure/**',
          '**/*.config.ts',
          '**/*.config.tsx',
          '**/middleware.ts',
        ],
      });

  console.log(`Found ${sourceFiles.length} source files`);

  // Process files
  const allReplacements: Replacement[] = [];
  for (const file of sourceFiles) {
    const filePath = path.isAbsolute(file) ? file : path.join(projectRoot, file);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      continue;
    }

    try {
      const replacements = processFile(filePath, textToKeyMap, isDryRun);
      if (replacements.length > 0) {
        allReplacements.push(...replacements);
        console.log(`  ${file}: ${replacements.length} replacements`);
      }
    } catch (error) {
      console.warn(`Error processing ${file}:`, error);
    }
  }

  // Summary
  console.log('\n✅ Processing complete!');
  if (isDryRun) {
    console.log('   (DRY RUN - no files were modified)');
  }
  console.log(`   Files processed: ${sourceFiles.length}`);
  console.log(`   Total replacements: ${allReplacements.length}`);

  if (allReplacements.length > 0) {
    // Group by file
    const byFile = new Map<string, Replacement[]>();
    for (const replacement of allReplacements) {
      const relPath = path.relative(projectRoot, replacement.file);
      if (!byFile.has(relPath)) {
        byFile.set(relPath, []);
      }
      byFile.get(relPath)!.push(replacement);
    }

    console.log('\n   Replacements by file:');
    for (const [file, reps] of byFile.entries()) {
      console.log(`   ${file}: ${reps.length} replacements`);
      if (reps.length <= 10) {
        for (const rep of reps) {
          console.log(`     Line ${rep.line}: "${rep.original}" -> ${rep.replacement}`);
        }
      } else {
        for (const rep of reps.slice(0, 5)) {
          console.log(`     Line ${rep.line}: "${rep.original}" -> ${rep.replacement}`);
        }
        console.log(`     ... and ${reps.length - 5} more`);
      }
    }

    // Save report
    const reportFile = path.join(translationsDir, 'injection-report.txt');
    let report = 'Translation Injection Report\n';
    report += '='.repeat(50) + '\n\n';
    report += `Generated: ${new Date().toISOString()}\n`;
    report += `Mode: ${isDryRun ? 'DRY RUN' : 'LIVE'}\n\n`;
    report += `Total replacements: ${allReplacements.length}\n\n`;

    for (const [file, reps] of byFile.entries()) {
      report += `\n${file}:\n`;
      for (const rep of reps) {
        report += `  Line ${rep.line}: "${rep.original}"\n`;
        report += `    -> ${rep.replacement}\n`;
      }
    }

    fs.writeFileSync(reportFile, report, 'utf-8');
    console.log(`\n   Detailed report saved to: ${reportFile}`);
  }
}

// Run the script
main().catch(console.error);
