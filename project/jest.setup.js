// Learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom";

// Polyfill Web APIs that Next.js expects
import { TextEncoder, TextDecoder } from "util";
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Mock Web APIs
global.Request = class Request {
  constructor(url, options = {}) {
    this._url = typeof url === "string" ? url : url.url;
    this.method = options.method || "GET";
    this.headers = new Headers(options.headers || {});
    this.body = options.body;
  }

  get url() {
    return this._url;
  }

  clone() {
    return new Request(this._url, {
      method: this.method,
      headers: this.headers,
      body: this.body,
    });
  }

  async json() {
    return JSON.parse(this.body || "{}");
  }

  async text() {
    return this.body || "";
  }

  async formData() {
    const formData = new FormData();
    if (this.body) {
      const params = new URLSearchParams(this.body);
      for (const [key, value] of params) {
        formData.append(key, value);
      }
    }
    return formData;
  }
};

global.Response = class Response {
  constructor(body, options = {}) {
    this.body = body;
    this.status = options.status || 200;
    this.statusText = options.statusText || "OK";
    this.headers = new Headers(options.headers || {});
  }

  static json(body, options = {}) {
    return new Response(JSON.stringify(body), {
      ...options,
      headers: {
        "content-type": "application/json",
        ...options.headers,
      },
    });
  }

  async json() {
    return JSON.parse(this.body || "{}");
  }

  async text() {
    return this.body || "";
  }

  clone() {
    return new Response(this.body, {
      status: this.status,
      statusText: this.statusText,
      headers: this.headers,
    });
  }
};

global.Headers = class Headers extends Map {
  constructor(init) {
    super();
    if (init) {
      if (init instanceof Headers) {
        for (const [key, value] of init) {
          this.set(key, value);
        }
      } else if (Array.isArray(init)) {
        for (const [key, value] of init) {
          this.set(key, value);
        }
      } else if (typeof init === "object") {
        for (const [key, value] of Object.entries(init)) {
          this.set(key, value);
        }
      }
    }
  }

  get(key) {
    return super.get(key.toLowerCase()) || null;
  }

  set(key, value) {
    return super.set(key.toLowerCase(), value);
  }

  has(key) {
    return super.has(key.toLowerCase());
  }

  delete(key) {
    return super.delete(key.toLowerCase());
  }
};

// Mock Next.js router
jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    };
  },
  useSearchParams() {
    return new URLSearchParams();
  },
  usePathname() {
    return "/";
  },
}));

// Mock Next.js image
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const React = require("react");
    return React.createElement("img", props);
  },
}));

// Mock firebase-admin to prevent ES module import issues with jose
jest.mock("firebase-admin", () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
  credential: {
    cert: jest.fn(),
  },
  auth: jest.fn(() => ({
    verifyIdToken: jest.fn(),
    getUser: jest.fn(),
    setCustomUserClaims: jest.fn(),
  })),
}));

// Mock environment variables
process.env.APP_ENV = "test";
process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "test-api-key";
process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "test-domain.firebaseapp.com";
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:password@localhost:5432/template_test?schema=public";
process.env.REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// Global test utilities
global.testUtils = {
  // Helper to wait for async operations
  waitFor: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),

  // Helper to create mock functions with return values
  createMockFn: (returnValue) => jest.fn().mockResolvedValue(returnValue),

  // Helper to mock fetch responses
  mockFetch: (response) => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
    });
  },
};

// Suppress console errors in tests unless explicitly testing them
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
};
