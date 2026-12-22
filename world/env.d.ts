/// <reference types="astro/client" />
/** Set by the scripts in dev, and only read while building. */
declare const process: { env: Record<string, string | undefined> };
