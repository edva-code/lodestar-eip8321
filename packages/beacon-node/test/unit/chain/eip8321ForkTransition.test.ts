import {describe, expect, it} from "vitest";
import {pubkeyCache} from "@chainsafe/lodestar-z/pubkeys";
import {createBeaconConfig, createChainForkConfig} from "@lodestar/config";
import {config as defaultConfig} from "@lodestar/config/default";
import {COMMITMENT_REGISTRATION_DELAY, ForkName} from "@lodestar/params";
import {
  CachedBeaconStateEip8321,
  CachedBeaconStateHeze,
  computeStartSlotAtEpoch,
  createCachedBeaconState,
  processSlots,
} from "@lodestar/state-transition";
import {ssz} from "@lodestar/types";
import {initDevState} from "../../../src/node/utils/state.js";

describe("eip8321 fork transition from gloas", () => {
  const validatorCount = 32;
  const eip8321Epoch = 1;
  const hezeEpoch = 3;
  const chainForkConfig = createChainForkConfig({
    ...defaultConfig,
    ALTAIR_FORK_EPOCH: 0,
    BELLATRIX_FORK_EPOCH: 0,
    CAPELLA_FORK_EPOCH: 0,
    DENEB_FORK_EPOCH: 0,
    ELECTRA_FORK_EPOCH: 0,
    FULU_FORK_EPOCH: 0,
    GLOAS_FORK_EPOCH: 0,
    EIP8321_FORK_EPOCH: eip8321Epoch,
    HEZE_FORK_EPOCH: hezeEpoch,
    SLOT_DURATION_MS_HEZE: defaultConfig.SLOT_DURATION_MS,
    BLOB_SCHEDULE: [],
  });

  it("upgrades gloas to eip8321, then carries and activates commitments through heze", () => {
    const genesisState = initDevState(chainForkConfig, validatorCount, {genesisTime: 1644000000});
    const config = createBeaconConfig(chainForkConfig, genesisState.genesisValidatorsRoot);
    const stateGloas = createCachedBeaconState(genesisState, {config, pubkeyCache});
    expect(config.getForkName(stateGloas.slot)).toBe(ForkName.gloas);

    const stateEip8321 = processSlots(stateGloas, computeStartSlotAtEpoch(eip8321Epoch)) as CachedBeaconStateEip8321;
    expect(config.getForkName(stateEip8321.slot)).toBe(ForkName.eip8321);
    expect(stateEip8321.fork.previousVersion).toEqual(config.GLOAS_FORK_VERSION);
    expect(stateEip8321.fork.currentVersion).toEqual(config.EIP8321_FORK_VERSION);
    expect(stateEip8321.randaoCommitments.length).toBe(validatorCount);
    expect(stateEip8321.pendingRandaoCommitments.length).toBe(0);

    const validatorIndex = 5;
    const commitment = new Uint8Array(32).fill(0xab);
    const activationEpoch = eip8321Epoch + COMMITMENT_REGISTRATION_DELAY;
    stateEip8321.pendingRandaoCommitments.push(
      ssz.eip8321.PendingRandaoCommitment.toViewDU({validatorIndex, commitment, activationEpoch})
    );
    stateEip8321.commit();

    const stateHeze = processSlots(stateEip8321, computeStartSlotAtEpoch(hezeEpoch)) as CachedBeaconStateHeze;
    expect(config.getForkName(stateHeze.slot)).toBe(ForkName.heze);
    expect(stateHeze.fork.previousVersion).toEqual(config.EIP8321_FORK_VERSION);
    expect(stateHeze.fork.currentVersion).toEqual(config.HEZE_FORK_VERSION);
    expect(stateHeze.randaoCommitments.length).toBe(validatorCount);
    expect(stateHeze.randaoCommitments.get(validatorIndex)).toEqual(new Uint8Array(32));
    expect(stateHeze.pendingRandaoCommitments.length).toBe(1);

    const stateActivated = processSlots(stateHeze, computeStartSlotAtEpoch(activationEpoch)) as CachedBeaconStateHeze;
    expect(stateActivated.randaoCommitments.get(validatorIndex)).toEqual(commitment);
    expect(stateActivated.pendingRandaoCommitments.length).toBe(0);
  });

  it("starts an eip8321 genesis with a zero commitment per validator", () => {
    const genesisConfig = createChainForkConfig({...chainForkConfig, EIP8321_FORK_EPOCH: 0});
    const genesisState = initDevState(genesisConfig, validatorCount, {genesisTime: 1644000000});
    const config = createBeaconConfig(genesisConfig, genesisState.genesisValidatorsRoot);
    const state = createCachedBeaconState(genesisState, {config, pubkeyCache}) as CachedBeaconStateEip8321;

    expect(config.getForkName(state.slot)).toBe(ForkName.eip8321);
    expect(state.fork.currentVersion).toEqual(config.EIP8321_FORK_VERSION);
    expect(state.randaoCommitments.length).toBe(validatorCount);
    for (let i = 0; i < validatorCount; i++) {
      expect(state.randaoCommitments.get(i), `commitment ${i}`).toEqual(new Uint8Array(32));
    }

    const nextEpochState = processSlots(state, computeStartSlotAtEpoch(1)) as CachedBeaconStateEip8321;
    expect(nextEpochState.randaoCommitments.length).toBe(validatorCount);
  });
});
