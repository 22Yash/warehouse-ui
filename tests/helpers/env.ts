export interface EvalCredentials {
  username: string;
  password: string;
}

export interface EvalConfig {
  apiBaseUrl: string;
  admin: EvalCredentials;
  auditor: EvalCredentials;
  technician: EvalCredentials;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getEvalConfig(): EvalConfig {
  const rawApiBase = process.env.API_BASE_URL?.trim() || "http://127.0.0.1:8000";
  return {
    apiBaseUrl: rawApiBase.replace(/\/+$/, ""),
    admin: {
      username: requireEnv("EVAL_ADMIN_USERNAME"),
      password: requireEnv("EVAL_ADMIN_PASSWORD"),
    },
    auditor: {
      username: requireEnv("EVAL_AUDITOR_USERNAME"),
      password: requireEnv("EVAL_AUDITOR_PASSWORD"),
    },
    technician: {
      username: requireEnv("EVAL_TECHNICIAN_USERNAME"),
      password: requireEnv("EVAL_TECHNICIAN_PASSWORD"),
    },
  };
}
