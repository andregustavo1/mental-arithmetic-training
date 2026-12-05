import { useRef, useState } from 'react';
import { OperationType, GameSettings, SavedData } from '@/types/game';
import { Switch } from '@/components/ui/switch';
import { NumberPicker } from '@/components/ui/number-picker';
import { ListSection, ListRow } from '@/components/ios/List';
import { Volume2, Upload, Download, Trash2 } from 'lucide-react';

type RangeField = 'x1Min' | 'x1Max' | 'x2Min' | 'x2Max';

interface SettingsViewProps {
  settings: GameSettings;
  data: SavedData;
  onToggleOperation: (operation: OperationType) => void;
  onRangeChange: (operation: OperationType, field: RangeField, value: number) => void;
  onToggleSound: () => void;
  onImport: (raw: unknown) => void;
  onReset: () => void;
}

const OPERATIONS: { op: OperationType; name: string; symbol: string; color: string }[] = [
  { op: 'addition', name: 'Adição', symbol: '+', color: 'bg-[#30D158]' },
  { op: 'subtraction', name: 'Subtração', symbol: '−', color: 'bg-[#0A84FF]' },
  { op: 'multiplication', name: 'Multiplicação', symbol: '×', color: 'bg-[#FF9F0A]' },
  { op: 'division', name: 'Divisão', symbol: '÷', color: 'bg-[#BF5AF2]' },
];

function RangeEditor({ label, min, max, onMin, onMax }: { label: string; min: number; max: number; onMin: (v: number) => void; onMax: (v: number) => void }) {
  return (
    <div className="py-2 pr-4">
      <p className="mb-1.5 text-[13px] text-ghost">{label}</p>
      <div className="flex items-center justify-between gap-2">
        <NumberPicker value={min} onChange={onMin} min={0} max={Math.min(9999, max)} />
        <span className="text-[15px] text-ghost">até</span>
        <NumberPicker value={max} onChange={onMax} min={Math.max(0, min)} max={9999} />
      </div>
    </div>
  );
}

export function SettingsView({ settings, data, onToggleOperation, onRangeChange, onToggleSound, onImport, onReset }: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const hasEnabledOperation = OPERATIONS.some(({ op }) => settings.operations[op].enabled);

  const handleExport = async () => {
    const json = JSON.stringify({ app: 'mathtype', version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
    const fileName = `mathtype-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([json], fileName, { type: 'application/json' });
    try {
      // On iPhone this opens the share sheet, so the file can go to Files, AirDrop, etc.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Backup do mathtype' });
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const payload = parsed && parsed.app === 'mathtype' ? parsed.data : parsed;
      if (!payload || typeof payload !== 'object' || (!('settings' in payload) && !('sessionHistory' in payload))) {
        setMessage({ text: 'Esse arquivo não é um backup do mathtype.', error: true });
        return;
      }
      if (!window.confirm('Substituir os dados deste aparelho pelo backup? Histórico e recordes atuais serão trocados.')) return;
      onImport(payload);
      setMessage({ text: 'Backup restaurado.' });
    } catch {
      setMessage({ text: 'Não foi possível ler o arquivo. Escolha um .json exportado pelo mathtype.', error: true });
    }
  };

  const handleReset = () => {
    if (!window.confirm('Apagar todo o histórico e os recordes? Os ajustes são mantidos. Essa ação não pode ser desfeita.')) return;
    onReset();
    setMessage({ text: 'Histórico e recordes apagados.' });
  };

  return (
    <div>
      <h1 className="large-title mb-4 px-1">Ajustes</h1>

      <ListSection
        header="Operações"
        footer={hasEnabledOperation
          ? 'Os intervalos valem para o modo Clássico. No Boss Hunter os números crescem sozinhos conforme a caçada avança.'
          : <span className="text-destructive">Ative ao menos uma operação para jogar.</span>}
      >
        {OPERATIONS.map(({ op, name, symbol, color }) => {
          const config = settings.operations[op];
          return (
            <ListRow
              key={op}
              icon={<span className="text-[19px] font-semibold leading-none">{symbol}</span>}
              iconBg={color}
              title={name}
              trailing={<Switch checked={config.enabled} onCheckedChange={() => onToggleOperation(op)} aria-label={name} />}
            >
              {config.enabled && (
                <div className="ml-[44px] pb-2">
                  <RangeEditor
                    label="Primeiro número"
                    min={config.x1Min}
                    max={config.x1Max}
                    onMin={v => onRangeChange(op, 'x1Min', v)}
                    onMax={v => onRangeChange(op, 'x1Max', v)}
                  />
                  <RangeEditor
                    label={op === 'division' ? 'Divisor' : 'Segundo número'}
                    min={config.x2Min}
                    max={config.x2Max}
                    onMin={v => onRangeChange(op, 'x2Min', v)}
                    onMax={v => onRangeChange(op, 'x2Max', v)}
                  />
                </div>
              )}
            </ListRow>
          );
        })}
      </ListSection>

      <ListSection footer="Os sons seguem a chave de silêncio do iPhone.">
        <ListRow
          icon={<Volume2 className="h-[18px] w-[18px]" />}
          iconBg="bg-[#FF375F]"
          title="Efeitos sonoros"
          trailing={<Switch checked={settings.soundEnabled} onCheckedChange={onToggleSound} aria-label="Efeitos sonoros" />}
        />
      </ListSection>

      <ListSection
        header="Dados"
        footer={message
          ? <span className={message.error ? 'text-destructive' : 'text-success'}>{message.text}</span>
          : 'Tudo fica salvo apenas neste aparelho. Exporte um backup para guardar ou levar para outro aparelho.'}
      >
        <ListRow icon={<Upload className="h-[18px] w-[18px]" />} iconBg="bg-[#0A84FF]" title="Exportar backup" onClick={handleExport} chevron />
        <ListRow icon={<Download className="h-[18px] w-[18px]" />} iconBg="bg-[#64D2FF]" title="Restaurar backup" onClick={() => fileRef.current?.click()} chevron />
        <ListRow icon={<Trash2 className="h-[18px] w-[18px]" />} iconBg="bg-destructive" title="Apagar histórico e recordes" onClick={handleReset} destructive />
      </ListSection>

      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />

      <p className="pb-4 text-center text-[13px] text-ghost">
        mathtype · {data.totalQuestionsAnswered.toLocaleString('pt-BR')} questões respondidas
      </p>
    </div>
  );
}
