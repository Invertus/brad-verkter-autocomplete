export default function findCategoryFilterCode(codes, filters, value) {
    if (!Array.isArray(codes) || !filters) return undefined;

    return codes.find((code) => Array.isArray(filters[code])
        && filters[code].some((filterItem) => filterItem.value === value));
}
