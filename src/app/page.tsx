"use client";

import React, { useEffect, useRef, useState } from "react";

type AssetForm = {
  name: string;
  category: string;
  price: string;
  lifetime: string;
  purchaseDate: string;
  photoBase64: string;
};

type Asset = AssetForm & {
  id: string;
  createdAt: string;
};

const STORAGE_KEY = "my-asset-app-assets";

function parseNumber(value: string) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function computeDepreciation(asset: Asset) {
  const price = parseNumber(asset.price);
  const lifetimeYears = parseNumber(asset.lifetime);

  if (!price || !lifetimeYears) {
    return {
      monthlyDep: 0,
      currentValue: price,
    };
  }

  const totalMonths = lifetimeYears * 12;
  const monthlyDep = price / totalMonths;

  let usedMonths = 0;
  if (asset.purchaseDate) {
    const start = new Date(asset.purchaseDate);
    const now = new Date();
    const diffMonths =
      (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth());
    usedMonths = Math.max(0, Math.min(diffMonths, totalMonths));
  }

  const accumulated = monthlyDep * usedMonths;
  const currentValue = Math.max(0, price - accumulated);

  return {
    monthlyDep,
    currentValue,
  };
}

function formatCurrency(n: number) {
  return n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const DONUT_COLORS = [
  "#34d399", // emerald-400
  "#60a5fa", // blue-400
  "#f472b6", // pink-400
  "#fbbf24", // amber-400
  "#a78bfa", // violet-400
  "#fb7185", // rose-400
  "#22d3ee", // cyan-400
  "#e4e4e7", // zinc-200
];

function DonutChart({
  rows,
  totalLabel,
}: {
  rows: Array<{ label: string; value: number }>;
  totalLabel: string;
}) {
  const filtered = rows
    .map((r) => ({ ...r, value: Number.isFinite(r.value) ? r.value : 0 }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = filtered.reduce((sum, r) => sum + r.value, 0);
  const data =
    filtered.length > 6
      ? [
          ...filtered.slice(0, 6),
          {
            label: "其他",
            value: filtered.slice(6).reduce((sum, r) => sum + r.value, 0),
          },
        ]
      : filtered;

  const size = 180;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  let offset = 0;

  return (
    <div className="rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-900/80 to-black/80 p-4 shadow-[0_18px_60px_rgba(0,0,0,0.65)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            资产价值占比
          </p>
          <p className="mt-1 text-xs text-zinc-500">{totalLabel}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-right">
          <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            合计估值
          </p>
          <p className="mt-1 text-sm font-semibold text-zinc-100">
            ¥{formatCurrency(total)}
          </p>
        </div>
      </div>

      {total <= 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-700/70 bg-zinc-950/40 px-4 py-6 text-center text-xs text-zinc-500">
          暂无可用数据，先添加几条资产记录吧。
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="drop-shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="rgba(39,39,42,0.9)"
                strokeWidth={stroke}
              />
              {data.map((d, idx) => {
                const frac = d.value / total;
                const dash = c * frac;
                const dasharray = `${dash} ${c - dash}`;
                const dashoffset = -offset;
                offset += dash;
                return (
                  <circle
                    key={`${d.label}-${idx}`}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={dasharray}
                    strokeDashoffset={dashoffset}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                当前估值
              </p>
              <p className="mt-1 text-base font-semibold text-zinc-100">
                ¥{formatCurrency(total)}
              </p>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="space-y-2">
              {data.map((d, idx) => {
                const pct = total > 0 ? (d.value / total) * 100 : 0;
                return (
                  <div key={`${d.label}-legend-${idx}`} className="min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              DONUT_COLORS[idx % DONUT_COLORS.length],
                          }}
                        />
                        <p className="truncate text-xs text-zinc-200">
                          {d.label || "未分类"}
                        </p>
                      </div>
                      <p className="shrink-0 text-[11px] tabular-nums text-zinc-400">
                        {pct.toFixed(1)}%
                      </p>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, pct))}%`,
                          backgroundColor:
                            DONUT_COLORS[idx % DONUT_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [form, setForm] = useState<AssetForm>({
    name: "",
    category: "",
    price: "",
    lifetime: "",
    purchaseDate: "",
    photoBase64: "",
  });

  const [assets, setAssets] = useState<Asset[]>([]);
  const [lastSaved, setLastSaved] = useState<Asset | null>(null);
  const [chartGroupBy, setChartGroupBy] = useState<"category" | "name">(
    "category",
  );
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Array<Partial<Asset>>;
      if (!Array.isArray(parsed)) return;

      const normalized: Asset[] = parsed
        .filter((a) => typeof a === "object" && a !== null)
        .map((a) => ({
          id: String(a.id ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`),
          createdAt: String(a.createdAt ?? new Date().toISOString()),
          name: String(a.name ?? ""),
          category: String(a.category ?? ""),
          price: String(a.price ?? ""),
          lifetime: String(a.lifetime ?? ""),
          purchaseDate: String(a.purchaseDate ?? ""),
          photoBase64: String(a.photoBase64 ?? ""),
        }));

      setAssets(normalized);
      if (normalized.length > 0) {
        setLastSaved(normalized[normalized.length - 1]);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
  }, [assets]);

  const handleChange =
    (field: keyof AssetForm) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((prev) => ({
        ...prev,
        [field]: event.target.value,
      }));
    };

  const handlePickPhoto = () => {
    photoInputRef.current?.click();
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result =
        typeof reader.result === "string" ? reader.result : String(reader.result ?? "");
      setForm((prev) => ({ ...prev, photoBase64: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearPhoto = () => {
    setForm((prev) => ({ ...prev, photoBase64: "" }));
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const newAsset: Asset = {
      ...form,
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      createdAt: new Date().toISOString(),
    };
    setAssets((prev) => [...prev, newAsset]);
    setLastSaved(newAsset);
    setForm({
      name: "",
      category: "",
      price: "",
      lifetime: "",
      purchaseDate: "",
      photoBase64: "",
    });
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const handleReset = () => {
    setForm({
      name: "",
      category: "",
      price: "",
      lifetime: "",
      purchaseDate: "",
      photoBase64: "",
    });
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const chartRows = (() => {
    const map = new Map<string, number>();
    for (const a of assets) {
      const { currentValue } = computeDepreciation(a);
      const key =
        chartGroupBy === "name"
          ? a.name?.trim() || "未命名资产"
          : a.category?.trim() || "未分类";
      map.set(key, (map.get(key) ?? 0) + currentValue);
    }
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  })();

  return (
    <div className="min-h-screen bg-black text-zinc-50">
      <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              资产录入
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              在手机上快速记录你的固定资产
            </p>
          </div>
          <span className="rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-medium text-zinc-300">
            深色模式
          </span>
        </header>

        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              按{chartGroupBy === "category" ? "分类" : "名称"}查看占比
            </p>
            <div className="flex items-center rounded-2xl border border-zinc-800 bg-zinc-950/40 p-1 text-[12px]">
              <button
                type="button"
                onClick={() => setChartGroupBy("category")}
                className={[
                  "rounded-xl px-3 py-1.5 font-medium transition",
                  chartGroupBy === "category"
                    ? "bg-zinc-900 text-zinc-100 shadow-[0_10px_25px_rgba(0,0,0,0.6)]"
                    : "text-zinc-400 hover:text-zinc-200",
                ].join(" ")}
              >
                分类
              </button>
              <button
                type="button"
                onClick={() => setChartGroupBy("name")}
                className={[
                  "rounded-xl px-3 py-1.5 font-medium transition",
                  chartGroupBy === "name"
                    ? "bg-zinc-900 text-zinc-100 shadow-[0_10px_25px_rgba(0,0,0,0.6)]"
                    : "text-zinc-400 hover:text-zinc-200",
                ].join(" ")}
              >
                名称
              </button>
            </div>
          </div>
          <DonutChart
            rows={chartRows}
            totalLabel={
              chartGroupBy === "category"
                ? "按分类汇总当前估值"
                : "按资产名称汇总当前估值"
            }
          />
        </section>

        <section className="rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-900/90 to-black/90 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.75)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                资产名称
              </label>
              <input
                type="text"
                placeholder="例如：MacBook Pro、办公桌"
                className="h-14 w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/60 px-4 text-[15px] outline-none ring-0 transition hover:border-zinc-500 focus:border-emerald-400 focus:bg-zinc-950/90 focus:ring-2 focus:ring-emerald-500/40"
                value={form.name}
                onChange={handleChange("name")}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                分类（可选）
              </label>
              <input
                type="text"
                placeholder="例如：数码 / 家具 / 交通"
                className="h-14 w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/60 px-4 text-[15px] outline-none ring-0 transition hover:border-zinc-500 focus:border-emerald-400 focus:bg-zinc-950/90 focus:ring-2 focus:ring-emerald-500/40"
                value={form.category}
                onChange={handleChange("category")}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                  价格（¥）
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  className="h-14 w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/60 px-4 text-[15px] outline-none ring-0 transition hover:border-zinc-500 focus:border-emerald-400 focus:bg-zinc-950/90 focus:ring-2 focus:ring-emerald-500/40"
                  value={form.price}
                  onChange={handleChange("price")}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                  使用年限（年）
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="例如：3"
                  className="h-14 w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/60 px-4 text-[15px] outline-none ring-0 transition hover:border-zinc-500 focus:border-emerald-400 focus:bg-zinc-950/90 focus:ring-2 focus:ring-emerald-500/40"
                  value={form.lifetime}
                  onChange={handleChange("lifetime")}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                购买日期
              </label>
              <input
                type="date"
                className="h-14 w-full rounded-2xl border border-zinc-700/80 bg-zinc-950/60 px-4 text-[15px] outline-none ring-0 transition hover:border-zinc-500 focus:border-emerald-400 focus:bg-zinc-950/90 focus:ring-2 focus:ring-emerald-500/40"
                value={form.purchaseDate}
                onChange={handleChange("purchaseDate")}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium uppercase tracking-[0.14em] text-zinc-400">
                照片（可选）
              </label>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePickPhoto}
                  className="h-12 flex-1 rounded-2xl border border-zinc-700/80 bg-zinc-950/40 px-4 text-[14px] font-medium text-zinc-200 shadow-[0_10px_30px_rgba(0,0,0,0.65)] transition active:scale-[0.97] active:border-zinc-500"
                >
                  上传照片
                </button>
                {form.photoBase64 ? (
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    className="h-12 rounded-2xl border border-zinc-700/80 bg-zinc-950/40 px-4 text-[14px] font-medium text-zinc-300 transition active:scale-[0.97]"
                  >
                    移除
                  </button>
                ) : null}
              </div>
              {form.photoBase64 ? (
                <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/40">
                  <img
                    src={form.photoBase64}
                    alt="资产照片预览"
                    className="h-40 w-full object-cover"
                  />
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  图片将以 Base64 暂存到本机浏览器 localStorage。
                </p>
              )}
            </div>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="h-14 flex-1 rounded-2xl border border-zinc-700/80 bg-zinc-950/40 text-[15px] font-medium text-zinc-200 shadow-[0_10px_30px_rgba(0,0,0,0.65)] transition active:scale-[0.97] active:border-zinc-500"
              >
                清空
              </button>
              <button
                type="submit"
                className="h-14 flex-[1.4] rounded-2xl bg-emerald-500 text-[15px] font-semibold text-black shadow-[0_18px_40px_rgba(16,185,129,0.65)] transition active:scale-[0.97] active:bg-emerald-400"
              >
                保存资产
              </button>
            </div>
          </form>
        </section>

        <section className="mt-6 space-y-3 rounded-3xl border border-zinc-800/80 bg-zinc-950/60 p-4 text-[13px] text-zinc-300">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                资产清单
              </span>
              <p className="mt-1 text-xs text-zinc-500">
                共 {assets.length} 条记录
              </p>
            </div>
            {lastSaved && (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                最近保存：{lastSaved.name || "—"}
              </span>
            )}
          </div>

          {assets.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-zinc-700/70 bg-zinc-950/40 px-4 py-6 text-center text-xs text-zinc-500">
              还没有资产记录，先在上方表单里添加一条吧。
            </p>
          ) : (
            <div className="space-y-3">
              {assets.map((asset) => {
                const { monthlyDep, currentValue } = computeDepreciation(asset);
                const price = parseNumber(asset.price);
                const shouldReplace =
                  price > 0 ? currentValue < price * 0.1 : false;
                return (
                  <div
                    key={asset.id}
                    className={[
                      "rounded-2xl border px-3.5 py-3",
                      shouldReplace
                        ? "border-rose-900/70 bg-rose-950/35"
                        : "border-zinc-800 bg-zinc-950/60",
                    ].join(" ")}
                  >
                    {asset.photoBase64 ? (
                      <div className="mb-3 overflow-hidden rounded-2xl border border-zinc-800 bg-black/40">
                        <img
                          src={asset.photoBase64}
                          alt={`${asset.name || "资产"} 照片`}
                          className="h-36 w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-[14px] font-medium text-zinc-100">
                          {asset.name || "未命名资产"}
                        </p>
                        {shouldReplace && (
                          <span className="shrink-0 rounded-full border border-rose-900/60 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                            建议汰换
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">
                        购入：
                        {asset.purchaseDate || "—"}
                      </p>
                    </div>
                    {(asset.category?.trim() || "").length > 0 && (
                      <div className="mt-1">
                        <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                          {asset.category.trim()}
                        </span>
                      </div>
                    )}
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                      <p>
                        <span className="text-zinc-500">价格：</span>¥
                        {formatCurrency(price)}
                      </p>
                      <p>
                        <span className="text-zinc-500">使用年限：</span>
                        {asset.lifetime || "—"} 年
                      </p>
                      <p>
                        <span className="text-zinc-500">当前估值：</span>¥
                        {formatCurrency(currentValue)}
                      </p>
                      <p>
                        <span className="text-zinc-500">月折旧额：</span>¥
                        {formatCurrency(monthlyDep)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
