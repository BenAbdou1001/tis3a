/** Only a path on this site may be the sign-in return target (`//host` and `/\\host` would leave it). */
export const isLocalPath = (value: string): boolean =>
  value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
