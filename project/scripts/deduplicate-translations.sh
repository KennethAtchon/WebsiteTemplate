#!/bin/bash

# Script to eliminate duplicate translation values from en.json
# Always prefers the key with the longer name when values are identical
# Uses jq for JSON processing (native command-line tool)

set -e

TRANSLATIONS_FILE="project/translations/en.json"
BACKUP_FILE="${TRANSLATIONS_FILE}.backup"
MAPPING_FILE="project/translations/key-mapping.json"
TEMP_DIR=$(mktemp -d)

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Cleanup function
cleanup() {
    rm -rf "$TEMP_DIR"
}
trap cleanup EXIT

# Function to update TypeScript files with new translation keys
update_ts_files() {
    local PROJECT_ROOT="project"
    local files_updated=0
    local total_replacements=0
    local updated_files_list=""
    
    echo "Finding TypeScript files..."
    
    # Find all .ts and .tsx files, excluding node_modules, .next, dist, build, and test files
    local ts_files=$(find "$PROJECT_ROOT" -type f \( -name "*.ts" -o -name "*.tsx" \) \
        ! -path "*/node_modules/*" \
        ! -path "*/.next/*" \
        ! -path "*/dist/*" \
        ! -path "*/build/*" \
        ! -name "*.test.ts" \
        ! -name "*.test.tsx" \
        ! -name "*.spec.ts" \
        ! -name "*.spec.tsx" 2>/dev/null)
    
    local file_count=$(echo "$ts_files" | grep -c . || echo "0")
    if [ "$file_count" -eq 0 ]; then
        echo "No TypeScript files found"
        return
    fi
    echo "Found $file_count files to check"
    
    # Process each mapping
    jq -r 'to_entries[] | "\(.key)|\(.value)"' "$MAPPING_FILE" > "$TEMP_DIR/mappings.txt"
    
    while IFS='|' read -r old_key new_key; do
        [ -z "$old_key" ] && continue
        
        # Escape special characters for sed
        old_key_escaped=$(printf '%s\n' "$old_key" | sed 's/[[\.*^$()+?{|]/\\&/g')
        new_key_escaped=$(printf '%s\n' "$new_key" | sed 's/[[\.*^$()+?{|]/\\&/g')
        
        # Process each file
        while IFS= read -r file; do
            [ -z "$file" ] && continue
            [ ! -f "$file" ] && continue
            
            # Check if file contains the old key in t() calls
            if grep -qE "t\([\"']${old_key_escaped}[\"']" "$file" 2>/dev/null || \
               grep -qE "t\(\`${old_key_escaped}\`\)" "$file" 2>/dev/null; then
                
                # Track if this file was updated (use a simple list)
                if ! echo "$updated_files_list" | grep -q "^${file}$"; then
                    updated_files_list="${updated_files_list}${file}"$'\n'
                    files_updated=$((files_updated + 1))
                    echo "  Updating: $(echo "$file" | sed "s|^${PROJECT_ROOT}/||")"
                fi
                
                # Count occurrences before replacement
                count_before=$(grep -oE "t\([\"']${old_key_escaped}[\"']" "$file" 2>/dev/null | wc -l | tr -d ' ')
                count_before=$((count_before + $(grep -oE "t\(\`${old_key_escaped}\`\)" "$file" 2>/dev/null | wc -l | tr -d ' ')))
                count_before=$((count_before + $(grep -oE "t\([\"']${old_key_escaped}[\"']," "$file" 2>/dev/null | wc -l | tr -d ' ')))
                count_before=$((count_before + $(grep -oE "t\(\`${old_key_escaped}\`," "$file" 2>/dev/null | wc -l | tr -d ' ')))
                
                # Replace t("old_key") with t("new_key") - double quotes
                sed -i.tmp "s/t(\"${old_key_escaped}\")/t(\"${new_key_escaped}\")/g" "$file" 2>/dev/null
                # Replace t('old_key') with t('new_key') - single quotes
                sed -i.tmp "s/t('${old_key_escaped}')/t('${new_key_escaped}')/g" "$file" 2>/dev/null
                # Replace t(`old_key`) with t(`new_key`) - backticks
                sed -i.tmp "s/t(\`${old_key_escaped}\`)/t(\`${new_key_escaped}\`)/g" "$file" 2>/dev/null
                # Replace with parameters: t("old_key", ...)
                sed -i.tmp "s/t(\"${old_key_escaped}\",/t(\"${new_key_escaped}\",/g" "$file" 2>/dev/null
                sed -i.tmp "s/t('${old_key_escaped}',/t('${new_key_escaped}',/g" "$file" 2>/dev/null
                sed -i.tmp "s/t(\`${old_key_escaped}\`,/t(\`${new_key_escaped}\`,/g" "$file" 2>/dev/null
                
                # Remove .tmp files created by sed -i
                rm -f "${file}.tmp" 2>/dev/null
                
                total_replacements=$((total_replacements + count_before))
            fi
        done <<< "$ts_files"
    done < "$TEMP_DIR/mappings.txt"
    
    if [ "$total_replacements" -gt 0 ]; then
        echo -e "\n${GREEN}✓ TypeScript files updated!${NC}"
        echo "  Files modified: $files_updated"
        echo "  Total replacements: $total_replacements"
    else
        echo -e "\n${GREEN}✓ No translation key updates needed in TypeScript files${NC}"
    fi
}

echo -e "${GREEN}Starting translation deduplication...${NC}"

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo -e "${RED}Error: jq is required but not installed.${NC}"
    echo "Install with: brew install jq (macOS) or apt-get install jq (Linux)"
    exit 1
fi

# Check if translations file exists
if [ ! -f "$TRANSLATIONS_FILE" ]; then
    echo -e "${RED}Error: $TRANSLATIONS_FILE not found${NC}"
    exit 1
fi

# Create backup
echo -e "${YELLOW}Creating backup: $BACKUP_FILE${NC}"
cp "$TRANSLATIONS_FILE" "$BACKUP_FILE"

# Analyze duplicates using jq
echo -e "${YELLOW}Analyzing duplicate values...${NC}"

# Step 1: Group entries by value and find duplicates
# Output format: {"value": "text", "keys": ["key1", "key2"]}
jq -c '
  to_entries 
  | group_by(.value) 
  | map({value: .[0].value, keys: map(.key)}) 
  | .[] 
  | select(.keys | length > 1)
' "$TRANSLATIONS_FILE" > "$TEMP_DIR/duplicates.jsonl"

# Count duplicates
DUPLICATE_COUNT=$(wc -l < "$TEMP_DIR/duplicates.jsonl" | tr -d ' ')
if [ "$DUPLICATE_COUNT" -eq 0 ]; then
    echo -e "\n${GREEN}✓ No duplicates found. Translation file is already clean.${NC}"
    exit 0
fi

echo "Found $DUPLICATE_COUNT duplicate value groups"

# Step 2: Process each duplicate group and create key mapping
echo '{}' > "$MAPPING_FILE"
REMOVED_COUNT=0

# Process each duplicate group
while IFS= read -r duplicate_json; do
    # Extract value and keys
    value=$(echo "$duplicate_json" | jq -r '.value')
    keys_json=$(echo "$duplicate_json" | jq -c '.keys')
    
    # Sort keys by length (longest first), then alphabetically
    # jq sort_by sorts by the expression result, so we use negative length for descending
    preferred_key=$(echo "$keys_json" | jq -r 'sort_by(-length, .) | .[0]')
    other_keys=$(echo "$keys_json" | jq -r 'sort_by(-length, .) | .[1:] | .[]')
    
    # Add mappings for all non-preferred keys
    while IFS= read -r old_key; do
        # Update mapping file using jq
        jq --arg old "$old_key" --arg new "$preferred_key" '. + {($old): $new}' "$MAPPING_FILE" > "$TEMP_DIR/mapping.tmp"
        mv "$TEMP_DIR/mapping.tmp" "$MAPPING_FILE"
        REMOVED_COUNT=$((REMOVED_COUNT + 1))
    done <<< "$other_keys"
    
    # Display duplicate group
    value_preview=$(echo "$value" | head -c 50)
    if [ ${#value} -gt 50 ]; then
        value_preview="${value_preview}..."
    fi
    echo ""
    echo "Value: \"$value_preview\""
    echo "  ✓ Keeping: $preferred_key"
    while IFS= read -r old_key; do
        echo "  ✗ Removing: $old_key → $preferred_key"
    done <<< "$other_keys"
done < "$TEMP_DIR/duplicates.jsonl"

# Step 3: Remove duplicate keys from translations file
echo -e "\n${YELLOW}Removing duplicate keys from translations file...${NC}"

# Use jq to filter out keys that exist in the mapping file
# Read mapping keys into an array and filter them out
jq --slurpfile mapping "$MAPPING_FILE" '
  $mapping[0] as $map |
  with_entries(select(.key as $k | ($map | keys | index($k)) == null))
' "$TRANSLATIONS_FILE" > "$TEMP_DIR/translations.tmp"
mv "$TEMP_DIR/translations.tmp" "$TRANSLATIONS_FILE"

# Get final key count
FINAL_COUNT=$(jq 'length' "$TRANSLATIONS_FILE")

echo ""
echo "Removed $REMOVED_COUNT duplicate keys"
echo "Keeping $FINAL_COUNT unique keys"

# Verify mapping file
if [ -f "$MAPPING_FILE" ] && [ -s "$MAPPING_FILE" ]; then
    MAPPING_SIZE=$(jq 'length' "$MAPPING_FILE")
    if [ "$MAPPING_SIZE" -gt 0 ]; then
        echo -e "\n${GREEN}✓ Deduplication complete!${NC}"
        echo -e "${YELLOW}Key mapping saved to: $MAPPING_FILE${NC}"
        echo -e "${YELLOW}Backup saved to: $BACKUP_FILE${NC}"
        
        # Step 4: Update TypeScript files
        echo -e "\n${YELLOW}Updating TypeScript files...${NC}"
        update_ts_files
    else
        echo -e "\n${GREEN}✓ No duplicates found. Translation file is already clean.${NC}"
        rm "$MAPPING_FILE"
    fi
else
    echo -e "\n${GREEN}✓ No duplicates found. Translation file is already clean.${NC}"
    [ -f "$MAPPING_FILE" ] && rm "$MAPPING_FILE"
fi
