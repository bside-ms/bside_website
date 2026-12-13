import { roomRequestSteps } from '@/lib/roomRequest/config';
import { one, pickVisibleValues } from '@/lib/roomRequest/logic';
import type { FieldConfig, Values } from '@/lib/roomRequest/types';

export const defaultValues = (): Values => {
    const values: Values = {};
    for (const step of roomRequestSteps) {
        for (const field of step.fields) {
            if (field.defaultValue !== undefined) {
                values[field.id] = field.defaultValue;
            }
        }
    }
    return values;
};

export const groupFieldsIntoRows = (fields: Array<FieldConfig>): Array<Array<FieldConfig>> => {
    const groups: Array<Array<FieldConfig>> = [];
    for (const field of fields) {
        const previous = groups[groups.length - 1];
        if (field.row !== undefined && previous?.[0]?.row === field.row) {
            previous.push(field);
        } else {
            groups.push([field]);
        }
    }
    return groups;
};

export interface PrefillResult {
    next: Values;
    changed: boolean;
    filledIds: Array<string>;
}

/** Suggests answers for empty fields that define a prefill function. */
export const prefillStepFields = (previous: Values, fields: Array<FieldConfig>, excludeFieldId?: string): PrefillResult => {
    let changed = false;
    const filledIds: Array<string> = [];
    const next = { ...previous };

    for (const field of fields) {
        if (field.id !== excludeFieldId && field.prefill !== undefined && one(next, field.id) === '') {
            const suggestion = field.prefill(pickVisibleValues(next));
            if (suggestion !== undefined) {
                next[field.id] = suggestion;
                filledIds.push(field.id);
                changed = true;
            }
        }
    }

    return { next: changed ? next : previous, changed, filledIds };
};
