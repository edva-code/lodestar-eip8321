import {keccak_256} from "@noble/hashes/sha3.js";
import {concatBytes} from "@noble/hashes/utils.js";
import {HASH_CHAIN_RANDAO_DST} from "@lodestar/params";

/** Legacy Ethereum Keccak-256 (not FIPS-202 SHA3-256), matching the spec's `keccak256` */
export function keccak256(data: Uint8Array): Uint8Array {
  return keccak_256(data);
}

export function hashChainStep(value: Uint8Array): Uint8Array {
  return keccak256(concatBytes(HASH_CHAIN_RANDAO_DST, value));
}
