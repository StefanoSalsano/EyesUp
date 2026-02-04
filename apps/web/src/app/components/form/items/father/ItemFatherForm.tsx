import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { EyeScope, ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import Form from '@fe/app/components/form/Form';

import { GeneralInfoSection } from '../components/GeneralInfoSection';
import { FormFooter } from '../picker/components/FormFooter';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import {
    ItemFatherFormProps,
    ItemFatherFormState,
    FieldErrors,
    ChildItemType,
    ChildItemState,
    ItemValueState,
    PickerConfig,
    PickerExtra,
    PickerRow,
    PickerChildValueState,
} from './ItemFatherForm.types';
import { ChildItemCard } from './components/ChildItemCard';
import { FatherItemActions } from './components/FatherItemActions';

import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';

// Helpers
function normalizeNumber(v: unknown) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
        const x = Number(v.replace(',', '.'));
        return Number.isFinite(x) ? x : 0;
    }
    return 0;
}

function decimalPlaces(n: number) {
    const s = String(n);
    const i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
}

function buildKeys(min: number, max: number, interval: number) {
    const d = decimalPlaces(interval);
    const keys: string[] = [];
    const steps = Math.round((max - min) / interval);
    for (let i = 0; i <= steps; i++) {
        const v = min + interval * i;
        keys.push(v.toFixed(d));
    }
    return keys;
}

function emptyPickerConfig(): PickerConfig {
    return {
        min: 0,
        max: 1,
        interval: 0.1,
        columns: ['Label colonna 1'],
        extras: [],
        rows: buildKeys(0, 1, 0.1).map((k) => ({
            key: k,
            cols: [k],
            extras: {},
        })),
    };
}

const EMPTY_STATE: ItemFatherFormState = {
    templateVersionId: 1,
    itemLabel: '',
    eyeScope: EyeScope.single,
    children: [],
};

export function ItemFatherForm({ mode, itemId, initialData }: ItemFatherFormProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const generateId = () => crypto.randomUUID?.() ?? Math.random().toString(36).substring(2, 11);

    function mapItemToState(item: ItemTreeNodeDto): ItemFatherFormState {
        return {
            id: item.id,
            templateVersionId: item.templateVersionId ?? 1,
            itemLabel: item?.label ?? '',
            eyeScope: EyeScope.single,
            children: (item?.children ?? []).map((child) => ({
                id: child.id,
                dndId: generateId(),
                label: child.label,
                type: child.type as ChildItemType,
                eyeScope: child.eyeScope as EyeScope,
                values: (child.values ?? [])
                    .slice()
                    .sort((a: ValueDefDto, b: ValueDefDto) => (a.seq ?? 0) - (b.seq ?? 0))
                    .map((v) => mapValueFromDto(v, child.type as ChildItemType))
            }))
        };
    }

    function mapValueFromDto(v: ValueDefDto, childType: ChildItemType): ItemValueState {
        const dndId = generateId();
        const label = v.label ?? '';
        const valueType = v.type ?? '';

        // Per child picker, ricostruisci la struttura picker
        if (childType === 'picker') {
            if (valueType === 'note') {
                return { dndId, label, type: 'note' };
            }

            // Check if it's a picker (simple or advanced)
            const min = normalizeNumber(v.min);
            const max = normalizeNumber(v.max);
            const interval = normalizeNumber(v.interval) || 0.1;
            const dataJson = (v.dataJson ?? null) as Record<string, string> | null;
            const metaJson = v.metaJson as {
                columns?: string[];
                extras?: PickerExtra[];
                rows?: Record<string, { extra1?: string | number; extra2?: string | number }>;
            } | undefined;

            // Se ha dataJson o metaJson, è advanced
            if (dataJson || metaJson?.columns?.length) {
                const columnsFromLabel = label.split('|').filter(Boolean);
                const columns = (metaJson?.columns?.length ? metaJson.columns : columnsFromLabel).filter(Boolean);
                const safeColumns = (columns.length ? columns : ['VAL']).slice(0, 4);
                const extras = (metaJson?.extras ?? []).slice(0, 2);
                const keys = dataJson ? Object.keys(dataJson) : buildKeys(min, max, interval);

                const rows: PickerRow[] = keys
                    .slice()
                    .sort((a, b) => Number(a) - Number(b))
                    .map((k) => {
                        const cols = (dataJson?.[k]?.split('|') ?? []).slice(0, 4);
                        while (cols.length < safeColumns.length) cols.push('');
                        const exRow = metaJson?.rows?.[k] ?? {};
                        return {
                            key: k,
                            cols,
                            extras: typeof exRow === 'object' ? { extra1: exRow.extra1, extra2: exRow.extra2 } : {},
                        };
                    });

                return {
                    id: v.id,
                    dndId,
                    label,
                    type: 'picker_advanced',
                    config: { min, max, interval, columns: safeColumns, extras, rows },
                };
            }

            // Altrimenti è simple
            return {
                id: v.id,
                dndId,
                label,
                type: 'picker_simple',
                min,
                max,
                interval,
            };
        }

        // Per altri tipi (list, text, input)
        return {
            id: v.id,
            dndId,
            label,
            type: valueType as ItemValueState['type'],
        } as ItemValueState;
    }

    const [form, setForm] = useState<ItemFatherFormState>(() => {
        if (mode === 'edit' && initialData) return mapItemToState(initialData);
        return EMPTY_STATE;
    });

    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (mode === 'edit' && initialData) {
            setForm(mapItemToState(initialData));
            setErrors({});
        }
    }, [mode, initialData]);

    const ItemSchema = useMemo(
        () =>
            z.object({
                itemLabel: z.string().min(1, t('validation:required')),
                eyeScope: z.nativeEnum(EyeScope),
                children: z.array(z.object({
                    label: z.string().min(1, t('validation:required')),
                    type: z.string(),
                    eyeScope: z.nativeEnum(EyeScope),
                    values: z.array(z.object({
                        label: z.string().min(1, t('validation:required')),
                        type: z.string()
                    }).passthrough())
                }))
            }),
        [t],
    );

    function setItemLabel(v: string) {
        setForm((p) => ({ ...p, itemLabel: v }));
    }

    function addChild(type: ChildItemType) {
        setForm((p) => ({
            ...p,
            children: [
                ...p.children,
                {
                    dndId: generateId(),
                    label: '',
                    type,
                    eyeScope: EyeScope.single,
                    values: [],
                },
            ],
        }));
    }

    function removeChild(index: number) {
        setForm((p) => ({
            ...p,
            children: p.children.filter((_, i) => i !== index),
        }));
    }

    function updateChild(index: number, patch: Partial<ChildItemState>) {
        setForm((p) => ({
            ...p,
            children: p.children.map((c, i) => {
                if (i !== index) return c;
                // Se cambia il tipo, resetta i valori
                if (patch.type && patch.type !== c.type) {
                    return { ...c, ...patch, values: [] };
                }
                return { ...c, ...patch };
            }),
        }));
    }

    function addChildValue(childIndex: number, valueType?: string): void {
        setForm((p) => ({
            ...p,
            children: p.children.map((c, i) => {
                if (i !== childIndex) return c;

                let newValue: ItemValueState;

                switch (c.type) {
                    case 'list': {
                        const listType = (valueType || 'checkbutton') as 'checkbutton' | 'checkbutton_year' | 'checkbutton_text' | 'note';
                        newValue = { dndId: generateId(), label: '', type: listType };
                        break;
                    }
                    case 'text':
                        newValue = { dndId: generateId(), label: '', type: 'text' };
                        break;
                    case 'input': {
                        const inputType = (valueType || 'float') as 'float' | 'float(2,2)' | 'integer(3)' | 'picker' | 'note';
                        newValue = { dndId: generateId(), label: '', type: inputType };
                        break;
                    }
                    case 'picker':
                        if (valueType === 'picker_advanced') {
                            newValue = { dndId: generateId(), label: '', type: 'picker_advanced', config: emptyPickerConfig() };
                        } else if (valueType === 'note') {
                            newValue = { dndId: generateId(), label: '', type: 'note' };
                        } else {
                            newValue = { dndId: generateId(), label: '', type: 'picker_simple', min: 0, max: 1, interval: 0.1 };
                        }
                        break;
                    default:
                        newValue = { dndId: generateId(), label: '', type: 'checkbutton' };
                }

                return { ...c, values: [...c.values, newValue] };
            }),
        }));
    }

    function removeChildValue(childIndex: number, valueIndex: number) {
        setForm(p => ({
            ...p,
            children: p.children.map((c, i) => i === childIndex ? {
                ...c,
                values: c.values.filter((_, vi) => vi !== valueIndex)
            } : c)
        }));
    }

    function updateChildValue(childIndex: number, valueIndex: number, patch: Partial<ItemValueState>) {
        setForm(p => ({
            ...p,
            children: p.children.map((c, i) => i === childIndex ? {
                ...c,
                values: c.values.map((v, vi) => vi === valueIndex ? { ...v, ...patch } as ItemValueState : v)
            } : c)
        }));
    }

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const activeData = active.data.current as { type: string; childIndex?: number; index?: number } | undefined;
        const overData = over.data.current as { type: string; childIndex?: number; index?: number } | undefined;

        if (!activeData || !overData || activeData.type !== overData.type) return;

        if (activeData.type === 'child') {
            setForm((p) => {
                const oldIndex = p.children.findIndex((c) => c.dndId === active.id);
                const newIndex = p.children.findIndex((c) => c.dndId === over.id);
                if (oldIndex === -1 || newIndex === -1) return p;
                return {
                    ...p,
                    children: arrayMove(p.children, oldIndex, newIndex),
                };
            });
        } else if (activeData.type === 'value') {
            if (activeData.childIndex !== overData.childIndex) return;
            const childIndex = activeData.childIndex;
            if (childIndex === undefined) return;

            setForm((p) => ({
                ...p,
                children: p.children.map((c, i) => {
                    if (i !== childIndex) return c;
                    const oldIndex = c.values.findIndex((v) => v.dndId === active.id);
                    const newIndex = c.values.findIndex((v) => v.dndId === over.id);
                    if (oldIndex === -1 || newIndex === -1) return c;
                    return {
                        ...c,
                        values: arrayMove(c.values, oldIndex, newIndex),
                    };
                }),
            }));
        }
    }

    function validate(current: ItemFatherFormState) {
        const res = ItemSchema.safeParse(current);
        if (res.success) {
            setErrors({});
            return { ok: true as const, data: res.data };
        }

        const nextErrors: FieldErrors = {};
        for (const issue of res.error.issues) {
            const path = issue.path;
            if (path[0] === 'itemLabel') {
                nextErrors.itemLabel = issue.message;
            } else if (path[0] === 'children' && typeof path[1] === 'number') {
                const childIdx = path[1];
                if (!nextErrors.children) nextErrors.children = {};
                if (!nextErrors.children[childIdx]) nextErrors.children[childIdx] = {};

                const childError = nextErrors.children[childIdx];

                if (path[2] === 'label') {
                    childError.label = issue.message;
                } else if (path[2] === 'values' && typeof path[3] === 'number' && path[4] === 'label') {
                    const valIdx = path[3];
                    const values = childError.values ?? {};
                    childError.values = values;

                    const valueError = values[valIdx] ?? {};
                    values[valIdx] = valueError;

                    valueError.label = issue.message;
                }
            }
        }
        setErrors(nextErrors);
        return { ok: false as const };
    }

    function buildValuePayload(value: ItemValueState, seq: number, childType: ChildItemType) {
        const basePayload = {
            id: value.id,
            seq,
            label: value.label,
            type: value.type,
        };

        // Per picker values
        if (childType === 'picker') {
            const pv = value as PickerChildValueState;

            if (pv.type === 'note') {
                return { ...basePayload, type: 'note' };
            }

            if (pv.type === 'picker_simple') {
                return {
                    ...basePayload,
                    type: 'picker',
                    min: pv.min,
                    max: pv.max,
                    interval: pv.interval,
                };
            }

            if (pv.type === 'picker_advanced') {
                const config = pv.config;

                // Costruisci dataJson
                const dataJson: Record<string, string> = {};
                const metaRows: Record<string, { extra1?: string | number; extra2?: string | number }> = {};

                for (const r of config.rows) {
                    dataJson[r.key] = (r.cols ?? []).slice(0, config.columns.length).join('|');

                    if (config.extras.length) {
                        metaRows[r.key] = {
                            extra1: config.extras.find((x) => x.key === 'extra1')?.type === 'number'
                                ? normalizeNumber(r.extras?.extra1)
                                : typeof r.extras?.extra1 === 'string' ? r.extras.extra1 : '',
                            extra2: config.extras.find((x) => x.key === 'extra2')?.type === 'number'
                                ? normalizeNumber(r.extras?.extra2)
                                : typeof r.extras?.extra2 === 'string' ? r.extras.extra2 : '',
                        };
                    }
                }

                const hasAnyData = Object.values(dataJson).some(
                    (s) => String(s ?? '').replace(/\|/g, '').trim() !== '',
                );
                const finalDataJson = hasAnyData ? dataJson : {};

                const metaJson = hasAnyData && (config.extras.length || config.columns.length)
                    ? {
                        columns: config.columns.slice(0, 4),
                        extras: config.extras.slice(0, 2),
                        rows: config.extras.length ? metaRows : {},
                    }
                    : null;

                return {
                    id: value.id,
                    seq,
                    label: config.columns.join('|'),
                    type: 'picker',
                    min: config.min,
                    max: config.max,
                    interval: config.interval,
                    dataJson: finalDataJson,
                    metaJson,
                };
            }
        }

        // Per altri tipi (list, text, input) - payload semplice
        return basePayload;
    }

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();

        const res = validate(form);
        if (!res.ok) return;

        const payload = {
            ...initialData,
            templateVersionId: form.templateVersionId,
            type: 'father',
            label: res.data.itemLabel,
            eyeScope: res.data.eyeScope,
            values: [],
            children: (form.children ?? []).map((child, seq) => ({
                id: child.id,
                templateVersionId: form.templateVersionId,
                seq,
                type: child.type,
                label: child.label,
                eyeScope: child.eyeScope,
                values: (child.values ?? []).map((v, vSeq) => buildValuePayload(v, vSeq, child.type))
            }))
        };

        try {
            if (mode === 'create') {
                await createNewItemApi(payload);
                notifyHelper.success(t('items:add.title'), t('items:add.success'));
            } else {
                if (!itemId) throw new Error('Missing itemId for edit');
                const updated: ItemTreeNodeDto = await updateItemApi(itemId, payload);
                queryClient.setQueryData(['itemDef', itemId], updated);
                notifyHelper.success(t('items:edit.title'), t('items:edit.success'));
            }

            await queryClient.invalidateQueries({
                queryKey: ['itemDefsTree', payload.templateVersionId, 'ACTIVE', ''],
            });

            navigate('/items');
        } catch (e: unknown) {
            console.error(e);
            const message = e instanceof Error ? e.message : 'Errore inatteso';
            notifyHelper.error(mode === 'edit' ? t('items:edit.title') : t('items:add.title'), message);
        }
    }

    return (
        <Form onSubmit={onSubmit} className="space-y-8 bg-white dark:bg-transparent">
            {/* Informazioni Generali del Padre */}
            <GeneralInfoSection
                itemLabel={form.itemLabel}
                eyeScope={form.eyeScope}
                setItemLabel={setItemLabel}
                setEyeScope={() => { /* empty */ }} // Disabled
                error={errors.itemLabel}
                placeholder={t('forms:items.father.placeholderItem')}
                hideEyeScope={true}
            />

            {/* Children Section */}
            <div className="space-y-6 p-5 lg:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
                    <h3 className="flex items-center gap-2 text-sm font-bold tracking-widest text-gray-400 uppercase">
                        <span className="bg-brand-500 h-1 w-4 rounded-full"></span>
                        {t('forms:items.father.children')}
                    </h3>
                </div>

                {errors.childrenRoot && <p className="text-sm text-red-600">{errors.childrenRoot}</p>}

                <div className="space-y-8">
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={form.children.map((c) => c.dndId)}
                            strategy={verticalListSortingStrategy}
                        >
                            {form.children.map((child, index) => (
                                <ChildItemCard
                                    key={child.dndId}
                                    id={child.dndId}
                                    index={index}
                                    child={child}
                                    onChangeLabel={(v) => updateChild(index, { label: v })}
                                    onChangeType={(v) => updateChild(index, { type: v })}
                                    onChangeEyeScope={(v) => updateChild(index, { eyeScope: v })}
                                    onRemove={() => removeChild(index)}
                                    onAddValue={(type) => addChildValue(index, type)}
                                    onRemoveValue={(vi) => removeChildValue(index, vi)}
                                    onUpdateValue={(vi, patch) => updateChildValue(index, vi, patch)}
                                    errors={errors.children?.[index]}
                                />
                            ))}
                        </SortableContext>
                    </DndContext>
                </div>

                <FatherItemActions onAddChild={addChild} />
            </div>

            <FormFooter
                mode={mode}
                onReset={() => {
                    setForm(mode === 'edit' && initialData ? mapItemToState(initialData) : EMPTY_STATE);
                    setErrors({});
                }}
            />
        </Form>
    );
}
