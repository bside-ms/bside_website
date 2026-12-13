import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import type { FieldConfig } from '@/lib/roomRequest/types';

interface CheckboxFieldProps {
    id: string;
    field: FieldConfig;
    value: string;
    required: boolean;
    label: ReactNode;
    help: ReactNode;
    disabled: boolean;
    onChange: (value: string) => void;
}

export const CheckboxField = ({ id, field, value, required, label, help, disabled, onChange }: CheckboxFieldProps): ReactElement => {
    const requiredMark = required && <span className="text-orange-600"> *</span>;
    let checkboxText: ReactElement;

    if (field.link !== undefined && field.label.includes(field.link.label)) {
        const [before, ...rest] = field.label.split(field.link.label);
        const after = rest.join(field.link.label);
        checkboxText = (
            <span>
                <label className="cursor-pointer" htmlFor={id}>
                    {before}
                </label>
                <Link className="underline" href={field.link.href} target="_blank">
                    {field.link.label}
                </Link>
                <label className="cursor-pointer" htmlFor={id}>
                    {after}
                    {requiredMark}
                </label>
            </span>
        );
    } else {
        checkboxText = (
            <label className="cursor-pointer" htmlFor={id}>
                {label}
            </label>
        );
    }

    return (
        <>
            <div className="flex items-start gap-3">
                <input
                    id={id}
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 cursor-pointer"
                    checked={value === 'ja'}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.checked ? 'ja' : '')}
                />
                {checkboxText}
            </div>
            {field.bullets !== undefined && (
                <ul className="list-disc space-y-1 pl-11 text-sm text-gray-800">
                    {field.bullets.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            )}
            {help}
            {field.link !== undefined && !field.label.includes(field.link.label) && (
                <Link className="text-sm underline" href={field.link.href} target="_blank">
                    {field.link.label}
                </Link>
            )}
        </>
    );
};
