#!/usr/bin/env tsx
/**
 * Script to convert translation keys with dots to use underscores
 * Example: "account.history" -> "account_history"
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function convertTranslationFile(filePath: string): void {
  console.log(`Converting ${filePath}...`);
  
  const content = fs.readFileSync(filePath, "utf-8");
  const translations = JSON.parse(content);
  
  const converted: Record<string, string> = {};
  let count = 0;
  
  for (const [key, value] of Object.entries(translations)) {
    if (key.includes(".")) {
      const newKey = key.replace(/\./g, "_");
      converted[newKey] = value as string;
      count++;
    } else {
      converted[key] = value as string;
    }
  }
  
  // Write back with proper formatting
  fs.writeFileSync(
    filePath,
    JSON.stringify(converted, null, 2) + "\n",
    "utf-8"
  );
  
  console.log(`  Converted ${count} keys in ${filePath}`);
}

async function main() {
  const projectRoot = path.join(__dirname, "..");
  const translationsDir = path.join(projectRoot, "translations");
  
  // Convert all translation files
  const files = ["en.json", "es.json", "fr.json"];
  
  for (const file of files) {
    const filePath = path.join(translationsDir, file);
    if (fs.existsSync(filePath)) {
      convertTranslationFile(filePath);
    } else {
      console.log(`  Skipping ${file} (not found)`);
    }
  }
  
  console.log("\n✅ Conversion complete!");
  console.log("\n⚠️  IMPORTANT: You'll need to update all code that uses these translation keys.");
  console.log("   Example: t('account.history') -> t('account_history')");
}

main().catch(console.error);

