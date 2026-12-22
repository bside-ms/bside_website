export type FieldType = 'text' | 'textarea' | 'select' | 'radio' | 'checkboxes' | 'checkbox' | 'email' | 'tel' | 'date' | 'time' | 'notice';

export interface Option {
    value: string;
    label: string;
    hint?: string;
    showIf?: Condition;
    exclusive?: boolean;
}

export type Values = Record<string, string | Array<string>>;

export type Condition =
    | { field: string; equals: string | Array<string> }
    | { field: string; notEquals: string | Array<string> }
    | { all: Array<Condition> }
    | { any: Array<Condition> }
    | { when: (values: Values) => boolean };

export interface FieldConfig {
    id: string;
    type: FieldType;
    label: string;
    /** Reference to the numbering in the task force draft, for example "1.2". Not shown to applicants, because hidden fields would leave gaps. */
    number?: string;
    help?: string;
    bullets?: Array<string>;
    placeholder?: string;
    options?: Array<Option>;
    inline?: boolean;
    indent?: boolean;
    required?: boolean | Condition;
    maxLength?: number;
    showIf?: Condition;
    row?: string;
    rowTitle?: string;
    colSpan?: 2;
    defaultValue?: string;
    prefill?: (values: Values) => string | undefined;
    link?: { label: string; href: string };
}

export interface StepConfig {
    id: string;
    title: string;
    shortTitle: string;
    intro?: string;
    showIf?: Condition;
    fields: Array<FieldConfig>;
}

export type Tariff = 'soli' | 'standard' | 'foerder';

export interface TariffSuggestion {
    tariff: Tariff;
    reasons: Array<string>;
    flags: Array<string>;
}
