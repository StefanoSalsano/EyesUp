import { z } from 'zod';
import { PatientEthnicity, PatientGender } from '@eyesup/contracts';
import { checkFiscalCodeUnique } from '../../api/patients.api';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Label from './Label';
import Input from './input/InputField';
import Select from './Select';
import DatePicker from './date-picker';
import { EnvelopeIcon } from '../../icons';
import PhoneInput from './group-input/PhoneInput';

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

  const countries = [
    { code: "IT", label: "+39" },
  ];
  const handlePhoneNumberChange = (phoneNumber: string) => {
    console.log("Updated phone number:", phoneNumber);
  };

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
        <div className={'flex-2/4'}>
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
        <div className={'flex-1/4'}>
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
            onChange={(e: string) => setValue('gender', e as PatientGender)}
          />
          {errors.gender && <p className="text-error-500 mt-1 text-sm">{errors.gender.message}</p>}
        </div>
        <div className={'flex-1/4'}>
          <Label>
            Data di Nascita <span className="text-error-500">*</span>{' '}
          </Label>
          <DatePicker
            id="date-picker"
            placeholder="dd/mm/yyyy"
            onChange={(dates, currentDateString) => {
              setValue('birthDate', new Date(currentDateString));
            }}
          />
          {errors.birthDate && <p className="text-error-500 mt-1 text-sm">{errors.birthDate.message}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={'flex-1/4'}>
          <Label>
            Luogo di nascita <span className="text-error-500">*</span>{' '}
          </Label>
          <Input
            placeholder="Inserisci luogo"
            {...register('birthPlace')}
            aria-invalid={!!errors.birthPlace}
            error={!!errors.birthPlace}
          />
          {errors.birthPlace && <p className="text-error-500 mt-1 text-sm">{errors.birthPlace.message}</p>}
        </div>
        <div className={'flex-1/4'}>
          <Label>
            Etnia <span className="text-error-500">*</span>{' '}
          </Label>
          <Select
            options={[
              {
                label: 'Caucasica',
                value: PatientEthnicity.Caucasian,
              },
              {
                label: 'Africana',
                value: PatientEthnicity.African,
              },
              {
                label: 'Asiatica',
                value: PatientEthnicity.Asian,
              },
            ]}
            placeholder="Seleziona etnia"
            className="dark:bg-dark-900"
            onChange={(e: string) => setValue('ethnicity', e as PatientEthnicity)}
          />
          {errors.ethnicity && <p className="text-error-500 mt-1 text-sm">{errors.ethnicity.message}</p>}
        </div>
        <div className={'flex-1/4'}>
          <Label>
            Email <span className="text-error-500">*</span>{' '}
          </Label>
          <div className={'relative'}>
            <Input
              placeholder="info@gmail.com"
              type="text"
              className="pl-[62px]"
              {...register("email")}
              aria-invalid={!!errors.email}
              error={!!errors.email}
            />
            <span className="absolute left-0 top-1/2 -translate-y-1/2 border-r border-gray-200 px-3.5 py-3 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                      <EnvelopeIcon className="size-6" />
                    </span>
          </div>
          {errors.email && (
            <p className="mt-1 text-sm text-error-500">
              {errors.email.message}
            </p>
          )}
        </div>
        <div className="flex-1/4">
          <Label>Phone</Label>
          <PhoneInput
            selectPosition="start"
            countries={countries}
            placeholder="+39"
            onChange={handlePhoneNumberChange}
          />
        </div>
      </div>
    </form>
  );
}
