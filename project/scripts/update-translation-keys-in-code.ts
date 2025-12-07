#!/usr/bin/env tsx
/**
 * Script to update translation key references in code files
 * Finds all t("___") and t('___') patterns and replaces dots with underscores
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

  // Find all t("___") or t('___') patterns and replace dots with underscores
  content = content.replace(
    /t\((["'])([^"']*)\1\)/g,
    (match, quote, key) => {
      if (key.includes(".")) {
        const newKey = key.replace(/\./g, "_");
        count++;
        return `t(${quote}${newKey}${quote})`;
      }
      return match;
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
      "**/scripts/convert-translation-keys.ts",
      "**/scripts/update-translation-keys-in-code.ts", // Don't update this script itself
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
  console.log(
    `   Updated ${totalUpdated} translation keys in ${updatedFiles.length} files`
  );

  if (updatedFiles.length > 0) {
    console.log(`\n   Files updated:`);
    updatedFiles.forEach((file) => console.log(`     - ${file}`));
  }
}

main().catch(console.error);
