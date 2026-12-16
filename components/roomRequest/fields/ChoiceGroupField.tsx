import type { ReactElement, ReactNode } from 'react';
import { isVisible, list } from '@/lib/roomRequest/logic';
import type { FieldConfig, Values } from '@/lib/roomRequest/types';

interface ChoiceGroupFieldProps {
    id: string;
    field: FieldConfig;
    values: Values;
    label: ReactNode;
    help: ReactNode;
    disabled: boolean;
    onChange: (value: string | Array<string>) => void;
}

export const ChoiceGroupField = ({ id, field, values, label, help, disabled, onChange }: ChoiceGroupFieldProps): ReactElement => {
    const multiple = field.type === 'checkboxes';
    const isCards = field.layout === 'cards';
    const selected = list(values, field.id);
    const exclusiveSelected = multiple
        ? field.options?.find((option) => option.exclusive === true && selected.includes(option.value))
        : undefined;

    const containerClass = isCards
        ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
        : field.inline === true
          ? 'flex flex-wrap gap-x-6 gap-y-2'
          : 'flex flex-col gap-2';

    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="pb-1 font-serif text-lg">{label}</legend>
            {help}
            <div className={containerClass}>
                {field.options
                    ?.filter((option) => isVisible(option.showIf, values))
                    .map((option) => {
                        const optionDisabled = disabled || (exclusiveSelected !== undefined && option.value !== exclusiveSelected.value);
                        const labelClass = isCards
                            ? `flex items-start gap-3 rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-1 has-[:checked]:border-black has-[:checked]:bg-neutral-100/80 has-[:checked]:ring-1 has-[:checked]:ring-black ${
                                  optionDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-neutral-600'
                              }`
                            : `flex items-start gap-3 ${optionDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`;

                        return (
                            <label key={option.value} className={labelClass}>
                                <input
                                    type={multiple ? 'checkbox' : 'radio'}
                                    name={id}
                                    className={`${isCards ? 'mt-0.5' : 'mt-1'} size-4 shrink-0 accent-black`}
                                    checked={selected.includes(option.value)}
                                    disabled={optionDisabled}
                                    onChange={(event) => {
                                        if (!multiple) {
                                            onChange(option.value);
                                        } else if (option.exclusive === true) {
                                            onChange(event.target.checked ? [option.value] : []);
                                        } else {
                                            onChange(
                                                event.target.checked
                                                    ? [...selected, option.value]
                                                    : selected.filter((entry) => entry !== option.value),
                                            );
                                        }
                                    }}
                                />
                                {isCards ? (
                                    <span className="flex flex-col gap-0.5 leading-snug">
                                        <span className="font-medium text-neutral-900">{option.label}</span>
                                        {option.hint !== undefined && <span className="text-xs text-neutral-600">{option.hint}</span>}
                                    </span>
                                ) : (
                                    <span>{option.hint !== undefined ? `${option.label} (${option.hint})` : option.label}</span>
                                )}
                            </label>
                        );
                    })}
            </div>
        </fieldset>
    );
};
