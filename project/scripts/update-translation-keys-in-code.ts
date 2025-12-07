#!/usr/bin/env tsx
/**
 * Script to update translation key references in code files
 * Replaces dots with underscores in translation keys
 * Example: t("contact_form_error") -> t("contact_form_error")
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { glob } from "glob";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function updateTranslationKeysInFile(filePath: string): number {
  let content = fs.readFileSync(filePath, "utf-8");
  let count = 0;
  
  // Match translation function calls with keys containing dots
  // Patterns:
  // - t("key_with_dots")
  // - t('key_with_dots')
  // - useTranslations("key_with_dots")
  // - useTranslations('key_with_dots')
  const patterns = [
    // t("key_with_dots") or t('key_with_dots')
    /(t|useTranslations)\((["'])([^"']*\.[^"']*)\2/g,
    // Also match in template literals or other contexts
    /(["'])([^"']*\.[^"']*)\1/g,
  ];
  
  // First pattern: function calls
  content = content.replace(
    /(t|useTranslations)\((["'])([^"']*\.[^"']*)\2/g,
    (match, func, quote, key) => {
      const newKey = key.replace(/\./g, "_");
      count++;
      return `${func}(${quote}${newKey}${quote}`;
    }
  );
  
  // Second pattern: standalone strings that look like translation keys
  // Only replace if they look like translation keys (start with common prefixes)
  content = content.replace(
    /(["'])((?:account|admin|calculator|common|contact|auth|payment|checkout)\.[^"']*)\1/g,
    (match, quote, key) => {
      const newKey = key.replace(/\./g, "_");
      count++;
      return `${quote}${newKey}${quote}`;
    }
  );
  
  if (count > 0) {
    fs.writeFileSync(filePath, content, "utf-8");
  }
  
  return count;
}

async function main() {
  const projectRoot = path.join(__dirname, "..");
  
  console.log("Finding files with translation keys...\n");
  
  // Find all TypeScript/TSX files except node_modules, .next, and scripts
  const files = await glob("**/*.{ts,tsx}", {
    cwd: projectRoot,
    ignore: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/build/**",
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.spec.ts",
      "**/*.spec.tsx",
      "**/scripts/convert-translation-keys.ts", // Don't update the conversion script itself
      "**/__tests__/**",
      "**/infrastructure/**",
    ],
  });
  
  console.log(`Found ${files.length} files to check\n`);
  
  let totalUpdated = 0;
  const updatedFiles: string[] = [];
  
  for (const file of files) {
    const filePath = path.join(projectRoot, file);
    const count = updateTranslationKeysInFile(filePath);
    
    if (count > 0) {
      updatedFiles.push(file);
      totalUpdated += count;
      console.log(`  ✓ ${file}: ${count} keys updated`);
    }
  }
  
  console.log(`\n✅ Complete!`);
  console.log(`   Updated ${totalUpdated} translation keys in ${updatedFiles.length} files`);
  
  if (updatedFiles.length > 0) {
    console.log(`\n   Files updated:`);
    updatedFiles.forEach((file) => console.log(`     - ${file}`));
  }
}

main().catch(console.error);

