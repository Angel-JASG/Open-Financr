export interface CountryConfig {
  code: string
  name: string
  currency: string
  locale: string
  timezone: string
}

export const COUNTRIES: CountryConfig[] = [
  { code: "MX", name: "México", currency: "MXN", locale: "es-MX", timezone: "America/Mexico_City" },
  { code: "CO", name: "Colombia", currency: "COP", locale: "es-CO", timezone: "America/Bogota" },
  { code: "AR", name: "Argentina", currency: "ARS", locale: "es-AR", timezone: "America/Argentina/Buenos_Aires" },
  { code: "CL", name: "Chile", currency: "CLP", locale: "es-CL", timezone: "America/Santiago" },
  { code: "PE", name: "Perú", currency: "PEN", locale: "es-PE", timezone: "America/Lima" },
  { code: "BR", name: "Brasil", currency: "BRL", locale: "pt-BR", timezone: "America/Sao_Paulo" },
  { code: "US", name: "Estados Unidos", currency: "USD", locale: "en-US", timezone: "America/New_York" },
  { code: "ES", name: "España", currency: "EUR", locale: "es-ES", timezone: "Europe/Madrid" },
  { code: "GB", name: "Reino Unido", currency: "GBP", locale: "en-GB", timezone: "Europe/London" },
]

export function getCountryConfig(code: string): CountryConfig {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0]
}
