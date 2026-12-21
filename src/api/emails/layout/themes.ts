import tokens from "./calmTokens.json";

const SYSTEM_FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export type EmailTheme = {
  ground: string;
  pageInk: string;
  footerInk: string;
  ticket: string;
  ink: string;
  frame: string;
  frameWidth: number;
  frameBottomWidth: number;
  radius: number;
  buttonFill: string;
  buttonInk: string;
  buttonEdge: string;
  buttonRadius: number;
  bodyFont: string;
  monoFont: string;
  displayFont: string;
  fontUrl: string;
  logo: string | null;
  logoSize: number;
  titleSize: number;
  strongWeight: number;
  noteInk: string;
  noteWeight: number;
  buttonSize: number;
  buttonPadding: number;
  buttonBorder: number;
  buttonBottom: number;
  stroke: number;
  avatarFill: string;
  rule: string;
  ruleWidth: number;
  item: { fill: string; line: string; border: number; bottom: number; radius: number };
};

const calm = tokens.calm;

const INTER_FONT = `Inter, ${SYSTEM_FONT}`;

export const calmTheme: EmailTheme = {
  ground: calm.colors.ground,
  pageInk: calm.colors.onGround,
  footerInk: calm.colors.muted,
  ticket: calm.colors.paper,
  ink: calm.colors.onPaper,
  frame: calm.panelLine,
  frameWidth: calm.border,
  frameBottomWidth: calm.border,
  radius: calm.panelRadius,
  buttonFill: calm.primary.fill,
  buttonInk: calm.primary.ink,
  buttonEdge: calm.primary.line,
  buttonRadius: calm.radius,
  bodyFont: INTER_FONT,
  monoFont: INTER_FONT,
  displayFont: INTER_FONT,
  fontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap",
  logo: "Kilist",
  logoSize: 18,
  titleSize: 24,
  strongWeight: 600,
  noteInk: calm.colors.muted,
  noteWeight: 400,
  buttonSize: 16,
  buttonPadding: 16,
  buttonBorder: calm.border,
  buttonBottom: calm.border,
  stroke: calm.border,
  avatarFill: calm.colors.raised,
  rule: calm.panelLine,
  ruleWidth: calm.border,
  item: { fill: calm.colors.raised, line: calm.colors.raised, border: calm.border, bottom: calm.border, radius: calm.radius },
};
