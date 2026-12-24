import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { OrdersDataset } from '../src/app/orders/order.model.ts';
import { createDataset, serializeDataset } from './dataset.ts';

const text = readFileSync(new URL('../public/data/orders.json', import.meta.url), 'utf8');
const { orders, researchers, referenceDate } = JSON.parse(text) as OrdersDataset;

void test('the committed file matches the generator', () => {
  // Not assert.equal: a diff of two files this size would be unreadable.
  assert.ok(text === serializeDataset(createDataset()), 'Run "pnpm data:generate" and commit it');
});

void test('has 2,000 orders with unique, well-formed numbers', () => {
  assert.equal(orders.length, 2000);
  assert.equal(new Set(orders.map(({ id }) => id)).size, 2000);
  for (const { id } of orders) assert.match(id, /^PW-\d{4}-\d{5}$/);
});

void test('orders are consistent', () => {
  const researcherIds = new Set(researchers.map(({ id }) => id));
  for (const order of orders) {
    assert.ok(order.createdDate < order.dueDate, order.id);
    assert.ok(order.createdDate < referenceDate, order.id);
    if (order.researcherId === null) assert.equal(order.status, 'Pending', order.id);
    else assert.ok(researcherIds.has(order.researcherId), order.id);
    assert.equal(order.documents.length === 0, order.status === 'Pending', order.id);
    for (const document of order.documents) {
      assert.ok(document.recordedDate < order.createdDate, document.id);
      assert.ok(document.pages > 0, document.id);
    }
  }
});

void test('nothing involving the current owner predates the deed', () => {
  const ownerDocuments = ['Mortgage', 'Assignment of Rents', "Mechanic's Lien"];
  for (const { documents } of orders) {
    const deed = documents.find(({ type }) => type === 'Warranty Deed');
    for (const document of documents.filter(({ type }) => ownerDocuments.includes(type))) {
      assert.ok(deed && deed.recordedDate <= document.recordedDate, document.id);
    }
  }
});

void test('nobody sells a property to themselves', () => {
  for (const { parties, id } of orders.flatMap(({ documents }) => documents)) {
    const [seller, buyer] = parties.split(' → ');
    assert.notEqual(seller, buyer, id);
  }
});

void test('has a useful share of open and overdue orders', () => {
  const open = orders.filter(({ status }) => status !== 'Completed');
  const overdue = open.filter(({ dueDate }) => dueDate < referenceDate);
  assert.ok(open.length >= 200, `open: ${String(open.length)}`);
  assert.ok(overdue.length >= 20 && overdue.length <= 100, `overdue: ${String(overdue.length)}`);
});
