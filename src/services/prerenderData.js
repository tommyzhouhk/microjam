// API responses captured at build time (scripts/prerender.js), keyed by API path.
// Pages use them as initial state, so crawlers get real content instead of "Loading...",
// and still refetch on mount to pick up anything newer than the last deploy.
const ELEMENT_ID = 'prerender-data';

let responses = {};
let usedPaths = new Set();

if (typeof document !== 'undefined') {
  try {
    responses = JSON.parse(document.getElementById(ELEMENT_ID)?.textContent || '{}');
  } catch (error) {
    console.error('Ignoring unreadable prerender data', error);
  }
}

const getPrerendered = (path) => {
  if (path in responses) usedPaths.add(path);
  return responses[path];
};

// Server side only: provide the responses for the next render.
const setPrerendered = (next) => {
  responses = next;
  usedPaths = new Set();
};

// Server side only: just the responses the last render read, for embedding in that page.
const getUsedPrerendered = () =>
  Object.fromEntries([...usedPaths].map((path) => [path, responses[path]]));

export { ELEMENT_ID, getPrerendered, setPrerendered, getUsedPrerendered };
