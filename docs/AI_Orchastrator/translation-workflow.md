# Translation Workflow

This document describes the manual workflow for adding translations to `.ts` and `.tsx` files in the project.

## Overview

The translation process uses the `inject-translations.ts` script to automatically replace hardcoded strings with translation keys from `en.json`. This is an iterative process that requires manual verification and fixes.

## Prerequisites

- Translation strings must exist in `project/translations/en.json` before running the injection script
- The script uses `next-intl` for translations
- Files must be `.ts` or `.tsx` files (excluding test files, config files, and scripts)

## Workflow Steps

### 1. Identify Files to Translate

For each `.ts` or `.tsx` file that needs translation:

1. Review the file for hardcoded user-facing strings
2. Ensure these strings exist in `project/translations/en.json`
3. If strings don't exist, add them to `en.json` first

### 2. Run the Injection Script

Run the script for a specific file:

```bash
pnpm inject:translations path/to/file.tsx
```

Or run it for all files (use with caution):

```bash
pnpm inject:translations
```

**Dry Run Mode** (recommended first):

```bash
pnpm inject:translations:dry path/to/file.tsx
```

This shows what would be replaced without making changes.

### 3. Check for Failed Translations

After running the script:

1. **Review the console output** - The script reports:
   - Number of replacements made
   - Which files were modified
   - A detailed report saved to `translations/injection-report.txt`

2. **Check the file manually** for:
   - Strings that weren't replaced (they don't exist in `en.json`)
   - Incorrect replacements (context issues)
   - Missing translation imports/hooks

3. **Test the file** to ensure:
   - No syntax errors
   - Translations display correctly
   - No broken functionality

### 4. Add Missing Translations

For any strings that weren't replaced:

1. **Add the missing strings to `en.json`**:
   ```json
   {
     "your.new.key": "The text that needs translation"
   }
   ```

2. **Choose appropriate keys**:
   - Use dot notation: `feature.section.element`
   - Be descriptive but concise
   - Follow existing naming patterns

3. **Rerun the script** on the same file:
   ```bash
   pnpm inject:translations path/to/file.tsx
   ```

### 5. Manual Fixes

If the script still doesn't work correctly after adding translations:

1. **Check the string format**:
   - Ensure exact match (whitespace, punctuation)
   - Check for special characters that might need escaping
   - Verify the string in `en.json` matches exactly

2. **Fix context issues**:
   - The script may place `t('key')` in wrong contexts
   - Manually adjust JSX attributes vs text content
   - Fix import statements if needed

3. **Add missing imports/hooks**:
   - Server components: `import { getTranslations } from 'next-intl/server';`
   - Client components: `import { useTranslations } from 'next-intl';`
   - Add hook call: `const t = await getTranslations();` or `const t = useTranslations();`

4. **Handle edge cases**:
   - Interpolated strings: `t('key', { value: variable })`
   - Conditional translations
   - Dynamic keys

### 6. Verify and Test

After all translations are in place:

1. **Run the application** and check the translated page
2. **Verify all strings** are translated correctly
3. **Check for console errors** related to missing translation keys
4. **Test different locales** if available

## Best Practices

### Translation Keys

- Use descriptive, hierarchical keys: `calculator.mortgage.title`
- Keep keys consistent across similar features
- Avoid overly generic keys like `text` or `label`

### String Matching

- The script matches exact strings (with normalization)
- Whitespace differences can prevent matching
- Add strings to `en.json` exactly as they appear in code (or normalize both)

### File-by-File Approach

- Process one file at a time for better control
- Review changes before moving to the next file
- Keep track of which files have been processed

### Testing

- Always test after running the script
- Check both the UI and console for errors
- Verify translations work in all target languages

## Common Issues

### Strings Not Replaced

**Problem**: String exists in `en.json` but wasn't replaced

**Solutions**:
- Check for exact whitespace match
- Verify the string in `en.json` matches exactly
- Check if the string is in a context the script skips (comments, imports, etc.)

### Incorrect Replacement Context

**Problem**: `t('key')` placed in wrong location (e.g., JSX attribute vs text)

**Solutions**:
- Manually adjust the replacement
- The script tries to detect context but may fail in complex cases

### Missing Imports

**Problem**: File uses `t()` but doesn't import translation functions

**Solutions**:
- The script should add imports automatically, but verify
- Check if file is server vs client component
- Add imports manually if needed

### Syntax Errors

**Problem**: Script creates invalid syntax

**Solutions**:
- Review the file after running the script
- Check for unclosed quotes, brackets, etc.
- Fix manually and test

## Script Details

The `inject-translations.ts` script:

- Scans `.ts` and `.tsx` files for hardcoded strings
- Matches strings against `en.json` values
- Replaces strings with `t('key')` calls
- Automatically adds imports and hooks when needed
- Skips technical strings (URLs, CSS classes, code patterns)
- Generates a detailed report of all replacements

**Script Location**: `project/scripts/inject-translations.ts`

**Report Location**: `project/translations/injection-report.txt`

## Example Workflow

```bash
# 1. Review file
# File: app/about/page.tsx has hardcoded "About Us" text

# 2. Add to en.json
# Added: "about.title": "About Us"

# 3. Dry run first
pnpm inject:translations:dry app/about/page.tsx

# 4. Review output, then run for real
pnpm inject:translations app/about/page.tsx

# 5. Check file - "About Us" should be replaced with t('about.title')

# 6. If some strings weren't replaced, add them to en.json and rerun

# 7. Test the page in browser

# 8. Move to next file
```

## Notes

- The script modifies files in place - use version control
- Always review changes before committing
- Keep `en.json` organized and well-structured
- Consider running the script on a branch for easier review

