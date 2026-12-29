/** Half of each control height, so one-line buttons are pills and taller ones stay rounded boxes. */
export const buttonRadiusBySize = {
  tiny: 'rounded-[13px]',
  small: 'rounded-[17px]',
  medium: 'rounded-[19px]',
  large: 'rounded-[21px]',
  xlarge: 'rounded-[25px]',
}

export const controlRadiusBySize = {
  tiny: 'rounded-md',
  small: 'rounded-[calc(var(--radius-md)*(1+(34/26-1)*0.35))]',
  medium: 'rounded-[calc(var(--radius-md)*(1+(38/26-1)*0.35))]',
  large: 'rounded-[calc(var(--radius-md)*(1+(42/26-1)*0.35))]',
  xlarge: 'rounded-[calc(var(--radius-md)*(1+(50/26-1)*0.35))]',
}
