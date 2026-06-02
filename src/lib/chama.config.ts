import { getServerConfig } from "./config.server";

type ChamaRateConfig = {
  baseBonusBps: number;
  memberStepBps: number;
  memberThreshold: number;
  pooledStepBps: number;
  pooledThresholdKes: number;
  maxBonusBps: number;
};

const DEFAULT_CHAMA_RATE_CONFIG: ChamaRateConfig = {
  baseBonusBps: 200,
  memberStepBps: 25,
  memberThreshold: 3,
  pooledStepBps: 10,
  pooledThresholdKes: 2500,
  maxBonusBps: 500,
};

export function getChamaRateConfig(): ChamaRateConfig {
  const config = getServerConfig();

  return {
    baseBonusBps: config.chamaBaseBonusBps ?? DEFAULT_CHAMA_RATE_CONFIG.baseBonusBps,
    memberStepBps: config.chamaMemberStepBps ?? DEFAULT_CHAMA_RATE_CONFIG.memberStepBps,
    memberThreshold: config.chamaMemberThreshold ?? DEFAULT_CHAMA_RATE_CONFIG.memberThreshold,
    pooledStepBps: config.chamaPooledStepBps ?? DEFAULT_CHAMA_RATE_CONFIG.pooledStepBps,
    pooledThresholdKes: config.chamaPooledThresholdKes ?? DEFAULT_CHAMA_RATE_CONFIG.pooledThresholdKes,
    maxBonusBps: config.chamaMaxBonusBps ?? DEFAULT_CHAMA_RATE_CONFIG.maxBonusBps,
  };
}

export function calculateChamaBonusRate(input: { memberCount: number; pooledAmount: number }) {
  const rateConfig = getChamaRateConfig();
  const memberBonusSteps = Math.floor(Math.max(0, input.memberCount - 1) / rateConfig.memberThreshold);
  const pooledBonusSteps = Math.floor(Math.max(0, input.pooledAmount) / rateConfig.pooledThresholdKes);

  const bonusBps = Math.min(
    rateConfig.maxBonusBps,
    rateConfig.baseBonusBps + memberBonusSteps * rateConfig.memberStepBps + pooledBonusSteps * rateConfig.pooledStepBps,
  );

  return {
    bonusBps,
    bonusRate: bonusBps / 10_000,
    config: rateConfig,
  };
}

export function formatBonusPercent(rate: number) {
  return `${(rate * 100).toFixed(1)}%`;
}
