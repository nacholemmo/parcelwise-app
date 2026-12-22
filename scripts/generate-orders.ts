import { writeFileSync } from 'node:fs';
import { createDataset, serializeDataset } from './dataset.ts';

const target = new URL('../public/data/orders.json', import.meta.url);
const dataset = createDataset();

writeFileSync(target, serializeDataset(dataset));
console.log(`Wrote ${String(dataset.orders.length)} orders to public/data/orders.json`);
