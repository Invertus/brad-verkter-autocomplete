import findCategoryFilterCode from '../src/utils/findCategoryFilterCode';

const filters = {
    abc123: [{ value: 'Drills' }, { value: 'Saws' }],
    def456: [{ value: 'Hammers' }],
};

describe('findCategoryFilterCode', () => {
    it('returns the code whose filter holds the clicked value', () => {
        expect(findCategoryFilterCode(['abc123', 'def456'], filters, 'Hammers')).toBe('def456');
    });

    it('returns undefined when no code matches', () => {
        expect(findCategoryFilterCode(['abc123'], filters, 'Hammers')).toBeUndefined();
    });

    it('returns undefined when codes are missing', () => {
        expect(findCategoryFilterCode(undefined, filters, 'Drills')).toBeUndefined();
        expect(findCategoryFilterCode([], filters, 'Drills')).toBeUndefined();
    });

    it('returns undefined when filters are missing', () => {
        expect(findCategoryFilterCode(['abc123'], undefined, 'Drills')).toBeUndefined();
    });
});
