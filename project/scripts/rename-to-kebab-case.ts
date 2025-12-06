/**
 * Script to rename PascalCase component files to kebab-case
 * and update all imports across the codebase
 * 
 * Usage: npx tsx scripts/rename-to-kebab-case.ts
 */

import { readdir, readFile, writeFile, rename } from "fs/promises";
import { join, dirname, basename, extname, resolve } from "path";
import { existsSync } from "fs";
import { fileURLToPath } from "url";

interface FileRename {
  oldPath: string;
  newPath: string;
  oldName: string;
  newName: string;
}

/**
 * Convert PascalCase to kebab-case
 */
function pascalToKebab(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * Find all PascalCase .tsx and .ts files in features directory
 */
async function findPascalCaseFiles(
  dir: string,
  files: FileRename[] = []
): Promise<FileRename[]> {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      // Skip node_modules and other common directories
      if (
        !entry.name.startsWith(".") &&
        entry.name !== "node_modules" &&
        entry.name !== ".next"
      ) {
        await findPascalCaseFiles(fullPath, files);
      }
    } else if (entry.isFile()) {
      const ext = extname(entry.name);
      const nameWithoutExt = basename(entry.name, ext);

      // Check if file starts with uppercase (PascalCase)
      if (
        (ext === ".tsx" || ext === ".ts") &&
        nameWithoutExt[0] === nameWithoutExt[0].toUpperCase() &&
        nameWithoutExt[0] !== nameWithoutExt[0].toLowerCase()
      ) {
        const kebabName = pascalToKebab(nameWithoutExt);
        const newName = `${kebabName}${ext}`;
        const newPath = join(dir, newName);

        // Only add if the name actually changes
        if (entry.name !== newName) {
          files.push({
            oldPath: fullPath,
            newPath,
            oldName: entry.name,
            newName,
          });
        }
      }
    }
  }

  return files;
}

/**
 * Update imports in a file
 */
async function updateImportsInFile(
  filePath: string,
  renames: FileRename[]
): Promise<boolean> {
  let content = await readFile(filePath, "utf-8");
  let modified = false;

  for (const rename of renames) {
    const oldNameWithoutExt = basename(rename.oldName, extname(rename.oldName));
    const newNameWithoutExt = basename(rename.newName, extname(rename.newName));

    // Escape special regex characters in the old name
    const escapedOldName = oldNameWithoutExt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Update import paths - handle various import patterns
    const patterns = [
      // @/features/.../OldName or @/shared/.../OldName
      new RegExp(
        `(@/(?:features|shared)/[^"']*/)${escapedOldName}(["'])`,
        "g"
      ),
      // Relative imports: ./OldName or ../OldName or ../../OldName
      new RegExp(
        `(["\'](?:\\.\\./)+[^"']*/)${escapedOldName}(["'])`,
        "g"
      ),
      // Same directory: ./OldName
      new RegExp(
        `(["\']\\./)${escapedOldName}(["'])`,
        "g"
      ),
    ];

    for (const pattern of patterns) {
      if (pattern.test(content)) {
        content = content.replace(pattern, `$1${newNameWithoutExt}$2`);
        modified = true;
      }
    }

    // Also update dynamic imports
    const dynamicPattern = new RegExp(
      `(import\\(["'][^"']*/)${escapedOldName}(["']\\))`,
      "g"
    );
    if (dynamicPattern.test(content)) {
      content = content.replace(dynamicPattern, `$1${newNameWithoutExt}$2`);
      modified = true;
    }
  }

  if (modified) {
    await writeFile(filePath, content, "utf-8");
    return true;
  }

  return false;
}

/**
 * Find all files that might import the renamed files
 */
async function findFilesToUpdate(
  dir: string,
  files: string[] = []
): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (
        !entry.name.startsWith(".") &&
        entry.name !== "node_modules" &&
        entry.name !== ".next"
      ) {
        await findFilesToUpdate(fullPath, files);
      }
    } else if (entry.isFile()) {
      const ext = extname(entry.name);
      if (ext === ".ts" || ext === ".tsx" || ext === ".js" || ext === ".jsx") {
        files.push(fullPath);
      }
    }
  }

  return files;
}

/**
 * Main execution
 */
async function main() {
  // Get project root (scripts/rename-to-kebab-case.ts -> project/)
  const __filename = fileURLToPath(import.meta.url);
  const scriptDir = dirname(__filename);
  const projectRoot = resolve(scriptDir, "..");
  const featuresDir = join(projectRoot, "features");
  const appDir = join(projectRoot, "app");

  console.log("🔍 Finding PascalCase files...");
  const filesToRename = await findPascalCaseFiles(featuresDir);

  if (filesToRename.length === 0) {
    console.log("✅ No PascalCase files found to rename!");
    return;
  }

  console.log(`\n📝 Found ${filesToRename.length} files to rename:\n`);
  filesToRename.forEach((f) => {
    console.log(`  ${f.oldName} → ${f.newName}`);
  });

  // Check for conflicts
  const conflicts = filesToRename.filter((f) => existsSync(f.newPath));
  if (conflicts.length > 0) {
    console.error("\n❌ Conflicts detected! These files already exist:");
    conflicts.forEach((f) => {
      console.error(`  ${f.newPath}`);
    });
    process.exit(1);
  }

  console.log("\n🔄 Renaming files...");
  for (const file of filesToRename) {
    await rename(file.oldPath, file.newPath);
    console.log(`  ✓ Renamed: ${file.oldName} → ${file.newName}`);
  }

  console.log("\n🔍 Finding files to update imports...");
  const allFiles = [
    ...(await findFilesToUpdate(featuresDir)),
    ...(await findFilesToUpdate(appDir)),
  ];

  console.log(`\n📝 Updating imports in ${allFiles.length} files...`);
  let updatedCount = 0;
  for (const file of allFiles) {
    const updated = await updateImportsInFile(file, filesToRename);
    if (updated) {
      updatedCount++;
      console.log(`  ✓ Updated: ${file.replace(projectRoot, "")}`);
    }
  }

  console.log(`\n✅ Done! Renamed ${filesToRename.length} files and updated ${updatedCount} import statements.`);
}

// Run the script
main().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});

