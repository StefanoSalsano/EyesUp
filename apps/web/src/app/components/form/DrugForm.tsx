import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DrugResponseDto } from '@eyesup/contracts';
import { createDrugApi, updateDrugApi, CreateDrugPayload } from '../../api/drugs.api';
import { notifyHelper } from '../../helpers/notify.helper';
import { queryClient } from '../../api/http/queryClient';
import { ROUTES } from '../../router/routes';
import Button from '../ui/button/Button';
import Input from './input/InputField';
import { PillIcon } from '../../icons';

type DrugFormValues = {
    name: string;
    brand: string;
    purpose: string;
    dosage: string;
    pharmaceuticalForm: string;
    activeIngredient: string;
    excipients: string;
    notes: string;
};

type DrugFormProps =
    | { mode: 'create' }
    | { mode: 'edit'; initialData: DrugFormValues; formKey: string };

export function mapDrugToForm(drug: DrugResponseDto): DrugFormValues {
    return {
        name: drug.name ?? '',
        brand: drug.brand ?? '',
        purpose: drug.purpose ?? '',
        dosage: drug.dosage ?? '',
        pharmaceuticalForm: drug.pharmaceuticalForm ?? '',
        activeIngredient: drug.activeIngredient ?? '',
        excipients: drug.excipients ?? '',
        notes: drug.notes ?? '',
    };
}

export function DrugForm(props: DrugFormProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const defaultValues: DrugFormValues =
        props.mode === 'edit'
            ? props.initialData
            : {
                name: '',
                brand: '',
                purpose: '',
                dosage: '',
                pharmaceuticalForm: '',
                activeIngredient: '',
                excipients: '',
                notes: '',
            };

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<DrugFormValues>({ defaultValues });

    const formMode = props.mode;
    const formInitialData = props.mode === 'edit' ? props.initialData : undefined;
    const formKey = props.mode === 'edit' ? props.formKey : undefined;

    useEffect(() => {
        if (formMode === 'edit' && formInitialData) {
            reset(formInitialData);
        }
    }, [formMode, formKey, formInitialData, reset]);

    const onSubmit = async (values: DrugFormValues) => {
        const payload: CreateDrugPayload = {
            name: values.name,
            brand: values.brand || undefined,
            purpose: values.purpose || undefined,
            dosage: values.dosage || undefined,
            pharmaceuticalForm: values.pharmaceuticalForm || undefined,
            activeIngredient: values.activeIngredient || undefined,
            excipients: values.excipients || undefined,
            notes: values.notes || undefined,
        };

        try {
            if (props.mode === 'create') {
                await createDrugApi(payload);
                notifyHelper.success(t('drugs:add.title'), t('drugs:add.success'));
            } else {
                await updateDrugApi(payload, props.formKey);
                notifyHelper.success(t('drugs:edit.title'), t('drugs:edit.success'));
            }
            await queryClient.invalidateQueries({ queryKey: ['drugs'] });
            navigate(ROUTES.DRUGS);
        } catch (e) {
            console.error(e);
            const msg = props.mode === 'create' ? t('drugs:add.error') : t('drugs:edit.error');
            notifyHelper.error(t('common:error'), msg);
        }
    };

    const isEditMode = props.mode === 'edit';

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Sezione: Dati principali */}
            <div>
                <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 dark:bg-brand-500/10">
                        <PillIcon
                            width="24"
                            height="24"
                            className="text-brand-600 dark:text-brand-400"
                        />
                    </div>
                    <h4 className="text-sm font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
                        {t('drugs:page.mainData')}
                    </h4>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {/* Nome */}
                    <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.name')}
                            <span className="ml-1 text-error-500">*</span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.namePlaceholder')}
                            {...register('name', { required: true })}
                            className={
                                errors.name ? 'border-error-500 focus:border-error-500' : ''
                            }
                        />
                        {errors.name && (
                            <p className="mt-1 text-xs text-error-500">
                                {t('validation:required')}
                            </p>
                        )}
                    </div>

                    {/* Marca */}
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.brand')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.brandPlaceholder')}
                            {...register('brand')}
                        />
                    </div>

                    {/* Forma farmaceutica */}
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.pharmaceuticalForm')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.pharmaceuticalFormPlaceholder')}
                            {...register('pharmaceuticalForm')}
                        />
                    </div>

                    {/* Scopo */}
                    <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.purpose')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.purposePlaceholder')}
                            {...register('purpose')}
                        />
                    </div>

                    {/* Posologia */}
                    <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.dosage')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.dosagePlaceholder')}
                            {...register('dosage')}
                        />
                    </div>
                </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-100 dark:border-gray-800" />

            {/* Sezione: Composizione */}
            <div>
                <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/10">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="text-blue-600 dark:text-blue-400"
                        >
                            <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18" />
                        </svg>
                    </div>
                    <h4 className="text-sm font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
                        {t('drugs:page.composition')}
                    </h4>
                </div>
                <div className="grid grid-cols-1 gap-5">
                    {/* Principio attivo */}
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.activeIngredient')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <Input
                            placeholder={t('drugs:page.fields.activeIngredientPlaceholder')}
                            {...register('activeIngredient')}
                        />
                    </div>

                    {/* Eccipienti */}
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.excipients')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <textarea
                            placeholder={t('drugs:page.fields.excipientsPlaceholder')}
                            rows={2}
                            {...register('excipients')}
                            className="dark:bg-dark-900 h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                        />
                    </div>

                    {/* Note */}
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t('drugs:page.fields.notes')}
                            <span className="ml-1.5 text-xs font-normal text-gray-400">
                                ({t('common:optional')})
                            </span>
                        </label>
                        <textarea
                            placeholder={t('drugs:page.fields.notesPlaceholder')}
                            rows={3}
                            {...register('notes')}
                            className="dark:bg-dark-900 h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                        />
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6 dark:border-gray-800">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(ROUTES.DRUGS)}
                    disabled={isSubmitting}
                >
                    {t('common:cancel')}
                </Button>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                    {isSubmitting
                        ? t('common:loading')
                        : isEditMode
                            ? t('common:save')
                            : t('drugs:page.addCta')}
                </Button>
            </div>
        </form>
    );
}
