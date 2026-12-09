import React, { useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Upload } from 'lucide-react';
import { BRAND_COLORS, CHARACTER_PORTRAIT_URLS, VENDOR_LISTINGS } from '../data/quansolSpec';
import { VENDOR_EQUIPMENT_LABELS } from '../engine/cleanerCharacters';
import { CustomAssets } from '../types/animation';

interface SpecSheetProps {
  customAssets: CustomAssets;
  onUploadCharacter: (index: number, file: File) => void;
  onResetCharacter: (index: number) => void;
}

export function SpecSheet({
  customAssets,
  onUploadCharacter,
  onResetCharacter,
}: SpecSheetProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const fileInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const handleCopy = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // Fallback no-op if clipboard is restricted
    }
  };

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadCharacter(index, file);
    e.target.value = '';
  };

  return (
    <section id="specs" className="py-12 border-t border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left 5 cols: Brand & Backdrop Palette */}
          <div className="lg:col-span-5">
            <h2 className="text-xl font-bold tracking-tight text-[#1E293B]">
              Brand & Backdrop Palette
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Flat-vector core brand inks paired with modern soft-tint and midnight stage backdrops.
            </p>

            <div className="mt-5 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0] bg-white rounded-xl overflow-hidden">
              {BRAND_COLORS.map((color) => {
                const isCopied = copiedHex === color.hex;
                return (
                  <button
                    key={color.hex}
                    type="button"
                    onClick={() => handleCopy(color.hex)}
                    className="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <span
                      className="w-8 h-8 rounded-md shrink-0 border border-[#E2E8F0]"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#1E293B]">{color.name}</span>
                        <span className="text-xs font-mono tabular-nums text-[#64748B]">
                          {color.hex}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] truncate">{color.usage}</p>
                    </div>
                    <span className="text-[#64748B] shrink-0">
                      {isCopied ? (
                        <Check className="w-4 h-4 text-[#1C52D6]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 7 cols: Cleaner Character Profiles & Custom Image Upload */}
          <div className="lg:col-span-7">
            <h2 className="text-xl font-bold tracking-tight text-[#1E293B]">
              Cleaner Character Profiles (Lens Browsing)
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Four circular cleaner profiles with a primary Cobalt bottom info band glide through
              the open Q lens (01 → 04 → locked on 03) before the 4-cell Q glides into quanSol.
            </p>

            <div className="mt-5 bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] bg-[#F8FAFC]">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Vendor & Circle Image</th>
                    <th className="py-3 px-4">Rating</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-right">Custom Image</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {VENDOR_LISTINGS.map((v, idx) => {
                    const isSelected = v.code === '03';
                    const equipment = VENDOR_EQUIPMENT_LABELS[v.id] ?? v.service;
                    const customUrl = customAssets.characterImageUrls[idx];
                    const customName = customAssets.characterImageNames[idx];
                    const previewSrc = customUrl ?? CHARACTER_PORTRAIT_URLS[idx];

                    return (
                      <tr
                        key={v.id}
                        className={isSelected ? 'bg-[#1C52D6]/[0.05]' : 'bg-white'}
                      >
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#64748B]">
                          {v.code}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={previewSrc}
                              alt={`${v.fullName} solar cleaner with ${equipment}`}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#1C52D6] shrink-0 bg-[#F8FAFC]"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#1E293B]">{v.fullName}</div>
                              <div className="text-xs text-[#64748B] truncate">
                                {customName ? `Custom: ${customName}` : equipment}
                                {isSelected && (
                                  <span className="ml-1.5 font-medium text-[#1C52D6]">
                                    · Locked in Q
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#1E293B] whitespace-nowrap">
                          {v.rating} <span className="text-[#FFB700]">★</span>{' '}
                          <span className="text-[#64748B] font-sans text-xs">· {v.reviews}</span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1C52D6] whitespace-nowrap">
                          {v.price}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <input
                            ref={(el) => {
                              fileInputsRef.current[idx] = el;
                            }}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={(e) => handleFileChange(idx, e)}
                            className="hidden"
                          />
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputsRef.current[idx]?.click()}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1E293B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{customUrl ? 'Change' : 'Upload'}</span>
                            </button>
                            {customUrl && (
                              <button
                                type="button"
                                onClick={() => onResetCharacter(idx)}
                                className="inline-flex items-center justify-center w-7 h-7 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                                title={`Reset Vendor ${v.code} to default`}
                                aria-label={`Reset Vendor ${v.code} to default`}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div>
                <div className="text-xs text-[#64748B]">Canvas</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#1E293B]">
                  1920 × 1080
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Duration & Rate</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#1E293B]">
                  7.00s · 60 fps
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Safe Area</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#1E293B]">
                  1080 × 1080 (1:1)
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Final Hold</div>
                <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#1E293B]">
                  5.80s – 7.00s (1.2s)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
