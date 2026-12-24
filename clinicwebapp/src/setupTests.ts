import { TextEncoder } from 'util';

// React Router needs the encoding API missing from the test DOM.
Object.assign(globalThis, { TextEncoder });
