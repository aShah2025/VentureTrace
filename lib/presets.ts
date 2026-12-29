import type { Inputs } from "./engine";

export type Preset = { id: string; name: string; tag: string; inputs: Inputs };

export const PRESETS: Preset[] = [
  {
    id: "b2b-ai-saas",
    name: "B2B AI SaaS (Seed)",
    tag: "Sells software to businesses",
    inputs: { arpu: 99, cac: 280, churn: 2.5, newCustomers: 40, growth: 12, startingCash: 400_000, fixedBurn: 25_000 },
  },
  {
    id: "consumer-subscription",
    name: "Consumer Subscription (Spotify Model)",
    tag: "Cheap monthly plan, lots of customers",
    inputs: { arpu: 11, cac: 18, churn: 3.9, newCustomers: 500, growth: 8, startingCash: 500_000, fixedBurn: 35_000 },
  },
  {
    id: "high-burn-app",
    name: "High-Burn Consumer App",
    tag: "Spends big to grow, but users leave fast",
    inputs: { arpu: 15, cac: 75, churn: 12, newCustomers: 300, growth: 15, startingCash: 200_000, fixedBurn: 30_000 },
  },
  {
    id: "micro-saas",
    name: "Bootstrapped Micro-SaaS",
    tag: "Tiny team with little funding",
    inputs: { arpu: 49, cac: 40, churn: 3, newCustomers: 25, growth: 6, startingCash: 50_000, fixedBurn: 4_000 },
  },
];

export type LeverSpec = {
  key: keyof Inputs;
  label: string;
  /** Everyday explanation, including the finance term. */
  hint: string;
  unit: "$" | "%" | "";
  min: number;
  max: number;
  step: number;
};

export const LEVER_GROUPS: { title: string; levers: LeverSpec[] }[] = [
  {
    title: "Each customer",
    levers: [
      { key: "arpu", label: "Monthly price", hint: "What one customer pays (ARPU)", unit: "$", min: 1, max: 1_000, step: 1 },
      { key: "cac", label: "Cost to win a customer", hint: "Ads and sales, per customer (CAC)", unit: "$", min: 0, max: 2_000, step: 5 },
      { key: "churn", label: "Customers who leave", hint: "Share lost each month (churn)", unit: "%", min: 0.1, max: 30, step: 0.1 },
    ],
  },
  {
    title: "The company",
    levers: [
      { key: "newCustomers", label: "New customers in Month 1", hint: "How many sign up at the start", unit: "", min: 1, max: 5_000, step: 5 },
      { key: "growth", label: "Sign-up growth", hint: "Rise in new customers each month", unit: "%", min: 0, max: 40, step: 0.5 },
      { key: "startingCash", label: "Starting cash", hint: "Money in the bank (seed capital)", unit: "$", min: 10_000, max: 5_000_000, step: 10_000 },
      { key: "fixedBurn", label: "Fixed monthly costs", hint: "Salaries, rent, tools (fixed burn)", unit: "$", min: 0, max: 250_000, step: 1_000 },
    ],
  },
];
