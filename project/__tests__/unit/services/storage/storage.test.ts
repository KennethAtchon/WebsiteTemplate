/**
 * Unit tests for Storage Service (R2)
 * Tests file upload, deletion, and URL generation
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/storage/r2", () => ({
  uploadFile: jest.fn(),
  deleteFile: jest.fn(),
  extractKeyFromUrl: jest.fn(),
}));

jest.mock("@/shared/utils/config/envUtil", () => ({
  APP_ENV: "development", // Use development to test testing prefix
  R2_PUBLIC_URL: "https://storage.example.com",
}));

import * as r2 from "@/shared/services/storage/r2";
import { storage, getStorage } from "@/shared/services/storage/index";

const mockUploadFile = r2.uploadFile as jest.MockedFunction<
  typeof r2.uploadFile
>;
const mockDeleteFile = r2.deleteFile as jest.MockedFunction<
  typeof r2.deleteFile
>;
const mockExtractKeyFromUrl = r2.extractKeyFromUrl as jest.MockedFunction<
  typeof r2.extractKeyFromUrl
>;

describe("Storage Service - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. uploadFile", () => {
    it("should upload file successfully and return URL", async () => {
      const mockFileUrl = "https://storage.example.com/test/file.pdf";
      mockUploadFile.mockResolvedValue(mockFileUrl);

      const file = Buffer.from("test content");
      const result = await storage.uploadFile(
        file,
        "test/file.pdf",
        "application/pdf"
      );

      expect(result).toBe(mockFileUrl);
      expect(mockUploadFile).toHaveBeenCalledWith(
        file,
        "test/file.pdf",
        "application/pdf"
      );
    });

    it("should handle File objects", async () => {
      const mockFile = new File(["test"], "test.pdf", {
        type: "application/pdf",
      });
      const mockFileUrl = "https://storage.example.com/test/file.pdf";
      mockUploadFile.mockResolvedValue(mockFileUrl);

      const result = await storage.uploadFile(
        mockFile,
        "test/file.pdf",
        "application/pdf"
      );

      expect(result).toBe(mockFileUrl);
      expect(mockUploadFile).toHaveBeenCalledWith(
        mockFile,
        "test/file.pdf",
        "application/pdf"
      );
    });

    it("should handle upload errors", async () => {
      const error = new Error("Upload failed");
      mockUploadFile.mockRejectedValue(error);

      const file = Buffer.from("test content");

      await expect(
        storage.uploadFile(file, "test/file.pdf", "application/pdf")
      ).rejects.toThrow("Upload failed");
    });
  });

  describe("2. deleteFile", () => {
    it("should delete file successfully using URL", async () => {
      const fileUrl = "https://storage.example.com/test/file.pdf";
      mockExtractKeyFromUrl.mockReturnValue("test/file.pdf");
      mockDeleteFile.mockResolvedValue(undefined);

      await storage.deleteFile(fileUrl);

      expect(mockExtractKeyFromUrl).toHaveBeenCalledWith(fileUrl);
      expect(mockDeleteFile).toHaveBeenCalledWith("test/file.pdf");
    });

    it("should handle URLs without extractable key", async () => {
      const fileUrl = "https://storage.example.com/test/file.pdf";
      mockExtractKeyFromUrl.mockReturnValue(null);

      await storage.deleteFile(fileUrl);

      expect(mockExtractKeyFromUrl).toHaveBeenCalledWith(fileUrl);
      expect(mockDeleteFile).not.toHaveBeenCalled();
    });

    it("should handle delete errors", async () => {
      const fileUrl = "https://storage.example.com/test/file.pdf";
      mockExtractKeyFromUrl.mockReturnValue("test/file.pdf");
      const error = new Error("Delete failed");
      mockDeleteFile.mockRejectedValue(error);

      await expect(storage.deleteFile(fileUrl)).rejects.toThrow(
        "Delete failed"
      );
    });
  });

  describe("3. getPublicUrl", () => {
    it("should generate public URL for file path", () => {
      const path = "uploads/document.pdf";
      const url = storage.getPublicUrl(path);

      expect(url).toBe(
        "https://storage.example.com/testing/uploads/document.pdf"
      );
    });

    it("should handle paths with leading slashes", () => {
      const path = "/uploads/document.pdf";
      const url = storage.getPublicUrl(path);

      expect(url).toContain("https://storage.example.com");
      expect(url).toContain("uploads/document.pdf");
    });

    it("should add testing prefix in development mode", () => {
      // APP_ENV is set to "test" in mocks, which should add testing prefix
      const path = "uploads/document.pdf";
      const url = storage.getPublicUrl(path);

      expect(url).toContain("testing/");
    });
  });

  describe("4. getStorage - Factory Function", () => {
    it("should return a new storage instance", () => {
      const newStorage = getStorage();

      expect(newStorage).toBeDefined();
      expect(newStorage.uploadFile).toBeDefined();
      expect(newStorage.deleteFile).toBeDefined();
      expect(newStorage.getPublicUrl).toBeDefined();
    });

    it("should return independent storage instances", () => {
      const storage1 = getStorage();
      const storage2 = getStorage();

      // Should be different instances
      expect(storage1).not.toBe(storage2);
    });
  });

  describe("5. Integration - Upload and Delete Flow", () => {
    it("should upload file and then delete it", async () => {
      const mockFileUrl = "https://storage.example.com/test/file.pdf";
      mockUploadFile.mockResolvedValue(mockFileUrl);
      mockExtractKeyFromUrl.mockReturnValue("test/file.pdf");
      mockDeleteFile.mockResolvedValue(undefined);

      const file = Buffer.from("test content");

      // Upload
      const uploadedUrl = await storage.uploadFile(
        file,
        "test/file.pdf",
        "application/pdf"
      );
      expect(uploadedUrl).toBe(mockFileUrl);

      // Delete
      await storage.deleteFile(uploadedUrl);
      expect(mockDeleteFile).toHaveBeenCalledWith("test/file.pdf");
    });
  });

  describe("6. Edge Cases", () => {
    it("should handle empty file paths", () => {
      const url = storage.getPublicUrl("");
      expect(url).toBeDefined();
      expect(url).toContain("https://storage.example.com");
    });

    it("should handle special characters in file paths", () => {
      const path = "uploads/file with spaces & special chars.pdf";
      const url = storage.getPublicUrl(path);

      expect(url).toBeDefined();
      expect(url).toContain("https://storage.example.com");
    });

    it("should handle very long file paths", () => {
      const longPath = "a".repeat(1000) + ".pdf";
      const url = storage.getPublicUrl(longPath);

      expect(url).toBeDefined();
      expect(url).toContain("https://storage.example.com");
    });
  });
});
