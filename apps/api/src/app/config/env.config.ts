import { ConfigModuleOptions } from '@nestjs/config';
import { envValidationSchema } from '@config/validation';

export function envFileFor(nodeEnv?: string): string {
    switch (nodeEnv) {
        case 'staging':
            return '.env.staging';
        case 'production':
            return '.env.production';
        case 'preview':
            return '.env.preview';
        case 'development':
        default:
            return '.env.development';
    }
}

export const envConfig: ConfigModuleOptions = {
    isGlobal: true,
    envFilePath: envFileFor(process.env.NODE_ENV),
    validationSchema: envValidationSchema,
};
