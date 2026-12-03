import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

// A plain, readable palette: off-white page, white panels with hairline borders,
// one muted blue accent, and risk colours reserved for risk.
const config = defineConfig({
  globalCss: {
    "html, body": {
      bg: "page",
      color: "ink",
      fontFeatureSettings: "'tnum' 1",
    },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: "'IBM Plex Sans', system-ui, sans-serif" },
        body: { value: "'IBM Plex Sans', system-ui, sans-serif" },
        mono: { value: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace" },
      },
      colors: {
        brand: {
          50: { value: "#eef4f8" },
          100: { value: "#d6e4ee" },
          200: { value: "#adc9dd" },
          300: { value: "#7fa9c6" },
          400: { value: "#4f86ab" },
          500: { value: "#2f6a92" },
          600: { value: "#22577a" },
          700: { value: "#1c4764" },
          800: { value: "#17384e" },
          900: { value: "#11293a" },
          950: { value: "#0b1b27" },
        },
      },
    },
    semanticTokens: {
      colors: {
        page: { value: "#f4f5f7" },
        panel: { value: "#ffffff" },
        line: { value: "#e2e5e9" },
        ink: { value: "#1d2433" },
        inkMuted: { value: "#5b6472" },
        inkSubtle: { value: "#8a929e" },
        risk: {
          critical: { value: "#b42318" },
          high: { value: "#c4570a" },
          medium: { value: "#a17c07" },
          low: { value: "#2f7d4f" },
          unknown: { value: "#8a929e" },
        },
        brand: {
          solid: { value: "{colors.brand.600}" },
          contrast: { value: "white" },
          fg: { value: "{colors.brand.700}" },
          muted: { value: "{colors.brand.100}" },
          subtle: { value: "{colors.brand.50}" },
          emphasized: { value: "{colors.brand.200}" },
          focusRing: { value: "{colors.brand.500}" },
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
