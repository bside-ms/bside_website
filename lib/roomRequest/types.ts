// Declarative form description. Everything the form renders and every visibility rule lives in data,
// so parts of it (texts, options, rooms) can later be served by a CMS global without touching the engine.

export type FieldType = 'text' | 'textarea' | 'select' | 'radio' | 'checkboxes' | 'checkbox' | 'email' | 'tel' | 'date' | 'time' | 'notice';

export interface Option {
    value: string;
    label: string;
    /** Optional secondary explanation or examples shown below the label in card layouts. */
    hint?: string;
    showIf?: Condition;
    /** Selecting this option clears and disables all other options in the same checkbox group. */
    exclusive?: boolean;
}

/** Answers are strings, multiple choice answers are string lists. A ticked single checkbox is 'ja'. */
export type Values = Record<string, string | Array<string>>;

/**
 * Conditions are evaluated against the answers. `equals` is true if one of the given values is selected,
 * `notEquals` is true if none of them is selected. Both work for single and multiple choice answers.
 */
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
    /** Renders choice options as a responsive 2-column grid of selectable tiles for faster scanning. */
    layout?: 'list' | 'cards';
    /** Renders the field as a visually attached, indented follow-up to the previous question. */
    indent?: boolean;
    required?: boolean | Condition;
    maxLength?: number;
    showIf?: Condition;
    /** Consecutive visible fields with the same row key are placed side side-by-side on wider screens. */
    row?: string;
    /** Shared headline rendered once above a row group; individual field labels become compact sub-labels. */
    rowTitle?: string;
    /** Spans 2 columns inside a 2-column row grid on wider screens. */
    colSpan?: 2;
    defaultValue?: string;
    /** Suggests an answer when the field becomes visible and is still empty. */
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
