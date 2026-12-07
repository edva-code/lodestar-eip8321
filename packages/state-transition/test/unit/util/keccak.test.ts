import {describe, expect, it} from "vitest";
import {HASH_CHAIN_RANDAO_DST} from "@lodestar/params";
import {toHex} from "@lodestar/utils";
import {hashChainStep, keccak256} from "../../../src/util/index.js";

describe("keccak256", () => {
  it("should match the legacy Keccak-256 vector for empty input", () => {
    expect(toHex(keccak256(new Uint8Array()))).toBe(
      "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470"
    );
  });

  it("should match the legacy Keccak-256 vector for 'abc'", () => {
    expect(toHex(keccak256(new TextEncoder().encode("abc")))).toBe(
      "0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45"
    );
  });

  it("hashChainStep should prefix the hash-chain DST", () => {
    const value = new Uint8Array(32).fill(0xab);
    expect(hashChainStep(value)).toEqual(keccak256(Uint8Array.from([...HASH_CHAIN_RANDAO_DST, ...value])));
    expect(hashChainStep(value)).not.toEqual(keccak256(value));
  });
});
