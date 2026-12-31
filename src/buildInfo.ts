export type BuildInfo = {
  version: string;
  build: string;
  commit: string;
};

type Source = {
  nativeVersion: string | null;
  nativeBuild: string | null;
  configVersion: string | undefined;
  commit: unknown;
};

/** Native values win because they describe the installed binary. The web has none. */
export function toBuildInfo(source: Source): BuildInfo {
  return {
    version: source.nativeVersion ?? source.configVersion ?? 'unknown',
    build: source.nativeBuild ?? '-',
    commit:
      typeof source.commit === 'string' && source.commit !== ''
        ? source.commit.slice(0, 7)
        : 'unknown',
  };
}
