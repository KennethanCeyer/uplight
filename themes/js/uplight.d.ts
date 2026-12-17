export interface UpLightThemeSpec {
  readonly id: "uplight-dark" | "uplight-light" | "uplight-dusk" | "uplight-paper";
  readonly name: string;
  readonly mode: "dark" | "light";
  readonly tagline: string;
  readonly ui: {
    readonly bgChrome: string;
    readonly bgCanvas: string;
    readonly bgSubtle: string;
    readonly bgElevated: string;
    readonly bgActive: string;
    readonly bgSelection: string;
    readonly borderHairline: string;
    readonly borderFocus: string;
    readonly textPrimary: string;
    readonly textSecondary: string;
    readonly textMuted: string;
    readonly accent: string;
    readonly accentSoft: string;
    readonly cursor: string;
  };
  readonly syntax: {
    readonly keyword: string;
    readonly type: string;
    readonly func: string;
    readonly string: string;
    readonly number: string;
    readonly property: string;
    readonly decorator: string;
    readonly operator: string;
    readonly comment: string;
    readonly variable: string;
    readonly tag: string;
  };
  readonly semantic: {
    readonly error: string;
    readonly warning: string;
    readonly success: string;
    readonly info: string;
    readonly diffAdded: string;
    readonly diffModified: string;
    readonly diffDeleted: string;
  };
  readonly ansi: readonly string[];
}

export interface TermrecThemeSpec {
  name: string;
  mode: "dark" | "light";
  bg: string;
  fg: string;
  cursor: string;
  border: string;
  chromeBg: string;
  muted: string;
  fontFamily: string;
  fontSize: number;
  palette: string[];
}

export declare const UPLIGHT_DARK: UpLightThemeSpec;
export declare const UPLIGHT_LIGHT: UpLightThemeSpec;
export declare const UPLIGHT_DUSK: UpLightThemeSpec;
export declare const UPLIGHT_PAPER: UpLightThemeSpec;
export declare const UPLIGHT_THEMES: Readonly<Record<UpLightThemeSpec["id"], UpLightThemeSpec>>;
export declare function getUpLightTheme(idOrMode?: string | null): UpLightThemeSpec;
export declare function toTermrecTheme(idOrMode?: string | UpLightThemeSpec | null, overrides?: Partial<TermrecThemeSpec>): TermrecThemeSpec;
