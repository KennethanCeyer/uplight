export interface UpLightThemeSpec {
  readonly id: "uplight-dark" | "uplight-light" | "uplight-dusk" | "uplight-paper";
  readonly name: string;
  readonly mode: "dark" | "light";
  readonly tagline: string;
  readonly ui: Record<string, string>;
  readonly syntax: Record<string, string>;
  readonly semantic: Record<string, string>;
  readonly ansi: readonly string[];
}
export interface TermrecThemeSpec {
  name: string; mode: "dark" | "light"; bg: string; fg: string; cursor: string;
  border: string; chromeBg: string; muted: string; fontFamily: string; fontSize: number; palette: string[];
}
export declare const UPLIGHT_DARK: UpLightThemeSpec;
export declare const UPLIGHT_LIGHT: UpLightThemeSpec;
export declare const UPLIGHT_DUSK: UpLightThemeSpec;
export declare const UPLIGHT_PAPER: UpLightThemeSpec;
export declare const UPLIGHT_THEMES: Readonly<Record<UpLightThemeSpec["id"], UpLightThemeSpec>>;
export declare function getUpLightTheme(idOrMode?: string | null): UpLightThemeSpec;
export declare function toTermrecTheme(idOrMode?: string | UpLightThemeSpec | null, overrides?: Partial<TermrecThemeSpec>): TermrecThemeSpec;
