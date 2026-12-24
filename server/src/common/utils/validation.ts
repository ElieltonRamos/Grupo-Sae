import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';
import { Transform, TransformFnParams } from 'class-transformer';

export const ValidationMessages = {
  REQUIRED: (field: string) => `${field} é obrigatório(a)`,
  IS_STRING: (field: string) => `${field} deve ser um texto`,
  IS_INT: (field: string) => `${field} deve ser um número inteiro`,
  IS_NUMBER: (field: string) => `${field} deve ser um número`,
  IS_BOOLEAN: (field: string) => `${field} deve ser verdadeiro ou falso`,
  IS_EMAIL: (field: string) => `${field} deve ser um e-mail válido`,
  IS_ENUM: (field: string, values: readonly string[]) => `${field} deve ser um dos valores: ${values.join(', ')}`,
  MIN: (field: string, min: number) => `${field} deve ser no mínimo ${min}`,
  MAX: (field: string, max: number) => `${field} deve ser no máximo ${max}`,
  MIN_LENGTH: (field: string, min: number) => `${field} deve ter no mínimo ${min} caracteres`,
  MAX_LENGTH: (field: string, max: number) => `${field} deve ter no máximo ${max} caracteres`,
  IS_DATE_ONLY: (field: string) => `${field} deve estar no formato AAAA-MM-DD`,
  IS_TIME_ONLY: (field: string) => `${field} deve estar no formato HH:mm`,
  EXACT_DIGITS: (field: string, length: number) => `${field} deve ter ${length} dígitos`,
  IS_ISO_DATE: (field: string) => `${field} deve ser uma data ISO 8601`,
  IS_OBJECT: (field: string) => `${field} deve ser um objeto`,
  SYSTEM_CODE: (field: string) => `${field} deve conter apenas letras minúsculas, números e hífen`,
  LICENSE_LIST: () => 'Informe ao menos uma licença',
  LICENSE_UNIQUE_SYSTEM: () => 'Informe no máximo uma licença por sistema',
  HTTPS_URL: (field: string) => `${field} deve ser um endereço https válido`,
  FEATURE_LIST: () => 'Lista de funcionalidades inválida',
  STEP_LIST: () => 'Lista de passos de instalação inválida',
  MONEY: (field: string) => `${field} deve ser um valor com até 2 casas decimais`,
  MODULE_LIST: () => 'Lista de módulos inválida (use chaves como /produtos)',
  FISCAL_IN_PLAN: () => 'O módulo /fiscal é um adicional da licença e não entra no plano',
  BUSINESS_TYPE_CODE: (field: string) => `${field} deve conter apenas letras maiúsculas, números e _`,
};

const onString = (fn: (value: string) => unknown) =>
  Transform(({ value }: TransformFnParams): unknown => (typeof value === 'string' ? fn(value) : value));

export const trim = () => onString((v) => v.trim());
export const trimOrNull = () => onString((v) => v.trim() || null);
export const digits = () => onString((v) => v.replace(/\D/g, ''));
export const digitsOrNull = () => onString((v) => v.replace(/\D/g, '') || null);
export const upperOrNull = () => onString((v) => v.trim().toUpperCase() || null);

export const notUndefined = (_: object, value: unknown) => value !== undefined;

export const lowerTrim = () =>
  Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

function isDateOnly(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isTimeOnly = (value: unknown) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

function createValidator(name: string, validate: (value: unknown) => boolean, message: (field: string) => string) {
  return (options?: ValidationOptions) => (target: object, propertyName: string) =>
    registerDecorator({
      name,
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate,
        defaultMessage: (args: ValidationArguments) => message(args.property),
      },
    });
}

export const IsDateOnly = createValidator('isDateOnly', isDateOnly, ValidationMessages.IS_DATE_ONLY);
export const IsTimeOnly = createValidator('isTimeOnly', isTimeOnly, ValidationMessages.IS_TIME_ONLY);
