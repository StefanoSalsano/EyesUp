import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CreateDiagnosticTypeDto, DiagnosticTypeResponseDto, UpdateDiagnosticTypeDto } from '@eyesup/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Button from '../ui/button/Button';
import Input from './input/InputField';
import Label from './Label';
import { createDiagnosticTypeApi, updateDiagnosticTypeApi } from '../../api/diagnostic-types.api';
import { notifyHelper } from '../../helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';
import { ROUTES } from '../../router/routes';
import { TFunction } from 'i18next';

const getDiagnosticTypeSchema = (t: TFunction) => z.object({
  name: z.string().min(1, t('validation:required')),
});

export type DiagnosticTypeFormValues = z.infer<ReturnType<typeof getDiagnosticTypeSchema>>;

interface DiagnosticTypeFormProps {
  mode: 'create' | 'edit';
  initialData?: DiagnosticTypeResponseDto;
}

export function DiagnosticTypeForm({ mode, initialData }: DiagnosticTypeFormProps) {
  const { t } = useCommonTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const diagnosticTypeSchema = useMemo(() => getDiagnosticTypeSchema(t), [t]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DiagnosticTypeFormValues>({
    resolver: zodResolver(diagnosticTypeSchema),
    defaultValues: {
      name: initialData?.name || '',
    },
  });

  useEffect(() => {
    if (initialData && mode === 'edit') {
      reset({
        name: initialData.name,
      });
    }
  }, [initialData, mode, reset]);

  const onSubmit = async (data: DiagnosticTypeFormValues) => {
    setIsSubmitting(true);
    try {
      if (mode === 'create') {
        const payload: CreateDiagnosticTypeDto = {
          name: data.name,
        };
        await createDiagnosticTypeApi(payload);
        notifyHelper.success(t('sideBar:diagnosticTypes', 'Attività Diagnostiche'), t('common:saved'));
      } else if (mode === 'edit' && initialData) {
        const payload: UpdateDiagnosticTypeDto = {
          name: data.name,
        };
        await updateDiagnosticTypeApi(payload, String(initialData.id));
        notifyHelper.success(t('sideBar:diagnosticTypes', 'Attività Diagnostiche'), t('common:saved'));
      }

      await queryClient.invalidateQueries({ queryKey: ['diagnostic-types'], refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['diagnostic-type'], refetchType: 'all' });
      navigate(ROUTES.DIAGNOSTIC_TYPES);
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
          <Label htmlFor="dt-name">{t('common:name')}</Label>
          <Input
            id="dt-name"
            placeholder={t('common:enterName')}
            error={!!errors.name}
            hint={errors.name?.message}
            {...register('name')}
          />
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
