/** Exchange market identifier: SH (Shanghai), SZ (Shenzhen), BJ (Beijing). */
export type Market = "SH" | "SZ" | "BJ";

/** Instrument type identifier: 上, 科, 深, 创, 北, 债, ETF, LOF, REITs. */
export type InstrumentType = "上" | "科" | "深" | "创" | "北" | "债" | "ETF" | "LOF" | "REITs";

/** Code prefix rule mapping a security code prefix to its market and instrument type. */
interface CodePrefixRule {
  /** Code prefix. */
  instrumentType: InstrumentType;
  /** Exchange market. */
  market: Market;
  /** Security code prefix. */
  prefix: string;
}

/**
 * Code prefix lookup table sorted by prefix length in descending order so longer prefixes match
 * first.
 *
 * Data sources:
 *
 * - SSE: Shanghai Stock Exchange Securities Trading Business Guide No. 4 - Guidelines for Securities
 *   Code Segment Allocation (2026 4th Revision)
 *
 *   - https://www.sse.com.cn/lawandrules/guide2025/stock/jyglywznylc/zn/
 *   - https://www.sse.com.cn/lawandrules/guide2025/stock/jyglywznylc/zn/c/c_20261217_10841120.shtml
 *   - https://www.sse.com.cn/lawandrules/guide2025/stock/jyglywznylc/zn/c/10841120/files/832937d814414790b5a8c846c2d9ce0e.docx
 * - SZSE: Shenzhen Stock Exchange Securities Code Range Table (March 2026 Revision)
 *
 *   - https://www.szse.cn/marketServices/technicalservice/doc/
 *   - https://www.szse.cn/marketServices/technicalservice/doc/P020260306733846760075.pdf
 * - BSE: Beijing Stock Exchange and NEEQ Guidelines for Compiling Securities Codes and Abbreviations
 *   (effective April 22, 2024)
 *
 *   - https://www.bse.cn/business/jygl_list.html
 *   - https://www.bse.cn/jygl_list/200021626.html
 *   - https://www.bse.cn/uploads/6/file/public/202409/20240925190326_mx3i4fixto.doc
 */
const CODE_PREFIX_RULES: CodePrefixRule[] = [
  // SSE - Main board (600, 601, 603, 605)
  { instrumentType: "上", market: "SH", prefix: "600" },
  { instrumentType: "上", market: "SH", prefix: "601" },
  { instrumentType: "上", market: "SH", prefix: "603" },
  { instrumentType: "上", market: "SH", prefix: "605" },
  // SSE - STAR Market (688, 689)
  { instrumentType: "科", market: "SH", prefix: "688" },
  { instrumentType: "科", market: "SH", prefix: "689" },
  // SSE - Convertible bonds (110, 111, 113, 118)
  { instrumentType: "债", market: "SH", prefix: "110" },
  { instrumentType: "债", market: "SH", prefix: "111" },
  { instrumentType: "债", market: "SH", prefix: "113" },
  { instrumentType: "债", market: "SH", prefix: "118" },
  // SSE - ETFs (510, 511, 512, 513, 515, 516, 517, 518, 520, 526, 530, 551, 560, 561, 562, 563, 565, 566, 567, 581, 587, 588, 589)
  { instrumentType: "ETF", market: "SH", prefix: "510" },
  { instrumentType: "ETF", market: "SH", prefix: "511" },
  { instrumentType: "ETF", market: "SH", prefix: "512" },
  { instrumentType: "ETF", market: "SH", prefix: "513" },
  { instrumentType: "ETF", market: "SH", prefix: "515" },
  { instrumentType: "ETF", market: "SH", prefix: "516" },
  { instrumentType: "ETF", market: "SH", prefix: "517" },
  { instrumentType: "ETF", market: "SH", prefix: "518" },
  { instrumentType: "ETF", market: "SH", prefix: "520" },
  { instrumentType: "ETF", market: "SH", prefix: "526" },
  { instrumentType: "ETF", market: "SH", prefix: "530" },
  { instrumentType: "ETF", market: "SH", prefix: "551" },
  { instrumentType: "ETF", market: "SH", prefix: "560" },
  { instrumentType: "ETF", market: "SH", prefix: "561" },
  { instrumentType: "ETF", market: "SH", prefix: "562" },
  { instrumentType: "ETF", market: "SH", prefix: "563" },
  { instrumentType: "ETF", market: "SH", prefix: "565" },
  { instrumentType: "ETF", market: "SH", prefix: "566" },
  { instrumentType: "ETF", market: "SH", prefix: "567" },
  { instrumentType: "ETF", market: "SH", prefix: "581" },
  { instrumentType: "ETF", market: "SH", prefix: "587" },
  { instrumentType: "ETF", market: "SH", prefix: "588" },
  { instrumentType: "ETF", market: "SH", prefix: "589" },
  // SSE - LOFs (501, 502, 506)
  { instrumentType: "LOF", market: "SH", prefix: "501" },
  { instrumentType: "LOF", market: "SH", prefix: "502" },
  { instrumentType: "LOF", market: "SH", prefix: "506" },
  // SSE - REITs (508)
  { instrumentType: "REITs", market: "SH", prefix: "508" },
  // SZSE - Main board (000, 001, 002, 003, 004)
  { instrumentType: "深", market: "SZ", prefix: "000" },
  { instrumentType: "深", market: "SZ", prefix: "001" },
  { instrumentType: "深", market: "SZ", prefix: "002" },
  { instrumentType: "深", market: "SZ", prefix: "003" },
  { instrumentType: "深", market: "SZ", prefix: "004" },
  // SZSE - ChiNext (300-309)
  { instrumentType: "创", market: "SZ", prefix: "300" },
  { instrumentType: "创", market: "SZ", prefix: "301" },
  { instrumentType: "创", market: "SZ", prefix: "302" },
  { instrumentType: "创", market: "SZ", prefix: "303" },
  { instrumentType: "创", market: "SZ", prefix: "304" },
  { instrumentType: "创", market: "SZ", prefix: "305" },
  { instrumentType: "创", market: "SZ", prefix: "306" },
  { instrumentType: "创", market: "SZ", prefix: "307" },
  { instrumentType: "创", market: "SZ", prefix: "308" },
  { instrumentType: "创", market: "SZ", prefix: "309" },
  // SZSE - Convertible bonds (123, 127, 128)
  { instrumentType: "债", market: "SZ", prefix: "123" },
  { instrumentType: "债", market: "SZ", prefix: "127" },
  { instrumentType: "债", market: "SZ", prefix: "128" },
  // SZSE - ETFs (158, 159)
  { instrumentType: "ETF", market: "SZ", prefix: "158" },
  { instrumentType: "ETF", market: "SZ", prefix: "159" },
  // SZSE - LOFs (160-169)
  { instrumentType: "LOF", market: "SZ", prefix: "160" },
  { instrumentType: "LOF", market: "SZ", prefix: "161" },
  { instrumentType: "LOF", market: "SZ", prefix: "162" },
  { instrumentType: "LOF", market: "SZ", prefix: "163" },
  { instrumentType: "LOF", market: "SZ", prefix: "164" },
  { instrumentType: "LOF", market: "SZ", prefix: "165" },
  { instrumentType: "LOF", market: "SZ", prefix: "166" },
  { instrumentType: "LOF", market: "SZ", prefix: "167" },
  { instrumentType: "LOF", market: "SZ", prefix: "168" },
  { instrumentType: "LOF", market: "SZ", prefix: "169" },
  // SZSE - REITs (180, 181)
  { instrumentType: "REITs", market: "SZ", prefix: "180" },
  { instrumentType: "REITs", market: "SZ", prefix: "181" },
  // BSE - Stocks (92)
  { instrumentType: "北", market: "BJ", prefix: "92" },
  // BSE - Convertible bonds (810)
  { instrumentType: "债", market: "BJ", prefix: "810" },
];

const SECURITY_CODE_PATTERN = /^\d{6}$/;

function findCodePrefixRule(code: string): CodePrefixRule {
  if (!SECURITY_CODE_PATTERN.test(code)) {
    throw new Error(`Invalid security code: ${code}`);
  }

  const rule = CODE_PREFIX_RULES.find((r) => code.startsWith(r.prefix));

  if (rule === undefined) {
    throw new Error(`Unknown security code: ${code}`);
  }

  return rule;
}

/**
 * Infer the instrument type from a security code.
 *
 * @param code - Security code.
 * @returns Instrument type identifier: 上, 科, 深, 创, 北, 债, ETF, LOF, REITs.
 * @throws Error when the security code is not 6 digits or is unrecognized.
 */
export function inferInstrumentType(code: string): InstrumentType {
  const rule = findCodePrefixRule(code);

  return rule.instrumentType;
}

/**
 * Infer the exchange market from a security code.
 *
 * @param code - Security code.
 * @returns Market identifier: SH (SSE), SZ (SZSE), BJ (BSE).
 * @throws Error when the security code is not 6 digits or is unrecognized.
 */
export function inferMarket(code: string): Market {
  const rule = findCodePrefixRule(code);

  return rule.market;
}
