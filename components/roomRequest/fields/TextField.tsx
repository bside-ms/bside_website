import type { ReactElement, ReactNode } from 'react';
import type { FieldConfig } from '@/lib/roomRequest/types';

const inputClass = 'w-full rounded border border-gray-400 bg-white p-2 outline-none focus:border-black';

interface TextFieldProps {
    id: string;
    field: FieldConfig;
    value: string;
    label: ReactNode;
    help: ReactNode;
    disabled: boolean;
    compactLabel: boolean;
    onChange: (value: string) => void;
    onBlur: () => void;
}

export const TextField = ({ id, field, value, label, help, disabled, compactLabel, onChange, onBlur }: TextFieldProps): ReactElement => (
    <>
        <label className={compactLabel || field.indent === true ? 'text-sm text-gray-700' : 'font-serif text-lg'} htmlFor={id}>
            {label}
        </label>
        {field.type === 'textarea' ? (
            <textarea
                id={id}
                className={inputClass}
                rows={4}
                value={value}
                placeholder={field.placeholder}
                disabled={disabled}
                maxLength={field.maxLength}
                onChange={(event) => onChange(event.target.value)}
                onBlur={onBlur}
            />
        ) : (
            <input
                id={id}
                className={inputClass}
                type={field.type}
                value={value}
                placeholder={field.placeholder}
                disabled={disabled}
                maxLength={field.maxLength}
                onChange={(event) => onChange(event.target.value)}
                onBlur={onBlur}
            />
        )}
        {help}
    </>
);
