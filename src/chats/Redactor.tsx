import { Send } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { achicarFoto } from '../fotos/achicar.ts';
import { BotonElegirFotos } from '../fotos/BotonElegirFotos.tsx';
import { useServicios } from '../servicios/contexto.ts';
import type { Chat } from './tipos.ts';

/** Se repite en firestore.rules. */
const LARGO_MAXIMO = 1000;

/** Escribe un mensaje con texto, foto o ambos. Lo borra solo si se guardó. */
export function Redactor({ chat, uid }: { chat: Chat; uid: string }) {
  const { chats } = useServicios();
  const { enviando, error, enviar } = useEnvio();
  const [texto, setTexto] = useState('');
  const [foto, setFoto] = useState<{ archivo: Blob; vista: string } | null>(null);
  // Lo ya logrado de este mensaje: reintentar no lo duplica ni sube otra vez la foto.
  const avance = useRef<{ id: string | null; foto: string | null }>({ id: null, foto: null });
  const vacio = texto.trim() === '' && !foto;

  function cambiarFoto(nueva: typeof foto) {
    if (foto) URL.revokeObjectURL(foto.vista);
    avance.current = { id: null, foto: null };
    setFoto(nueva);
  }

  async function alEnviar(evento?: FormEvent) {
    evento?.preventDefault();
    if (vacio || enviando) return;
    const guardado = await enviar(async () => {
      const actual = avance.current;
      actual.id ??= chats.nuevoId();
      if (foto) actual.foto ??= await chats.subirFoto(chat.id, uid, foto.archivo);
      await chats.enviar(chat, uid, { id: actual.id, texto: texto.trim(), foto: actual.foto });
    });
    if (!guardado) return;
    setTexto('');
    cambiarFoto(null);
  }

  return (
    <form onSubmit={alEnviar} className="mt-3 flex flex-col gap-2">
      {error && <Aviso tipo="error">{error}</Aviso>}
      {foto && (
        <div className="flex items-center gap-3">
          <img src={foto.vista} alt="Foto por enviar" className="size-16 rounded-lg object-cover" />
          <button
            type="button"
            disabled={enviando}
            onClick={() => cambiarFoto(null)}
            className="min-h-11 px-2 text-marca underline"
          >
            Quitar foto
          </button>
        </div>
      )}
      <div className="flex items-end gap-2">
        <BotonElegirFotos
          etiqueta="Adjuntar foto"
          soloIcono
          desactivado={enviando}
          alElegir={([archivo]) => {
            if (!archivo) return;
            void enviar(async () => {
              const chica = await achicarFoto(archivo);
              cambiarFoto({ archivo: chica, vista: URL.createObjectURL(chica) });
            });
          }}
        />
        <textarea
          aria-label="Mensaje"
          placeholder="Escribe un mensaje"
          rows={1}
          maxLength={LARGO_MAXIMO}
          value={texto}
          readOnly={enviando}
          onChange={(evento) => {
            avance.current.id = null;
            setTexto(evento.target.value);
          }}
          onKeyDown={(evento) => {
            if (evento.key !== 'Enter' || evento.shiftKey || evento.nativeEvent.isComposing) return;
            evento.preventDefault();
            void alEnviar();
          }}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-lg border border-borde bg-white px-3 py-2.5 text-base"
        />
        <button
          type="submit"
          aria-label={enviando ? 'Enviando' : 'Enviar'}
          disabled={vacio || enviando}
          className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-marca text-white disabled:opacity-60"
        >
          <Send aria-hidden className="size-5" />
        </button>
      </div>
    </form>
  );
}
