export type LockCommand = {
  lockId: number;
  pin: string;
  validFrom: string;
  validTo: string;
};

export interface LockProvider {
  readonly name: string;
  issuePin(command: LockCommand): Promise<{ ok: true; providerRef: string }>;
  revokePin(lockId: number, pin: string): Promise<{ ok: true }>;
  remoteUnlock(lockId: number): Promise<{ ok: true; simulated: true }>;
}

export class SimulatedLockProvider implements LockProvider {
  readonly name = "simulated";

  async issuePin(command: LockCommand) {
    return { ok: true as const, providerRef: `sim-${command.lockId}-${command.pin}` };
  }

  async revokePin() {
    return { ok: true as const };
  }

  async remoteUnlock() {
    return { ok: true as const, simulated: true as const };
  }
}

export function getLockProvider(provider = "simulated"): LockProvider {
  if (provider === "simulated") return new SimulatedLockProvider();
  return new SimulatedLockProvider();
}
