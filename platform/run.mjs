import {parentPort,workerData} from 'node:worker_threads';
import {study} from '../research/phase5/evaluate.mjs';
parentPort.postMessage(study(...workerData));
