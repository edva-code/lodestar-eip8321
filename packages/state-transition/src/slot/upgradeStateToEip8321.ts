import {ssz} from "@lodestar/types";
import {getCachedBeaconState} from "../cache/stateCache.js";
import {ZERO_HASH} from "../constants/index.js";
import {CachedBeaconStateEip8321, CachedBeaconStateGloas} from "../types.js";

/**
 * Upgrade a state from Gloas to Eip8321.
 * Every validator starts with a zero commitment and the pending queue is empty.
 */
export function upgradeStateToEip8321(stateGloas: CachedBeaconStateGloas): CachedBeaconStateEip8321 {
  const {config} = stateGloas;

  ssz.gloas.BeaconState.commitViewDU(stateGloas);

  const stateView = ssz.eip8321.BeaconState.defaultViewDU();

  stateView.genesisTime = stateGloas.genesisTime;
  stateView.genesisValidatorsRoot = stateGloas.genesisValidatorsRoot;
  stateView.slot = stateGloas.slot;
  stateView.fork = ssz.phase0.Fork.toViewDU({
    previousVersion: stateGloas.fork.currentVersion,
    currentVersion: config.EIP8321_FORK_VERSION,
    epoch: stateGloas.epochCtx.epoch,
  });
  stateView.latestBlockHeader = stateGloas.latestBlockHeader;
  stateView.blockRoots = stateGloas.blockRoots;
  stateView.stateRoots = stateGloas.stateRoots;
  stateView.historicalRoots = stateGloas.historicalRoots;
  stateView.eth1Data = stateGloas.eth1Data;
  stateView.eth1DataVotes = stateGloas.eth1DataVotes;
  stateView.eth1DepositIndex = stateGloas.eth1DepositIndex;
  stateView.validators = stateGloas.validators;
  stateView.balances = stateGloas.balances;
  stateView.randaoMixes = stateGloas.randaoMixes;
  stateView.slashings = stateGloas.slashings;
  stateView.previousEpochParticipation = stateGloas.previousEpochParticipation;
  stateView.currentEpochParticipation = stateGloas.currentEpochParticipation;
  stateView.justificationBits = stateGloas.justificationBits;
  stateView.previousJustifiedCheckpoint = stateGloas.previousJustifiedCheckpoint;
  stateView.currentJustifiedCheckpoint = stateGloas.currentJustifiedCheckpoint;
  stateView.finalizedCheckpoint = stateGloas.finalizedCheckpoint;
  stateView.inactivityScores = stateGloas.inactivityScores;
  stateView.currentSyncCommittee = stateGloas.currentSyncCommittee;
  stateView.nextSyncCommittee = stateGloas.nextSyncCommittee;
  stateView.latestBlockHash = stateGloas.latestBlockHash;
  stateView.nextWithdrawalIndex = stateGloas.nextWithdrawalIndex;
  stateView.nextWithdrawalValidatorIndex = stateGloas.nextWithdrawalValidatorIndex;
  stateView.historicalSummaries = stateGloas.historicalSummaries;
  stateView.depositRequestsStartIndex = stateGloas.depositRequestsStartIndex;
  stateView.depositBalanceToConsume = stateGloas.depositBalanceToConsume;
  stateView.exitBalanceToConsume = stateGloas.exitBalanceToConsume;
  stateView.earliestExitEpoch = stateGloas.earliestExitEpoch;
  stateView.consolidationBalanceToConsume = stateGloas.consolidationBalanceToConsume;
  stateView.earliestConsolidationEpoch = stateGloas.earliestConsolidationEpoch;
  stateView.pendingDeposits = stateGloas.pendingDeposits;
  stateView.pendingPartialWithdrawals = stateGloas.pendingPartialWithdrawals;
  stateView.pendingConsolidations = stateGloas.pendingConsolidations;
  stateView.proposerLookahead = stateGloas.proposerLookahead;
  stateView.builders = stateGloas.builders;
  stateView.nextWithdrawalBuilderIndex = stateGloas.nextWithdrawalBuilderIndex;
  stateView.executionPayloadAvailability = stateGloas.executionPayloadAvailability;
  stateView.builderPendingPayments = stateGloas.builderPendingPayments;
  stateView.builderPendingWithdrawals = stateGloas.builderPendingWithdrawals;
  stateView.latestExecutionPayloadBid = stateGloas.latestExecutionPayloadBid;
  stateView.payloadExpectedWithdrawals = stateGloas.payloadExpectedWithdrawals;
  stateView.ptcWindow = stateGloas.ptcWindow;
  stateView.randaoCommitments = ssz.eip8321.RandaoCommitments.toViewDU(
    Array.from({length: stateGloas.validators.length}, () => ZERO_HASH)
  );

  const stateEip8321 = getCachedBeaconState(stateView, stateGloas);
  stateEip8321.commit();
  // biome-ignore lint/complexity/useLiteralKeys: It is a protected attribute
  stateEip8321["clearCache"]();

  return stateEip8321;
}
