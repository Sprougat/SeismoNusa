import { assignCodes } from './regions.js';
self.onmessage = ({ data }) => self.postMessage(assignCodes(data.points, data.geo));
