import type { ReactElement } from 'react';
import { Field } from '@/components/roomRequest/fields/Field';
import { groupFieldsIntoRows } from '@/lib/roomRequest/formHelpers';
import { getVisibleFields } from '@/lib/roomRequest/logic';
import type { FieldConfig, StepConfig, Values } from '@/lib/roomRequest/types';

const rowGridClass: Record<number, string> = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-3',
    4: 'sm:grid-cols-4',
};

interface StepFieldsProps {
    step: StepConfig;
    values: Values;
    errors: Record<string, string>;
    disabled: boolean;
    onChange: (id: string, value: string | Array<string>) => void;
    onBlur: (id: string) => void;
}

export const StepFields = ({ step, values, errors, disabled, onChange, onBlur }: StepFieldsProps): ReactElement => (
    <>
        {groupFieldsIntoRows(getVisibleFields(step, values)).map((group) => {
            const rowTitle = group.find((field) => field.rowTitle !== undefined)?.rowTitle;
            const renderField = (field: FieldConfig): ReactElement => (
                <Field
                    key={field.id}
                    field={field}
                    values={values}
                    error={errors[field.id]}
                    disabled={disabled}
                    compactLabel={rowTitle !== undefined}
                    onChange={(value) => onChange(field.id, value)}
                    onBlur={() => onBlur(field.id)}
                />
            );
            if (group.length === 1) {
                return renderField(group[0] as FieldConfig);
            }
            const colCount = group.some((field) => field.colSpan === 2) ? 2 : group.length;
            const cols = rowGridClass[colCount] ?? 'sm:grid-cols-2';
            return (
                <div key={group.map((field) => field.id).join('-')} className="flex flex-col gap-2">
                    {rowTitle !== undefined && <div className="font-serif text-lg">{rowTitle}</div>}
                    <div className={`grid grid-cols-1 gap-4 ${cols}`}>
                        {group.map((field) =>
                            field.colSpan === 2 ? (
                                <div key={field.id} className="sm:col-span-2">
                                    {renderField(field)}
                                </div>
                            ) : (
                                renderField(field)
                            ),
                        )}
                    </div>
                </div>
            );
        })}
    </>
);
