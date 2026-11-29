import AsyncStorage from "@react-native-async-storage/async-storage";

export const COMMERCE_KEYS = {
  orders: "nextshop.commerce.orders",
  returns: "nextshop.commerce.returns",
  saved: "nextshop.commerce.saved",
} as const;

export type CommerceCollection = keyof typeof COMMERCE_KEYS;

const queues = new Map<CommerceCollection, Promise<unknown>>();

function exclusive<T>(collection: CommerceCollection, task: () => Promise<T>): Promise<T> {
  const run = (queues.get(collection) ?? Promise.resolve()).then(task);
  const settled = run.catch(() => undefined);
  queues.set(collection, settled);
  return run;
}

function parseJson(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const readRaw = async (collection: CommerceCollection) =>
  parseJson(await AsyncStorage.getItem(COMMERCE_KEYS[collection]));

export function readCollection<T>(collection: CommerceCollection, parse: (value: unknown) => T): Promise<T> {
  return exclusive(collection, async () => parse(await readRaw(collection).catch(() => undefined)));
}

export function transact<T, R>(
  collection: CommerceCollection,
  parse: (value: unknown) => T,
  change: (current: T) => readonly [next: T, result: R]
): Promise<R> {
  return exclusive(collection, async () => {
    const [next, result] = change(parse(await readRaw(collection)));
    await AsyncStorage.setItem(COMMERCE_KEYS[collection], JSON.stringify(next));
    return result;
  });
}
