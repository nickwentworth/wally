export function uniqueBy<T, K>(arr: T[], keyFn: (item: T) => K) {
    const unique = new Map(arr.map((item) => [keyFn(item), item]));
    return Array.from(unique.values());
}
