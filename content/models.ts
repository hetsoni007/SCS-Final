export type Input = {
  k: string;
  l: string;
  min: number;
  max: number;
  step: number;
  v: number;
  f: (x: number) => string;
};
export const en = (x: number) => x.toLocaleString("en-US");
export const inr = (x: number) => x.toLocaleString("en-IN");
export const fmtRev = (n: number) =>
  n >= 1e7
    ? `$${(n / 1e6).toFixed(1)}M`
    : n >= 1e4
      ? `$${Math.round(n / 1e3)}K`
      : `$${en(Math.round(n))}`;
export const MONETIZATION: Record<
  string,
  {
    name: string;
    fit: string;
    inputs: Input[];
    calc: (v: Record<string, number>) => number;
  }
> = {
  sub: {
    name: "Subscription",
    fit: "<b>Fits:</b> recurring-value products — tools, content, communities. Revenue compounds with retention; churn is the real battle.",
    inputs: [
      {
        k: "mau",
        l: "Monthly active users",
        min: 1000,
        max: 500000,
        step: 1000,
        v: 20000,
        f: en,
      },
      {
        k: "conv",
        l: "% of users on a paid plan",
        min: 0.5,
        max: 20,
        step: 0.5,
        v: 4,
        f: (x) => `${x}%`,
      },
      {
        k: "price",
        l: "Monthly price",
        min: 1,
        max: 50,
        step: 1,
        v: 9,
        f: (x) => `$${x}`,
      },
      {
        k: "cut",
        l: "Store cut (in-app billing)",
        min: 0,
        max: 30,
        step: 15,
        v: 15,
        f: (x) => `${x}%`,
      },
    ],
    calc: (v) => v.mau * (v.conv / 100) * v.price * (1 - v.cut / 100),
  },
  iap: {
    name: "Freemium + IAP",
    fit: "<b>Fits:</b> apps with a natural 'more' to sell — features, capacity, content. The craft is the free/paid split.",
    inputs: [
      {
        k: "mau",
        l: "Monthly active users",
        min: 1000,
        max: 500000,
        step: 1000,
        v: 30000,
        f: en,
      },
      {
        k: "buy",
        l: "% of users buying each month",
        min: 0.5,
        max: 15,
        step: 0.5,
        v: 2.5,
        f: (x) => `${x}%`,
      },
      {
        k: "avg",
        l: "Average purchase",
        min: 1,
        max: 50,
        step: 1,
        v: 6,
        f: (x) => `$${x}`,
      },
      {
        k: "cut",
        l: "Store cut (in-app billing)",
        min: 0,
        max: 30,
        step: 15,
        v: 15,
        f: (x) => `${x}%`,
      },
    ],
    calc: (v) => v.mau * (v.buy / 100) * v.avg * (1 - v.cut / 100),
  },
  ads: {
    name: "Advertising",
    fit: "<b>Fits:</b> broad, high-frequency consumer apps. The math is honest — without big engaged scale, ads earn pocket change.",
    inputs: [
      {
        k: "mau",
        l: "Monthly active users",
        min: 5000,
        max: 2000000,
        step: 5000,
        v: 100000,
        f: en,
      },
      {
        k: "imp",
        l: "Ad impressions / user / month",
        min: 5,
        max: 300,
        step: 5,
        v: 60,
        f: en,
      },
      {
        k: "ecpm",
        l: "eCPM (per 1,000 impressions)",
        min: 0.5,
        max: 20,
        step: 0.5,
        v: 3,
        f: (x) => `$${x}`,
      },
    ],
    calc: (v) => ((v.mau * v.imp) / 1000) * v.ecpm,
  },
  fee: {
    name: "Commission",
    fit: "<b>Fits:</b> marketplaces and service platforms — rides, bookings, orders. Scales with transaction volume, needs liquidity.",
    inputs: [
      {
        k: "tx",
        l: "Transactions / month",
        min: 100,
        max: 200000,
        step: 100,
        v: 8000,
        f: en,
      },
      {
        k: "aov",
        l: "Average order value",
        min: 2,
        max: 200,
        step: 1,
        v: 18,
        f: (x) => `$${x}`,
      },
      {
        k: "take",
        l: "Your take-rate",
        min: 1,
        max: 30,
        step: 0.5,
        v: 12,
        f: (x) => `${x}%`,
      },
    ],
    calc: (v) => v.tx * v.aov * (v.take / 100),
  },
};
export const fmtINRk = (n: number) => {
  n = Math.round(n / 1000) * 1000;
  return n >= 100000
    ? `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`
    : `₹${inr(n)}`;
};
export const WP: Record<
  string,
  {
    name: string;
    inputs: Input[];
    calc: (v: Record<string, number>) => [number, number];
    fit: (v: Record<string, number>) => string;
  }
> = {
  biz: {
    name: "Business Website",
    inputs: [
      {
        k: "pages",
        l: "Number of pages",
        min: 3,
        max: 25,
        step: 1,
        v: 8,
        f: (x) => `${x} pages`,
      },
      {
        k: "tier",
        l: "Design level",
        min: 0,
        max: 2,
        step: 1,
        v: 0,
        f: (x) => ["Template-based", "Semi-custom", "Fully custom"][x],
      },
    ],
    calc: (v) => {
      const t = [
        { base: 22000, per: 2500 },
        { base: 45000, per: 4200 },
        { base: 95000, per: 7000 },
      ][v.tier];
      return [t.base + v.pages * t.per * 0.75, t.base + v.pages * t.per * 1.6];
    },
    fit: (v) =>
      `<b>At ${v.pages} pages with ${["a template-based site", "a semi-custom design", "a fully custom design"][v.tier]}:</b> this is a typical range for a business website of this scope in the current India market.`,
  },
  store: {
    name: "WooCommerce Store",
    inputs: [
      {
        k: "products",
        l: "Number of products",
        min: 10,
        max: 500,
        step: 10,
        v: 50,
        f: inr,
      },
      {
        k: "custom",
        l: "Custom features (multiple gateways, shipping rules, integrations)",
        min: 0,
        max: 1,
        step: 1,
        v: 0,
        f: (x) => (x ? "Yes" : "No, standard setup"),
      },
    ],
    calc: (v) => [
      65000 + v.products * 450 + (v.custom ? 30000 : 0),
      140000 + v.products * 950 + (v.custom ? 70000 : 0),
    ],
    fit: (v) =>
      `<b>At ${inr(v.products)} products${v.custom ? " with custom integrations" : ""}:</b> this reflects typical India pricing for a WooCommerce build of this scope, including payment gateway setup.`,
  },
};
