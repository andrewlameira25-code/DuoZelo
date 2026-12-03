'use client';

import { useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { apiFetch, type NotificationsResponse } from '@/lib/api';

interface NotificationsBellProps {
  coupleId: string;
  modoSolo?: boolean;
  data: NotificationsResponse | null;
  onRefresh: () => Promise<void>;
}

const BADGE_STYLE: Record<string, string> = {
  positiva: 'border-brand-200 bg-brand-50/70',
  atencao: 'border-amber-200 bg-amber-50/70',
  critica: 'border-rose-200 bg-rose-50/70',
  info: 'border-sand-200 bg-sand-50',
};

export function NotificationsBell({
  coupleId,
  modoSolo = false,
  data,
  onRefresh,
}: NotificationsBellProps) {
  const [open, setOpen] = useState(false);

  async function handleMarkRead(id: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/notifications/${id}/read`, {
      method: 'PATCH',
    });
    await onRefresh();
  }

  async function handleReadAll() {
    await apiFetch(`/api/v1/couples/${coupleId}/notifications/read-all`, {
      method: 'POST',
    });
    await onRefresh();
  }

  const naoLidas = data?.naoLidas ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
        title="Alertas inteligentes"
      >
        <Bell className="h-4 w-4" />
        {naoLidas > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {naoLidas}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-50 rounded-2xl border border-sand-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-sand-100 pb-2.5">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {modoSolo ? 'Meus Alertas' : 'Alertas do Casal'}
              </p>
              <p className="text-[11px] text-slate-500">Linguagem neutra · sem ruído</p>
            </div>
            <div className="flex items-center gap-2">
              {naoLidas > 0 && (
                <button
                  type="button"
                  onClick={() => void handleReadAll()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Ler tudo
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!data || data.notificacoes.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Tudo tranquilo por aqui — nenhum alerta pendente.
            </p>
          ) : (
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
              {data.notificacoes.map((n) => (
                <li
                  key={n.id}
                  onClick={() => !n.lida && void handleMarkRead(n.id)}
                  className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                    BADGE_STYLE[n.severidade] ?? BADGE_STYLE.info
                  } ${n.lida ? 'opacity-65' : 'shadow-2xs'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">{n.titulo}</p>
                    {!n.lida && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">{n.corpo}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
