type BackendRole = 'web' | 'worker';

function parseBoolean(
  value: string | undefined,
  defaultValue: boolean,
): boolean {
  if (value === undefined) return defaultValue;

  switch (value.trim().toLowerCase()) {
    case '1':
    case 'true':
    case 'yes':
    case 'on':
      return true;
    case '0':
    case 'false':
    case 'no':
    case 'off':
      return false;
    default:
      return defaultValue;
  }
}

export function getBackendRole(): BackendRole {
  return process.env.BACKEND_ROLE === 'worker' ? 'worker' : 'web';
}

export function shouldRunSchedulers(): boolean {
  return parseBoolean(process.env.RUN_SCHEDULERS, true);
}

export function isFeatureEnabled(
  envName: string,
  defaultValue = true,
): boolean {
  return parseBoolean(process.env[envName], defaultValue);
}
