#!/usr/bin/env tsx

/**
 * Script to automatically convert untranslated strings to translation keys
 * Reads from untranslated-strings-report.txt and:
 * 1. Filters out false positives (SVG paths, SQL queries, etc.)
 * 2. Generates translation keys
 * 3. Adds them to en.json
 * 4. Replaces strings in source files with t() calls
 */

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, "..");
const REPORT_FILE = path.join(
  PROJECT_ROOT,
  "translations",
  "untranslated-strings-report.txt"
);
const TRANSLATIONS_FILE = path.join(PROJECT_ROOT, "translations", "en.json");
const BACKUP_FILE = `${TRANSLATIONS_FILE}.backup.${Date.now()}`;

interface Issue {
  file: string;
  line: number;
  type: "JSX text" | "String" | "Template" | string;
  value: string;
  originalLine?: string;
}

// Patterns to filter out false positives
const FALSE_POSITIVE_PATTERNS = [
  /^M[\d\s\.\-z]+$/i, // SVG path data (starts with M, contains numbers/dots/dashes)
  /^SELECT\s/i, // SQL queries
  /^[A-Z][\d\s\.\-z]+$/i, // SVG paths (single capital letter followed by numbers)
  /^[\d\s\-_\.]+$/, // Just numbers and symbols
  /^[a-z-]+$/, // Just lowercase with dashes (CSS classes)
  /^[A-Z_]+$/, // Just uppercase with underscores (constants)
  /^https?:\/\//, // URLs
  /^#/, // Hashes
  /^\./, // Relative paths
  /^\/@/, // Module paths
  /^\{/, // Object notation
  /^\[/, // Array notation
  /className|id=|href=|src=/, // Technical attributes
  /GET, POST, PUT, DELETE/, // HTTP methods
  /Content-Type, Authorization/, // HTTP headers
  /Date\.now\(\)/, // Code snippets
  /operation:/, // Logging patterns
  /railway logs/, // Command examples
  /pnpm add/, // Package manager commands
  /createSuccessResponse|authenticatedFetchJson/, // Function names
];

function isFalsePositive(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 3) return true;

  // Check against false positive patterns
  for (const pattern of FALSE_POSITIVE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return true;
    }
  }

  // Filter out very long strings (likely code/data)
  if (trimmed.length > 200) return true;

  // Filter out strings that look like code
  if (trimmed.includes("${") || trimmed.includes("`")) return true;

  return false;
}

function generateKey(
  filePath: string,
  text: string,
  existingKeys: Set<string>
): string {
  // Extract context from file path
  const parts = filePath.split("/");
  const fileName = parts[parts.length - 1].replace(/\.(tsx?|jsx?)$/, "");

  // Determine prefix based on path
  let prefix = "common";
  if (filePath.includes("/auth/")) prefix = "auth";
  else if (filePath.includes("/admin/")) prefix = "admin";
  else if (filePath.includes("/calculator/")) prefix = "calculator";
  else if (filePath.includes("/api/")) prefix = "api";
  else if (filePath.includes("/contact/")) prefix = "contact";
  else if (filePath.includes("/payments/")) prefix = "payment";
  else if (filePath.includes("/subscriptions/")) prefix = "subscription";
  else if (filePath.includes("/account/")) prefix = "account";

  // Generate base key from text
  let baseKey = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "") // Remove special chars
    .replace(/\s+/g, "_") // Spaces to underscores
    .substring(0, 50) // Limit length
    .replace(/_+$/, "") // Remove trailing underscores
    .replace(/^_+/, ""); // Remove leading underscores

  // Add file context if needed
  if (baseKey.length < 5) {
    baseKey = `${fileName}_${baseKey}`;
  }

  let key = `${prefix}_${baseKey}`;
  let counter = 1;

  // Ensure uniqueness
  while (existingKeys.has(key)) {
    key = `${prefix}_${baseKey}_${counter}`;
    counter++;
  }

  return key;
}

function parseReport(): Issue[] {
  const content = fs.readFileSync(REPORT_FILE, "utf-8");
  const lines = content.split("\n");
  const issues: Issue[] = [];

  let currentFile = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Match file header: 📄 app/(customer)/(auth)/sign-in/page.tsx (6 potential issue(s))
    const fileMatch = line.match(/^📄\s+(.+?)\s+\(/);
    if (fileMatch) {
      currentFile = fileMatch[1];
      continue;
    }

    // Match issue line: Line 67: String: "Sign-in failed"
    // Or: Line 82: placeholder="Enter email"
    const issueMatch = line.match(
      /^Line\s+(\d+):\s+((?:\w+\s*=\s*)?\w+(?:\s+\w+)?):\s+(.+)$/
    );
    if (issueMatch && currentFile) {
      const lineNum = parseInt(issueMatch[1], 10);
      const type = issueMatch[2];
      let value = issueMatch[3];

      // Handle attribute format: placeholder="value"
      if (type.includes("=")) {
        // Type is already in format "placeholder="
        // Value is just the quoted string
      } else {
        // Regular string, remove quotes from value
        value = value.replace(/^["'`]|["'`]$/g, "");
      }

      // Remove quotes from value (for all cases)
      value = value.replace(/^["'`]|["'`]$/g, "");

      // Skip false positives
      if (!isFalsePositive(value)) {
        issues.push({
          file: path.join(PROJECT_ROOT, currentFile),
          line: lineNum,
          type,
          value,
        });
      }
    }
  }

  return issues;
}

function loadTranslations(): Record<string, string> {
  const content = fs.readFileSync(TRANSLATIONS_FILE, "utf-8");
  return JSON.parse(content);
}

function saveTranslations(translations: Record<string, string>) {
  // Create backup
  fs.copyFileSync(TRANSLATIONS_FILE, BACKUP_FILE);
  console.log(`✓ Backup created: ${BACKUP_FILE}`);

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

function replaceInFile(
  filePath: string,
  lineNum: number,
  oldValue: string,
  newKey: string,
  type: string
): boolean {
  if (!fs.existsSync(filePath)) {
    console.warn(`⚠️  File not found: ${filePath}`);
    return false;
  }

  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");

  if (lineNum < 1 || lineNum > lines.length) {
    console.warn(`⚠️  Invalid line number ${lineNum} in ${filePath}`);
    return false;
  }

  const lineIndex = lineNum - 1;
  const originalLine = lines[lineIndex];

  // Escape special regex characters in oldValue
  const escaped = oldValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  let newLine = originalLine;
  let replaced = false;

  // Handle JSX text content: >Text<
  if (type === "JSX text") {
    const jsxPattern = new RegExp(`(>\\s*)${escaped}(\\s*<)`);
    if (jsxPattern.test(originalLine)) {
      newLine = originalLine.replace(jsxPattern, `$1{t('${newKey}')}$2`);
      replaced = true;
    }
  }
  // Handle JSX attributes: placeholder="text", aria-label="text", etc.
  else if (type.includes("=")) {
    // Extract attribute name from type (e.g., "placeholder=")
    const attrMatch = type.match(/(\w+)=/);
    if (attrMatch) {
      const attrName = attrMatch[1];
      // Match: attrName="value" or attrName='value'
      const attrPattern = new RegExp(
        `(${attrName}\\s*=\\s*["'])${escaped}(["'])`,
        "g"
      );
      if (attrPattern.test(originalLine)) {
        newLine = originalLine.replace(
          attrPattern,
          `${attrName}={t('${newKey}')}`
        );
        replaced = true;
      }
    }
  }
  // Handle string literals: "text" or 'text'
  else if (type === "String") {
    // Try double quotes first
    const doubleQuotePattern = new RegExp(`(")${escaped}(")`);
    if (doubleQuotePattern.test(originalLine)) {
      newLine = originalLine.replace(doubleQuotePattern, `t('${newKey}')`);
      replaced = true;
    }
    // Try single quotes
    else {
      const singleQuotePattern = new RegExp(`(')${escaped}(')`);
      if (singleQuotePattern.test(originalLine)) {
        newLine = originalLine.replace(singleQuotePattern, `t('${newKey}')`);
        replaced = true;
      }
    }
  }
  // Handle template literals: `text`
  else if (type === "Template") {
    const templatePattern = new RegExp(`(\`)${escaped}(\`)`);
    if (templatePattern.test(originalLine)) {
      newLine = originalLine.replace(templatePattern, `t('${newKey}')`);
      replaced = true;
    }
  }

  if (replaced && newLine !== originalLine) {
    lines[lineIndex] = newLine;
    fs.writeFileSync(filePath, lines.join("\n"), "utf-8");
    return true;
  }

  return false;
}

async function main() {
  console.log("🔍 Parsing untranslated strings report...");
  const issues = parseReport();
  console.log(
    `Found ${issues.length} valid issues (after filtering false positives)`
  );

  console.log("\n📖 Loading existing translations...");
  const translations = loadTranslations();
  const existingKeys = new Set(Object.keys(translations));

  console.log("\n🔑 Generating translation keys and updating files...");
  const newKeys: Record<string, string> = {};
  let successCount = 0;
  let skipCount = 0;

  // Group by file to process efficiently
  const issuesByFile = new Map<string, Issue[]>();
  for (const issue of issues) {
    if (!issuesByFile.has(issue.file)) {
      issuesByFile.set(issue.file, []);
    }
    issuesByFile.get(issue.file)!.push(issue);
  }

  for (const [_filePath, fileIssues] of issuesByFile) {
    for (const issue of fileIssues) {
      // Check if this exact string already exists in translations
      const existingKey = Object.keys(translations).find(
        (key) => translations[key] === issue.value
      );

      if (existingKey) {
        // Use existing key
        if (
          replaceInFile(
            issue.file,
            issue.line,
            issue.value,
            existingKey,
            issue.type
          )
        ) {
          successCount++;
        } else {
          skipCount++;
        }
      } else {
        // Generate new key
        const key = generateKey(issue.file, issue.value, existingKeys);
        newKeys[key] = issue.value;
        existingKeys.add(key);
        translations[key] = issue.value;

        if (
          replaceInFile(issue.file, issue.line, issue.value, key, issue.type)
        ) {
          successCount++;
        } else {
          skipCount++;
        }
      }
    }
  }

  console.log(`\n💾 Saving translations...`);
  saveTranslations(translations);

  console.log(`\n✅ Summary:`);
  console.log(`  New translation keys added: ${Object.keys(newKeys).length}`);
  console.log(`  Files updated successfully: ${successCount}`);
  console.log(`  Issues skipped (couldn't replace): ${skipCount}`);
  console.log(`  Backup saved to: ${BACKUP_FILE}`);

  if (Object.keys(newKeys).length > 0) {
    console.log(`\n📝 New keys added:`);
    Object.entries(newKeys)
      .slice(0, 20)
      .forEach(([key, value]) => {
        console.log(
          `  ${key}: "${value.substring(0, 50)}${value.length > 50 ? "..." : ""}"`
        );
      });
    if (Object.keys(newKeys).length > 20) {
      console.log(`  ... and ${Object.keys(newKeys).length - 20} more`);
    }
  }
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});
