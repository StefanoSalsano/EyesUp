import { z } from 'zod';
import { PatientEthnicity, PatientGender, PatientResponseDto } from '@eyesup/contracts';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Label from './Label';
import Input from './input/InputField';
import Select from './Select';
import DatePicker from './date-picker';
import { PhoneInput } from 'react-international-phone';
import TextArea from './input/TextArea';
import Button from '../ui/button/Button';
import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { removeAttributesNullsHelper } from '@fe/app/helpers/obj.helper';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { EnvelopeIcon } from '@fe/app/icons';
import { FormMode } from '@eyesup/contracts';
import {
  checkFiscalCodeUniqueApi,
  createPatientApi,
  CreatePatientDto,
  updatePatientApi,
} from '@fe/app/api/patients.api';
import { ROUTES } from '@fe/app/router/routes';
import { TFunction } from 'i18next';

export const getPatientSchema = (t: TFunction) =>
  z.object({
    surname: z.string().trim().min(1, t('validation:required')),
    name: z.string().trim().min(1, t('validation:required')),
    fiscalCode: z
      .string()
      .min(1, t('validation:required'))
      .transform((s) => s?.toUpperCase().trim()),
    gender: z.nativeEnum(PatientGender, {
      message: t('validation:required'),
    }),
    birthDate: z.date({
      message: t('validation:required'),
    }),
    birthPlace: z.string().min(1, t('validation:required')),
    ethnicity: z.nativeEnum(PatientEthnicity, {
      message: t('validation:required'),
    }),
    email: z.email(t('validation:invalidEmail')).optional().or(z.literal('')),
    phoneCountry: z.string().trim().min(1),
    phoneMain: z.string().trim().min(8, t('validation:required')),
    formattedAddress: z.string().trim().optional().or(z.literal('')),
    info: z.string().trim().optional().or(z.literal('')),
  });

export type PatientFormData = z.infer<ReturnType<typeof getPatientSchema>>;

export function mapPatientToForm(data: PatientResponseDto): Partial<PatientFormData> {
  // Map gender from backend (might be 'M'/'F' or 'male'/'female') to frontend enum
  let gender = data.gender as PatientFormData['gender'];
  if (data.gender?.toLowerCase() === 'm') gender = PatientGender.Male;
  else if (data.gender?.toLowerCase() === 'f') gender = PatientGender.Female;

  return {
    surname: data.surname,
    name: data.name,
    fiscalCode: data.fiscalCode,
    gender,
    birthDate: new Date(data.birthDate),
    birthPlace: data.birthPlace,
    ethnicity: data.ethnicity as PatientFormData['ethnicity'],
    email: data.email || '',
    phoneCountry: data.phoneCountry || '',
    phoneMain: data.phoneMain || '',
    formattedAddress: data.formattedAddress || '',
    info: data.info || '',
  };
}

interface PatientFormProps {
  mode: FormMode;
  initialData?: Partial<PatientFormData>;
  formKey?: string;
}

export function PatientForm(props: PatientFormProps) {
  const { mode, initialData, formKey } = props;
  const navigate = useNavigate();
  const { t } = useTranslation();

  const patientSchema = useMemo(() => getPatientSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    setError,
    getFieldState,
    clearErrors,
    reset,
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: initialData,
  });

  useEffect(() => {
    if (initialData && mode === 'edit') {
      reset(initialData);
    }
  }, [initialData, mode, reset]);

  const lastCheckedFiscal = useRef<string | null>(null);

  const checkFiscalCodeUniqueOnBlur = async (rawValue: string) => {
    const value = rawValue?.toUpperCase().trim();
    if (!value) return;

    // Se Zod ha già dato errore (es: formato), non chiamare l’API
    const { error } = getFieldState('fiscalCode');
    if (error && error.type !== 'unique') {
      return;
    }

    // Se abbiamo già controllato questo valore e risultava ok, non richiamare
    if (lastCheckedFiscal.current === value) {
      return;
    }

    const isUnique = await checkFiscalCodeUniqueApi(value);

    if (!isUnique) {
      // setto l’errore RHF
      setError('fiscalCode', {
        type: 'unique',
        message: t('validation:fiscalCodeAlreadyUsed'),
      });
      // invalido la cache così al prossimo cambio ricontrolla
      lastCheckedFiscal.current = null;
    } else {
      // se l’errore era solo di unicità, lo pulisco
      if (getFieldState('fiscalCode').error?.type === 'unique') {
        clearErrors('fiscalCode');
      }
      // memorizzo l’ultimo CF valido controllato
      lastCheckedFiscal.current = value;
    }
  };

  const fiscalCodeRegister = register('fiscalCode', {
    setValueAs: (v) => (v ? v.toUpperCase().trim() : v),
  });

  const onSubmit = async (data: PatientFormData) => {
    const formattedData: CreatePatientDto = {
      ...data,
      birthDate: data.birthDate.toISOString(),
    };
    const payload = removeAttributesNullsHelper(formattedData) as CreatePatientDto;

    try {
      if (mode === 'create') {
        await createPatientApi(payload);
        notifyHelper.success(t('patients:add.title'), t('patients:add.success'));
      } else if (mode === 'edit' && formKey) {
        await updatePatientApi(payload, formKey);
        await queryClient.invalidateQueries({ queryKey: ['patient', formKey] });
        await queryClient.invalidateQueries({ queryKey: ['patients'] });
        notifyHelper.success(t('patients:edit.title'), t('patients:edit.success'));
      }
      navigate(ROUTES.PATIENTS);
    } catch (e: any) {
      console.log(e);
      let message = e instanceof Error ? e.message : t('validation:unexpectedError');
      
      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }

      const title = mode === 'create' ? t('patients:add.title') : t('patients:edit.title');
      notifyHelper.error(title, message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-1'}>
          <Label>
            {t('forms:patients.surname.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder={t('forms:patients.surname.placeholder')}
            {...register('surname')}
            aria-invalid={!!errors.surname}
            error={!!errors.surname}
            hint={errors.surname ? errors.surname.message : ''}
          />
        </div>
        <div className={'flex-1'}>
          <Label>
            {t('forms:patients.name.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder={t('forms:patients.name.placeholder')}
            {...register('name')}
            aria-invalid={!!errors.name}
            error={!!errors.name}
            hint={errors.name ? errors.name.message : ''}
          />
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-2/4'}>
          <Label>
            {t('forms:patients.fiscalCode.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            className={'uppercase placeholder:normal-case'}
            placeholder={t('forms:patients.fiscalCode.placeholder')}
            {...fiscalCodeRegister}
            onBlur={async (e) => {
              // 1. lascia RHF fare la sua validazione (Zod sync)
              await fiscalCodeRegister.onBlur(e);

              // 2. poi fai il controllo async di unicità SOLO per questo campo
              await checkFiscalCodeUniqueOnBlur(e.target.value);
            }}
            aria-invalid={!!errors.fiscalCode}
            error={!!errors.fiscalCode}
            hint={errors.fiscalCode ? errors.fiscalCode.message : ''}
          />
        </div>
        <div className={'flex-1/4'}>
          <Label>
            {t('forms:patients.gender.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Select
            options={[
              {
                label: t('forms:patients.gender.options.male'),
                value: PatientGender.Male,
              },
              {
                label: t('forms:patients.gender.options.female'),
                value: PatientGender.Female,
              },
              {
                label: t('forms:patients.gender.options.other'),
                value: PatientGender.Other,
              },
            ]}
            placeholder={t('forms:patients.gender.placeholder')}
            className="dark:bg-dark-900"
            error={!!errors.gender}
            hint={errors.gender ? errors.gender.message : ''}
            defaultValue={watch('gender')}
            onChange={(e: string) => setValue('gender', e as PatientGender)}
          />
        </div>
        <div className={'flex-1/4'}>
          <Label>
            {t('forms:patients.birthDate.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <DatePicker
            id="date-picker"
            placeholder="dd/mm/yyyy"
            error={!!errors.birthDate}
            hint={errors.birthDate ? errors.birthDate.message : ''}
            defaultDate={watch('birthDate')}
            onChange={(dates) => {
              if (dates[0]) {
                setValue('birthDate', dates[0]);
              }
            }}
          />
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-1/4'}>
          <Label>
            {t('forms:patients.birthPlace.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder={t('forms:patients.birthPlace.placeholder')}
            {...register('birthPlace')}
            aria-invalid={!!errors.birthPlace}
            error={!!errors.birthPlace}
            hint={errors.birthPlace ? errors.birthPlace.message : ''}
          />
        </div>
        <div className={'flex-1/4'}>
          <Label>
            {t('forms:patients.ethnicity.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <Select
            options={[
              {
                label: t('forms:patients.ethnicity.options.caucasian'),
                value: PatientEthnicity.Caucasian,
              },
              {
                label: t('forms:patients.ethnicity.options.african'),
                value: PatientEthnicity.African,
              },
              {
                label: t('forms:patients.ethnicity.options.asian'),
                value: PatientEthnicity.Asian,
              },
            ]}
            placeholder={t('forms:patients.ethnicity.placeholder')}
            className="dark:bg-dark-900"
            error={!!errors.ethnicity}
            hint={errors.ethnicity ? errors.ethnicity.message : ''}
            defaultValue={watch('ethnicity')}
            onChange={(e: string) => setValue('ethnicity', e as PatientEthnicity)}
          />
        </div>
        <div className={'flex-1/4'}>
          <Label>Email</Label>
          <div className={'relative'}>
            <Input
              placeholder="name@mail.com"
              type="text"
              className="pl-[62px]"
              {...register('email')}
              aria-invalid={!!errors.email}
              error={!!errors.email}
            />
            <span className="absolute top-1/2 left-0 -translate-y-1/2 border-r border-gray-200 px-3.5 py-3 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <EnvelopeIcon className="size-6" />
            </span>
          </div>
          {errors.email && <p className="text-error-500 mt-1 text-sm">{errors.email.message}</p>}
        </div>
        <div className="flex flex-1/4 flex-col">
          <Label>
            {t('forms:patients.phone.label')} <span className="text-error-500">*</span>{' '}
          </Label>
          <PhoneInput
            inputClassName={`!h-[44px] !w-full !py-3 !px-4 !rounded-r-lg border-gray-300 !text-sm !text-gray-800 !shadow-theme-xs !placeholder:text-gray-400 !focus:border-brand-300 !focus:outline-hidden !focus:ring-3 !focus:ring-brand-500/10 !dark:border-gray-700 !dark:bg-gray-900 !dark:text-white/90 !dark:placeholder:text-white/30 !dark:focus:border-brand-800
            ${
              errors.phoneMain
                ? '!border-error-500 !focus:border-error-300 !focus:ring-error-500/20 !dark:text-error-400 !dark:border-error-500 !dark:focus:border-error-800'
                : ''
            }
            `}
            countrySelectorStyleProps={{
              className: '!h-[44px]',
              buttonClassName: `!h-[44px] !py-3 !px-3.5 !rounded-l-lg border-gray-300
                ${
                  errors.phoneMain
                    ? '!border-error-500 !focus:border-error-300 !focus:ring-error-500/20 !dark:text-error-400 !dark:border-error-500 !dark:focus:border-error-800'
                    : ''
                }
              `,
            }}
            defaultCountry="it"
            value={`${watch('phoneCountry')}${watch('phoneMain')}`}
            onChange={(phone, country) => {
              setValue('phoneCountry', `+${country.country.dialCode}`);
              setValue('phoneMain', phone ? phone.slice(country.country.dialCode.length + 1) : '');
            }}
          />
          {errors.phoneMain && <p className="text-error-500 mt-1 text-xs">{errors.phoneMain.message}</p>}
        </div>
      </div>
      <div className="flex-1">
        <Label>{t('forms:patients.address.label')}</Label>
        <Input placeholder={t('forms:patients.address.placeholder')} {...register('formattedAddress')} />
      </div>
      <div className="flex-1">
        <Label>{t('forms:patients.notes.label')}</Label>
        <TextArea
          rows={6}
          value={watch('info')}
          onChange={(value) => setValue('info', value)}
          placeholder={t('forms:patients.notes.placeholder')}
        />
      </div>
      <div className={'text-end'}>
        <Button disabled={isSubmitting} size={'md'} className={'self-end'}>
          {mode === 'create' ? t('forms:patients.buttons.add') : t('forms:patients.buttons.edit')}
        </Button>
      </div>
    </form>
  );
}
