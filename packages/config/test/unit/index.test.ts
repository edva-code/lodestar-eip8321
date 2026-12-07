import {describe, expect, it} from "vitest";
import {toHexString} from "@chainsafe/ssz";
import {ForkName, SLOTS_PER_EPOCH} from "@lodestar/params";
import {chainConfig, config} from "../../src/default.js";
import {createForkConfig} from "../../src/index.js";

describe("forks", () => {
  it("Forks should be in ascending order", () => {
    const forks = Object.values(config.forks);
    for (let i = 0; i < forks.length - 1; i++) {
      const fork1 = forks[i];
      const fork2 = forks[i + 1];

      // Use less equal to be okay with both forks being at Infinity
      expect(fork1.epoch).toBeLessThanOrEqual(fork2.epoch);
    }
  });

  it("Get phase0 fork for slot 0", () => {
    const fork = config.getForkName(0);
    expect(fork).toBe(ForkName.phase0);
  });

  it("correct prev data", () => {
    for (let i = 1; i < config.forksAscendingEpochOrder.length; i++) {
      const fork = config.forksAscendingEpochOrder[i];
      const prevFork = config.forksAscendingEpochOrder[i - 1];
      expect(toHexString(fork.prevVersion)).toBe(toHexString(prevFork.version));
      expect(fork.prevForkName).toBe(prevFork.name);
    }
  });

  it("correctly handle pre-genesis", () => {
    const postMergeTestnet = createForkConfig({...chainConfig, ALTAIR_FORK_EPOCH: 0, BELLATRIX_FORK_EPOCH: 0});
    expect(postMergeTestnet.getForkName(-1)).toBe(ForkName.bellatrix);
  });

  it("schedules eip8321 between gloas and heze", () => {
    const forkConfig = createForkConfig({
      ...chainConfig,
      ALTAIR_FORK_EPOCH: 0,
      BELLATRIX_FORK_EPOCH: 0,
      CAPELLA_FORK_EPOCH: 0,
      DENEB_FORK_EPOCH: 0,
      ELECTRA_FORK_EPOCH: 0,
      FULU_FORK_EPOCH: 0,
      GLOAS_FORK_EPOCH: 0,
      EIP8321_FORK_EPOCH: 2,
    });
    expect(forkConfig.getForkName(2 * SLOTS_PER_EPOCH - 1)).toBe(ForkName.gloas);
    expect(forkConfig.getForkName(2 * SLOTS_PER_EPOCH)).toBe(ForkName.eip8321);
    expect(forkConfig.forks.eip8321.prevForkName).toBe(ForkName.gloas);
    expect(forkConfig.forks.heze.prevForkName).toBe(ForkName.eip8321);
  });

  it("rejects heze scheduled before eip8321", () => {
    expect(() => createForkConfig({...chainConfig, EIP8321_FORK_EPOCH: 5, HEZE_FORK_EPOCH: 4})).toThrow(
      "HEZE_FORK_EPOCH"
    );
  });
});
