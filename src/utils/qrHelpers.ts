export function generateQRContent(qrType: string, formData: Record<string, string>): string {
  switch (qrType) {
    case 'url':
      return formData.url || '';

    case 'email': {
      const email = formData.email || '';
      const subject = formData.subject ? `?subject=${encodeURIComponent(formData.subject)}` : '';
      const body = formData.body ? `${subject ? '&' : '?'}body=${encodeURIComponent(formData.body)}` : '';
      return `mailto:${email}${subject}${body}`;
    }

    case 'phone':
      return `tel:${formData.phone || ''}`;

    case 'sms': {
      const phone = formData.phone || '';
      const message = formData.message ? `?body=${encodeURIComponent(formData.message)}` : '';
      return `sms:${phone}${message}`;
    }

    case 'wifi': {
      const ssid = formData.ssid || '';
      const password = formData.password || '';
      const encryption = formData.encryption || 'WPA';
      return `WIFI:T:${encryption};S:${ssid};P:${password};;`;
    }

    case 'vcard': {
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${formData.lastName || ''};${formData.firstName || ''};;;`,
        `FN:${formData.firstName || ''} ${formData.lastName || ''}`,
        formData.email ? `EMAIL:${formData.email}` : '',
        formData.phone ? `TEL:${formData.phone}` : '',
        formData.company ? `ORG:${formData.company}` : '',
        formData.title ? `TITLE:${formData.title}` : '',
        'END:VCARD'
      ].filter(Boolean).join('\n');
      return vcard;
    }

    case 'text':
      return formData.text || '';

    default:
      return '';
  }
}

export function generateShortCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function isFormValid(qrType: string, formData: Record<string, string>): boolean {
  switch (qrType) {
    case 'url':
      return !!formData.url;
    case 'email':
      return !!formData.email;
    case 'phone':
      return !!formData.phone;
    case 'sms':
      return !!formData.phone;
    case 'wifi':
      return !!formData.ssid && !!formData.password;
    case 'vcard':
      return !!formData.firstName && !!formData.lastName;
    case 'text':
      return !!formData.text;
    default:
      return false;
  }
}
