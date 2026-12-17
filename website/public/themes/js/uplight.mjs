// Auto-generated from uplight/src/palette.up by uplight --export
// Single source of truth for UpLight syntax, UI, and ANSI terminal themes.

export const UPLIGHT_DARK = Object.freeze({"id":"uplight-dark","name":"UpLight Dark","mode":"dark","tagline":"Charcoal dark canvas with sky blue keywords and pastel syntax.","ui":{"bgChrome":"#06070A","bgCanvas":"#0A0C10","bgSubtle":"#101217","bgElevated":"#161920","bgActive":"#1F242D","bgSelection":"#1A3252","borderHairline":"#1C2028","borderFocus":"#3A4E6E","textPrimary":"#F2F5FA","textSecondary":"#AAB4C4","textMuted":"#7A8496","accent":"#6EB8FF","accentSoft":"#162942","cursor":"#6EB8FF"},"syntax":{"keyword":"#6EB8FF","type":"#7BE5C2","func":"#7FE5F2","string":"#A6E89F","number":"#F9C48C","property":"#C5DCFA","decorator":"#F7A6BE","operator":"#9BA7B8","comment":"#7D889B","variable":"#F2F5FA","tag":"#F7969B"},"semantic":{"error":"#F7969B","warning":"#F7DA8C","success":"#82E5B4","info":"#6EB8FF","diffAdded":"#82E5B4","diffModified":"#6EB8FF","diffDeleted":"#F7969B"},"ansi":["#1A1E26","#F7969B","#A6E89F","#F7DA8C","#6EB8FF","#F7A6BE","#7FE5F2","#E2E8F2","#768092","#FBB5B9","#C2F2BC","#FCE8AD","#99CEFF","#FBC4D4","#A8F0F8","#F7FAFE"]});
export const UPLIGHT_LIGHT = Object.freeze({"id":"uplight-light","name":"UpLight Light","mode":"light","tagline":"White canvas with neutral panels and sky blue keywords.","ui":{"bgChrome":"#EAECEF","bgCanvas":"#FFFFFF","bgSubtle":"#F3F4F6","bgElevated":"#E8EAEE","bgActive":"#DCE0E6","bgSelection":"#CCE2FF","borderHairline":"#DFE2E7","borderFocus":"#7FA4D4","textPrimary":"#0E131B","textSecondary":"#3D4858","textMuted":"#596577","accent":"#1864CF","accentSoft":"#E6F0FF","cursor":"#1864CF"},"syntax":{"keyword":"#1864CF","type":"#0A7568","func":"#07718A","string":"#1E753E","number":"#B04E18","property":"#2858AD","decorator":"#AE3762","operator":"#4B5768","comment":"#5A6678","variable":"#0E131B","tag":"#BE3445"},"semantic":{"error":"#BE3445","warning":"#9A5D06","success":"#13734A","info":"#1864CF","diffAdded":"#13734A","diffModified":"#1864CF","diffDeleted":"#BE3445"},"ansi":["#171D26","#BE3445","#1E753E","#9A5D06","#1864CF","#AE3762","#07718A","#E6E8EC","#5B6778","#D44859","#288D4E","#B4710E","#327BE6","#C54E78","#108AA6","#0E131B"]});
export const UPLIGHT_DUSK = Object.freeze({"id":"uplight-dusk","name":"UpLight Dusk","mode":"dark","tagline":"Deep slate canvas with sky blue keywords and pastel syntax.","ui":{"bgChrome":"#0C0E14","bgCanvas":"#11141B","bgSubtle":"#161A23","bgElevated":"#1D222D","bgActive":"#262D3B","bgSelection":"#20395C","borderHairline":"#222836","borderFocus":"#445A7D","textPrimary":"#F3F6FC","textSecondary":"#AEB8C8","textMuted":"#808B9E","accent":"#7EC2FF","accentSoft":"#1B304D","cursor":"#7EC2FF"},"syntax":{"keyword":"#7EC2FF","type":"#87ECCB","func":"#8AEAF6","string":"#B2EDA9","number":"#FAD09E","property":"#CFE2FC","decorator":"#F9B4C9","operator":"#A2AEBF","comment":"#8490A4","variable":"#F3F6FC","tag":"#F9A3A8"},"semantic":{"error":"#F9A3A8","warning":"#FAE19B","success":"#90ECBF","info":"#7EC2FF","diffAdded":"#90ECBF","diffModified":"#7EC2FF","diffDeleted":"#F9A3A8"},"ansi":["#202530","#F9A3A8","#B2EDA9","#FAE19B","#7EC2FF","#F9B4C9","#8AEAF6","#E5ECF6","#7C879B","#FCC0C4","#CCF5C5","#FDECB8","#A6D6FF","#FDD0DF","#B2F2FA","#F7FAFE"]});
export const UPLIGHT_PAPER = Object.freeze({"id":"uplight-paper","name":"UpLight Paper","mode":"light","tagline":"Warm paper canvas with dark ink and sky blue keywords.","ui":{"bgChrome":"#EAE7E0","bgCanvas":"#FAF8F5","bgSubtle":"#F1EFE9","bgElevated":"#E6E3DB","bgActive":"#DAD6CC","bgSelection":"#CFE2FA","borderHairline":"#DFDBD2","borderFocus":"#8A9AB2","textPrimary":"#131820","textSecondary":"#414A59","textMuted":"#5C6675","accent":"#1760C6","accentSoft":"#E5EFFD","cursor":"#1760C6"},"syntax":{"keyword":"#1760C6","type":"#0A7063","func":"#076C84","string":"#1C703B","number":"#A94A16","property":"#2653A4","decorator":"#A8355E","operator":"#4E5868","comment":"#5C6675","variable":"#131820","tag":"#B73242"},"semantic":{"error":"#B73242","warning":"#945906","success":"#126E47","info":"#1760C6","diffAdded":"#126E47","diffModified":"#1760C6","diffDeleted":"#B73242"},"ansi":["#1E242E","#B73242","#1C703B","#945906","#1760C6","#A8355E","#076C84","#E8E4DC","#5C6675","#CE4858","#27884B","#AE6E0E","#3178DC","#BE4D75","#1185A0","#131820"]});

export const UPLIGHT_THEMES = Object.freeze({
  "uplight-dark": UPLIGHT_DARK,
  "uplight-light": UPLIGHT_LIGHT,
  "uplight-dusk": UPLIGHT_DUSK,
  "uplight-paper": UPLIGHT_PAPER,
});

export function getUpLightTheme(idOrMode) {
  const q = String(idOrMode || "").trim().toLowerCase();
  if (q === "light" || q === "uplight-light" || q === "minimal-light") return UPLIGHT_LIGHT;
  if (q === "dusk" || q === "uplight-dusk") return UPLIGHT_DUSK;
  if (q === "paper" || q === "uplight-paper") return UPLIGHT_PAPER;
  return UPLIGHT_DARK;
}

export function toTermrecTheme(idOrMode, overrides) {
  const t = typeof idOrMode === "object" && idOrMode && idOrMode.ui ? idOrMode : getUpLightTheme(idOrMode);
  const base = {
    name: t.id,
    mode: t.mode,
    bg: t.ui.bgCanvas,
    fg: t.ui.textPrimary,
    cursor: t.ui.cursor,
    border: t.ui.borderHairline,
    chromeBg: t.ui.bgSubtle,
    muted: t.ui.textMuted,
    fontFamily: "'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 14,
    palette: [...t.ansi],
  };
  return overrides && typeof overrides === "object" ? Object.assign(base, overrides) : base;
}
