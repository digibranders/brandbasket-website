// lib/og/share-image.tsx
// The share-image designs (1200x630), all on the split-flap tiles. flapShareImage: the site's default card, a headline over four tiles with an italic line and the logo underneath.
// servicesShareImage: the homepage card, three wide tiles (Web, Social, Ads). platformsShareImage: the Social Media page card, four letter tiles with the platform names under them.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { SHARE_IMAGE_META } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

export const SHARE_IMAGE_ALT = SHARE_IMAGE_META.alt;
export const SHARE_IMAGE_SIZE = { width: SHARE_IMAGE_META.width, height: SHARE_IMAGE_META.height } as const;

// ImageResponse cannot read CSS variables: these mirror --bg, --ink, --ink-2 and --rattan-text in app/globals.css.
const BONE = "#f6f5f2";
const INK = "#15161a";
const INK_2 = "#4e5057";
const RATTAN_TEXT = "#a46c2f";

const RATTAN = "#c48a47";

// The tiles are an illustration, not page UI: dark flaps with a hinge across the middle, in the Fynix split-flap style.
const FLAP_TOP = "#2b2c33";
const FLAP_BOTTOM = "#1d1e23";
const FLAP_HINGE = "#0d0e11";
// The accent tile: rattan flaps with ink lettering (--rim-light and --rim-deep in app/globals.css).
const HOT_TOP = "#d9a465";
const HOT_BOTTOM = "#b6793a";

const root = process.cwd();
const [lockup, redHatDisplay, redHatDisplaySemiBold, redHatDisplayLightItalic, rupeeFallback] = await Promise.all([
  readFile(join(root, "public/brand/brandbasket-logo-horizontal-light.svg"), "base64"),
  // Static instances of the variable font (the parser in next/og cannot read variable fonts).
  readFile(join(root, "assets/fonts/RedHatDisplay-Regular.ttf")),
  readFile(join(root, "assets/fonts/RedHatDisplay-SemiBold.ttf")),
  readFile(join(root, "assets/fonts/RedHatDisplay-LightItalic.ttf")),
  // Red Hat Display has no ₹ glyph. Geist (next/og's own default font) has one, so the sign renders offline.
  readFile(join(root, "assets/fonts/Geist-Regular.ttf")),
]);

const FONTS = [
  { name: "Red Hat Display", data: redHatDisplay, weight: 400, style: "normal" },
  { name: "Red Hat Display", data: redHatDisplaySemiBold, weight: 600, style: "normal" },
  { name: "Red Hat Display", data: redHatDisplayLightItalic, weight: 300, style: "italic" },
  { name: "Geist", data: rupeeFallback, weight: 400, style: "normal" },
] as const;

const lockupSrc = `data:image/svg+xml;base64,${lockup}`;

export interface FlapCopy {
  readonly lead: string;
  /** Four or five letters, one per tile. */
  readonly word: string;
  readonly line: string;
  readonly lineAccent: string;
}

interface FlapSize {
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
}

const FLAP_LETTER: FlapSize = { width: 190, height: 250, fontSize: 214 };
const FLAP_FIVE: FlapSize = { width: 158, height: 226, fontSize: 186 };

/** One split-flap tile: two halves, a hinge line with a notch at each end, and the label centred over both. `hot` is the rattan accent tile. */
function Flap({ label, size = FLAP_LETTER, hot = false }: { readonly label: string; readonly size?: FlapSize; readonly hot?: boolean }): ReactElement {
  const hingeHeight = size.height < 120 ? 3 : 5;
  const hinge = Math.round(size.height / 2) - Math.floor(hingeHeight / 2);
  const notch = size.height < 120 ? 8 : 12;
  const shiftY = Math.round(size.fontSize * -0.028);
  const top = hot ? HOT_TOP : FLAP_TOP;
  const bottom = hot ? HOT_BOTTOM : FLAP_BOTTOM;
  return (
    <div
      style={{
        position: "relative", width: size.width, height: size.height, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: size.height < 120 ? 12 : 18,
        backgroundImage: `linear-gradient(180deg, ${top} 0%, ${top} 50%, ${bottom} 50%, ${bottom} 100%)`,
        boxShadow: "0 30px 40px -24px rgba(21, 22, 26, 0.55)", color: hot ? INK : RATTAN, fontSize: size.fontSize, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.02em",
      }}
    >
      <div style={{ display: "flex", transform: `translateY(${shiftY}px)`, textShadow: "0 6px 0 rgba(0, 0, 0, 0.25)" }}>{label}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: hinge, height: hingeHeight, background: FLAP_HINGE }} />
      <div style={{ position: "absolute", left: -(notch / 2), top: hinge - Math.floor((notch - hingeHeight) / 2), width: notch, height: notch, borderRadius: notch / 2, background: FLAP_HINGE }} />
      <div style={{ position: "absolute", right: -(notch / 2), top: hinge - Math.floor((notch - hingeHeight) / 2), width: notch, height: notch, borderRadius: notch / 2, background: FLAP_HINGE }} />
    </div>
  );
}

export function flapShareImage({ lead, word, line, lineAccent }: FlapCopy): ImageResponse {
  const letters = [...word];
  const size = letters.length >= 5 ? FLAP_FIVE : FLAP_LETTER;
  const gap = letters.length >= 5 ? 20 : 22;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", position: "relative", background: FRAME_BACKGROUND, color: INK, fontFamily: "Red Hat Display" }}>
        <div style={{ display: "flex", marginTop: 58, fontSize: 60, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05 }}>{lead}</div>
        <div style={{ display: "flex", marginTop: letters.length >= 5 ? 36 : 30 }}>
          {letters.map((letter, i) => (
            <div key={i} style={{ display: "flex", marginLeft: i === 0 ? 0 : gap }}>
              <Flap label={letter} size={size} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: letters.length >= 5 ? 36 : 30, fontSize: 40, fontStyle: "italic", fontWeight: 300, letterSpacing: "-0.02em" }}>
          {line}
          <span style={{ marginLeft: 10, color: RATTAN_TEXT }}>{lineAccent}</span>
        </div>
        <Footer />
      </div>
    ),
    { ...SHARE_IMAGE_SIZE, fonts: [...FONTS] },
  );
}

const FRAME_BACKGROUND = `radial-gradient(ellipse 60% 70% at 50% 42%, #ffffff, ${BONE} 75%)`;

/** The footer every card shares: the logo on the left, the domain on the right. */
function Footer(): ReactElement {
  const domain = new URL(siteConfig.url).hostname.replace(/^www\./, "");
  return (
    <div style={{ position: "absolute", left: 64, right: 64, bottom: 44, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={lockupSrc} width={202} height={34} alt="" />
      <div style={{ display: "flex", fontSize: 24, fontWeight: 600, letterSpacing: "-0.01em", color: INK_2 }}>{domain}</div>
    </div>
  );
}

export interface ServicesCopy {
  readonly lead: string;
  /** Three short words, one per wide tile; the last is the accent tile. */
  readonly tiles: readonly [string, string, string];
  readonly line: string;
  readonly lineAccent: string;
}

const FLAP_WIDE: FlapSize = { width: 340, height: 210, fontSize: 104 };

/** The homepage card: a headline over three wide tiles, one per service, then an italic line. */
export function servicesShareImage({ lead, tiles, line, lineAccent }: ServicesCopy): ImageResponse {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", position: "relative", background: FRAME_BACKGROUND, color: INK, fontFamily: "Red Hat Display" }}>
        <div style={{ display: "flex", marginTop: 54, fontSize: 60, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05 }}>{lead}</div>
        <div style={{ display: "flex", marginTop: 30 }}>
          {tiles.map((tile, i) => (
            <div key={tile} style={{ display: "flex", marginLeft: i === 0 ? 0 : 20 }}>
              <Flap label={tile} size={FLAP_WIDE} hot={i === tiles.length - 1} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 40, fontStyle: "italic", fontWeight: 300, letterSpacing: "-0.02em" }}>
          {line}
          <span style={{ marginLeft: 10, color: RATTAN_TEXT }}>{lineAccent}</span>
        </div>
        <Footer />
      </div>
    ),
    { ...SHARE_IMAGE_SIZE, fonts: [...FONTS] },
  );
}

export interface PlatformsCopy {
  readonly lead: string;
  /** One entry per tile: the letter on the tile and the platform name under it. The last is the accent tile. */
  readonly platforms: readonly { readonly letter: string; readonly name: string }[];
}

const FLAP_PLATFORM: FlapSize = { width: 170, height: 228, fontSize: 196 };

/** The Social Media page card: a headline over one letter tile per platform, each with its name underneath. */
export function platformsShareImage({ lead, platforms }: PlatformsCopy): ImageResponse {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", position: "relative", background: FRAME_BACKGROUND, color: INK, fontFamily: "Red Hat Display" }}>
        <div style={{ display: "flex", marginTop: 70, fontSize: 60, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05 }}>{lead}</div>
        <div style={{ display: "flex", marginTop: 44 }}>
          {platforms.map((platform, i) => (
            <div key={platform.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", marginLeft: i === 0 ? 0 : 22 }}>
              <Flap label={platform.letter} size={FLAP_PLATFORM} hot={i === platforms.length - 1} />
              <div style={{ display: "flex", marginTop: 18, fontSize: 26, fontWeight: 600, color: INK_2 }}>{platform.name}</div>
            </div>
          ))}
        </div>
        <Footer />
      </div>
    ),
    { ...SHARE_IMAGE_SIZE, fonts: [...FONTS] },
  );
}

export interface StoreOfferCopy {
  readonly lead: string;
  readonly signWord: string;
  readonly signSub: string;
  readonly storeLabel: string;
  readonly orderTitle: string;
  readonly orderSub: string;
  readonly line: string;
  readonly lineAccent: string;
}

const FLAP_SIGN: FlapSize = { width: 64, height: 84, fontSize: 58 };

/** The Ecommerce landing page card: a striped storefront card, split-flap OPEN sign, and parcel tag on the bone canvas. */
export function storeOfferShareImage(copy: StoreOfferCopy): ImageResponse {
  const awningStripes = Array.from({ length: 10 }, (_, i) => i % 2 === 0);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", position: "relative", background: FRAME_BACKGROUND, color: INK, fontFamily: "Red Hat Display" }}>
        <div style={{ display: "flex", marginTop: 44, fontSize: 58, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05 }}>{copy.lead}</div>

        <div style={{ position: "relative", display: "flex", width: 900, height: 326, marginTop: 22, alignItems: "center", justifyContent: "flex-start" }}>
          {/* Striped-awning storefront window */}
          <div
            style={{
              display: "flex", flexDirection: "column", width: 540, height: 288, marginLeft: 18, borderRadius: 24, overflow: "hidden",
              background: "#ffffff", border: "1.5px solid #e3e0d9", boxShadow: "0 32px 54px -26px rgba(40, 28, 14, 0.28)",
              transform: "rotate(-1.5deg)",
            }}
          >
            {/* Shop awning */}
            <div style={{ display: "flex", width: "100%", height: 42, borderBottom: "3px solid #b6793a" }}>
              {awningStripes.map((warm, idx) => (
                <div key={idx} style={{ display: "flex", flex: 1, height: "100%", background: warm ? RATTAN : "#f4e6d3" }} />
              ))}
            </div>

            {/* Storefront header bar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", borderBottom: "1px solid #eeece7" }}>
              <div style={{ display: "flex", alignItems: "center", fontSize: 16, fontWeight: 600, letterSpacing: "0.08em", color: "#8a5524" }}>
                <div style={{ width: 9, height: 9, borderRadius: 5, background: RATTAN, marginRight: 9 }} />
                {copy.storeLabel}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: 4, background: "#e3e0d9" }} />
                <div style={{ width: 8, height: 8, borderRadius: 4, background: "#e3e0d9" }} />
                <div style={{ width: 8, height: 8, borderRadius: 4, background: RATTAN }} />
              </div>
            </div>

            {/* Product shelf inside storefront */}
            <div style={{ display: "flex", padding: "18px 24px", gap: 18 }}>
              <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 12, borderRadius: 16, background: "#f6f5f2", border: "1px solid #e3e0d9" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 90, borderRadius: 11, background: "#f4e6d3" }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                    <path d="M6 8h12l1 12H5L6 8Z" fill="#c48a47" stroke="#8a5524" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#15161a" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                  <div style={{ display: "flex", width: 88, height: 10, borderRadius: 5, background: INK }} />
                  <div style={{ display: "flex", padding: "5px 12px", borderRadius: 999, background: INK, color: "#ffffff", fontSize: 12, fontWeight: 600 }}>Add</div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 12, borderRadius: 16, background: "#f6f5f2", border: "1px solid #e3e0d9" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 90, borderRadius: 11, background: "#eeece7" }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="7" width="16" height="12" rx="2" fill="#d9a465" stroke="#8a5524" strokeWidth="1.5" />
                    <path d="M12 7v12M4 12h16" stroke="#8a5524" strokeWidth="1.5" />
                  </svg>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                  <div style={{ display: "flex", width: 76, height: 10, borderRadius: 5, background: "#4e5057" }} />
                  <div style={{ display: "flex", padding: "5px 12px", borderRadius: 999, background: "#ffffff", border: "1px solid #e3e0d9", color: INK, fontSize: 12, fontWeight: 600 }}>View</div>
                </div>
              </div>
            </div>
          </div>

          {/* Hanging Split-Flap OPEN Sign */}
          <div
            style={{
              position: "absolute", right: 24, top: 8, display: "flex", flexDirection: "column", alignItems: "center",
              padding: "18px 20px 14px", borderRadius: 22, background: INK,
              boxShadow: "0 30px 52px -20px rgba(21, 22, 26, 0.58)", transform: "rotate(2.5deg)",
            }}
          >
            <div style={{ display: "flex" }}>
              {[...copy.signWord].map((ch, idx) => (
                <div key={idx} style={{ display: "flex", marginLeft: idx === 0 ? 0 : 10 }}>
                  <Flap label={ch} size={FLAP_SIGN} hot />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", marginTop: 11, fontSize: 13, fontWeight: 600, letterSpacing: "0.14em", color: HOT_TOP }}>
              {copy.signSub}
            </div>
          </div>

          {/* Order Confirmed Parcel Tag */}
          <div
            style={{
              position: "absolute", right: 54, bottom: 14, display: "flex", alignItems: "center",
              padding: "14px 22px", borderRadius: 18, background: "#f4e6d3", border: "1.5px solid #c48a47",
              boxShadow: "0 22px 38px -20px rgba(40, 28, 14, 0.42)", transform: "rotate(-2deg)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12, background: INK, marginRight: 14 }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M5 12.5 9.5 17 19 7.5" stroke="#d9a465" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 21, fontWeight: 600, letterSpacing: "-0.02em", color: INK }}>{copy.orderTitle}</div>
              <div style={{ display: "flex", marginTop: 2, fontSize: 15, fontWeight: 600, color: "#8a5524" }}>{copy.orderSub}</div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 18, fontSize: 38, fontStyle: "italic", fontWeight: 300, letterSpacing: "-0.02em" }}>
          {copy.line}
          <span style={{ marginLeft: 10, color: RATTAN_TEXT }}>{copy.lineAccent}</span>
        </div>
        <Footer />
      </div>
    ),
    { ...SHARE_IMAGE_SIZE, fonts: [...FONTS] },
  );
}
