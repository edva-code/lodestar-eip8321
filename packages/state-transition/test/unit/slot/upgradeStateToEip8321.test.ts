import {describe, expect, it} from "vitest";
import {pubkeyCache} from "@chainsafe/lodestar-z/pubkeys";
import {createBeaconConfig} from "@lodestar/config";
import {getConfig} from "@lodestar/config/test-utils";
import {ForkName} from "@lodestar/params";
import {ssz} from "@lodestar/types";
import {CachedBeaconStateGloas, createCachedBeaconState} from "../../../src/index.js";
import {upgradeStateToEip8321} from "../../../src/slot/upgradeStateToEip8321.js";
import {upgradeStateToHeze} from "../../../src/slot/upgradeStateToHeze.js";
import {interopSecretKeys} from "../../../src/util/index.js";

describe("upgradeStateToEip8321", () => {
  const secretKeys = interopSecretKeys(3);

  function getGloasState(): CachedBeaconStateGloas {
    const config = createBeaconConfig(getConfig(ForkName.eip8321), Buffer.alloc(32, 0));
    const view = ssz.gloas.BeaconState.defaultViewDU();
    view.fork.previousVersion = config.FULU_FORK_VERSION;
    view.fork.currentVersion = config.GLOAS_FORK_VERSION;
    for (const sk of secretKeys) {
      view.validators.push(
        ssz.phase0.Validator.toViewDU({...ssz.phase0.Validator.defaultValue(), pubkey: sk.toPublicKey().toBytes()})
      );
    }
    view.eth1DepositIndex = 3;
    view.depositRequestsStartIndex = BigInt(3);
    view.commit();
    return createCachedBeaconState(view, {config, pubkeyCache}, {skipSyncCommitteeCache: true});
  }

  it("upgrades a gloas state with a zero randao commitment per validator and an empty pending list", () => {
    const stateGloas = getGloasState();

    const stateEip8321 = upgradeStateToEip8321(stateGloas);

    expect(stateEip8321.fork.previousVersion).toEqual(stateGloas.config.GLOAS_FORK_VERSION);
    expect(stateEip8321.fork.currentVersion).toEqual(stateGloas.config.EIP8321_FORK_VERSION);
    expect(stateEip8321.eth1DepositIndex).toBe(3);
    expect(stateEip8321.depositRequestsStartIndex).toBe(BigInt(3));
    expect(stateEip8321.validators.length).toBe(secretKeys.length);
    expect(stateEip8321.randaoCommitments.length).toBe(secretKeys.length);
    for (let i = 0; i < secretKeys.length; i++) {
      expect(stateEip8321.randaoCommitments.get(i), `commitment ${i}`).toEqual(new Uint8Array(32));
    }
    expect(stateEip8321.pendingRandaoCommitments.length).toBe(0);
    expect(() => stateEip8321.toValue()).not.toThrow();
  });

  it("carries randao commitments and pending registrations into heze", () => {
    const stateEip8321 = upgradeStateToEip8321(getGloasState());
    const commitment = new Uint8Array(32).fill(0xaa);
    const pendingCommitment = new Uint8Array(32).fill(0xbb);
    stateEip8321.randaoCommitments.set(1, commitment);
    stateEip8321.pendingRandaoCommitments.push(
      ssz.eip8321.PendingRandaoCommitment.toViewDU({
        validatorIndex: 2,
        commitment: pendingCommitment,
        activationEpoch: 3,
      })
    );
    stateEip8321.commit();

    const stateHeze = upgradeStateToHeze(stateEip8321);

    expect(stateHeze.fork.previousVersion).toEqual(stateEip8321.config.EIP8321_FORK_VERSION);
    expect(stateHeze.fork.currentVersion).toEqual(stateEip8321.config.HEZE_FORK_VERSION);
    expect(stateHeze.randaoCommitments.hashTreeRoot()).toEqual(stateEip8321.randaoCommitments.hashTreeRoot());
    expect(stateHeze.randaoCommitments.get(1)).toEqual(commitment);
    expect(stateHeze.pendingRandaoCommitments.length).toBe(1);
    expect(stateHeze.pendingRandaoCommitments.getReadonly(0).commitment).toEqual(pendingCommitment);
    expect(() => stateHeze.toValue()).not.toThrow();
  });
});
