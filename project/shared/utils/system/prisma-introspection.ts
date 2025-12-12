import debugLog from "@/shared/utils/debug/debug";
import { Prisma } from "@/infrastructure/database/lib/generated/prisma";

export interface TableConfig {
  name: string;
  keyFields: string[];
  apiEndpoint: string;
  fieldsInfo: Record<string, FieldInfo>;
}

export interface FieldInfo {
  type: string;
  isRequired: boolean;
  isId: boolean;
  hasDefaultValue: boolean;
}

// Get schema directly from Prisma DMMF (no API call needed)
function getSchema(): { models: any[] } | null {
  try {
    const dmmf = Prisma.dmmf;
    if (!dmmf || !dmmf.datamodel) {
      return null;
    }

    // Transform DMMF models to the expected format
    const models = dmmf.datamodel.models.map((model) => ({
      name: model.name,
      fields: model.fields.map((field) => ({
        name: field.name,
        type: field.type,
        isRequired: field.isRequired,
        isId: field.isId,
        hasDefaultValue: field.hasDefaultValue,
        isList: field.isList,
      })),
    }));

    return { models };
  } catch (error) {
    debugLog.error(
      "Error getting schema from Prisma DMMF",
      { service: "prisma-introspection", operation: "getSchema" },
      error
    );
    return null;
  }
}

// Extract field information from Prisma DMMF schema
function getPrismaFieldInfo(modelName: string): {
  fields: string[];
  fieldsInfo: Record<string, FieldInfo>;
} {
  try {
    const schema = getSchema();

    if (!schema || !schema.models) {
      debugLog.warn(
        `Schema not available for model ${modelName}`,
        { service: "prisma-introspection", operation: "getPrismaFieldInfo" },
        { modelName }
      );
      return { fields: [], fieldsInfo: {} };
    }

    const model = schema.models.find((m: any) => m.name === modelName);

    if (!model) {
      debugLog.warn(
        `Model ${modelName} not found in schema`,
        { service: "prisma-introspection", operation: "getPrismaFieldInfo" },
        { modelName }
      );
      return { fields: [], fieldsInfo: {} };
    }

    const fields: string[] = [];
    const fieldsInfo: Record<string, FieldInfo> = {};

    model.fields.forEach((field: any) => {
      // Skip null/undefined fields and fields without required properties
      if (
        !field ||
        typeof field.name !== "string" ||
        typeof field.type !== "string"
      ) {
        return;
      }

      fields.push(field.name);
      fieldsInfo[field.name] = {
        type: field.type,
        isRequired: Boolean(field.isRequired),
        isId: Boolean(field.isId),
        hasDefaultValue: Boolean(field.hasDefaultValue),
      };
    });

    return { fields, fieldsInfo };
  } catch (error) {
    debugLog.error(
      `Error extracting fields for ${modelName}`,
      { service: "prisma-introspection", operation: "getPrismaFieldInfo" },
      error
    );
    return { fields: [], fieldsInfo: {} };
  }
}

export function getTableConfigs(): TableConfig[] {
  const modelConfigs = [
    { name: "User", apiEndpoint: "/api/users" },
    { name: "Order", apiEndpoint: "/api/admin/orders" },
    { name: "ContactMessage", apiEndpoint: "/api/shared/contact-messages" },
  ];

  const configs = modelConfigs.map((config) => {
    const { fields, fieldsInfo } = getPrismaFieldInfo(config.name);
    return {
      name: config.name,
      keyFields: fields,
      apiEndpoint: config.apiEndpoint,
      fieldsInfo,
    };
  });

  return configs;
}

export function generateExpectedParams(
  modelName: string
): Record<string, string> {
  const { fieldsInfo } = getPrismaFieldInfo(modelName);
  const params: Record<string, string> = {};

  Object.entries(fieldsInfo).forEach(([fieldName, info]) => {
    // Skip auto-generated fields
    if (
      fieldName === "id" ||
      fieldName === "createdAt" ||
      fieldName === "updatedAt"
    ) {
      return;
    }

    let typeStr = info.type.toLowerCase();

    // Map Prisma types to more readable formats
    switch (info.type) {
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
        // Handle arrays and enums
        if (info.type.includes("[]")) {
          typeStr = "array";
        } else {
          typeStr = info.type;
        }
    }

    const required =
      info.isRequired && !info.hasDefaultValue ? "required" : "optional";
    params[fieldName] = `${typeStr} (${required})`;
  });

  return params;
}
