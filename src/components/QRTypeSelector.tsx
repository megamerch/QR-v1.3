import { Globe, Mail, Phone, MessageSquare, Wifi, User, FileText } from 'lucide-react';

export interface QRType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  fields: Array<{
    name: string;
    label: string;
    type: string;
    placeholder: string;
    required?: boolean;
  }>;
}

export const qrTypes: QRType[] = [
  {
    id: 'url',
    name: 'Website URL',
    icon: Globe,
    fields: [
      { name: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', required: true }
    ]
  },
  {
    id: 'email',
    name: 'Email',
    icon: Mail,
    fields: [
      { name: 'email', label: 'Email Address', type: 'email', placeholder: 'contact@example.com', required: true },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Email subject' },
      { name: 'body', label: 'Message', type: 'textarea', placeholder: 'Email body' }
    ]
  },
  {
    id: 'phone',
    name: 'Phone',
    icon: Phone,
    fields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1234567890', required: true }
    ]
  },
  {
    id: 'sms',
    name: 'SMS',
    icon: MessageSquare,
    fields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1234567890', required: true },
      { name: 'message', label: 'Message', type: 'textarea', placeholder: 'SMS message' }
    ]
  },
  {
    id: 'wifi',
    name: 'WiFi',
    icon: Wifi,
    fields: [
      { name: 'ssid', label: 'Network Name (SSID)', type: 'text', placeholder: 'MyWiFi', required: true },
      { name: 'password', label: 'Password', type: 'text', placeholder: 'password123', required: true },
      { name: 'encryption', label: 'Security Type', type: 'select', placeholder: 'WPA', required: true }
    ]
  },
  {
    id: 'vcard',
    name: 'Contact Card',
    icon: User,
    fields: [
      { name: 'firstName', label: 'First Name', type: 'text', placeholder: 'John', required: true },
      { name: 'lastName', label: 'Last Name', type: 'text', placeholder: 'Doe', required: true },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'john@example.com' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1234567890' },
      { name: 'company', label: 'Company', type: 'text', placeholder: 'Acme Inc.' },
      { name: 'title', label: 'Job Title', type: 'text', placeholder: 'CEO' }
    ]
  },
  {
    id: 'text',
    name: 'Plain Text',
    icon: FileText,
    fields: [
      { name: 'text', label: 'Text Content', type: 'textarea', placeholder: 'Enter any text...', required: true }
    ]
  }
];

interface QRTypeSelectorProps {
  selectedType: string;
  onTypeChange: (typeId: string) => void;
}

export function QRTypeSelector({ selectedType, onTypeChange }: QRTypeSelectorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {qrTypes.map((type) => {
        const Icon = type.icon;
        const isSelected = selectedType === type.id;

        return (
          <button
            key={type.id}
            onClick={() => onTypeChange(type.id)}
            className={`p-4 rounded-xl border-2 transition-all ${
              isSelected
                ? 'border-blue-600 bg-blue-50 shadow-md'
                : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'
            }`}
          >
            <Icon className={`w-6 h-6 mx-auto mb-2 ${isSelected ? 'text-blue-600' : 'text-slate-600'}`} />
            <p className={`text-sm font-medium ${isSelected ? 'text-blue-600' : 'text-slate-700'}`}>
              {type.name}
            </p>
          </button>
        );
      })}
    </div>
  );
}
