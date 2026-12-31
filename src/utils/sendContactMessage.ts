export interface ContactMessage {
  name: string
  email: string
  message: string
  botcheck?: string
}

export type ContactMessageResult = { status: 'sent' } | { status: 'spam' }

export class ContactChannelNotConfiguredError extends Error {
  constructor() {
    super('El canal de transmisión no está configurado. Define VITE_WEB3FORMS_KEY en el entorno.')
    this.name = 'ContactChannelNotConfiguredError'
  }
}

export async function sendContactMessage({
  name,
  email,
  message,
  botcheck = '',
}: ContactMessage): Promise<ContactMessageResult> {
  if (botcheck.trim()) return { status: 'spam' }

  const accessKey = import.meta.env.VITE_WEB3FORMS_KEY
  if (!accessKey) throw new ContactChannelNotConfiguredError()

  const response = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      access_key: accessKey,
      subject: `Nuevo contacto desde Portfolio 3D - ${name}`,
      from_name: 'Portfolio 3D · Cyber-HUD',
      name,
      email,
      message,
      botcheck,
    }),
  })

  if (!response.ok) {
    throw new Error('La API de contacto no pudo aceptar el mensaje. Inténtalo de nuevo.')
  }

  const result: unknown = await response.json()
  if (
    typeof result !== 'object'
    || result === null
    || !('success' in result)
    || result.success !== true
  ) {
    throw new Error('La API de contacto rechazó el mensaje. Revisa los datos e inténtalo de nuevo.')
  }

  return { status: 'sent' }
}
