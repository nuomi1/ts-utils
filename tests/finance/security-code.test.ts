import { join } from "node:path";

import { expect, test } from "vite-plus/test";
import { z } from "zod";

import type { InstrumentType, Market } from "@/src/finance/security-code.ts";
import { inferInstrumentType, inferMarket } from "@/src/finance/security-code.ts";
import { loadValidatedJSON } from "@/src/json/load-validated-json.ts";

type CodeSegment = {
  end: number;
  instrumentType: InstrumentType;
  market: Market;
  start: number;
};

type ExchangeSegments = {
  name: string;
  segments: CodeSegment[];
};

type DownloadedAsset = {
  assetType: AssetType;
  segments: CodeSegment[];
};

const AssetTypeSchema = z.enum(["a-share", "fund-etf", "fund-lof", "fund-reits"]);

const SYMBOL_DIR = join(import.meta.dirname, "../../data/jsons/finance/symbol");

const SymbolSchema = z.object({
  asset_type: AssetTypeSchema,
  exchange: z.enum(["SH", "SZ", "BJ"]),
  thscode: z.string(),
  ticker: z.string().regex(/^\d{6}$/),
});

const SymbolFileSchema = z.array(SymbolSchema);

type AssetType = z.infer<typeof AssetTypeSchema>;
type Symbol = z.infer<typeof SymbolSchema>;

// Code segments from the SSE, SZSE, and BSE documents referenced in security-code.ts. Stock,
// fund, and REITs segments are verified with downloaded symbols; bond segments remain exhaustive.
const STOCK_SEGMENTS: CodeSegment[] = [
  // SSE - Main board (600, 601, 603, 605)
  { end: 600999, instrumentType: "上", market: "SH", start: 600000 },
  { end: 601999, instrumentType: "上", market: "SH", start: 601000 },
  { end: 603999, instrumentType: "上", market: "SH", start: 603000 },
  { end: 605999, instrumentType: "上", market: "SH", start: 605000 },
  // SSE - STAR Market (688, 689)
  { end: 688999, instrumentType: "科", market: "SH", start: 688000 },
  { end: 689999, instrumentType: "科", market: "SH", start: 689000 },
  // SZSE - Main board (000, 001, 002, 003, 004)
  { end: 999, instrumentType: "深", market: "SZ", start: 0 },
  { end: 1999, instrumentType: "深", market: "SZ", start: 1000 },
  { end: 2999, instrumentType: "深", market: "SZ", start: 2000 },
  { end: 3999, instrumentType: "深", market: "SZ", start: 3000 },
  { end: 4999, instrumentType: "深", market: "SZ", start: 4000 },
  // SZSE - ChiNext (300-309)
  { end: 300999, instrumentType: "创", market: "SZ", start: 300000 },
  { end: 301999, instrumentType: "创", market: "SZ", start: 301000 },
  { end: 302999, instrumentType: "创", market: "SZ", start: 302000 },
  { end: 303999, instrumentType: "创", market: "SZ", start: 303000 },
  { end: 304999, instrumentType: "创", market: "SZ", start: 304000 },
  { end: 305999, instrumentType: "创", market: "SZ", start: 305000 },
  { end: 306999, instrumentType: "创", market: "SZ", start: 306000 },
  { end: 307999, instrumentType: "创", market: "SZ", start: 307000 },
  { end: 308999, instrumentType: "创", market: "SZ", start: 308000 },
  { end: 309999, instrumentType: "创", market: "SZ", start: 309000 },
  // BSE - Stocks (92)
  { end: 929999, instrumentType: "北", market: "BJ", start: 920000 },
];

const ETF_SEGMENTS: CodeSegment[] = [
  // SSE - ETFs (510, 511, 512, 513, 515, 516, 517, 518, 520, 526, 530, 551, 560, 561, 562, 563, 565, 566, 567, 581, 587, 588, 589)
  { end: 510999, instrumentType: "ETF", market: "SH", start: 510000 },
  { end: 511999, instrumentType: "ETF", market: "SH", start: 511000 },
  { end: 512999, instrumentType: "ETF", market: "SH", start: 512000 },
  { end: 513999, instrumentType: "ETF", market: "SH", start: 513000 },
  { end: 515999, instrumentType: "ETF", market: "SH", start: 515000 },
  { end: 516999, instrumentType: "ETF", market: "SH", start: 516000 },
  { end: 517999, instrumentType: "ETF", market: "SH", start: 517000 },
  { end: 518999, instrumentType: "ETF", market: "SH", start: 518000 },
  { end: 520999, instrumentType: "ETF", market: "SH", start: 520500 },
  { end: 526999, instrumentType: "ETF", market: "SH", start: 526000 },
  { end: 530999, instrumentType: "ETF", market: "SH", start: 530000 },
  { end: 551999, instrumentType: "ETF", market: "SH", start: 551000 },
  { end: 560999, instrumentType: "ETF", market: "SH", start: 560000 },
  { end: 561999, instrumentType: "ETF", market: "SH", start: 561000 },
  { end: 562999, instrumentType: "ETF", market: "SH", start: 562000 },
  { end: 563999, instrumentType: "ETF", market: "SH", start: 563000 },
  { end: 565999, instrumentType: "ETF", market: "SH", start: 565000 },
  { end: 566999, instrumentType: "ETF", market: "SH", start: 566000 },
  { end: 567999, instrumentType: "ETF", market: "SH", start: 567000 },
  { end: 581999, instrumentType: "ETF", market: "SH", start: 581000 },
  { end: 587999, instrumentType: "ETF", market: "SH", start: 587000 },
  { end: 588999, instrumentType: "ETF", market: "SH", start: 588000 },
  { end: 589999, instrumentType: "ETF", market: "SH", start: 589000 },
  // SZSE - ETFs (158, 159)
  { end: 158999, instrumentType: "ETF", market: "SZ", start: 158000 },
  { end: 159999, instrumentType: "ETF", market: "SZ", start: 159000 },
];

const LOF_SEGMENTS: CodeSegment[] = [
  // SSE - LOFs (501, 502, 506)
  { end: 501999, instrumentType: "LOF", market: "SH", start: 501000 },
  { end: 502999, instrumentType: "LOF", market: "SH", start: 502000 },
  { end: 506099, instrumentType: "LOF", market: "SH", start: 506000 },
  // SZSE - LOFs (160-169)
  { end: 160999, instrumentType: "LOF", market: "SZ", start: 160000 },
  { end: 161999, instrumentType: "LOF", market: "SZ", start: 161000 },
  { end: 162999, instrumentType: "LOF", market: "SZ", start: 162000 },
  { end: 163999, instrumentType: "LOF", market: "SZ", start: 163000 },
  { end: 164999, instrumentType: "LOF", market: "SZ", start: 164000 },
  { end: 165999, instrumentType: "LOF", market: "SZ", start: 165000 },
  { end: 166999, instrumentType: "LOF", market: "SZ", start: 166000 },
  { end: 167999, instrumentType: "LOF", market: "SZ", start: 167000 },
  { end: 168999, instrumentType: "LOF", market: "SZ", start: 168000 },
  { end: 169999, instrumentType: "LOF", market: "SZ", start: 169000 },
];

const REITS_SEGMENTS: CodeSegment[] = [
  // SSE - REITs (508)
  { end: 508099, instrumentType: "REITs", market: "SH", start: 508000 },
  { end: 508799, instrumentType: "REITs", market: "SH", start: 508600 },
  // SZSE - REITs (180, 181)
  { end: 180999, instrumentType: "REITs", market: "SZ", start: 180000 },
  { end: 181999, instrumentType: "REITs", market: "SZ", start: 181000 },
];

const DOWNLOADED_ASSETS: DownloadedAsset[] = [
  { assetType: "a-share", segments: STOCK_SEGMENTS },
  { assetType: "fund-etf", segments: ETF_SEGMENTS },
  { assetType: "fund-lof", segments: LOF_SEGMENTS },
  { assetType: "fund-reits", segments: REITS_SEGMENTS },
];

const BOND_EXCHANGES: ExchangeSegments[] = [
  {
    name: "SSE",
    segments: [
      { end: 110999, instrumentType: "债", market: "SH", start: 110000 },
      { end: 111499, instrumentType: "债", market: "SH", start: 111000 },
      { end: 113999, instrumentType: "债", market: "SH", start: 113000 },
      { end: 118699, instrumentType: "债", market: "SH", start: 118000 },
    ],
  },
  {
    name: "SZSE",
    segments: [
      { end: 123999, instrumentType: "债", market: "SZ", start: 123000 },
      { end: 127999, instrumentType: "债", market: "SZ", start: 127000 },
      { end: 128999, instrumentType: "债", market: "SZ", start: 128000 },
    ],
  },
  {
    name: "BSE",
    segments: [{ end: 810999, instrumentType: "债", market: "BJ", start: 810000 }],
  },
];

async function loadSymbols(assetType: AssetType): Promise<Symbol[]> {
  const groups = await loadValidatedJSON(join(SYMBOL_DIR, assetType), SymbolFileSchema);

  return groups.flat();
}

for (const exchange of BOND_EXCHANGES) {
  test(`inferInstrumentType recognizes every bond code in the ${exchange.name} segments`, () => {
    for (const segment of exchange.segments) {
      for (let code = segment.start; code <= segment.end; code += 1) {
        const securityCode = String(code).padStart(6, "0");

        expect(inferInstrumentType(securityCode)).toBe(segment.instrumentType);
      }
    }
  });
}

for (const { assetType, segments } of DOWNLOADED_ASSETS) {
  test(`inferInstrumentType recognizes every downloaded ${assetType} symbol`, async () => {
    const symbols = await loadSymbols(assetType);

    expect(symbols.length).toBeGreaterThan(0);

    for (const symbol of symbols) {
      expect(symbol.asset_type).toBe(assetType);

      const code = Number(symbol.ticker);
      const segment = segments.find((s) => code >= s.start && code <= s.end);

      if (segment === undefined) {
        throw new Error(`No segment for ${symbol.ticker}`);
      }

      expect(inferInstrumentType(symbol.ticker)).toBe(segment.instrumentType);
    }
  });
}

for (const exchange of BOND_EXCHANGES) {
  test(`inferMarket recognizes every bond code in the ${exchange.name} segments`, () => {
    for (const segment of exchange.segments) {
      for (let code = segment.start; code <= segment.end; code += 1) {
        const securityCode = String(code).padStart(6, "0");

        expect(inferMarket(securityCode)).toBe(segment.market);
      }
    }
  });
}

for (const { assetType } of DOWNLOADED_ASSETS) {
  test(`inferMarket recognizes every downloaded ${assetType} symbol`, async () => {
    const symbols = await loadSymbols(assetType);

    expect(symbols.length).toBeGreaterThan(0);

    for (const symbol of symbols) {
      expect(inferMarket(symbol.ticker)).toBe(symbol.exchange);
    }
  });
}

test("inferInstrumentType rejects codes that are not six digits", () => {
  const invalidCodes: string[] = ["", "60000", "6000000", "60000A", "６０００００"];

  for (const code of invalidCodes) {
    expect(() => inferInstrumentType(code)).toThrow(`Invalid security code: ${code}`);
  }
});

test("inferInstrumentType rejects unknown codes", () => {
  expect(() => inferInstrumentType("999999")).toThrow("Unknown security code: 999999");
});

test("inferMarket rejects codes that are not six digits", () => {
  const invalidCodes: string[] = ["", "60000", "6000000", "60000A", "６０００００"];

  for (const code of invalidCodes) {
    expect(() => inferMarket(code)).toThrow(`Invalid security code: ${code}`);
  }
});

test("inferMarket rejects unknown codes", () => {
  expect(() => inferMarket("999999")).toThrow("Unknown security code: 999999");
});
