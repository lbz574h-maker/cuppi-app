import React, { useState } from 'react';
import { Camera, FileText, Heart, Plus, Upload, X } from 'lucide-react';
import { ASSETS, MEMORY_NOTE_TEMPLATES } from '../data/cuppiContent';
import { compressImageToDataUrl, createMemory, toggleMemoryHeart } from '../services/cuppiService';
import { CuppiSpace, MemoryItem, MemoryType, UserPrivate } from '../types';
import { playSuccess, playTap } from '../utils/sound';

interface MemoriesViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  memories: MemoryItem[];
}

export const MemoriesView: React.FC<MemoriesViewProps> = ({ user, space, memories }) => {
  const [filter, setFilter] = useState<'todos' | 'foto' | 'nota'>('todos');
  const [showAddModal, setShowAddModal] = useState(false);
  const [memoryType, setMemoryType] = useState<MemoryType>('foto');
  const [title, setTitle] = useState('');
  const [dateLabel, setDateLabel] = useState(
    new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }),
  );
  const [noteText, setNoteText] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(ASSETS.memoryHands);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = memories.filter((m) => filter === 'todos' || m.memoryType === filter);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await createMemory({
        spaceId: space.id,
        authorId: user.uid,
        authorName: user.displayName,
        title,
        memoryType,
        dateLabel,
        imageUrl: memoryType === 'foto' ? imageUrl : undefined,
        noteText: memoryType === 'nota' ? noteText : undefined,
      });
      playSuccess(user.soundEnabled);
      setTitle('');
      setNoteText('');
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">Recuerdos</h1>
          <p className="text-sm text-[#6E4968]">
            Su álbum privado de fotos, notas especiales y momentos favoritos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-rose-100">
            {(['todos', 'foto', 'nota'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-xs'
                    : 'text-[#6E4968] hover:text-[#32172E]'
                }`}
              >
                {tab === 'todos' ? 'Todos' : tab === 'foto' ? 'Fotos' : 'Notas'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Agregar recuerdo
          </button>
        </div>
      </div>

      {/* Memories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((mem) => {
          const isHearted = mem.heartByUids?.includes(user.uid);
          return (
            <article
              key={mem.id}
              className="rounded-3xl bg-white border border-rose-100 shadow-xs overflow-hidden flex flex-col justify-between"
            >
              {mem.memoryType === 'nota' ? (
                <div className="aspect-[4/3] bg-gradient-to-br from-[#F9EAD8] via-[#FCE7F3] to-[#EDE9FE] p-6 flex flex-col items-center justify-center text-center relative">
                  <Heart className="w-6 h-6 text-[#FF4D8D] mb-3 fill-current" />
                  <p className="font-display font-bold text-lg text-[#4A1942] leading-snug">
                    “{mem.noteText || mem.title}”
                  </p>
                </div>
              ) : (
                <div className="aspect-[4/3] bg-rose-50 relative overflow-hidden">
                  <img
                    src={mem.imageUrl || ASSETS.memorySunset}
                    alt={mem.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#32172E] truncate">{mem.title}</h3>
                  <p className="text-xs text-[#8A6784] mt-0.5 truncate">
                    {mem.dateLabel} · {mem.authorName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTap(user.soundEnabled);
                    toggleMemoryHeart({
                      spaceId: space.id,
                      memoryId: mem.id,
                      memoryTitle: mem.title,
                      uid: user.uid,
                      userName: user.displayName,
                      currentlyHearted: isHearted,
                    });
                  }}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                    isHearted
                      ? 'bg-rose-50 text-[#FF4D8D]'
                      : 'bg-[#FFF8FB] text-[#8A6784] hover:text-[#FF4D8D]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isHearted ? 'fill-current' : ''}`} />
                  <span className="tabular-nums">{mem.heartByUids?.length || 0}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add Memory Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMemory}
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">Guardar recuerdo</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] hover:bg-rose-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMemoryType('foto')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  memoryType === 'foto'
                    ? 'bg-[#FF4D8D] text-white'
                    : 'bg-[#FFF8FB] text-[#6E4968] border border-rose-100'
                }`}
              >
                <Camera className="w-4 h-4" />
                Foto
              </button>
              <button
                type="button"
                onClick={() => setMemoryType('nota')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  memoryType === 'nota'
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#FFF8FB] text-[#6E4968] border border-rose-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                Nota especial
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1">Título</label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={memoryType === 'foto' ? 'Ej. Nuestro primer viaje' : 'Ej. Nota especial'}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1">Fecha</label>
              <input
                type="text"
                required
                maxLength={36}
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
              />
            </div>

            {memoryType === 'foto' ? (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-[#32172E]">
                  Sube una foto o elige una postal
                </label>
                <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-rose-200 bg-[#FFF8FB] text-xs font-bold text-[#FF4D8D] hover:bg-rose-50 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Procesando foto...' : 'Subir foto desde tu dispositivo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[ASSETS.memorySunset, ASSETS.memoryHands, ASSETS.togetherMode].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setImageUrl(preset)}
                      className={`aspect-[4/3] rounded-xl overflow-hidden border-2 cursor-pointer ${
                        imageUrl === preset ? 'border-[#FF4D8D]' : 'border-transparent opacity-75'
                      }`}
                    >
                      <img
                        src={preset}
                        alt="Postal"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {MEMORY_NOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.title}
                      type="button"
                      onClick={() => {
                        setTitle(tpl.title);
                        setNoteText(tpl.text);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 text-[11px] font-bold cursor-pointer"
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
                <label className="block text-xs font-bold text-[#32172E]">
                  Mensaje de la nota
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={450}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Escribe algo bonito para recordar siempre..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar en Recuerdos 💖'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
