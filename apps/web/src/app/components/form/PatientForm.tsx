import { z } from 'zod';
import { PatientEthnicity, PatientGender } from '@eyesup/contracts';
import { checkFiscalCodeUnique } from '../../api/patients.api';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Label from './Label';
import Input from './input/InputField';
import Select from './Select';

export const patientSchema = z.object({
  surname: z.string().trim().min(1, 'Cognome obbligatorio'),
  name: z.string().trim().min(1, 'Nome obbligatorio'),
  fiscalCode: z
    .string()
    .transform((s) => s?.toUpperCase().trim())
    .refine((s) => (s ? /^[A-Z0-9]{8,20}$/.test(s) : true), {
      message: 'Codice fiscale non valido',
    })
    .refine(
      async (val: string) => {
        if (!val) return true;
        return await checkFiscalCodeUnique(val);
      },
      { message: 'Codice fiscale già in uso.' },
    ),
  gender: z.enum(PatientGender),
  birthDate: z.date(),
  birthPlace: z.string(),
  ethnicity: z.enum(PatientEthnicity),
  email: z.email('Email non valida').optional().or(z.literal('')),
  phoneCountry: z.string().trim().min(1),
  phoneMain: z.string().trim().min(8),
  formattedAddress: z.string().trim().optional().or(z.literal('')),
  info: z.string().trim().optional().or(z.literal('')),
});

export type FormData = z.infer<typeof patientSchema>;

export type PatientFormMode = 'create' | 'edit';

// const defaultValues: PatientFormValues = {
//   surname: "",
//   name: "",
//   fiscalCode: "" | undefined,
//   gender: "",
//   birthDate: "",
//   birthPlace: "",
//   ethnicity: "",
//   email: "",
//   phoneCountry: "",
//   phoneMain: "",
//   formattedAddress: "",
//   info: "",
// };

export type PatientFormProps = {
  mode: PatientFormMode;
  initialValues?: Partial<FormData>;
  /** Cambia la key per forzare il remount quando cambia il paziente in Edit */
  formKey?: string | number;
};

export function PatientForm(props: PatientFormProps) {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(patientSchema),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  const onSubmit = async (data: FormData) => {
    console.log(data);
  };

  const onSelectChange = (e: string) => {
    setValue('gender', e as PatientGender);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-1'}>
          <Label>
            Cognome <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder="Cognome del paziente"
            {...register('surname')}
            aria-invalid={!!errors.surname}
            error={!!errors.surname}
          />
          {errors.surname && <p className="text-error-500 mt-1 text-sm">{errors.surname.message}</p>}
        </div>
        <div className={'flex-1'}>
          <Label>
            Nome <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder="Nome del paziente"
            {...register('name')}
            aria-invalid={!!errors.name}
            error={!!errors.name}
          />
          {errors.name && <p className="text-error-500 mt-1 text-sm">{errors.name.message}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-2/3'}>
          <Label>
            Codice Fiscale <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder="Codice fiscale del paziente"
            {...register('fiscalCode')}
            aria-invalid={!!errors.fiscalCode}
            error={!!errors.fiscalCode}
          />
          {errors.fiscalCode && <p className="text-error-500 mt-1 text-sm">{errors.fiscalCode.message}</p>}
        </div>
        <div className={'flex-1/3'}>
          <div>
            <Label>
              Sesso <span className="text-error-500">*</span>{' '}
            </Label>
            <Select
              options={[
                {
                  label: 'Maschio',
                  value: PatientGender.Male,
                },
                {
                  label: 'Femmina',
                  value: PatientGender.Female,
                },
                {
                  label: 'Altro',
                  value: PatientGender.Other,
                },
              ]}
              placeholder="Seleziona il sesso"
              className="dark:bg-dark-900"
              onChange={onSelectChange}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
