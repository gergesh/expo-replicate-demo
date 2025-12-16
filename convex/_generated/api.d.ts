/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as tasks from "../tasks.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  tasks: typeof tasks;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  replicate: {
    public: {
      createVersion: FunctionReference<
        "mutation",
        "internal",
        {
          collection: string;
          createdBy?: string;
          documentId: string;
          label?: string;
        },
        { createdAt: number; versionId: string }
      >;
      deleteDocument: FunctionReference<
        "mutation",
        "internal",
        {
          collection: string;
          crdtBytes: ArrayBuffer;
          documentId: string;
          threshold?: number;
          version: number;
        },
        { compacted?: boolean; success: boolean }
      >;
      deleteVersion: FunctionReference<
        "mutation",
        "internal",
        { versionId: string },
        { success: boolean }
      >;
      getInitialState: FunctionReference<
        "query",
        "internal",
        { collection: string },
        { checkpoint: { lastModified: number }; crdtBytes: ArrayBuffer } | null
      >;
      getVersion: FunctionReference<
        "query",
        "internal",
        { versionId: string },
        {
          collection: string;
          createdAt: number;
          createdBy: string | null;
          documentId: string;
          label: string | null;
          stateBytes: ArrayBuffer;
          versionId: string;
        } | null
      >;
      insertDocument: FunctionReference<
        "mutation",
        "internal",
        {
          collection: string;
          crdtBytes: ArrayBuffer;
          documentId: string;
          threshold?: number;
          version: number;
        },
        { compacted?: boolean; success: boolean }
      >;
      listVersions: FunctionReference<
        "query",
        "internal",
        { collection: string; documentId: string; limit?: number },
        Array<{
          createdAt: number;
          createdBy: string | null;
          label: string | null;
          versionId: string;
        }>
      >;
      restoreVersion: FunctionReference<
        "mutation",
        "internal",
        {
          collection: string;
          createBackup?: boolean;
          documentId: string;
          versionId: string;
        },
        { backupVersionId: string | null; success: boolean }
      >;
      stream: FunctionReference<
        "query",
        "internal",
        {
          checkpoint: { lastModified: number };
          collection: string;
          limit?: number;
          vector?: ArrayBuffer;
        },
        {
          changes: Array<{
            crdtBytes: ArrayBuffer;
            documentId?: string;
            operationType: string;
            timestamp: number;
            version: number;
          }>;
          checkpoint: { lastModified: number };
          hasMore: boolean;
        }
      >;
      updateDocument: FunctionReference<
        "mutation",
        "internal",
        {
          collection: string;
          crdtBytes: ArrayBuffer;
          documentId: string;
          threshold?: number;
          version: number;
        },
        { compacted?: boolean; success: boolean }
      >;
    };
  };
};
