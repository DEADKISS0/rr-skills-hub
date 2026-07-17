import { useState } from 'react';
import { useLang } from '@/hooks/useLang';
import { CreditCard, Banknote, FileText, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

export function PaymentSection() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const lang = useLang();
  const isEs = lang.startsWith('es');
  const [expanded, setExpanded] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const bankDetails = {
    banco: isEs ? 'Bancolombia' : 'Bancolombia',
    tipoCuenta: isEs ? 'Cuenta de ahorros' : 'Savings account',
    numeroCuenta: '288-000038-99',
    titular: 'RR ALIADOS SAS',
    nit: '901.847.562-4',
    correo: 'rraliadosteam@gmail.com',
  };

  const handleCopy = (value: string, field: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const fields = [
    { key: 'banco', label: isEs ? 'BANCO' : 'BANK', value: bankDetails.banco },
    { key: 'tipoCuenta', label: isEs ? 'TIPO DE CUENTA' : 'ACCOUNT TYPE', value: bankDetails.tipoCuenta },
    { key: 'numeroCuenta', label: isEs ? 'NUMERO DE CUENTA' : 'ACCOUNT NUMBER', value: bankDetails.numeroCuenta },
    { key: 'titular', label: isEs ? 'TITULAR' : 'HOLDER', value: bankDetails.titular },
    { key: 'nit', label: 'NIT', value: bankDetails.nit },
    { key: 'correo', label: isEs ? 'CORREO' : 'EMAIL', value: bankDetails.correo },
  ];

  return (
    <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-5 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 border-2 border-[#FF4444] flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-[#FF4444]" />
          </div>
          <div>
            <h3 className="font-display text-xl tracking-wider text-[var(--text-primary)]">
              {isEs ? 'DATOS PARA EL PAGO' : 'PAYMENT DETAILS'}
            </h3>
            <p className="font-mono-rr text-[0.6rem] tracking-[0.15em] text-[var(--text-muted)]">
              {isEs ? 'RR ALIADOS S.A.S — NIT 901.847.562-4' : 'RR ALIADOS S.A.S — NIT 901.847.562-4'}
            </p>
          </div>
        </div>
        {expanded
          ? <ChevronUp className="w-5 h-5 text-[var(--text-muted)]" />
          : <ChevronDown className="w-5 h-5 text-[var(--text-muted)]" />
        }
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-[var(--divider)] pt-4 space-y-4">
          {/* Bank Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {fields.map((f) => (
              <div
                key={f.key}
                className="border border-[var(--border-primary)] bg-[var(--bg-card)] p-3 flex items-center justify-between group hover:border-[#FF4444] transition-all"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono-rr text-[0.5rem] tracking-[0.2em] text-[var(--text-muted)]">
                    {f.label}
                  </p>
                  <p className="font-display text-lg tracking-wider text-[var(--text-primary)] truncate">
                    {f.value}
                  </p>
                </div>
                <button
                  onClick={() => handleCopy(f.value, f.key)}
                  className="p-2 text-[var(--text-muted)] hover:text-[#FF4444] transition-colors shrink-0"
                  title={isEs ? 'Copiar' : 'Copy'}
                >
                  {copiedField === f.key
                    ? <Check className="w-4 h-4 text-[#4ade80]" />
                    : <Copy className="w-4 h-4" />
                  }
                </button>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="border border-[#FF4444] bg-[rgba(255,68,68,0.05)] p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-[#FF4444]" />
              <p className="font-display text-sm tracking-wider text-[#FF4444]">
                {isEs ? 'RESUMEN FINANCIERO' : 'FINANCIAL SUMMARY'}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono-rr text-[0.6rem] text-[var(--text-muted)] tracking-wider">
                {isEs ? 'TOTAL A PAGAR' : 'TOTAL TO PAY'}
              </span>
              <span className="font-display text-2xl tracking-wider text-[var(--text-primary)]">
                {isEs ? 'Consultar cotizacion' : 'Request quote'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] font-light mt-2">
              {isEs
                ? 'Para conocer el valor exacto de tu servicio, contactanos directamente. Cada proyecto es unico y personalizado.'
                : 'To know the exact value of your service, contact us directly. Each project is unique and customized.'}
            </p>
          </div>

          {/* Payment note */}
          <div className="flex items-start gap-2 border border-[var(--border-primary)] bg-[var(--bg-primary)] p-3">
            <Banknote className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
            <p className="text-xs text-[var(--text-secondary)] font-light">
              {isEs
                ? 'Una vez realizada la consignacion, envianos el comprobante a hola@rraliados.com para activar tu servicio inmediatamente.'
                : 'Once the deposit is made, send us the receipt to hola@rraliados.com to activate your service immediately.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
