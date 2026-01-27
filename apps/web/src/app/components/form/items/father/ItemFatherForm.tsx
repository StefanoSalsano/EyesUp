import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { EyeScope, ItemTreeResponseDto } from '@eyesup/contracts';
import Form from '@fe/app/components/form/Form';

import { GeneralInfoSection } from '../picker/components/GeneralInfoSection';
import { FormFooter } from '../picker/components/FormFooter';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import { ItemFatherFormProps, ItemFatherFormState, FieldErrors } from './ItemFatherForm.types';

const EMPTY_STATE: ItemFatherFormState = {
    itemLabel: '',
    eyeScope: EyeScope.double,
};

export function ItemFatherForm({ mode, itemId, initialData }: ItemFatherFormProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [form, setForm] = useState<ItemFatherFormState>(() => {
        if (mode === 'edit' && initialData) return {
            itemLabel: initialData.label,
            eyeScope: initialData.eyeScope as EyeScope
        };
        return EMPTY_STATE;
    });

    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (mode === 'edit' && initialData) {
            setForm({
                itemLabel: initialData.label,
                eyeScope: initialData.eyeScope as EyeScope
            });
            setErrors({});
        }
    }, [mode, initialData]);

    const ItemSchema = useMemo(
        () =>
            z.object({
                itemLabel: z.string().min(1, t('validation:required')),
                eyeScope: z.nativeEnum(EyeScope),
            }),
        [t],
    );

    function setItemLabel(v: string) {
        setForm((p) => ({ ...p, itemLabel: v }));
    }

    function setEyeScope(v: EyeScope) {
        setForm((p) => ({ ...p, eyeScope: v }));
    }

    function validate(current: ItemFatherFormState) {
        const res = ItemSchema.safeParse(current);
        if (res.success) {
            setErrors({});
            return { ok: true as const, data: res.data };
        }

        const nextErrors: FieldErrors = {};
        for (const issue of res.error.issues) {
            if (issue.path[0] === 'itemLabel') {
                nextErrors.itemLabel = issue.message;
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
            templateVersionId: 1,
            type: 'father',
            label: res.data.itemLabel,
            eyeScope: res.data.eyeScope,
            values: [],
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
            <GeneralInfoSection
                itemLabel={form.itemLabel}
                eyeScope={form.eyeScope}
                setItemLabel={setItemLabel}
                setEyeScope={setEyeScope}
                error={errors.itemLabel}
                placeholder={t('forms:items.father.placeholderItem')}
            />

            <FormFooter
                mode={mode}
                onReset={() => {
                    setForm(mode === 'edit' && initialData ? {
                        itemLabel: initialData.label,
                        eyeScope: initialData.eyeScope as EyeScope
                    } : EMPTY_STATE);
                    setErrors({});
                }}
            />
        </Form>
    );
}
