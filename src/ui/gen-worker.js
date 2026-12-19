import { generate } from '../engine/generator.js';

onmessage = e => postMessage(generate({ level: e.data.level, seed: e.data.seed }));
