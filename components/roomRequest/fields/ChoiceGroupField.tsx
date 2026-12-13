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
    const selected = list(values, field.id);
    const exclusiveSelected = multiple
        ? field.options?.find((option) => option.exclusive === true && selected.includes(option.value))
        : undefined;

    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="pb-1 font-serif text-lg">{label}</legend>
            {help}
            <div className={field.inline === true ? 'flex flex-wrap gap-x-6 gap-y-2' : 'flex flex-col gap-2'}>
                {field.options
                    ?.filter((option) => isVisible(option.showIf, values))
                    .map((option) => {
                        const optionDisabled = disabled || (exclusiveSelected !== undefined && option.value !== exclusiveSelected.value);
                        return (
                            <label
                                key={option.value}
                                className={`flex items-start gap-3 ${optionDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                            >
                                <input
                                    type={multiple ? 'checkbox' : 'radio'}
                                    name={id}
                                    className="mt-1 size-4 shrink-0"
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
                                <span>{option.label}</span>
                            </label>
                        );
                    })}
            </div>
        </fieldset>
    );
};
