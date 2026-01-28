import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { EyeScope, ItemTreeNodeDto, ItemTreeResponseDto } from '@eyesup/contracts';
import Form from '@fe/app/components/form/Form';

import { GeneralInfoSection } from '../components/GeneralInfoSection';
import { FormFooter } from '../picker/components/FormFooter';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import { ItemFatherFormProps, ItemFatherFormState, FieldErrors, ChildItemType, ChildItemState, ItemValueType, ItemValueState } from './ItemFatherForm.types';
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
                values: (child.values ?? []).map(v => ({
                    id: v.id,
                    dndId: crypto.randomUUID?.() ?? Math.random().toString(36).substring(2, 11),
                    label: v.label,
                    type: v.type as ItemValueType
                }))
            }))
        };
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
                    }))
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
            children: p.children.map((c, i) => (i === index ? { ...c, ...patch } : c)),
        }));
    }

    function addChildValue(childIndex: number) {
        setForm(p => ({
            ...p,
            children: p.children.map((c, i) => i === childIndex ? {
                ...c,
                values: [...c.values, { dndId: generateId(), label: '', type: 'checkbutton' }]
            } : c)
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
                values: c.values.map((v, vi) => vi === valueIndex ? { ...v, ...patch } : v)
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
                values: (child.values ?? []).map((v, vSeq) => ({
                    id: v.id,
                    seq: vSeq,
                    label: v.label,
                    type: v.type
                }))
            }))
        };

        try {
            if (mode === 'create') {
                await createNewItemApi(payload);
                notifyHelper.success(t('items:add.title'), t('items:add.success'));
            } else {
                if (!itemId) throw new Error('Missing itemId for edit');
                const updated: ItemTreeResponseDto = await updateItemApi(itemId, payload);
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
                                    onRemove={() => removeChild(index)}
                                    onAddValue={() => addChildValue(index)}
                                    onRemoveValue={(vi) => removeChildValue(index, vi)}
                                    onChangeValueLabel={(vi, v) => updateChildValue(index, vi, { label: v })}
                                    onChangeValueType={(vi, v) => updateChildValue(index, vi, { type: v })}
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
