# Scripts Directory

This directory contains utility scripts for performing bulk operations and automated codebase transformations. These scripts help maintain consistency across the codebase and automate repetitive tasks that would be error-prone if done manually.

## Purpose

Scripts in this directory are designed for:
- **Bulk code modifications** - Adding imports, middleware, or patterns to multiple files
- **Codebase refactoring** - Renaming, restructuring, or standardizing code patterns
- **Mass file operations** - Updating route handlers, components, or utilities across the project
- **Automated migrations** - Applying architectural changes or updating dependencies
- **Code generation** - Creating boilerplate code following project patterns

## Script Types

Scripts can be written in two formats:

1. **TypeScript (`.ts`)** - Recommended for complex logic, file parsing, and AST manipulation
2. **Shell (`.sh`)** - Recommended for simple find/replace operations and file system tasks

## Execution Context

**All scripts MUST operate from the `/project` directory.**

- Scripts should change to the project directory before execution
- Use relative paths from `/project` as the base
- Path aliases (`@/shared`, `@/features`, etc.) are available in TypeScript scripts

## Script Structure Standards

### TypeScript Scripts

```typescript
#!/usr/bin/env tsx

/**
 * Script Name: [Descriptive Name]
 * Purpose: [What this script does]
 * Usage: pnpm tsx scripts/[script-name].ts [options]
 * 
 * Example:
 *   pnpm tsx scripts/add-middleware-to-routes.ts --dry-run
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Ensure we're in the project directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');

// Change to project directory
process.chdir(PROJECT_ROOT);

// Script implementation
async function main() {
  try {
    // 1. Discovery phase - find files to modify
    const files = discoverFiles();
    
    // 2. Validation phase - verify files are valid
    validateFiles(files);
    
    // 3. Transformation phase - apply changes
    const results = await transformFiles(files);
    
    // 4. Reporting phase - show what was changed
    reportResults(results);
  } catch (error) {
    console.error('Script failed:', error);
    process.exit(1);
  }
}

main();
```

### Shell Scripts

```bash
#!/bin/bash

# Script Name: [Descriptive Name]
# Purpose: [What this script does]
# Usage: ./scripts/[script-name].sh [options]

set -euo pipefail  # Exit on error, undefined vars, pipe failures

# Ensure we're in the project directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

# Script implementation
main() {
  # 1. Discovery
  # 2. Validation
  # 3. Transformation
  # 4. Reporting
}

main "$@"
```

## Guidelines

### 1. Always Use Dry-Run Mode

**Every script MUST support a `--dry-run` or `-n` flag** that:
- Shows what would be changed without making modifications
- Displays a summary of files that would be affected
- Allows review before applying changes

```typescript
const DRY_RUN = process.argv.includes('--dry-run') || process.argv.includes('-n');

if (DRY_RUN) {
  console.log('🔍 DRY RUN MODE - No files will be modified');
  // Show what would change
} else {
  // Apply changes
}
```

### 2. File Discovery Patterns

Use consistent patterns to find files:

```typescript
import { glob } from 'glob';

// Find all route.ts files
const routeFiles = await glob('app/api/**/route.ts', { cwd: PROJECT_ROOT });

// Find all component files
const componentFiles = await glob('**/*.tsx', { 
  cwd: PROJECT_ROOT,
  ignore: ['node_modules/**', '.next/**', '**/*.test.tsx']
});

// Find files matching multiple patterns
const files = await glob(['**/*.ts', '**/*.tsx'], { cwd: PROJECT_ROOT });
```

### 3. Safe File Operations

Always:
- **Backup critical files** before bulk modifications
- **Validate file structure** before parsing
- **Handle errors gracefully** - skip invalid files, log warnings
- **Preserve formatting** - maintain indentation and code style
- **Respect .gitignore** - don't modify ignored files

```typescript
function safeReadFile(filePath: string): string | null {
  try {
    return readFileSync(filePath, 'utf-8');
  } catch (error) {
    console.warn(`⚠️  Skipping ${filePath}: ${error.message}`);
    return null;
  }
}

function safeWriteFile(filePath: string, content: string, dryRun: boolean): void {
  if (dryRun) {
    console.log(`📝 Would write: ${filePath}`);
    return;
  }
  
  try {
    writeFileSync(filePath, content, 'utf-8');
    console.log(`✅ Modified: ${filePath}`);
  } catch (error) {
    console.error(`❌ Failed to write ${filePath}: ${error.message}`);
  }
}
```

### 4. AST Parsing for TypeScript

For complex transformations, use AST parsing instead of regex:

```typescript
import * as ts from 'typescript';

function parseAndTransform(sourceCode: string): string {
  const sourceFile = ts.createSourceFile(
    'temp.ts',
    sourceCode,
    ts.ScriptTarget.Latest,
    true
  );
  
  // Use TypeScript compiler API to safely parse and transform
  // This is more reliable than regex for complex changes
}
```

For simpler cases, regex is acceptable but be careful with edge cases.

### 5. Progress Reporting

Show clear progress and results:

```typescript
interface ScriptResult {
  file: string;
  status: 'modified' | 'skipped' | 'error';
  message?: string;
}

function reportResults(results: ScriptResult[]): void {
  const modified = results.filter(r => r.status === 'modified').length;
  const skipped = results.filter(r => r.status === 'skipped').length;
  const errors = results.filter(r => r.status === 'error').length;
  
  console.log('\n📊 Script Results:');
  console.log(`  ✅ Modified: ${modified}`);
  console.log(`  ⏭️  Skipped: ${skipped}`);
  console.log(`  ❌ Errors: ${errors}`);
  
  if (errors > 0) {
    results
      .filter(r => r.status === 'error')
      .forEach(r => console.error(`  - ${r.file}: ${r.message}`));
  }
}
```

### 6. Command-Line Arguments

Use a simple argument parser:

```typescript
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || args.includes('-n');
const verbose = args.includes('--verbose') || args.includes('-v');
const pattern = args.find(arg => arg.startsWith('--pattern='))?.split('=')[1];
```

For complex argument parsing, consider using a library like `yargs` or `commander`.

### 7. Testing Scripts

Before running on the entire codebase:
1. Test on a single file first
2. Test on a small subset of files
3. Use `--dry-run` to review changes
4. Commit or stash current changes before running
5. Review git diff after execution

## Common Use Cases

### Adding Imports to All Route Files

```typescript
// Example: Add a new import to all route.ts files
const routeFiles = await glob('app/api/**/route.ts', { cwd: PROJECT_ROOT });

for (const file of routeFiles) {
  const content = readFileSync(file, 'utf-8');
  
  // Check if import already exists
  if (content.includes('newImport')) {
    console.log(`⏭️  Skipping ${file}: import already exists`);
    continue;
  }
  
  // Add import after existing imports
  const newContent = addImportAfter(content, 'newImport');
  safeWriteFile(file, newContent, DRY_RUN);
}
```

### Adding Middleware to Route Handlers

```typescript
// Example: Wrap all route handlers with middleware
function wrapHandler(content: string, handlerName: string): string {
  // Find export const GET = handlerFunction
  const exportPattern = new RegExp(
    `export const (GET|POST|PUT|DELETE|PATCH) = (\\w+)`,
    'g'
  );
  
  return content.replace(
    exportPattern,
    `export const $1 = withMiddleware($2)`
  );
}
```

### Renaming Functions Across Files

```typescript
// Example: Rename a function everywhere
function renameFunction(content: string, oldName: string, newName: string): string {
  // Use word boundaries to avoid partial matches
  const pattern = new RegExp(`\\b${oldName}\\b`, 'g');
  return content.replace(pattern, newName);
}
```

### Updating Component Props

```typescript
// Example: Add a new prop to all instances of a component
function addPropToComponent(
  content: string,
  componentName: string,
  propName: string,
  propValue: string
): string {
  // Find <ComponentName ... />
  const pattern = new RegExp(
    `<${componentName}([^>]*)>`,
    'g'
  );
  
  return content.replace(
    pattern,
    `<${componentName}$1 ${propName}={${propValue}}>`
  );
}
```

## Example Scripts

### TypeScript Example: Add Logging to All Routes

```typescript
#!/usr/bin/env tsx

import { readFileSync, writeFileSync } from 'fs';
import { glob } from 'glob';
import { join } from 'path';

const PROJECT_ROOT = join(process.cwd());
const DRY_RUN = process.argv.includes('--dry-run');

async function addLoggingToRoutes() {
  const routeFiles = await glob('app/api/**/route.ts', { cwd: PROJECT_ROOT });
  const results = [];
  
  for (const file of routeFiles) {
    const fullPath = join(PROJECT_ROOT, file);
    let content = readFileSync(fullPath, 'utf-8');
    
    // Skip if already has logging
    if (content.includes('debugLog')) {
      results.push({ file, status: 'skipped', message: 'Already has logging' });
      continue;
    }
    
    // Add import
    if (!content.includes("import { debugLog }")) {
      content = addImport(content, "import { debugLog } from '@/shared/utils/debug';");
    }
    
    // Add logging to handler
    content = addLoggingToHandler(content);
    
    if (!DRY_RUN) {
      writeFileSync(fullPath, content, 'utf-8');
    }
    
    results.push({ file, status: 'modified' });
  }
  
  console.log(`\n📊 Results: ${results.filter(r => r.status === 'modified').length} files modified`);
}

addLoggingToRoutes();
```

### Shell Example: Find and Replace Pattern

```bash
#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

DRY_RUN=false
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
fi

find app/api -name "route.ts" -type f | while read -r file; do
  if grep -q "oldPattern" "$file"; then
    if [[ "$DRY_RUN" == true ]]; then
      echo "Would modify: $file"
    else
      sed -i 's/oldPattern/newPattern/g' "$file"
      echo "Modified: $file"
    fi
  fi
done
```

## Running Scripts

### TypeScript Scripts

```bash
# From project root
pnpm tsx scripts/script-name.ts

# With dry-run
pnpm tsx scripts/script-name.ts --dry-run

# With verbose output
pnpm tsx scripts/script-name.ts --verbose
```

### Shell Scripts

```bash
# Make executable (first time only)
chmod +x scripts/script-name.sh

# Run from project root
./scripts/script-name.sh

# With dry-run
./scripts/script-name.sh --dry-run
```

## Best Practices

1. **Always test incrementally** - Start with one file, then a small subset
2. **Use version control** - Commit or stash before running bulk scripts
3. **Review changes** - Use `git diff` to review all modifications
4. **Document scripts** - Include purpose, usage, and examples in script header
5. **Handle edge cases** - Account for different file structures and patterns
6. **Preserve code style** - Maintain existing formatting and conventions
7. **Error handling** - Skip problematic files rather than failing entirely
8. **Logging** - Provide clear output about what's happening
9. **Reversibility** - Consider how to undo changes if needed
10. **Performance** - For large codebases, process files in batches

## Safety Checklist

Before running any script:

- [ ] Script has `--dry-run` mode
- [ ] Tested on a single file first
- [ ] Current changes are committed or stashed
- [ ] Reviewed what files will be affected
- [ ] Understand what the script does
- [ ] Have a way to revert changes (git)
- [ ] Script handles errors gracefully
- [ ] Script preserves code formatting

## Contributing

When adding a new script:

1. Follow the structure standards above
2. Include comprehensive documentation in the script header
3. Support `--dry-run` mode
4. Test thoroughly before committing
5. Update this README if introducing new patterns or conventions
6. Add the script to version control

## Troubleshooting

### Script fails with "Cannot find module"
- Ensure you're running from the project root
- Check that the script changes to the project directory
- Verify path aliases are correctly configured

### Script modifies wrong files
- Review the file discovery pattern
- Add more specific ignore patterns
- Test with `--dry-run` first

### Script breaks code formatting
- Use AST parsing instead of regex for complex changes
- Consider running `pnpm format` after script execution
- Test on a small subset first

---

**Remember**: Scripts are powerful tools. Always use `--dry-run` first and review changes before applying them to the entire codebase.
