#!/bin/bash

# Script to find potentially untranslated strings in TypeScript files
# Looks for hardcoded strings that appear to be user-facing content
# Similar to what VSCode highlights as untranslated content

set -e

PROJECT_ROOT="project"
TEMP_DIR=$(mktemp -d)
OUTPUT_FILE="project/translations/untranslated-strings-report.txt"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Cleanup function
cleanup() {
    rm -rf "$TEMP_DIR"
}
trap cleanup EXIT

# Initialize output file
echo "Untranslated Strings Report" > "$OUTPUT_FILE"
echo "Generated: $TIMESTAMP" >> "$OUTPUT_FILE"
echo "========================================" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

echo -e "${GREEN}Searching for untranslated strings in TypeScript files...${NC}"
echo -e "${YELLOW}Output will be written to: ${OUTPUT_FILE}${NC}"
echo ""

# Find all .ts and .tsx files, excluding node_modules, .next, dist, build, and test files
ts_files=$(find "$PROJECT_ROOT" -type f \( -name "*.ts" -o -name "*.tsx" \) \
    ! -path "*/node_modules/*" \
    ! -path "*/.next/*" \
    ! -path "*/dist/*" \
    ! -path "*/build/*" \
    ! -name "*.test.ts" \
    ! -name "*.test.tsx" \
    ! -name "*.spec.ts" \
    ! -name "*.spec.tsx" \
    ! -name "*.d.ts" 2>/dev/null)

file_count=$(echo "$ts_files" | grep -c . || echo "0")
echo "Found $file_count files to check"
echo ""

total_issues=0
files_with_issues=0

# Process each file - single pass optimization
while IFS= read -r file; do
    [ -z "$file" ] && continue
    [ ! -f "$file" ] && continue
    
    relative_path=$(echo "$file" | sed "s|^${PROJECT_ROOT}/||")
    issues_found=0
    file_issues=""
    
    # OPTIMIZATION: Use separate grep passes (more reliable than complex combined regex)
    # Pattern 1: JSX text content
    jsx_text_lines=$(grep -nE '>[[:space:]]*[A-Z][^<{]*<|>[[:space:]]*[a-z]+[[:space:]]+[a-z]+[^<{]*<' "$file" 2>/dev/null | grep -vE 't\(|//|/\*|className|id=|href=|src=|onClick|onChange|import|export' || true)
    
    # Pattern 2: JSX attributes
    attr_lines=$(grep -nE '(placeholder|aria-label|title|alt|label|description|help|tooltip)=["'"'"'][^"'"'"']{3,}["'"'"']' "$file" 2>/dev/null | grep -vE 't\(|className|id=' || true)
    
    # Pattern 3: String literals
    string_lines=$(grep -nE '"[A-Z][^"]{5,}"' "$file" 2>/dev/null | grep -vE "t\(|import|from|//|/\*|className|id=|type=|interface|const|let|var|function|return|if|else|for|while" || true)
    string_lines_single=$(grep -nE "'[A-Z][^']{5,}'" "$file" 2>/dev/null | grep -vE "t\(|import|from|//|/\*|className|id=|type=|interface|const|let|var|function|return|if|else|for|while" || true)
    string_lines="${string_lines}"$'\n'"${string_lines_single}"
    
    # Pattern 4: Template literals
    template_lines=$(grep -nE '`[^`$]{6,}`' "$file" 2>/dev/null | grep -vE 't\(|//|/\*|\$\{' || true)
    
    # Process JSX text content (simplified validation)
    while IFS= read -r line_match; do
        [ -z "$line_match" ] && continue
        line_num=$(echo "$line_match" | cut -d: -f1)
        line_content=$(echo "$line_match" | cut -d: -f2-)
        
        # Extract and validate in one step
        text=$(echo "$line_content" | sed -n 's/.*>\([^<{]*\)<.*/\1/p' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
        
        # Quick validation: length > 3, has letters, has spaces or capital letters
        if [ -n "$text" ] && [ ${#text} -gt 3 ] && \
           echo "$text" | grep -qE '[A-Za-z]' && \
           echo "$text" | grep -qE '[[:space:]]|[A-Z][a-z]+[[:space:]]+[a-z]' && \
           ! echo "$text" | grep -qE '^[0-9\s\-_\.]+$|^[a-z-]+$|^[A-Z_]+$'; then
            file_issues="${file_issues}  Line ${line_num}: JSX text: \"${text}\""$'\n'
            issues_found=$((issues_found + 1))
        fi
    done <<< "$jsx_text_lines"
    
    # Process JSX attributes (optimized extraction)
    while IFS= read -r line_match; do
        [ -z "$line_match" ] && continue
        line_num=$(echo "$line_match" | cut -d: -f1)
        line_content=$(echo "$line_match" | cut -d: -f2-)
        
        # Extract attribute name and value in one sed pass
        attr=$(echo "$line_content" | sed -n 's/.*\(placeholder\|aria-label\|title\|alt\|label\|description\)=.*/\1/p')
        [ -z "$attr" ] && continue
        
        value=$(echo "$line_content" | sed -n "s/.*${attr}=[\"']\([^\"']*\)[\"'].*/\1/p")
        
        # Quick validation
        if [ -n "$value" ] && [ ${#value} -gt 2 ] && \
           echo "$value" | grep -qE '[[:space:]]|[A-Z][a-z]|\.|!|\?' && \
           ! echo "$value" | grep -qE '^[a-z-]+$|^[A-Z_]+$|^[0-9]+$|^https?://|^#|^\.|^/|^@|^\{|^\[|className|id='; then
            file_issues="${file_issues}  Line ${line_num}: ${attr}=\"${value}\""$'\n'
            issues_found=$((issues_found + 1))
        fi
    done <<< "$attr_lines"
    
    # Process string literals (simplified)
    while IFS= read -r line_match; do
        [ -z "$line_match" ] && continue
        line_num=$(echo "$line_match" | cut -d: -f1)
        line_content=$(echo "$line_match" | cut -d: -f2-)
        
        # Extract first string match
        str=$(echo "$line_content" | grep -oE '"[^"]{6,}"|'"'"'[^'"'"']{6,}'"'"'' | head -1)
        [ -z "$str" ] && continue
        
        text=$(echo "$str" | sed 's/^["'"'"']//;s/["'"'"']$//')
        
        # Quick validation
        if [ ${#text} -gt 5 ] && echo "$text" | grep -qE '[[:space:]]|[A-Z][a-z]+[[:space:]]+[a-z]|\.|!|\?'; then
            file_issues="${file_issues}  Line ${line_num}: String: ${str}"$'\n'
            issues_found=$((issues_found + 1))
        fi
    done <<< "$string_lines"
    
    # Process template literals (simplified)
    while IFS= read -r line_match; do
        [ -z "$line_match" ] && continue
        line_num=$(echo "$line_match" | cut -d: -f1)
        line_content=$(echo "$line_match" | cut -d: -f2-)
        
        text=$(echo "$line_content" | sed -n 's/.*`\([^`$]*\)`.*/\1/p')
        
        # Quick validation
        if [ -n "$text" ] && [ ${#text} -gt 5 ] && \
           ! echo "$text" | grep -qE '\$\{|^[a-z-]+$|^[A-Z_]+$|^https?://' && \
           echo "$text" | grep -qE '[[:space:]]|[A-Z][a-z]'; then
            file_issues="${file_issues}  Line ${line_num}: Template: \`${text}\`"$'\n'
            issues_found=$((issues_found + 1))
        fi
    done <<< "$template_lines"
    
    # Report issues for this file
    if [ "$issues_found" -gt 0 ]; then
        files_with_issues=$((files_with_issues + 1))
        total_issues=$((total_issues + issues_found))
        
        # Write to file
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" >> "$OUTPUT_FILE"
        echo "📄 ${relative_path} (${issues_found} potential issue(s))" >> "$OUTPUT_FILE"
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" >> "$OUTPUT_FILE"
        echo "$file_issues" >> "$OUTPUT_FILE"
        echo "" >> "$OUTPUT_FILE"
        
        # Show brief summary to console
        echo -e "${BLUE}📄 ${relative_path}${NC} ${YELLOW}(${issues_found} issue(s))${NC}"
    fi
    
done <<< "$ts_files"

# Summary
echo "" >> "$OUTPUT_FILE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" >> "$OUTPUT_FILE"
echo "📊 Summary" >> "$OUTPUT_FILE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" >> "$OUTPUT_FILE"
echo "Files checked: $file_count" >> "$OUTPUT_FILE"
echo "Files with potential issues: $files_with_issues" >> "$OUTPUT_FILE"
echo "Total potential untranslated strings: $total_issues" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

if [ "$total_issues" -eq 0 ]; then
    echo "✓ No untranslated strings found!" >> "$OUTPUT_FILE"
    echo ""
    echo -e "${GREEN}✓ No untranslated strings found!${NC}"
    echo -e "${YELLOW}Report written to: ${OUTPUT_FILE}${NC}"
    exit 0
else
    echo "⚠️  Review the above strings and wrap them in t() calls if they are user-facing" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
    echo "Example fixes:" >> "$OUTPUT_FILE"
    echo "  Before: <h1>Welcome</h1>" >> "$OUTPUT_FILE"
    echo "  After:  <h1>{t('common_welcome')}</h1>" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
    echo "  Before: placeholder=\"Enter your email\"" >> "$OUTPUT_FILE"
    echo "  After:  placeholder={t('forms_email_placeholder')}" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
    
    # Console summary
    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}📊 Summary${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo "Files checked: $file_count"
    echo "Files with potential issues: $files_with_issues"
    echo "Total potential untranslated strings: $total_issues"
    echo ""
    echo -e "${YELLOW}⚠️  Full report written to: ${OUTPUT_FILE}${NC}"
    echo -e "${CYAN}Review the report file for detailed line-by-line issues${NC}"
    echo ""
    exit 1
fi
