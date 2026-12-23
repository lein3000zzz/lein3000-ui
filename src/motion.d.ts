/**
 * Starts the dots and the fades for everything in root, including what is added
 * later. Returns a function that stops them and puts everything back.
 */
export function start(root?: Document | HTMLElement): () => void;
