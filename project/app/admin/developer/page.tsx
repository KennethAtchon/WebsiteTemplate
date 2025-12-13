/**
 * Developer Page - Modern SaaS Design
 *
 * Developer tools for database table visualization and manipulation.
 * Optimized: Server component with client component for interactivity.
 */

import { Code } from "lucide-react";
import { DeveloperInteractive } from "./components/developer-interactive";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";
import type { TableConfig } from "@/shared/utils/system/prisma-introspection";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("metadata_admin_developer_title"),
    description: t("metadata_admin_developer_description"),
  };
}

export default async function DeveloperPage() {
  const t = await getTranslations();

  // Load schema data server-side using Prisma DMMF directly
  let initialTables: TableConfig[] = [];
  let initialExpectedParamsMap: Record<string, Record<string, string>> = {};

  try {
    const dmmf = Prisma.dmmf;
    if (dmmf && dmmf.datamodel) {
      // Map of table names to API endpoints
      const tableConfigs: Array<{ name: string; apiEndpoint: string }> = [
        { name: "User", apiEndpoint: "/api/users" },
        { name: "Order", apiEndpoint: "/api/admin/orders" },
        { name: "ContactMessage", apiEndpoint: "/api/shared/contact-messages" },
      ];

      initialTables = tableConfigs.map((config) => {
        const model = dmmf.datamodel.models.find((m) => m.name === config.name);
        if (!model) {
          return {
            name: config.name,
            keyFields: [],
            apiEndpoint: config.apiEndpoint,
            fieldsInfo: {},
          };
        }

        const fields = model.fields.map((field) => field.name);
        const fieldsInfo: Record<string, any> = {};
        model.fields.forEach((field) => {
          fieldsInfo[field.name] = {
            type: field.type,
            isRequired: field.isRequired,
            isId: field.isId,
            hasDefaultValue: field.hasDefaultValue,
          };
        });

        return {
          name: config.name,
          keyFields: fields,
          apiEndpoint: config.apiEndpoint,
          fieldsInfo,
        };
      });

      // Generate expected params for each table
      const paramsMap: Record<string, Record<string, string>> = {};
      for (const table of initialTables) {
        const model = dmmf.datamodel.models.find((m) => m.name === table.name);
        if (model) {
          const params: Record<string, string> = {};
          model.fields.forEach((field) => {
            // Skip auto-generated fields
            if (
              field.name === "id" ||
              field.name === "createdAt" ||
              field.name === "updatedAt"
            ) {
              return;
            }

            let typeStr = field.type.toLowerCase();
            switch (field.type) {
              case "String":
                typeStr = "string";
                break;
              case "Int":
              case "Float":
              case "Decimal":
                typeStr = "number";
                break;
              case "Boolean":
                typeStr = "boolean";
                break;
              case "DateTime":
                typeStr = "string (ISO date)";
                break;
              case "Json":
                typeStr = "object/array (JSON)";
                break;
              default:
                if (field.type.includes("[]")) {
                  typeStr = "array";
                } else {
                  typeStr = field.type;
                }
            }

            const required =
              field.isRequired && !field.hasDefaultValue
                ? "required"
                : "optional";
            params[field.name] = `${typeStr} (${required})`;
          });
          paramsMap[table.name] = params;
        }
      }
      initialExpectedParamsMap = paramsMap;
    }
  } catch (error) {
    // If schema loading fails, pass empty arrays - client will handle error
    console.error("Failed to load schema in server component:", error);
  }

  return (
    <div className="space-y-6">
      {/* Header - Server Component */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Code className="h-6 w-6 text-primary" />
          </div>
          {t("metadata_admin_developer_title")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("metadata_admin_developer_description")}
        </p>
      </div>

      {/* Interactive Tools - Client Component */}
      <DeveloperInteractive
        initialTables={initialTables}
        initialExpectedParamsMap={initialExpectedParamsMap}
      />
    </div>
  );
}
