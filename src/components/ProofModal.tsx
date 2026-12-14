import { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Upload, X } from 'lucide-react';
import { DAYS_OF_WEEK } from '../constants/game';
import { MissionDefinition, MissionProof, PlayerId } from '../types/game';

interface ProofModalProps {
  mission: MissionDefinition;
  dayIndex: number;
  weekNumber: number;
  activePlayer: PlayerId;
  playerName: string;
  existingProof?: MissionProof;
  onSubmit: (file: File | null, existingUrl: string | null, comment: string) => Promise<void>;
  onClose: () => void;
}

export function ProofModal({
  mission,
  dayIndex,
  weekNumber,
  activePlayer,
  playerName,
  existingProof,
  onSubmit,
  onClose,
}: ProofModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(existingProof?.image_url ?? '');
  const [comment, setComment] = useState<string>(existingProof?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !existingProof?.image_url) {
      setError('Debes subir una foto o captura de prueba para validar este punto.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(file, existingProof?.image_url ?? null, comment);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la prueba.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="neon-card-strong relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 pr-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-neonred">
            <span>Semana {weekNumber}</span>
            <span>•</span>
            <span>{DAYS_OF_WEEK[dayIndex]}</span>
            <span>•</span>
            <span>+{mission.xp} XP</span>
          </div>
          <h3 className="comic-badge mt-1 text-2xl text-white">{mission.title}</h3>
          <p className="text-xs text-zinc-400">{mission.requirement}</p>
          <p className="mt-1 text-xs text-zinc-300">
            Subiendo como:{' '}
            <span className="font-bold text-white">
              {playerName} (J{activePlayer})
            </span>
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Foto o captura de prueba (obligatoria)
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-crimson/50 bg-[#09090B]/80 p-4 text-center transition hover:border-neonred hover:bg-crimson/5">
              {previewUrl ? (
                <div className="w-full space-y-2">
                  <img
                    src={previewUrl}
                    alt="Vista previa de prueba"
                    className="mx-auto max-h-52 rounded-lg object-contain"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neonred">
                    <Camera className="h-3.5 w-3.5" />
                    Toca para cambiar la imagen
                  </span>
                </div>
              ) : (
                <div className="py-4">
                  <Upload className="mx-auto mb-2 h-8 w-8 text-neonred" />
                  <p className="text-sm font-semibold text-white">
                    Subir captura o hacer foto
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Tiempo de pantalla, libro, comida sin móvil o actividad
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  setFile(selected);
                }}
              />
            </label>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Comentario breve (opcional)
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ej: 1h 30m de pantalla hoy, cena sin móviles..."
              className="w-full rounded-xl border border-zinc-700 bg-[#09090B] px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 py-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-crimson to-neonred py-3 text-sm font-bold uppercase tracking-wider text-white shadow-neon-strong transition hover:brightness-110 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Subiendo...' : 'Enviar prueba'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
