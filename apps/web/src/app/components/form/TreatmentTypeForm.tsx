import { useEffect, useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CreateTreatmentTypeDto, TreatmentTypeResponseDto, UpdateTreatmentTypeDto } from '@eyesup/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Button from '../ui/button/Button';
import Input from './input/InputField';
import Switch from './switch/Switch';
import Label from './Label';
import { createTreatmentTypeApi, updateTreatmentTypeApi } from '../../api/treatment-types.api';
import { notifyHelper } from '../../helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';
import { ROUTES } from '../../router/routes';
import { TFunction } from 'i18next';

const getTreatmentTypeSchema = (t: TFunction) => z.object({
  name: z.string().min(1, t('validation:required')),
  hasDrug: z.boolean(),
});

export type TreatmentTypeFormValues = z.infer<ReturnType<typeof getTreatmentTypeSchema>>;

interface TreatmentTypeFormProps {
  mode: 'create' | 'edit';
  initialData?: TreatmentTypeResponseDto;
}

export function TreatmentTypeForm({ mode, initialData }: TreatmentTypeFormProps) {
  const { t } = useCommonTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const treatmentTypeSchema = useMemo(() => getTreatmentTypeSchema(t), [t]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<TreatmentTypeFormValues>({
    resolver: zodResolver(treatmentTypeSchema),
    defaultValues: {
      name: initialData?.name || '',
      hasDrug: initialData?.hasDrug || false,
    },
  });

  useEffect(() => {
    if (initialData && mode === 'edit') {
      reset({
        name: initialData.name,
        hasDrug: initialData.hasDrug,
      });
    }
  }, [initialData, mode, reset]);

  const onSubmit = async (data: TreatmentTypeFormValues) => {
    setIsSubmitting(true);
    try {
      if (mode === 'create') {
        const payload: CreateTreatmentTypeDto = {
          name: data.name,
          hasDrug: data.hasDrug,
        };
        await createTreatmentTypeApi(payload);
        notifyHelper.success(t('sideBar:treatmentTypes'), t('common:saved'));
      } else if (mode === 'edit' && initialData) {
        const payload: UpdateTreatmentTypeDto = {
          name: data.name,
          hasDrug: data.hasDrug,
        };
        await updateTreatmentTypeApi(payload, String(initialData.id));
        notifyHelper.success(t('sideBar:treatmentTypes'), t('common:saved'));
      }

      await queryClient.invalidateQueries({ queryKey: ['treatment-types'], refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['treatment-type'], refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['treatments'], refetchType: 'all' });
      navigate(ROUTES.TREATMENT_TYPES);
    } catch (e: any) {
      const msg = e?.response?.data?.message || t('common:error');
      notifyHelper.error(t('common:error'), Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label htmlFor="tt-name">{t('common:name')}</Label>
          <Input
            id="tt-name"
            placeholder={t('common:enterName')}
            error={!!errors.name}
            hint={errors.name?.message}
            {...register('name')}
          />
        </div>

        <div className="flex flex-col justify-center">
          <Label>{t('treatmentTypes:requiresDrug')}</Label>
          <Controller
            control={control}
            name="hasDrug"
            render={({ field }) => (
              <Switch
                label={field.value ? t('common:yes') : t('common:no')}
                checked={field.value}
                onChange={field.onChange}
              />
            )}
          />
          {errors.hasDrug && (
            <p className="mt-1 text-xs text-error-500">{errors.hasDrug.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4">
        <Button variant="outline" type="button" onClick={() => navigate(-1)} disabled={isSubmitting}>
          {t('common:cancel')}
        </Button>
        <Button variant="primary" type="submit" disabled={isSubmitting}>
          {t('common:save')}
        </Button>
      </div>
    </form>
  );
}

function useCommonTranslation() {
  const { t } = useTranslation(['common', 'sideBar', 'validation', 'forms', 'treatmentTypes']);
  return { t };
}


