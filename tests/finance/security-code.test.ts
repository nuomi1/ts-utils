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

const SYMBOL_DIR = join(import.meta.dirname, "../../data/jsons/finance/symbol/a-share");

const StockSymbolSchema = z.object({
  asset_type: z.literal("a-share"),
  exchange: z.enum(["SH", "SZ", "BJ"]),
  thscode: z.string(),
  ticker: z.string().regex(/^\d{6}$/),
});

const StockSymbolFileSchema = z.array(StockSymbolSchema);

type StockSymbol = z.infer<typeof StockSymbolSchema>;

// Code segments from the SSE, SZSE, and BSE documents referenced in security-code.ts. Stock
// segments are verified with downloaded A-share symbols; non-stock segments remain exhaustive.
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

const OTHER_EXCHANGES: ExchangeSegments[] = [
  {
    name: "SSE",
    segments: [
      { end: 110999, instrumentType: "债", market: "SH", start: 110000 },
      { end: 111499, instrumentType: "债", market: "SH", start: 111000 },
      { end: 113999, instrumentType: "债", market: "SH", start: 113000 },
      { end: 118699, instrumentType: "债", market: "SH", start: 118000 },
      { end: 508099, instrumentType: "REITs", market: "SH", start: 508000 },
      { end: 508799, instrumentType: "REITs", market: "SH", start: 508600 },
    ],
  },
  {
    name: "SZSE",
    segments: [
      { end: 123999, instrumentType: "债", market: "SZ", start: 123000 },
      { end: 127999, instrumentType: "债", market: "SZ", start: 127000 },
      { end: 128999, instrumentType: "债", market: "SZ", start: 128000 },
      { end: 180999, instrumentType: "REITs", market: "SZ", start: 180000 },
      { end: 181999, instrumentType: "REITs", market: "SZ", start: 181000 },
    ],
  },
  {
    name: "BSE",
    segments: [{ end: 810999, instrumentType: "债", market: "BJ", start: 810000 }],
  },
];

async function loadStockSymbols(): Promise<StockSymbol[]> {
  const groups = await loadValidatedJSON(SYMBOL_DIR, StockSymbolFileSchema);

  return groups.flat();
}

test("inferInstrumentType recognizes every downloaded A-share symbol", async () => {
  const symbols = await loadStockSymbols();

  expect(symbols.length).toBeGreaterThan(0);

  for (const symbol of symbols) {
    const code = Number(symbol.ticker);
    const segment = STOCK_SEGMENTS.find((s) => code >= s.start && code <= s.end);

    if (segment === undefined) {
      throw new Error(`No stock segment for ${symbol.ticker}`);
    }

    expect(inferInstrumentType(symbol.ticker)).toBe(segment.instrumentType);
  }
});

for (const exchange of OTHER_EXCHANGES) {
  test(`inferInstrumentType recognizes every non-stock code in the ${exchange.name} segments`, () => {
    for (const segment of exchange.segments) {
      for (let code = segment.start; code <= segment.end; code += 1) {
        const securityCode = String(code).padStart(6, "0");

        expect(inferInstrumentType(securityCode)).toBe(segment.instrumentType);
      }
    }
  });
}

test("inferMarket recognizes every downloaded A-share symbol", async () => {
  const symbols = await loadStockSymbols();

  expect(symbols.length).toBeGreaterThan(0);

  for (const symbol of symbols) {
    expect(inferMarket(symbol.ticker)).toBe(symbol.exchange);
  }
});

for (const exchange of OTHER_EXCHANGES) {
  test(`inferMarket recognizes every non-stock code in the ${exchange.name} segments`, () => {
    for (const segment of exchange.segments) {
      for (let code = segment.start; code <= segment.end; code += 1) {
        const securityCode = String(code).padStart(6, "0");

        expect(inferMarket(securityCode)).toBe(segment.market);
      }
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
