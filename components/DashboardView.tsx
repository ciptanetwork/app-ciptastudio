'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Sparkles,
  Users,
  TrendingUp,
  Layers,
  MousePointerClick,
  ArrowUpDown,
} from 'lucide-react';
import { Client, SavedPost, FORMAT_META, CONTENT_GOAL_META } from '@/lib/types';

interface DashboardViewProps {
  clients: Client[];
  posts: SavedPost[];
  onOpenClientProfile: (clientId: string) => void;
  onStartPostMaker: (clientId?: string) => void;
  onNavigateClients: () => void;
}

type SortMetric = 'reach' | 'engagement' | 'followers' | 'posts';

function formatNumberID(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

export function DashboardView({
  clients,
  posts,
  onOpenClientProfile,
  onStartPostMaker,
  onNavigateClients,
}: DashboardViewProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortMetric>('reach');
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);

  const scopedClients = useMemo(() => {
    if (selectedClientId === 'all') return clients;
    return clients.filter((c) => c.id === selectedClientId);
  }, [clients, selectedClientId]);

  const kpiSummary = useMemo(() => {
    const activeCount = scopedClients.filter((c) => c.status === 'aktif').length;
    const totalReach = scopedClients.reduce((acc, c) => acc + c.metrics.avgReach, 0);
    const avgEngagement =
      scopedClients.length > 0
        ? scopedClients.reduce((acc, c) => acc + c.metrics.engagementRate, 0) /
          scopedClients.length
        : 0;
    const totalPosts = scopedClients.reduce(
      (acc, c) => acc + c.metrics.postsThisMonth,
      0
    );
    const totalConversions = scopedClients.reduce(
      (acc, c) => acc + c.metrics.conversions,
      0
    );

    return {
      activeCount,
      totalReach,
      avgEngagement,
      totalPosts,
      totalConversions,
    };
  }, [scopedClients]);

  const trendSeries = useMemo(() => {
    const weeks = ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4'];
    return weeks.map((label, idx) => {
      const reach = scopedClients.reduce(
        (sum, c) => sum + (c.metrics.weeklyTrend[idx]?.reach || 0),
        0
      );
      const engagement = scopedClients.reduce(
        (sum, c) => sum + (c.metrics.weeklyTrend[idx]?.engagement || 0),
        0
      );
      const postCount = scopedClients.reduce(
        (sum, c) => sum + (c.metrics.weeklyTrend[idx]?.posts || 0),
        0
      );
      return { label, reach, engagement, posts: postCount };
    });
  }, [scopedClients]);

  const sortedBrandRows = useMemo(() => {
    return [...clients].sort((a, b) => {
      if (sortBy === 'reach') return b.metrics.avgReach - a.metrics.avgReach;
      if (sortBy === 'engagement')
        return b.metrics.engagementRate - a.metrics.engagementRate;
      if (sortBy === 'followers') return b.metrics.followers - a.metrics.followers;
      return b.metrics.postsThisMonth - a.metrics.postsThisMonth;
    });
  }, [clients, sortBy]);

  const maxReach = Math.max(...trendSeries.map((d) => d.reach), 1000);
  const chartWidth = 640;
  const chartHeight = 210;
  const padX = 48;
  const padY = 24;
  const plotW = chartWidth - padX * 2;
  const plotH = chartHeight - padY * 2;

  const polylinePoints = trendSeries
    .map((pt, i) => {
      const x = padX + (i / Math.max(1, trendSeries.length - 1)) * plotW;
      const y = padY + plotH - (pt.reach / maxReach) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `${padX},${padY + plotH} ${polylinePoints} ${padX + plotW},${padY + plotH}`;

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Client Scope Selector */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Performa Brand
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau jangkauan Instagram, tingkat interaksi, dan produksi konten lintas client dalam satu tempat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="dash-client-filter" className="text-xs font-medium text-slate-600">
              Cakupan Brand:
            </label>
            <select
              id="dash-client-filter"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Semua Client ({clients.length})</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brandName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() =>
              onStartPostMaker(selectedClientId !== 'all' ? selectedClientId : undefined)
            }
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Buat Konten Instagram
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rata-rata Jangkauan / Post</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumberID(kpiSummary.totalReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {selectedClientId === 'all'
              ? `${kpiSummary.activeCount} brand aktif terpantau`
              : 'Akumulasi impresi organik 30 hari'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Engagement Rate Rata-rata</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {kpiSummary.avgEngagement.toFixed(1)}%
          </p>
          <p
            className={`mt-1 text-xs ${
              scopedClients.length === 0
                ? 'text-slate-500'
                : kpiSummary.avgEngagement >= 3.2
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          >
            {scopedClients.length === 0
              ? 'Belum ada data client'
              : kpiSummary.avgEngagement >= 3.2
              ? 'Melampaui standar agensi 3,2%'
              : 'Di bawah standar agensi 3,2%'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Postingan Terjadwal / Bulan</span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumberID(kpiSummary.totalPosts)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {posts.length} draft tersimpan di studio
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Klik Link & Konversi DM</span>
            <MousePointerClick className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumberID(kpiSummary.totalConversions)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tercatat dari CTA profil & bio
          </p>
        </div>
      </div>

      {/* Main Split: Reach Trend Chart + Quick Content Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Tren Jangkauan Mingguan (4 Minggu Terakhir)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Arahkan kursor ke titik minggu untuk melihat rincian reach dan interaksi.
              </p>
            </div>
            {hoveredWeekIdx !== null && trendSeries[hoveredWeekIdx] && (
              <div className="text-right text-xs">
                <span className="font-semibold text-slate-900">
                  {trendSeries[hoveredWeekIdx].label}
                </span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="font-mono text-blue-600 tabular-nums">
                  {formatNumberID(trendSeries[hoveredWeekIdx].reach)} reach
                </span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {formatNumberID(trendSeries[hoveredWeekIdx].engagement)} interaksi
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-56 w-full"
              role="img"
              aria-label="Grafik tren jangkauan mingguan Instagram"
            >
              <defs>
                <linearGradient id="reachAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = padY + plotH - step * plotH;
                const val = Math.round(maxReach * step);
                return (
                  <g key={step}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartWidth - padX}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {val >= 1000 ? `${(val / 1000).toFixed(0)}rb` : val}
                    </text>
                  </g>
                );
              })}

              <polygon points={areaPoints} fill="url(#reachAreaGrad)" />
              <polyline
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {trendSeries.map((pt, i) => {
                const x = padX + (i / Math.max(1, trendSeries.length - 1)) * plotW;
                const y = padY + plotH - (pt.reach / maxReach) * plotH;
                const isHovered = hoveredWeekIdx === i;
                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoveredWeekIdx(i)}
                    onMouseLeave={() => setHoveredWeekIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 6 : 4}
                      fill="#FFFFFF"
                      stroke="#2563EB"
                      strokeWidth="2.5"
                    />
                    <text
                      x={x}
                      y={chartHeight - 4}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px] font-medium"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Recent Generated Content & Smart Launcher */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Produksi Konten Terbaru
              </h2>
              <button
                type="button"
                onClick={() => onStartPostMaker()}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Buka Post Maker
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Riwayat desain Instagram yang sudah dibuat dengan brief Google Flow.
            </p>

            {posts.length === 0 ? (
              <div className="mt-6 rounded-lg border border-dashed border-slate-200 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Belum ada postingan dibuat
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih client di Post Maker untuk mulai menghasilkan konten dan brief gambar.
                </p>
                <button
                  type="button"
                  onClick={() => onStartPostMaker()}
                  className="mt-3 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Mulai Buat Postingan
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {posts.slice(0, 4).map((post) => (
                  <div key={post.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {post.output.headline || post.topic}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">
                            {post.clientName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{FORMAT_META[post.format].label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{CONTENT_GOAL_META[post.contentGoal].label}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartPostMaker(post.clientId)}
                        className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Buat Lagi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Brand Performance Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Ringkasan Performa Per Brand
            </h2>
            <p className="text-xs text-slate-500">
              Klik nama client untuk membuka profil brand lengkap dan strateginya.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMetric)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="reach">Urutkan: Reach Tertinggi</option>
              <option value="engagement">Urutkan: Engagement Rate</option>
              <option value="followers">Urutkan: Followers</option>
              <option value="posts">Urutkan: Jumlah Post</option>
            </select>
            <button
              type="button"
              onClick={onNavigateClients}
              className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Lihat Semua Client
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">Brand / Client</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Followers</th>
                <th className="px-4 py-3 text-right">Engagement</th>
                <th className="px-4 py-3 text-right">Rata-rata Reach</th>
                <th className="px-4 py-3 text-right">Post / Bulan</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedBrandRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-slate-800">
                      Belum ada client terdaftar
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Tambahkan client pertama Anda, impor dari Brief PDF, atau sinkronkan dari Google Sheets.
                    </p>
                    <button
                      type="button"
                      onClick={onNavigateClients}
                      className="mt-3 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Kelola Daftar Client
                    </button>
                  </td>
                </tr>
              ) : (
                sortedBrandRows.map((client) => {
                const statusColor =
                  client.status === 'aktif'
                    ? 'text-emerald-700'
                    : client.status === 'jeda'
                    ? 'text-amber-700'
                    : 'text-slate-600';
                const statusLabel =
                  client.status === 'aktif'
                    ? 'Aktif'
                    : client.status === 'jeda'
                    ? 'Jeda'
                    : 'Selesai';

                return (
                  <tr
                    key={client.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenClientProfile(client.id)}
                        className="flex items-center gap-3 text-left group"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {client.logoUrl ? (
                            <img
                              src={client.logoUrl}
                              alt={client.brandName}
                              className="h-full w-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="text-xs font-semibold text-slate-600">
                              {client.brandName.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900 group-hover:text-blue-600">
                            {client.brandName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {client.industry} · {client.instagramHandle || client.location}
                          </div>
                        </div>
                      </button>
                    </td>
                    <td className={`px-4 py-3.5 text-xs font-medium ${statusColor}`}>
                      {statusLabel}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {formatNumberID(client.metrics.followers)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {client.metrics.engagementRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {formatNumberID(client.metrics.avgReach)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {client.metrics.postsThisMonth}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onStartPostMaker(client.id)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Buat Post
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
