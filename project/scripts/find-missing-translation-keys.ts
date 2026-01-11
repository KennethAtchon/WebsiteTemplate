#!/usr/bin/env tsx

/**
 * Script to find missing translation keys in en.json
 *
 * Scans all TypeScript files for t("key") patterns and checks if keys exist in en.json.
 * Adds missing keys with placeholder values.
 *
 * Usage:
 *   npx tsx scripts/find-missing-translation-keys.ts
 *   npx tsx scripts/find-missing-translation-keys.ts --dry-run  # Preview only
 */

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, "..");
const TRANSLATIONS_FILE = path.join(PROJECT_ROOT, "translations", "en.json");
const BACKUP_FILE = `${TRANSLATIONS_FILE}.backup.${Date.now()}`;

// Directories to exclude from scanning
const EXCLUDE_DIRS = [
  "node_modules",
  ".next",
  ".git",
  "dist",
  "build",
  "coverage",
  ".turbo",
  "translations", // Don't scan translation files themselves
];

// Files to exclude
const EXCLUDE_FILES = [
  "find-missing-translation-keys.ts",
  "auto-translate-strings.ts",
  "rename-to-kebab-case.ts",
];

/**
 * Check if a file is a test file
 */
function isTestFile(filePath: string): boolean {
  const fileName = path.basename(filePath);
  // Check if file is in __tests__ directory
  if (filePath.includes("__tests__")) {
    return true;
  }
  // Check for common test file patterns
  return (
    fileName.endsWith(".test.ts") ||
    fileName.endsWith(".test.tsx") ||
    fileName.endsWith(".spec.ts") ||
    fileName.endsWith(".spec.tsx")
  );
}

interface TranslationKeyUsage {
  key: string;
  file: string;
  line: number;
}

/**
 * Recursively find all TypeScript files
 */
function findTypeScriptFiles(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      // Skip excluded directories
      if (!EXCLUDE_DIRS.some((exclude) => filePath.includes(exclude))) {
        findTypeScriptFiles(filePath, fileList);
      }
    } else if (
      (file.endsWith(".ts") || file.endsWith(".tsx")) &&
      !EXCLUDE_FILES.includes(file) &&
      !isTestFile(filePath)
    ) {
      fileList.push(filePath);
    }
  }

  return fileList;
}

/**
 * Extract translation keys from a file
 * Matches patterns like:
 * - t("key")
 * - _t("key")
 * - t('key')
 * - _t('key')
 * - t(`key`)
 * - _t(`key`)
 * - t("key", {...})
 * - _t("key", {...})
 * - t('key', {...})
 * - _t('key', {...})
 * - t(`key`, {...})
 * - _t(`key`, {...})
 */
function extractTranslationKeys(filePath: string): TranslationKeyUsage[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");
  const keys: TranslationKeyUsage[] = [];

  // Pattern to match t("key") or _t("key") with optional second parameter
  // Requires a space or start of line before t or _t to avoid false matches
  // Matches: t("key"), _t("key"), t('key'), _t('key'), t(`key`), _t(`key`), etc.
  const patterns = [
    // Double quotes: t("key") or _t("key") or t("key", ...)
    // Requires space or start of line before t or _t
    /(?:^|\s)(_?t)\s*\(\s*"([^"]+)"\s*(?:,|\))/g,
    // Single quotes: t('key') or _t('key') or t('key', ...)
    // Requires space or start of line before t or _t
    /(?:^|\s)(_?t)\s*\(\s*'([^']+)'\s*(?:,|\))/g,
    // Template literals: t(`key`) or _t(`key`) or t(`key`, ...)
    // Requires space or start of line before t or _t
    /(?:^|\s)(_?t)\s*\(\s*`([^`]+)`\s*(?:,|\))/g,
  ];

  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const line = lines[lineNum];

    for (const pattern of patterns) {
      // Reset regex lastIndex for each line
      pattern.lastIndex = 0;
      let match;

      while ((match = pattern.exec(line)) !== null) {
        // match[1] is _?t, match[2] is the actual key
        const key = match[2].trim();
        // Skip empty keys
        if (key) {
          keys.push({
            key,
            file: filePath,
            line: lineNum + 1,
          });
        }
      }
    }
  }

  return keys;
}

/**
 * Load existing translations from en.json
 */
function loadTranslations(): Record<string, string> {
  if (!fs.existsSync(TRANSLATIONS_FILE)) {
    console.warn(`⚠️  Translation file not found: ${TRANSLATIONS_FILE}`);
    return {};
  }

  const content = fs.readFileSync(TRANSLATIONS_FILE, "utf-8");
  try {
    return JSON.parse(content);
  } catch (error) {
    console.error(`❌ Error parsing ${TRANSLATIONS_FILE}:`, error);
    return {};
  }
}

/**
 * Save translations to en.json
 */
function saveTranslations(translations: Record<string, string>) {
  // Create backup
  if (fs.existsSync(TRANSLATIONS_FILE)) {
    fs.copyFileSync(TRANSLATIONS_FILE, BACKUP_FILE);
    console.log(`✓ Backup created: ${BACKUP_FILE}`);
  }

  // Sort keys alphabetically
  const sorted: Record<string, string> = {};
  Object.keys(translations)
    .sort()
    .forEach((key) => {
      sorted[key] = translations[key];
    });

  // Write with proper formatting
  fs.writeFileSync(
    TRANSLATIONS_FILE,
    JSON.stringify(sorted, null, 2) + "\n",
    "utf-8"
  );
}

/**
 * Generate a placeholder value for a missing key
 */
function generatePlaceholderValue(key: string): string {
  // Convert key to a readable format
  // e.g., "common_welcome_back" -> "Welcome Back"
  return key
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run");

  console.log("🔍 Scanning TypeScript files for translation keys...\n");

  // Find all TypeScript files
  const files = findTypeScriptFiles(PROJECT_ROOT);
  console.log(`Found ${files.length} TypeScript files to scan\n`);

  // Extract all translation keys
  const allKeys: TranslationKeyUsage[] = [];
  for (const file of files) {
    const keys = extractTranslationKeys(file);
    allKeys.push(...keys);
  }

  console.log(`Found ${allKeys.length} translation key usages\n`);

  // Load existing translations
  const translations = loadTranslations();
  const existingKeys = new Set(Object.keys(translations));
  console.log(`Loaded ${existingKeys.size} existing translation keys\n`);

  // Find missing keys
  const missingKeys = new Map<string, TranslationKeyUsage[]>();

  for (const usage of allKeys) {
    if (!existingKeys.has(usage.key)) {
      if (!missingKeys.has(usage.key)) {
        missingKeys.set(usage.key, []);
      }
      missingKeys.get(usage.key)!.push(usage);
    }
  }

  if (missingKeys.size === 0) {
    console.log("✅ All translation keys exist in en.json!");
    return;
  }

  console.log(`⚠️  Found ${missingKeys.size} missing translation keys:\n`);

  // Display missing keys
  const sortedMissingKeys = Array.from(missingKeys.keys()).sort();
  for (const key of sortedMissingKeys) {
    const usages = missingKeys.get(key)!;
    console.log(`  ❌ ${key}`);
    console.log(`     Used in ${usages.length} location(s):`);
    for (const usage of usages.slice(0, 3)) {
      // Show relative path
      const relativePath = path.relative(PROJECT_ROOT, usage.file);
      console.log(`       - ${relativePath}:${usage.line}`);
    }
    if (usages.length > 3) {
      console.log(`       ... and ${usages.length - 3} more`);
    }
    console.log();
  }

  if (isDryRun) {
    console.log("🔍 Dry run mode - no changes made");
    console.log(
      `\nRun without --dry-run to add ${missingKeys.size} missing keys to en.json`
    );
    return;
  }

  // Add missing keys
  console.log(`\n📝 Adding ${missingKeys.size} missing keys to en.json...\n`);

  for (const key of sortedMissingKeys) {
    const placeholder = generatePlaceholderValue(key);
    translations[key] = placeholder;
    console.log(`  ✓ Added: ${key} = "${placeholder}"`);
  }

  // Save translations
  saveTranslations(translations);

  console.log(`\n✅ Summary:`);
  console.log(`  Missing keys found: ${missingKeys.size}`);
  console.log(`  Keys added: ${missingKeys.size}`);
  console.log(`  Backup saved to: ${BACKUP_FILE}`);
  console.log(
    `\n⚠️  Note: Added keys use placeholder values. Please review and update them in ${TRANSLATIONS_FILE}`
  );
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});
