import type { ReactElement } from 'react';
import { CheckboxField } from '@/components/roomRequest/fields/CheckboxField';
import { ChoiceGroupField } from '@/components/roomRequest/fields/ChoiceGroupField';
import { TextField } from '@/components/roomRequest/fields/TextField';
import { isVisible, one } from '@/lib/roomRequest/logic';
import type { FieldConfig, Values } from '@/lib/roomRequest/types';

export interface FieldProps {
    field: FieldConfig;
    values: Values;
    error?: string;
    disabled: boolean;
    compactLabel?: boolean;
    onChange: (value: string | Array<string>) => void;
    onBlur: () => void;
}

export const Field = ({ field, values, error, disabled, compactLabel = false, onChange, onBlur }: FieldProps): ReactElement => {
    if (field.type === 'notice') {
        return <div className="rounded bg-violet-50 p-4 text-sm">{field.label}</div>;
    }

    const id = `rr-${field.id}`;
    const value = one(values, field.id);
    const required = field.required === true || (typeof field.required === 'object' && isVisible(field.required, values));
    const label = (
        <>
            {field.label}
            {required && <span className="text-orange-600"> *</span>}
        </>
    );
    const help = field.help !== undefined && <div className="text-sm text-gray-600">{field.help}</div>;

    let control: ReactElement;
    if (field.type === 'checkbox') {
        control = (
            <CheckboxField
                id={id}
                field={field}
                value={value}
                required={required}
                label={label}
                help={help}
                disabled={disabled}
                onChange={onChange}
            />
        );
    } else if (field.type === 'radio' || field.type === 'checkboxes') {
        control = (
            <ChoiceGroupField id={id} field={field} values={values} label={label} help={help} disabled={disabled} onChange={onChange} />
        );
    } else {
        control = (
            <TextField
                id={id}
                field={field}
                value={value}
                label={label}
                help={help}
                disabled={disabled}
                compactLabel={compactLabel}
                onChange={onChange}
                onBlur={onBlur}
            />
        );
    }

    return (
        <div
            className={`flex flex-col gap-1${field.indent === true ? 'ml-2 border-l-2 border-gray-300 pl-4' : ''}`}
            data-error={error !== undefined ? 'true' : undefined}
        >
            {control}
            {error !== undefined && <div className="text-sm font-bold text-orange-700">{error}</div>}
        </div>
    );
};
