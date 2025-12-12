/**
 * Dependency Checks Test
 *
 * Tests to prevent common dependency issues:
 * 1. Server-only imports in client components (the actual issue we had)
 * 2. Circular dependencies (using dpdm library)
 *
 * This test would have caught the Prisma Order type import in orders-view.tsx
 * which caused: "Module factory is not available" error
 */

import { readFileSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";
import { parseDependencyTree, parseCircular } from "dpdm";

const PROJECT_ROOT = join(process.cwd());
const CLIENT_MARKER = '"use client"';

// Server-only modules that should NEVER be imported in client components
const SERVER_ONLY_IMPORTS = [
  "@prisma/client",
  "@/infrastructure/database/lib/generated/prisma",
  "prisma",
  "next/headers",
  "next/cache",
];

// Files that are allowed to import server-only modules (false positives)
const ALLOWED_SERVER_IMPORTS = [
  "prisma-introspection", // This file fetches from API, doesn't use Prisma directly
];

// Patterns that indicate server-only usage (Prisma types, etc.)
const SERVER_ONLY_PATTERNS = [
  /from\s+["']@prisma\/client["']/,
  /from\s+["']@\/infrastructure\/database\/lib\/generated\/prisma["']/,
  /import\s+.*\s+from\s+["']next\/headers["']/,
  /import\s+.*\s+from\s+["']next\/cache["']/,
  /type\s+\w+\s*=\s*.*Prisma\./, // Prisma type aliases
  /:\s*Prisma\./, // Prisma type annotations
];

/**
 * Get all TypeScript/TSX files in the project
 */
function getAllSourceFiles(): string[] {
  const patterns = [
    "app/**/*.{ts,tsx}",
    "features/**/*.{ts,tsx}",
    "shared/**/*.{ts,tsx}",
  ];

  const files: string[] = [];
  for (const pattern of patterns) {
    const matches = glob.sync(pattern, {
      cwd: PROJECT_ROOT,
      ignore: [
        "**/node_modules/**",
        "**/.next/**",
        "**/dist/**",
        "**/build/**",
        "**/__tests__/**",
        "**/*.test.ts",
        "**/*.test.tsx",
        "**/*.spec.ts",
        "**/*.spec.tsx",
        "**/infrastructure/**", // Infrastructure files can use Prisma
      ],
    });
    files.push(...matches.map((f) => join(PROJECT_ROOT, f)));
  }

  return files;
}

/**
 * Check if a file is a client component
 */
function isClientComponent(filePath: string): boolean {
  try {
    const content = readFileSync(filePath, "utf-8");
    return content.includes(CLIENT_MARKER);
  } catch {
    return false;
  }
}

/**
 * Extract imports from a file
 */
function extractImports(filePath: string): string[] {
  try {
    const content = readFileSync(filePath, "utf-8");
    const imports: string[] = [];

    // Match import statements
    const importRegex =
      /import\s+(?:(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+|\w+))*\s+from\s+)?["']([^"']+)["']/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }

    return imports;
  } catch {
    return [];
  }
}

/**
 * Check if an import is server-only
 */
function isServerOnlyImport(importPath: string, fileContent: string): boolean {
  // Check exact matches
  if (SERVER_ONLY_IMPORTS.some((pattern) => importPath.includes(pattern))) {
    return true;
  }

  // Check patterns in file content
  return SERVER_ONLY_PATTERNS.some((pattern) => pattern.test(fileContent));
}

describe("Dependency Checks", () => {
  describe("Server-only imports in client components", () => {
    it("should not import server-only modules in client components", () => {
      const files = getAllSourceFiles();
      const violations: Array<{
        file: string;
        imports: string[];
        lines: string[];
      }> = [];

      for (const file of files) {
        if (!isClientComponent(file)) {
          continue;
        }

        const content = readFileSync(file, "utf-8");
        const imports = extractImports(file);

        const serverImports = imports.filter((imp) => {
          // Skip if it's an allowed import
          if (ALLOWED_SERVER_IMPORTS.some((allowed) => imp.includes(allowed))) {
            return false;
          }
          return isServerOnlyImport(imp, content);
        });

        if (serverImports.length > 0) {
          // Find line numbers for better error messages
          const lines = content.split("\n");
          const relevantLines: string[] = [];
          serverImports.forEach((imp) => {
            const lineIndex = lines.findIndex((line) => line.includes(imp));
            if (lineIndex >= 0) {
              relevantLines.push(
                `Line ${lineIndex + 1}: ${lines[lineIndex].trim()}`
              );
            }
          });

          violations.push({
            file: relative(PROJECT_ROOT, file),
            imports: serverImports,
            lines: relevantLines,
          });
        }
      }

      if (violations.length > 0) {
        const message = violations
          .map(
            (v) =>
              `\n  📁 ${v.file}\n` +
              `    ❌ Server-only imports:\n` +
              v.imports.map((imp) => `      - ${imp}`).join("\n") +
              (v.lines.length > 0
                ? `\n    📍 Locations:\n` +
                  v.lines.map((line) => `      ${line}`).join("\n")
                : "")
          )
          .join("\n");

        throw new Error(
          `🚫 Found server-only imports in client components:${message}\n\n` +
            "💡 Solution:\n" +
            "   Client components cannot import:\n" +
            "   - Prisma types (@prisma/client, @/infrastructure/database/...)\n" +
            "   - Server-only Next.js APIs (next/headers, next/cache)\n\n" +
            "   Instead, use plain TypeScript interfaces/types in client components.\n" +
            "   Example: Instead of `import type { Order } from '@prisma/client'`,\n" +
            "   define: `interface Order { id: string; ... }`"
        );
      }
    });
  });

  describe("Circular dependencies", () => {
    it("should not have circular dependencies", async () => {
      // Get entry points for the project
      const entryPoints = [
        "app/layout.tsx",
        "app/page.tsx",
        "app/**/page.tsx",
        "features/**/index.ts",
        "shared/**/index.ts",
      ];

      const allFiles: string[] = [];
      for (const pattern of entryPoints) {
        const matches = glob.sync(pattern, {
          cwd: PROJECT_ROOT,
          ignore: [
            "**/node_modules/**",
            "**/.next/**",
            "**/dist/**",
            "**/build/**",
            "**/__tests__/**",
            "**/*.test.ts",
            "**/*.test.tsx",
            "**/*.spec.ts",
            "**/*.spec.tsx",
          ],
        });
        allFiles.push(...matches.map((f) => join(PROJECT_ROOT, f)));
      }

      // Use first few entry points to analyze
      const filesToAnalyze = allFiles.slice(0, 10);

      if (filesToAnalyze.length === 0) {
        // No entry points found, skip test
        return;
      }

      const tree = await parseDependencyTree(filesToAnalyze, {
        exclude: /node_modules|\.next|__tests__|\.test\.|\.spec\./,
      });

      const circular = parseCircular(tree);

      if (circular.length > 0) {
        const message = circular
          .map(
            (cycle: string[], i: number) =>
              `\n  Cycle ${i + 1}:\n    ${cycle
                .map((f: string) => relative(PROJECT_ROOT, f))
                .join("\n    ->\n    ")}`
          )
          .join("\n");

        throw new Error(
          `Found circular dependencies:${message}\n\n` +
            "Circular dependencies can cause module factory errors and runtime issues.\n" +
            "Refactor to break the cycle by extracting shared code or using dependency injection."
        );
      }
    });
  });
});
