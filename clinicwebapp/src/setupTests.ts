import { TextEncoder } from 'util';

// React Router needs the encoding API missing from react-scripts' test DOM.
Object.assign(globalThis, { TextEncoder });
