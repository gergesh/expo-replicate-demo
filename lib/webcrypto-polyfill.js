// Polyfill for lib0/webcrypto in React Native
// Uses expo-crypto which provides a native crypto implementation

import * as ExpoCrypto from "expo-crypto";

export const subtle = {
  digest: async (algorithm, data) => {
    const algo =
      typeof algorithm === "string" ? algorithm : algorithm.name;
    const hashAlgo = algo.replace("-", "").toUpperCase();
    const uint8Data = data instanceof Uint8Array ? data : new Uint8Array(data);
    const hash = await ExpoCrypto.digestStringAsync(
      ExpoCrypto.CryptoDigestAlgorithm[hashAlgo] ||
        ExpoCrypto.CryptoDigestAlgorithm.SHA256,
      String.fromCharCode(...uint8Data),
      { encoding: ExpoCrypto.CryptoEncoding.BASE64 }
    );
    // Convert base64 to ArrayBuffer
    const binary = atob(hash);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  },
};

export const getRandomValues = (arr) => {
  const bytes = ExpoCrypto.getRandomBytes(arr.length);
  arr.set(bytes);
  return arr;
};

// Default export for compatibility
export default {
  subtle,
  getRandomValues,
};
