const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatPrice = (value: number): string => `A partir de ${formatter.format(value)}/mês`;
