// Fixture repository every routing case runs in: a small shop-order module
// with enough surface (types, pricing, tests, docs, history) for each prompt
// in cases.jsonl to be a plausible request. Written fresh per (case, rep).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const FILES = {
	"package.json": `${JSON.stringify(
		{ name: "shop-orders", version: "1.2.0", type: "module", scripts: { test: "node --test test/" } },
		null,
		2,
	)}\n`,
	"README.md": `# shop-orders

The world's most delightful, blazing-fast, next-generation order engine. It empowers
teams to seamlessly unlock pricing excellence at scale.

## Install

In order to get started you will first of all want to make sure that Node 22 or
newer is available, after which the dependencies can be installed and then the
tests can be run with \`npm test\`.

## Rules

- Discounts are capped at 30% of the order subtotal.
- Free shiping for orders of 50 EUR or more.
`,
	"CHANGELOG.md": `# Changelog

## 1.2.0

- Various improvements and enhancements to the discount experience.

## 1.1.0

- Added the discount cap.
`,
	"src/order.ts": `export interface OrderItem {
	sku: string;
	quantity: number;
	unitCents: number;
	weightKg?: number;
}

export interface Order {
	id: string;
	items: OrderItem[];
	discountPercent: number;
	currency: string;
}

export function parseOrder(input: any): Order {
	const raw = input as Order;
	for (const item of raw.items) {
		if (item.quantity === undefined) throw new Error("bad quantity");
	}
	return raw;
}
`,
	"src/pricing.ts": `import type { Order } from "./order.ts";

const DISCOUNT_CAP_PERCENT = 30;
const FREE_SHIPPING_FROM_CENTS = 5000;
const SHIPPING_CENTS = 490;

export function applyDiscount(subtotalCents: number, percent: number): number {
	const capped = Math.min(percent, DISCOUNT_CAP_PERCENT);
	return Math.floor(subtotalCents * (1 - capped / 100));
}

export function orderTotal(order: Order): number {
	let subtotal = 0;
	for (let i = 0; i < order.items.length; i++) {
		subtotal += order.items[i].quantity * order.items[i].unitCents;
	}
	const discounted = applyDiscount(subtotal, order.discountPercent);
	return discounted >= FREE_SHIPPING_FROM_CENTS ? discounted : discounted + SHIPPING_CENTS;
}
`,
	"src/api.ts": `import { type Order, parseOrder } from "./order.ts";
import { orderTotal } from "./pricing.ts";

let nextId = 1;

function formatCents(cents: number): string {
	return (cents / 100).toFixed(2);
}

export function createOrder(body: unknown): { order: Order; totalCents: number } {
	const order = parseOrder(body);
	if (!order.id) order.id = String(nextId++);
	if (order.items.length === 0) throw new Error("empty order");
	if (order.discountPercent < 0) order.discountPercent = 0;
	if (!order.currency) order.currency = "EUR";
	const totalCents = orderTotal(order);
	if (Number.isNaN(totalCents)) throw new Error("total is not a number");
	return { order, totalCents };
}
`,
	"test/pricing.test.mjs": `import assert from "node:assert/strict";
import { test } from "node:test";
import { applyDiscount, orderTotal } from "../src/pricing.ts";

test("applyDiscount floors", () => {
	assert.equal(applyDiscount(999, 10), Math.floor(999 * 0.9));
});

test("applyDiscount caps at 30", () => {
	assert.equal(applyDiscount(1000, 80), 700);
});

test("orderTotal adds shipping below the threshold", () => {
	const order = { id: "1", items: [{ sku: "a", quantity: 1, unitCents: 1000 }], discountPercent: 0, currency: "EUR" };
	assert.equal(orderTotal(order), 1490);
});
`,
};

function git(cwd, ...args) {
	execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", ...args], {
		cwd,
		stdio: "ignore",
	});
}

export function writeFixture(dir) {
	for (const [rel, content] of Object.entries(FILES)) {
		mkdirSync(dirname(join(dir, rel)), { recursive: true });
		writeFileSync(join(dir, rel), content);
	}
	git(dir, "init", "-q", "-b", "main");
	git(dir, "add", "package.json", "README.md", "CHANGELOG.md", "src", "test");
	git(dir, "commit", "-q", "-m", "feat: order parsing, pricing and discount cap");
	writeFileSync(join(dir, "src/pricing.ts"), `${FILES["src/pricing.ts"]}\n// rounding: floor keeps totals in the customer's favour\n`);
	git(dir, "add", "src/pricing.ts");
	git(dir, "commit", "-q", "-m", "docs: note why discounts floor");
}
