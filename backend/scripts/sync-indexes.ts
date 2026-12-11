/**
 * FILE: CLI: creates collections and indexes (`npm run db:indexes`). Run once after deploying or after model index changes.
 */
import mongoose from 'mongoose';
import { connect, disconnect, ensureIndexes } from '../src/index.js';

await connect();
await ensureIndexes();
for (const model of Object.values(mongoose.models)) console.log('ready:', model.collection.name);
await disconnect();
