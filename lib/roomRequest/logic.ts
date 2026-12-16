import {
    COMMERCIAL_CONTENT,
    COMMUNITY_CONTENT,
    OPEN_ENTRY_FREE,
    PRIVATE_OR_BUSINESS_FORMATS,
    roomRequestSteps,
} from '@/lib/roomRequest/config';
import type { Condition, FieldConfig, StepConfig, Tariff, TariffSuggestion, Values } from '@/lib/roomRequest/types';

const toList = (value: string | Array<string> | undefined): Array<string> => {
    if (value === undefined) {
        return [];
    }
    return Array.isArray(value) ? value : [value];
};

export const one = (values: Values, id: string): string => {
    const value = values[id];
    return typeof value === 'string' ? value : '';
};

export const list = (values: Values, id: string): Array<string> => toList(values[id]).filter((entry) => entry !== '');

const intersects = (selected: Array<string>, expected: string | Array<string>): boolean =>
    toList(expected).some((entry) => selected.includes(entry));

export const isVisible = (condition: Condition | undefined, values: Values): boolean => {
    if (condition === undefined) {
        return true;
    }
    if ('all' in condition) {
        return condition.all.every((c) => isVisible(c, values));
    }
    if ('any' in condition) {
        return condition.any.some((c) => isVisible(c, values));
    }
    if ('when' in condition) {
        return condition.when(values);
    }
    const selected = list(values, condition.field);
    return 'equals' in condition ? intersects(selected, condition.equals) : !intersects(selected, condition.notEquals);
};

/**
 * Keeps only the answers of fields that are visible for the current answers. Steps and fields are walked
 * in order, so stale answers of hidden fields can never influence a later condition.
 */
export const getEffectiveValues = (values: Values, steps: Array<StepConfig> = roomRequestSteps): Values => {
    const effective: Values = {};
    for (const step of steps) {
        if (!isVisible(step.showIf, effective)) {
            continue;
        }
        for (const field of step.fields) {
            const value = values[field.id];
            if (isVisible(field.showIf, effective) && value !== undefined) {
                if (field.options !== undefined && Array.isArray(value)) {
                    const visibleOptions = field.options.filter((option) => isVisible(option.showIf, effective));
                    const allowed = new Set(visibleOptions.map((option) => option.value));
                    const filtered = value.filter((entry) => allowed.has(entry));
                    const exclusiveOption = visibleOptions.find((option) => option.exclusive === true && filtered.includes(option.value));
                    effective[field.id] = exclusiveOption !== undefined ? [exclusiveOption.value] : filtered;
                } else {
                    effective[field.id] = value;
                }
            }
        }
    }
    return effective;
};

export const getVisibleSteps = (values: Values, steps: Array<StepConfig> = roomRequestSteps): Array<StepConfig> => {
    const effective = getEffectiveValues(values, steps);
    return steps.filter((step) => isVisible(step.showIf, effective));
};

export const getVisibleFields = (step: StepConfig, values: Values): Array<FieldConfig> => {
    const effective = getEffectiveValues(values);
    return step.fields.filter((field) => isVisible(field.showIf, effective));
};

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

const toMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return (hours ?? 0) * 60 + (minutes ?? 0);
};

const isRequired = (field: FieldConfig, effective: Values): boolean =>
    field.required === true || (typeof field.required === 'object' && isVisible(field.required, effective));

const validateField = (field: FieldConfig, value: string | Array<string> | undefined, required: boolean): string | undefined => {
    if (field.type === 'notice') {
        return undefined;
    }
    const entries = toList(value)
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '');

    if (entries.length === 0) {
        if (required) {
            return field.type === 'checkbox' ? 'Bitte bestätige das.' : 'Bitte fülle dieses Feld aus.';
        }
        return undefined;
    }

    if (field.type === 'checkboxes') {
        if (!entries.every((entry) => field.options?.some((option) => option.value === entry) === true)) {
            return 'Bitte wähle aus den Möglichkeiten.';
        }
        const hasExclusive = entries.some(
            (entry) => field.options?.some((option) => option.value === entry && option.exclusive === true) === true,
        );
        if (hasExclusive && entries.length > 1) {
            return 'Bitte wähle entweder diese Option oder andere Möglichkeiten.';
        }
        return undefined;
    }

    const text = entries[0] as string;
    const maxLength = field.maxLength ?? 2000;
    if (typeof value !== 'string' || text.length > maxLength) {
        return `Maximal ${maxLength} Zeichen.`;
    }
    if (field.options !== undefined && !field.options.some((option) => option.value === text)) {
        return 'Bitte wähle eine der Möglichkeiten aus.';
    }
    if (field.type === 'email' && !EMAIL_PATTERN.test(text)) {
        return 'Bitte gib eine gültige E-Mail-Adresse an.';
    }
    if (field.type === 'date' && !DATE_PATTERN.test(text)) {
        return 'Bitte gib ein Datum an.';
    }
    if (field.type === 'time' && !TIME_PATTERN.test(text)) {
        return 'Bitte gib eine Uhrzeit an.';
    }
    if (field.type === 'checkbox' && text !== 'ja') {
        return 'Bitte bestätige das.';
    }
    return undefined;
};

/** Validates the visible fields of the given steps. Returns a map of field id to message. */
export const validateSteps = (steps: Array<StepConfig>, values: Values): Record<string, string> => {
    const effective = getEffectiveValues(values);
    const errors: Record<string, string> = {};
    const validatedFieldIds = new Set<string>();

    for (const step of steps) {
        if (!isVisible(step.showIf, effective)) {
            continue;
        }
        for (const field of step.fields) {
            if (!isVisible(field.showIf, effective)) {
                continue;
            }
            validatedFieldIds.add(field.id);
            const message = validateField(field, effective[field.id], isRequired(field, effective));
            if (message !== undefined) {
                errors[field.id] = message;
            }
        }
    }

    const eventFrom = one(effective, 'eventFrom').trim();
    const eventTo = one(effective, 'eventTo').trim();
    const roomFrom = one(effective, 'roomFrom').trim();
    const roomTo = one(effective, 'roomTo').trim();
    const endsNextDay = one(effective, 'endsNextDay') === 'ja';
    const eventToMinutes = endsNextDay && eventTo <= eventFrom ? toMinutes(eventTo) + 1440 : toMinutes(eventTo);
    const roomToMinutes = endsNextDay && roomTo < eventFrom ? toMinutes(roomTo) + 1440 : toMinutes(roomTo);

    if (
        validatedFieldIds.has('eventTo') &&
        errors.eventFrom === undefined &&
        errors.eventTo === undefined &&
        eventFrom !== '' &&
        eventTo !== '' &&
        eventToMinutes <= toMinutes(eventFrom)
    ) {
        errors.eventTo = 'Muss nach „Veranstaltung von“ liegen (oder „über Mitternacht“ bestätigen).';
    }
    if (
        validatedFieldIds.has('roomFrom') &&
        errors.eventFrom === undefined &&
        errors.roomFrom === undefined &&
        eventFrom !== '' &&
        roomFrom !== '' &&
        roomFrom > eventFrom
    ) {
        errors.roomFrom = 'Darf nicht nach „Veranstaltung von“ liegen.';
    }
    if (
        validatedFieldIds.has('roomTo') &&
        errors.eventTo === undefined &&
        errors.roomTo === undefined &&
        eventTo !== '' &&
        roomTo !== '' &&
        roomToMinutes < eventToMinutes
    ) {
        errors.roomTo = 'Darf nicht vor „Veranstaltung bis“ liegen.';
    }

    const flexFrom = one(effective, 'flexFrom').trim();
    const flexTo = one(effective, 'flexTo').trim();
    if (
        validatedFieldIds.has('flexTo') &&
        errors.flexFrom === undefined &&
        errors.flexTo === undefined &&
        flexFrom !== '' &&
        flexTo !== '' &&
        flexTo < flexFrom
    ) {
        errors.flexTo = 'Darf nicht vor „Flexibel von“ liegen.';
    }

    return errors;
};

/** Visible answers only, trimmed. Used for the submit payload, the mail and the ticket. */
export const pickVisibleValues = (values: Values): Values => {
    const effective = getEffectiveValues(values);
    const result: Values = {};
    for (const [id, value] of Object.entries(effective)) {
        const cleaned = toList(value)
            .map((entry) => entry.trim())
            .filter((entry) => entry !== '');
        if (cleaned.length > 0) {
            result[id] = Array.isArray(value) ? cleaned : (cleaned[0] as string);
        }
    }
    return result;
};

export const tariffLabels: Record<Tariff, string> = {
    soli: 'Soli-Tarif',
    standard: 'Standard-Tarif',
    foerder: 'Förder-Tarif',
};

const EXCLUSION_KEYWORDS = /partei|fraktion|vertrieb/i;

/**
 * Suggests a tariff and sets review flags for the event management (see "Automatische Vorsortierung"
 * in the task force draft). It is only a suggestion for the ticket, the decision stays with the event management.
 */
export const suggestTariff = (rawValues: Values): TariffSuggestion => {
    const values = pickVisibleValues(rawValues);
    const reasons: Array<string> = [];
    const flags: Array<string> = [];

    const formats = list(values, 'format');
    const content = list(values, 'content');
    const communityContent = content.filter((entry) => COMMUNITY_CONTENT.includes(entry));
    const hasCommunityContent = communityContent.length > 0;
    const onlyCommercialContent = content.length > 0 && content.every((entry) => COMMERCIAL_CONTENT.includes(entry));

    // Flags first, they are independent of the tariff.
    if (
        content.includes('verkauf') ||
        one(values, 'requesterType') === 'sonstiges' ||
        EXCLUSION_KEYWORDS.test(one(values, 'description'))
    ) {
        flags.push('Ausschluss prüfen');
    }
    if (one(values, 'entry') === 'fest' || (content.includes('kommerziell') && hasCommunityContent)) {
        flags.push('Leitplanke prüfen');
    }
    if (one(values, 'voluntaryFoerder') === 'ja') {
        flags.push('Freiwilliger Förder-Tarif');
    }

    // 1. Förder
    const foerderReasons: Array<string> = [];
    if (formats.some((format) => PRIVATE_OR_BUSINESS_FORMATS.includes(format))) {
        foerderReasons.push('Format: private Feier oder betriebliche Veranstaltung');
    }
    if (onlyCommercialContent) {
        foerderReasons.push('Inhalt nur „Kommerzielles Angebot“ bzw. „Verkauf / Werbung“');
    }
    if (one(values, 'closedReason') === 'privat') {
        foerderReasons.push('Geschlossen: private Feier oder betrieblicher Anlass');
    }
    if (foerderReasons.length > 0) {
        return { tariff: 'foerder', reasons: foerderReasons, flags };
    }

    // 2. Soli
    const moneyAnswers = [one(values, 'soliIncome'), one(values, 'soliExpenses'), one(values, 'soliFunding')];
    if (one(values, 'soliWanted') === 'ja' && moneyAnswers.includes('ja')) {
        flags.push('Soli abgelehnt wegen Budget');
        reasons.push('Soli beantragt, aber bei Geld eingenommen, ausgegeben oder erhalten gilt der Standard-Tarif.');
        return { tariff: 'standard', reasons, flags };
    }

    const open = one(values, 'access') === 'oeffentlich' && OPEN_ENTRY_FREE.includes(one(values, 'entry'));
    const closedWithGoodReason =
        one(values, 'access') === 'geschlossen' &&
        ['intern', 'geschuetzt', 'schulung'].includes(one(values, 'closedReason')) &&
        one(values, 'requesterType') !== 'privat';
    if (
        one(values, 'soliWanted') === 'ja' &&
        hasCommunityContent &&
        (open || closedWithGoodReason) &&
        !moneyAnswers.includes('ja') &&
        one(values, 'soliOwnWork') === 'ja'
    ) {
        reasons.push('Soli beantragt, Gemeinwohl-Kriterium erfüllt, kein Geld im Spiel, Eigenleistung zugesagt.');
        return { tariff: 'soli', reasons, flags };
    }

    // 3. Standard
    reasons.push('Standardfall: weder Förder- noch Soli-Kriterien erfüllt.');
    return { tariff: 'standard', reasons, flags };
};
