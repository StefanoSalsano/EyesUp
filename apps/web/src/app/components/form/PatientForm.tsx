import { z } from 'zod';
import { PatientEthnicity, PatientGender } from '@eyesup/contracts';
import { checkFiscalCodeUnique } from '../../api/patients.api';

export const patientSchema = z
  .object({
    surname: z.string().trim().min(1, 'Cognome obbligatorio'),
    name: z.string().trim().min(1, 'Nome obbligatorio'),
    fiscalCode: z
      .string()
      .transform((s) => s?.toUpperCase().trim())
      .refine((s) => (s ? /^[A-Z0-9]{8,20}$/.test(s) : true), {
        message: 'Codice fiscale non valido',
      })
      .refine(async (val: string) => {
        if (!val) return true;
        return await checkFiscalCodeUnique(val);
      }, { message: 'Codice fiscale già in uso.' })
      .optional()
      .or(z.literal('')),
    gender: z.enum(PatientGender).optional().or(z.literal('')),
    birthDate: z
      .date()
      .optional()
      .or(z.literal('')),
    birthPlace: z.string().trim().optional().or(z.literal('')),
    ethnicity: z.enum(PatientEthnicity).optional().or(z.literal('')),
    email: z.email('Email non valida').optional().or(z.literal('')),
    phoneCountry: z.string().trim().optional().or(z.literal('')),
    phoneMain: z.string().trim().optional().or(z.literal('')),
    formattedAddress: z.string().trim().optional().or(z.literal('')),
    info: z.string().trim().optional().or(z.literal('')),
  })
  .transform((raw) => ({
    ...raw,
    fiscalCode: raw.fiscalCode ? raw.fiscalCode.toUpperCase() : '',
  }));

export type PatientFormValues = z.infer<typeof patientSchema>;

export type PatientFormMode = "create" | "edit";

const defaultValues: PatientFormValues = {
  surname: "",
  name: "",
  fiscalCode: "",
  gender: "",
  birthDate: "",
  birthPlace: "",
  ethnicity: "",
  email: "",
  phoneCountry: "",
  phoneMain: "",
  formattedAddress: "",
  info: "",
};

export type PatientFormProps = {
  mode: PatientFormMode;
  initialValues?: Partial<PatientFormValues>;
  onSubmit: (values: PatientFormValues) => void | Promise<void>;
  onCancel?: () => void;
  disabledFields?: Array<keyof PatientFormValues>;
  readOnly?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onValidChange?: (valid: boolean) => void;
  /** Cambia la key per forzare il remount quando cambia il paziente in Edit */
  formKey?: string | number;
};

export function PatientForm(props: PatientFormProps) {
  return <div>Patietn form</div>;
}
