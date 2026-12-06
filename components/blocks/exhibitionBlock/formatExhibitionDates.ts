import { isValid, parseISO } from 'date-fns';
import { enGB } from 'date-fns/locale/en-GB';
import { de } from 'date-fns/locale/de';
import formatDate from '@/lib/common/helper/formatDate';

type SupportedLocale = 'de' | 'en';

const words = {
    de: { from: 'ab', until: 'bis', dayMonth: 'd. MMMM', full: 'd. MMMM yyyy' },
    en: { from: 'from', until: 'until', dayMonth: 'd MMMM', full: 'd MMMM yyyy' },
} as const;

const parse = (value?: string | null): Date | null => {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    const parsed = parseISO(value);

    return isValid(parsed) ? parsed : null;
};

/**
 * Formats the optional start and end date of an exhibition, e.g. "31. Mai – 21. Juni 2026",
 * "ab 10. Februar 2026" or "bis 1. März 2026". Returns null if neither date is set.
 */
const formatExhibitionDates = (
    dateFrom: string | null | undefined,
    dateTo: string | null | undefined,
    locale: SupportedLocale,
): string | null => {
    const from = parse(dateFrom);
    const to = parse(dateTo);
    const text = words[locale];
    const dateLocale = locale === 'en' ? enGB : de;

    if (from !== null && to !== null) {
        const sameYear = from.getFullYear() === to.getFullYear();
        const sameDay = sameYear && from.getMonth() === to.getMonth() && from.getDate() === to.getDate();

        if (sameDay) {
            return formatDate(from, text.full, dateLocale);
        }

        const start = formatDate(from, sameYear ? text.dayMonth : text.full, dateLocale);

        return `${start} – ${formatDate(to, text.full, dateLocale)}`;
    }

    if (from !== null) {
        return `${text.from} ${formatDate(from, text.full, dateLocale)}`;
    }

    if (to !== null) {
        return `${text.until} ${formatDate(to, text.full, dateLocale)}`;
    }

    return null;
};

export default formatExhibitionDates;
